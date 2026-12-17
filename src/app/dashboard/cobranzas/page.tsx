import Link from "next/link";
import { randomUUID } from "node:crypto";
import { propertyWorkspace } from "@/modules/properties/repository";
import { requirePlanFeature } from "@/modules/saas/access";
import { OperationForm } from "@/modules/properties/forms";
import { paymentAction } from "@/modules/payments/actions";
import { configuredAccount } from "@/modules/payments/mercadopago";
import { money, decimalMoney } from "@/modules/finance/engine";
import { PaymentDemo } from "@/modules/payments/demo";
import "@/modules/properties/properties.css";
import "@/modules/payments/payments.css";
export default async function Collections({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  await requirePlanFeature("collections.basic");
  const { scope, client, read, isAdmin } = await propertyWorkspace(),
    filters = await searchParams;
  const { data: recurringEnabled } = await client.rpc("saas_can_use", {
    requested_consortium: scope.consortium_id,
    requested_feature: "collections.recurring",
  });
  const [
    charges,
    units,
    intents,
    payments,
    allocations,
    external,
    proofs,
    mandates,
    banks,
    entries,
    settlements,
    events,
    responsibilities,
    residents,
  ] = await Promise.all([
    read("unit_charges"),
    read("units"),
    read("payment_intents"),
    read("payments"),
    read("payment_allocations"),
    read("external_payments"),
    read("payment_proofs"),
    read("payment_mandates"),
    read("property_bank_details"),
    read("account_entries"),
    read("settlements"),
    read("payment_events"),
    read("payment_responsibilities"),
    read("residents"),
  ]);
  const account = configuredAccount(scope.consortium_id);
  const settled = new Map(settlements.map((s) => [s.id, String(s.period)]));
  const balances = await client.rpc("collection_charge_balances", {
    cid: scope.consortium_id,
  });
  if (balances.error)
    throw Error("No se pudieron consultar las imputaciones autorizadas.");
  const applied = new Map(
    balances.data.map((b) => [b.charge_id, BigInt(b.paid_cents)]),
  );
  const paidFor = (id: string) => applied.get(id) ?? 0n;
  const periodFor = (c: (typeof charges)[number]) =>
    settled.get(c.settlement_id) ??
    (c.snapshot as unknown as { period?: string })?.period ??
    "";
  const remaining = (c: (typeof charges)[number]) => {
    const n = BigInt(String(c.amount_cents)) - paidFor(String(c.id));
    return n > 0n ? n : 0n;
  };
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "America/Argentina/Mendoza",
  });
  const filtered = charges.filter(
    (c) =>
      (!filters.unit || c.unit_id === filters.unit) &&
      (!filters.period || periodFor(c).startsWith(filters.period)) &&
      (!filters.responsible ||
        responsibilities.some(
          (r) =>
            r.unit_id === c.unit_id &&
            r.resident_id === filters.responsible &&
            String(r.starts_on) <= (periodFor(c) || today) &&
            (!r.ends_on || String(r.ends_on) >= (periodFor(c) || today)),
        )) &&
      (!filters.paymentStatus ||
        payments.some(
          (p) =>
            p.status === filters.paymentStatus &&
            intents.some((i) => i.id === p.intent_id && i.charge_id === c.id),
        )) &&
      (!filters.status ||
        (filters.status === "pending" && remaining(c) > 0n) ||
        (filters.status === "paid" && remaining(c) === 0n) ||
        (filters.status === "overdue" &&
          remaining(c) > 0n &&
          String(c.due_on) < today) ||
        (filters.status === "partial" &&
          remaining(c) > 0n &&
          paidFor(String(c.id)) > 0n)),
  );
  const sum = (fn: (c: (typeof charges)[number]) => bigint) =>
    filtered.reduce((s, c) => s + fn(c), 0n);
  const balance = entries.reduce(
    (s, e) =>
      s + (e.kind === "DEBIT" ? 1n : -1n) * BigInt(String(e.amount_cents)),
    0n,
  );
  const kpis = [
    ["Emitido", money(sum((c) => BigInt(String(c.amount_cents))))],
    ["Cobrado aplicado", money(sum((c) => paidFor(String(c.id))))],
    ["Pendiente por obligación", money(sum(remaining))],
    [
      "Morosidad sobre lo emitido",
      sum((c) => BigInt(String(c.amount_cents))) > 0n
        ? (
            Number(
              (sum((c) => (String(c.due_on) < today ? remaining(c) : 0n)) *
                10000n) /
                sum((c) => BigInt(String(c.amount_cents))),
            ) / 100
          ).toLocaleString("es-AR") + " %"
        : "Sin obligaciones",
    ],
    [
      "Vencido",
      money(sum((c) => (String(c.due_on) < today ? remaining(c) : 0n))),
    ],
    [
      "Pagos parciales",
      String(
        filtered.filter((c) => remaining(c) > 0n && paidFor(String(c.id)) > 0n)
          .length,
      ),
    ],
    [
      "Pagos rechazados",
      String(payments.filter((p) => p.status === "rejected").length),
    ],
    ["Cobros recurrentes activos", "0 · alta pendiente"],
    ["Próximos débitos", "Sin débitos programados"],
    [
      "Conciliaciones pendientes",
      String(
        proofs.filter((p) => p.state === "pending").length +
          events.filter((e) => String(e.outcome).startsWith("review")).length,
      ),
    ],
  ];
  return (
    <div className="collections">
      <header>
        <p className="eyebrow">Economía · {scope.consortiumName}</p>
        <h1>
          {["ADMIN", "ACCOUNTANT", "SUPER_ADMIN"].includes(scope.role)
            ? "Cobranzas"
            : "Mis pagos"}
        </h1>
        <p>
          Saldo de cuenta corriente: {money(balance)}. Los comprobantes
          requieren verificación.
        </p>
      </header>
      <section className="property-section">
        <h2>Cuenta de cobro del consorcio</h2>
        <p>
          {account
            ? account.mode === "sandbox"
              ? "Mercado Pago · sandbox: no cancela deuda real."
              : "Mercado Pago habilitado para esta cuenta."
            : "Mercado Pago pendiente de configuración. Cobros reales deshabilitados."}
        </p>
        {banks.length ? (
          banks.map((b) => (
            <p key={b.id ?? String(b.consortium_id)}>
              {b.bank_name} · Titular: {b.account_holder} · CBU:{" "}
              {b.cbu || "Pendiente"} · Alias: {b.bank_alias || "Pendiente"}
            </p>
          ))
        ) : (
          <p>CBU y alias pendientes de carga por administración.</p>
        )}
        <p className="muted">
          Los fondos van a la cuenta autorizada del consorcio. QR, DEBIN
          recurrente, SIRO y conexión bancaria: pendientes de integración
          específica.
        </p>
      </section>
      <form className="property-form" method="get">
        <div className="property-fields">
          <label>
            Unidad
            <select name="unit" defaultValue={filters.unit ?? ""}>
              <option value="">Todas las autorizadas</option>
              {units.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Período
            <input type="month" name="period" defaultValue={filters.period} />
          </label>
          <label>
            Estado
            <select name="status" defaultValue={filters.status ?? ""}>
              <option value="">Todos</option>
              <option value="pending">Pendiente</option>
              <option value="paid">Pagada</option>
              <option value="overdue">Vencida</option>
              <option value="partial">Parcial</option>
            </select>
          </label>
          <label>
            Responsable de pago según período
            <select name="responsible" defaultValue={filters.responsible ?? ""}>
              <option value="">Todas</option>
              {residents.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Estado del pago
            <select
              name="paymentStatus"
              defaultValue={filters.paymentStatus ?? ""}
            >
              <option value="">Todos</option>
              <option value="approved">Aprobado</option>
              <option value="pending">Pendiente</option>
              <option value="rejected">Rechazado</option>
              <option value="refunded">Devuelto</option>
              <option value="charged_back">Contracargo</option>
            </select>
          </label>
        </div>
        <button className="outline">Filtrar</button>
        <Link href="/seleccionar">Cambiar consorcio</Link>
      </form>
      <div className="property-cards">
        {kpis.map(([name, value]) => (
          <section className="property-section" key={name}>
            <h2>{name}</h2>
            <p>{value}</p>
          </section>
        ))}
      </div>
      <p className="muted">
        Cobrado aplicado refleja las imputaciones de este módulo. Los pagos
        manuales previos permanecen en la cuenta corriente y deben conciliarse
        antes de cobrar. El saldo global incluye esos movimientos. La
        conciliación bancaria sigue pendiente.
      </p>
      <section className="property-section">
        <h2>Obligaciones y medios de pago</h2>
        {!filtered.length && (
          <p>No hay obligaciones publicadas para estos filtros.</p>
        )}
        {filtered.map((c) => (
          <article className="property-section" key={c.id}>
            <h3>
              {units.find((u) => u.id === c.unit_id)?.name} · {periodFor(c)}
            </h3>
            <p>
              Vence {c.due_on} · Emitido {money(BigInt(String(c.amount_cents)))}{" "}
              · Pendiente {money(remaining(c))}
            </p>
            {remaining(c) > 0n && (
              <>
                <OperationForm
                  action={paymentAction}
                  hidden={{ operation: "checkout", charge_id: String(c.id) }}
                  submit={
                    account
                      ? "Pagar con Mercado Pago"
                      : "Consultar disponibilidad de pago"
                  }
                  disabled={!account}
                >
                  <label>
                    Importe a pagar (ARS, admite pago parcial)
                    <input
                      name="amount"
                      inputMode="decimal"
                      defaultValue={decimalMoney(remaining(c).toString())}
                      required
                    />
                  </label>
                  <p>
                    Tarjetas y medios disponibles se seleccionan en el checkout
                    del proveedor.
                  </p>
                </OperationForm>
                <details>
                  <summary>Transferencia y carga de comprobante</summary>
                  <OperationForm
                    action={paymentAction}
                    hidden={{ operation: "proof", charge_id: String(c.id) }}
                    submit="Enviar para verificación"
                  >
                    <label>
                      Importe transferido (ARS)
                      <input name="amount" inputMode="decimal" required />
                    </label>
                    <label>
                      Referencia de transferencia
                      <input name="reference" required maxLength={200} />
                    </label>
                    <label>
                      Comprobante PDF, PNG o JPG · máximo 5 MB
                      <input
                        type="file"
                        name="file"
                        accept="application/pdf,image/png,image/jpeg"
                        required
                      />
                    </label>
                  </OperationForm>
                </details>
                {isAdmin && (
                  <details>
                    <summary>
                      Registrar cobro externo verificado · requiere MFA
                    </summary>
                    <OperationForm
                      action={paymentAction}
                      hidden={{
                        operation: "external",
                        charge_id: String(c.id),
                        request_key: randomUUID(),
                      }}
                      submit="Registrar pago verificado"
                    >
                      <label>
                        Importe (ARS)
                        <input name="amount" required />
                      </label>
                      <label>
                        Movimiento previo a imputar
                        <select name="entry_id" defaultValue="">
                          <option value="">
                            Registrar un pago nuevo verificado
                          </option>
                          {entries
                            .filter(
                              (e) =>
                                e.unit_id === c.unit_id &&
                                e.kind === "PAYMENT" &&
                                !external.some((x) => x.entry_id === e.id) &&
                                !allocations.some((x) => x.entry_id === e.id),
                            )
                            .map((e) => (
                              <option key={e.id} value={String(e.id)}>
                                {e.effective_on} ·{" "}
                                {money(BigInt(String(e.amount_cents)))} ·{" "}
                                {e.reason}
                              </option>
                            ))}
                        </select>
                      </label>
                      <label>
                        Referencia única / fundamento
                        <input
                          name="reference"
                          required
                          minLength={3}
                          maxLength={200}
                        />
                      </label>
                    </OperationForm>
                  </details>
                )}
              </>
            )}
          </article>
        ))}
      </section>
      <section className="property-section">
        <h2>Historial de pagos y enlaces</h2>
        {external.map((p) => (
          <p key={p.id}>
            Cobro externo · {money(BigInt(String(p.amount_cents)))} ·{" "}
            {p.reference} ·{" "}
            <Link href={"/dashboard/cobranzas/recibo/" + p.id}>
              Descargar recibo
            </Link>
          </p>
        ))}
        {!intents.length && <p>Todavía no hay pagos online.</p>}
        {intents.map((i) => (
          <article key={i.id}>
            <p>
              {i.provider} · {i.live ? "Real" : "Sandbox / demostración"} ·{" "}
              {money(BigInt(String(i.amount_cents)))} · {i.state}
            </p>
            {i.state === "ready" &&
              new Date(String(i.expires_at)) > new Date() &&
              i.checkout_url && (
                <a
                  className="outline"
                  href={String(i.checkout_url)}
                  rel="noreferrer"
                >
                  Abrir enlace individual
                </a>
              )}
            {i.provider_reference && (
              <OperationForm
                action={paymentAction}
                hidden={{ operation: "sync", id: String(i.id) }}
                submit="Verificar último estado con el proveedor"
              />
            )}
            {payments
              .filter((p) => p.intent_id === i.id)
              .map((p) => (
                <p key={p.id}>
                  {p.status} · Aplicado {money(BigInt(String(p.applied_cents)))}{" "}
                  {BigInt(String(p.applied_cents)) > 0n && (
                    <Link href={"/dashboard/cobranzas/recibo/" + p.id}>
                      Descargar recibo
                    </Link>
                  )}
                </p>
              ))}
          </article>
        ))}
      </section>
      <section className="property-section">
        <h2>Comprobantes</h2>
        {!proofs.length && <p>Sin comprobantes cargados.</p>}
        {proofs.map((p) => (
          <article key={p.id}>
            <p>
              {p.reference} · {money(BigInt(String(p.amount_cents)))} ·{" "}
              {p.state}
            </p>
            <Link href={"/dashboard/cobranzas/comprobante/" + p.id}>
              Ver comprobante privado
            </Link>
            {isAdmin && p.state === "pending" && (
              <OperationForm
                action={paymentAction}
                hidden={{
                  operation: "external",
                  charge_id: String(p.charge_id),
                  proof_id: String(p.id),
                  request_key: String(p.id),
                  amount: decimalMoney(String(p.amount_cents)),
                  reference: String(p.reference),
                }}
                submit="Verificar e imputar · MFA"
              />
            )}
            {isAdmin && p.state === "pending" && (
              <OperationForm
                action={paymentAction}
                hidden={{ operation: "reject_proof", id: String(p.id) }}
                submit="Rechazar comprobante · MFA"
              />
            )}
          </article>
        ))}
      </section>
      {isAdmin && (
        <section className="property-section">
          <h2>Eventos para conciliación</h2>
          {events.filter((e) => String(e.outcome).startsWith("review"))
            .length === 0 && <p>Sin excepciones del proveedor.</p>}
          {events
            .filter((e) => String(e.outcome).startsWith("review"))
            .map((e) => (
              <p key={e.id}>
                {e.created_at} · Pago {e.provider_id} · {e.outcome}. Revisar en
                la cuenta del consorcio antes de resolver.
              </p>
            ))}
        </section>
      )}
      <section className="property-section">
        <h2>Activar pago automático</h2>
        <p>
          Solicitud de autorización de importe fijo. El alta del proveedor, los
          avisos previos y la conciliación recurrente están pendientes de
          habilitación. No se programan débitos. Si la expensa cambia, utilizá
          un enlace individual.
        </p>
        {recurringEnabled ? <OperationForm
          action={paymentAction}
          hidden={{ operation: "mandate" }}
          submit="Registrar solicitud de autorización"
        >
          <label>
            Unidad
            <select name="unit_id" required>
              {units.map((u) => (
                <option key={u.id} value={String(u.id)}>
                  {u.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Importe fijo mensual ARS
            <input name="amount" required />
          </label>
          <label>
            Límite autorizado ARS
            <input name="limit" required />
          </label>
          <label>
            <input type="checkbox" name="consent" required /> Solicito el alta
            por el importe fijo indicado. Entiendo que todavía no se activa y
            puedo cancelar esta solicitud.
          </label>
        </OperationForm> : <p>La solicitud de pago automático requiere el plan Professional o Enterprise. La cancelación de solicitudes previas sigue disponible.</p>}
        {mandates.map((m) => (
          <article key={m.id}>
            <p>
              {money(BigInt(String(m.amount_cents)))} · límite{" "}
              {money(BigInt(String(m.limit_cents)))} ·{" "}
              {m.state === "requested"
                ? "Solicitud pendiente de activación"
                : "Cancelada"}
            </p>
            {m.user_id === scope.userId && m.state !== "cancelled" && (
              <OperationForm
                action={paymentAction}
                hidden={{ operation: "cancel_mandate", id: String(m.id) }}
                submit="Desactivar solicitud"
              />
            )}
          </article>
        ))}
      </section>
      <PaymentDemo />
      <Link href="/dashboard/expensas">
        Ver cuenta corriente y liquidaciones
      </Link>
    </div>
  );
}

export const metadata = { title: "Cobranzas · ConserjerIA" };
