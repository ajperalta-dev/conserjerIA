import Link from "next/link";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { propertyWorkspace } from "@/modules/properties/repository";
import type { PropertyRow } from "@/modules/properties/fields";
import { OperationForm } from "@/modules/properties/forms";
import { money, decimalMoney } from "@/modules/finance/engine";
import { currentDate } from "@/modules/properties/fields";
import { payableAction } from "./actions";
import { specs } from "./fields";
import { effectiveState, monthlyCalendar } from "./model";
import "@/modules/properties/properties.css";
import "./payables.css";
const root = "/dashboard/servicios-y-pagos";
type Options = Record<string, PropertyRow[]>;
const text = (r: PropertyRow, key: string) => String(r[key] ?? "");
const cash = (value: unknown) => money(BigInt(String(value ?? 0)));
const name = (rows: PropertyRow[], id: unknown) =>
  String(rows.find((r) => r.id === id)?.name ?? "Sin asignar");
function Form({
  op,
  options = {},
  entry = {},
  hidden = {},
  children,
  submit = "Guardar",
}: {
  op: string;
  options?: Options;
  entry?: PropertyRow;
  hidden?: Record<string, string>;
  children?: React.ReactNode;
  submit?: string;
}) {
  return (
    <OperationForm
      action={payableAction}
      hidden={{
        operation: op,
        ...(entry.id ? { id: String(entry.id) } : {}),
        ...hidden,
      }}
      submit={submit}
    >
      <div className="property-fields">
        {(specs[op] ?? [])
          .filter(
            (f) =>
              !(f.name in hidden) && !(entry.id && f.name === "reference_id"),
          )
          .map((f) => (
            <label key={f.name}>
              {f.label}
              {f.source ? (
                <select
                  name={f.name}
                  required={f.required}
                  defaultValue={String(entry[f.name] ?? f.value ?? "")}
                >
                  <option value="">Seleccionar</option>
                  {(options[f.source] ?? []).map((r) => (
                    <option key={r.id} value={String(r.id)}>
                      {r.name ?? r.title ?? r.invoice_number ?? r.id}
                    </option>
                  ))}
                </select>
              ) : f.choices ? (
                <select
                  name={f.name}
                  defaultValue={String(entry[f.name] ?? f.value ?? "")}
                >
                  {f.choices.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : (
                <input
                  name={f.name}
                  type={f.type ?? "text"}
                  required={f.required}
                  defaultValue={
                    f.type === "file" || f.type === "checkbox"
                      ? undefined
                      : String(
                          entry[f.name] ??
                            f.value ??
                            (f.name === "reminder_days" ? "7" : ""),
                        )
                  }
                  accept={
                    f.type === "file" ? ".pdf,.png,.jpg,.jpeg" : undefined
                  }
                  maxLength={f.type === "text" ? 2000 : undefined}
                />
              )}
            </label>
          ))}
      </div>
      {children}
    </OperationForm>
  );
}
function Documents({ rows }: { rows: PropertyRow[] }) {
  return (
    <ul>
      {rows.map((d) => (
        <li key={d.id}>
          <Link href={"/dashboard/libro/" + d.id}>
            {d.title} · {d.category}
          </Link>
        </li>
      ))}
    </ul>
  );
}
export async function PayablesView({
  route,
  filters,
}: {
  route: string[];
  filters: Record<string, string | undefined>;
}) {
  const ws = await propertyWorkspace(),
    { scope, read, isAdmin } = ws;
  if (!["ADMIN", "ACCOUNTANT", "SUPER_ADMIN"].includes(scope.role))
    return (
      <section className="property-section">
        <h1>Servicios y pagos</h1>
        <p>Tu rol no tiene acceso a las cuentas por pagar.</p>
        <Link href="/dashboard">Volver al portal</Link>
      </section>
    );
  const [
    suppliers,
    categories,
    services,
    contracts,
    bills,
    payments,
    approvals,
    banks,
    requests,
    quotes,
    works,
    reviews,
    events,
    settings,
    exports,
    documents,
    references,
    versions,
    budgets,
  ] = await Promise.all([
    read("suppliers"),
    read("supplier_categories"),
    read("service_accounts"),
    read("supplier_contracts"),
    read("supplier_bills"),
    read("supplier_payments"),
    read("bill_approvals"),
    read("supplier_bank_versions"),
    read("supplier_requests"),
    read("supplier_quotes"),
    read("work_orders"),
    read("supplier_reviews"),
    read("payable_events"),
    read("payable_settings"),
    read("supplier_bill_exports"),
    read("book_documents"),
    read("book_references"),
    read("book_versions"),
    read("budgets"),
  ]);
  const options: Options = {
    suppliers,
    categories,
    services,
    contracts,
    documents,
    references: references.filter((r) => r.kind === "proveedor"),
  };
  const today = currentDate(),
    period = /^\d{4}-(0[1-9]|1[0-2])$/.test(filters.month ?? "")
      ? filters.month!
      : today.slice(0, 7);
  const mode = route[0] ?? "",
    id = route[1];
  if (route.length > 2 || (id && !z.uuid().safeParse(id).success)) notFound();
  const b = id ? bills.find((r) => r.id === id) : undefined,
    s = id ? suppliers.find((r) => r.id === id) : undefined,
    service = id ? services.find((r) => r.id === id) : undefined,
    request = id ? requests.find((r) => r.id === id) : undefined;
  const supplierBills = s ? bills.filter((b) => b.supplier_id === s.id) : [];
  const sum = (rows: PropertyRow[]) =>
    rows.reduce((n, r) => n + BigInt(String(r.amount_cents)), 0n);
  const form = (
    op: string,
    hidden: Record<string, string> = {},
    children?: React.ReactNode,
    submit?: string,
  ) => (
    <Form op={op} options={options} hidden={hidden} submit={submit}>
      {children}
    </Form>
  );
  const eventList = (ids: Set<unknown>) => (
    <section className="property-section">
      <h2>Historial de modificaciones</h2>
      {events
        .filter((e) => ids.has(e.resource_id))
        .sort((a, b) =>
          text(b, "created_at").localeCompare(text(a, "created_at")),
        )
        .map((e) => (
          <p key={e.id}>
            {e.created_at} · {e.action} · {e.actor_id} · {e.details}
          </p>
        ))}
    </section>
  );
  let content: React.ReactNode;
  if (mode === "proveedores") {
    content = (
      <>
        <h2>Proveedores</h2>
        <form method="get" className="property-form">
          <label>
            Buscar razón social o CUIT
            <input name="q" defaultValue={filters.q} />
          </label>
          <button className="outline">Buscar</button>
        </form>
        <div className="property-cards">
          {suppliers
            .filter(
              (s) =>
                !filters.q ||
                (text(s, "name") + " " + text(s, "cuit"))
                  .toLowerCase()
                  .includes(filters.q.toLowerCase()),
            )
            .map((s) => (
              <article className="property-section" key={s.id}>
                <h3>
                  <Link href={root + "/proveedor/" + s.id}>{s.name}</Link>
                </h3>
                <p>
                  {name(categories, s.category_id)} · {s.state}
                </p>
                <p>
                  CUIT {s.cuit || "Pendiente"} · {s.phone}
                </p>
                <p>
                  Facturas pendientes{" "}
                  {cash(
                    sum(
                      bills.filter(
                        (b) =>
                          b.supplier_id === s.id &&
                          !["PAID", "CANCELLED"].includes(text(b, "state")),
                      ),
                    ),
                  )}
                </p>
              </article>
            ))}
        </div>
        {!suppliers.length && <p>No hay proveedores registrados.</p>}
        {isAdmin && (
          <details className="property-section">
            <summary>Alta de proveedor</summary>
            {form("supplier")}
          </details>
        )}
      </>
    );
  } else if (mode === "proveedor") {
    if (!s) notFound();
    const supplierBanks = banks
      .filter((b) => b.supplier_id === id)
      .sort((a, b) =>
        text(b, "created_at").localeCompare(text(a, "created_at")),
      );
    content = (
      <>
        <h2>{s.name}</h2>
        <p>
          {s.state} · CUIT {s.cuit} · {s.contact} · {s.email} · {s.phone} ·{" "}
          {s.address}
        </p>
        <p>
          Saldo de facturas pendientes:{" "}
          {cash(
            sum(
              supplierBills.filter(
                (b) => !["PAID", "CANCELLED"].includes(text(b, "state")),
              ),
            ),
          )}
        </p>
        {isAdmin && (
          <details className="property-section">
            <summary>Editar ficha</summary>
            <Form op="supplier" options={options} entry={s} />
          </details>
        )}
        {isAdmin && (
          <div className="property-actions">
            {["APPROVED", "PENDING", "ARCHIVED"]
              .filter((state) => state !== s.state)
              .map((state) => (
                <Form
                  key={state}
                  op="supplier_state"
                  hidden={{ id: id!, state }}
                  submit={"Cambiar a " + state}
                />
              ))}
          </div>
        )}
        <section className="property-section">
          <h2>Datos bancarios y verificación</h2>
          <p>
            Una propuesta nueva bloquea nuevos pagos hasta que otra persona
            autorizada la verifique por un canal independiente. El historial se
            conserva.
          </p>
          {supplierBanks.map((bank) => (
            <article key={bank.id}>
              <p>
                {bank.holder} · {bank.bank_name} · CBU {bank.cbu} · Alias{" "}
                {bank.alias}
              </p>
              <p>
                {bank.evidence} ·{" "}
                {bank.verified_by
                  ? "Verificado " + bank.verified_at
                  : "Pendiente de verificación"}
              </p>
              {!bank.verified_by && bank.proposed_by !== scope.userId && (
                <Form
                  op="verify_bank"
                  hidden={{ id: String(bank.id) }}
                  submit="Verificar datos bancarios · MFA"
                />
              )}
            </article>
          ))}
          {isAdmin && (
            <details>
              <summary>Proponer datos bancarios</summary>
              {form("bank", { supplier_id: id! })}
            </details>
          )}
        </section>
        <section className="property-section">
          <h2>Contratos, tarifas, pólizas y certificados</h2>
          {contracts
            .filter((c) => c.supplier_id === id)
            .map((c) => (
              <article key={c.id}>
                <p>
                  {c.name} · {cash(c.tariff_cents)} cada {c.period_months} meses
                  · {c.starts_on} / {c.ends_on || "Sin finalización"}
                </p>
                <p>
                  Póliza {c.insurance_expires_on || "Sin vencimiento"} ·
                  Certificado {c.certificate_expires_on || "Sin vencimiento"}
                </p>
                <p>{c.details}</p>
                {c.document_id && (
                  <Link href={"/dashboard/libro/" + c.document_id}>
                    Ver contrato
                  </Link>
                )}
              </article>
            ))}
          {isAdmin && (
            <details>
              <summary>Agregar contrato o nueva tarifa</summary>
              {form("contract", { supplier_id: id! })}
            </details>
          )}
        </section>
        <section className="property-section">
          <h2>Documentación del proveedor</h2>
          <Documents
            rows={documents.filter((d) => d.reference_id === s.reference_id)}
          />
          <Link href="/dashboard/libro">
            Agregar pólizas y certificados en el Libro Digital
          </Link>
        </section>
        <section className="property-section">
          <h2>Facturas</h2>
          {supplierBills.map((b) => (
            <p key={b.id}>
              <Link href={root + "/factura/" + b.id}>
                {b.invoice_number} · {cash(b.amount_cents)} ·{" "}
                {effectiveState(text(b, "state"), text(b, "due_on"), today)}
              </Link>
            </p>
          ))}
        </section>
        <section className="property-section">
          <h2>Trabajos y evaluaciones</h2>
          {works
            .filter((w) => w.supplier_id === id)
            .map((w) => (
              <p key={w.id}>
                {w.title} · {w.state} · {w.completion_notes}{" "}
                {reviews
                  .filter((r) => r.work_order_id === w.id)
                  .map((r) => (
                    <span key={r.id}>
                      {" "}
                      · {r.score}/5: {r.comments}
                    </span>
                  ))}
              </p>
            ))}
        </section>
        {eventList(new Set([id, ...supplierBanks.map((b) => b.id)]))}
      </>
    );
  } else if (mode === "servicios") {
    content = (
      <>
        <h2>Servicios</h2>
        <div className="property-cards">
          {services
            .filter((s) => !s.archived_at)
            .map((s) => (
              <article className="property-section" key={s.id}>
                <h3>
                  <Link href={root + "/servicio/" + s.id}>{s.name}</Link>
                </h3>
                <p>
                  {name(suppliers, s.supplier_id)} · Próximo vencimiento{" "}
                  {s.next_due_on || "Pendiente"}
                </p>
                <p>
                  {s.payment_mode} · Cada {s.period_months} meses
                </p>
              </article>
            ))}
        </div>
        {isAdmin && (
          <details className="property-section">
            <summary>Alta de servicio</summary>
            {form("service")}
          </details>
        )}
      </>
    );
  } else if (mode === "servicio") {
    if (!service) notFound();
    const hist = bills
      .filter((b) => b.service_id === id)
      .sort((a, b) => text(b, "issued_on").localeCompare(text(a, "issued_on")));
    content = (
      <>
        <h2>{service.name}</h2>
        <p>
          {name(suppliers, service.supplier_id)} · Cliente{" "}
          {service.customer_number} · Suministro {service.supply_number} ·
          Código electrónico {service.electronic_code}
        </p>
        <p>
          Cada {service.period_months} meses · Próximo vencimiento{" "}
          {service.next_due_on || "Pendiente"} · Último importe registrado{" "}
          {hist[0] ? cash(hist[0].amount_cents) : "Sin facturas"}
        </p>
        <p>
          Modalidad preferida {service.payment_mode}. Recordatorio{" "}
          {service.reminder_days} días antes. Los avisos se muestran en el
          centro; no se envían mensajes externos.
        </p>
        {service.portal_url && (
          <a
            className="outline"
            href={String(service.portal_url)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Abrir portal oficial registrado
          </a>
        )}
        {service.contract_id && (
          <p>Contrato {name(contracts, service.contract_id)}</p>
        )}
        {service.document_id && (
          <Link href={"/dashboard/libro/" + service.document_id}>
            Documento del servicio
          </Link>
        )}
        <section className="property-section">
          <h2>Historial de facturas</h2>
          {hist.map((b) => (
            <p key={b.id}>
              <Link href={root + "/factura/" + b.id}>
                {b.invoice_number} · {cash(b.amount_cents)} · {b.state}
              </Link>
            </p>
          ))}
        </section>
        {isAdmin && !service.archived_at && (
          <>
            <details className="property-section">
              <summary>Editar servicio</summary>
              <Form op="service" entry={service} options={options} />
            </details>
            <Form
              op="archive_service"
              hidden={{ id: id! }}
              submit="Archivar servicio"
            />
            <details className="property-section">
              <summary>Cargar factura del servicio</summary>
              {form("bill", {
                supplier_id: String(service.supplier_id),
                service_id: id!,
                category_id: String(service.category_id),
              })}
            </details>
          </>
        )}
        {eventList(new Set([id]))}
      </>
    );
  } else if (mode === "facturas") {
    const filtered = bills.filter(
      (b) =>
        (!filters.state ||
          effectiveState(text(b, "state"), text(b, "due_on"), today) ===
            filters.state) &&
        (!filters.supplier || b.supplier_id === filters.supplier),
    );
    content = (
      <>
        <h2>Facturas y obligaciones</h2>
        <form method="get" className="property-form">
          <div className="property-fields">
            <label>
              Estado
              <select name="state" defaultValue={filters.state ?? ""}>
                <option value="">Todos</option>
                {[
                  "PENDING",
                  "APPROVED",
                  "SCHEDULED",
                  "PROCESSING",
                  "PAID",
                  "OVERDUE",
                  "FAILED",
                  "CANCELLED",
                ].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Proveedor
              <select name="supplier" defaultValue={filters.supplier ?? ""}>
                <option value="">Todos</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={String(s.id)}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button className="outline">Filtrar</button>
        </form>
        <div className="property-table">
          <table>
            <thead>
              <tr>
                <th>Factura</th>
                <th>Proveedor</th>
                <th>Vencimiento</th>
                <th>Importe</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => (
                <tr key={b.id}>
                  <td>
                    <Link href={root + "/factura/" + b.id}>
                      {b.invoice_number}
                    </Link>
                  </td>
                  <td>{name(suppliers, b.supplier_id)}</td>
                  <td>{b.due_on}</td>
                  <td>{cash(b.amount_cents)}</td>
                  <td>
                    {effectiveState(text(b, "state"), text(b, "due_on"), today)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!filtered.length && <p>Sin facturas para estos filtros.</p>}
        {isAdmin && (
          <details className="property-section">
            <summary>Cargar factura</summary>
            {form("bill")}
          </details>
        )}
      </>
    );
  } else if (mode === "factura") {
    if (!b) notFound();
    const p = payments.find((p) => p.bill_id === id),
      count = approvals.filter((a) => a.bill_id === id).length,
      required =
        BigInt(String(b.amount_cents)) >
        BigInt(String(settings[0]?.threshold_cents ?? 10000000))
          ? 2
          : 1;
    content = (
      <>
        <h2>Factura {b.invoice_number}</h2>
        <p>
          {name(suppliers, b.supplier_id)} · {b.concept}
        </p>
        <p>
          Emisión {b.issued_on} · Vence {b.due_on} · Período {b.period} ·{" "}
          {effectiveState(text(b, "state"), text(b, "due_on"), today)}
        </p>
        <p>
          Neto {cash(b.net_cents)} · Impuestos {cash(b.tax_cents)} · Total{" "}
          {cash(b.amount_cents)}
        </p>
        <p>
          Aprobaciones {count}/{required} ·{" "}
          {b.recurring
            ? "Gasto recurrente: requiere confirmar cada nueva factura."
            : "Gasto individual del período."}
        </p>
        {b.document_id && (
          <Link href={"/dashboard/libro/" + b.document_id}>
            Ver factura privada
          </Link>
        )}
        {["PENDING", "APPROVED"].includes(text(b, "state")) &&
          !approvals.some(
            (a) => a.bill_id === id && a.user_id === scope.userId,
          ) && (
            <Form
              op="approve_bill"
              hidden={{ bill_id: id! }}
              submit="Aprobar factura · MFA"
            />
          )}
        {isAdmin &&
          ["PENDING", "APPROVED", "FAILED"].includes(text(b, "state")) && (
            <Form
              op="cancel_bill"
              hidden={{ bill_id: id! }}
              submit="Cancelar obligación sin pago ni imputación"
            />
          )}
        <section className="property-section">
          <h2>Modalidades de pago</h2>
          <p>
            Pago directo autorizado: pendiente de conector certificado. Pago
            programado compatible: pendiente de conector certificado. No se
            utiliza la API de cobranzas de Mercado Pago para pagar estos
            servicios.
          </p>
          <button disabled className="outline">
            Pago directo · pendiente
          </button>{" "}
          <button disabled className="outline">
            Pago programado · pendiente
          </button>
          <h3>Pago externo por canal oficial</h3>
          <p>
            Pagá en el portal oficial o tu banco. Iniciar el registro y abrir el
            portal no confirma el pago. No compartas claves bancarias con
            ConserjerIA.
          </p>
          {services.find((s) => s.id === b.service_id)?.portal_url && (
            <a
              target="_blank"
              rel="noopener noreferrer"
              href={String(
                services.find((s) => s.id === b.service_id)!.portal_url,
              )}
              className="outline"
            >
              Abrir canal oficial registrado
            </a>
          )}
          {isAdmin && b.state === "APPROVED" && !p && (
            <Form
              op="external_payment"
              hidden={{ bill_id: id!, request_key: randomUUID() }}
              submit="Iniciar registro de pago externo"
            />
          )}
          {p && (
            <p>
              Operación {p.id} · {p.mode} · {p.state} · Intentos {p.attempts}/3
              · {p.failure_reason}
            </p>
          )}
          {isAdmin && p?.state === "PROCESSING" && (
            <>
              <Form
                op="confirm_external"
                hidden={{ bill_id: id!, supplier_id: String(b.supplier_id) }}
                submit="Aprobar comprobante y registrar pago"
              >
                <label>
                  Importe pagado ARS
                  <input
                    name="amount"
                    defaultValue={decimalMoney(String(b.amount_cents))}
                    required
                  />
                </label>
                <label>
                  Referencia bancaria única
                  <input
                    name="reference"
                    required
                    minLength={3}
                    maxLength={160}
                  />
                </label>
                <label>
                  Comprobante PDF o imagen
                  <input
                    name="file"
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                  />
                </label>
                <label>
                  O versión de comprobante ya cargada
                  <select name="proof_version_id" defaultValue="">
                    <option value="">Seleccionar</option>
                    {versions
                      .filter((v) =>
                        documents.some(
                          (d) =>
                            d.id === v.document_id &&
                            d.category === "comprobantes" &&
                            d.reference_id ===
                              suppliers.find((s) => s.id === b.supplier_id)
                                ?.reference_id,
                        ),
                      )
                      .map((v) => (
                        <option key={v.id} value={String(v.id)}>
                          {v.file_name} · {v.created_at}
                        </option>
                      ))}
                  </select>
                </label>
                <p>
                  Confirmo que verifiqué el importe y el comprobante en el canal
                  de pago. Esta confirmación quedará auditada.
                </p>
                <label>
                  <input type="checkbox" name="attestation" required />{" "}
                  Verifiqué el pago externo.
                </label>
              </Form>
              <Form
                op="reject_payment"
                hidden={{ bill_id: id! }}
                submit="Registrar fallo del pago externo"
              >
                <label>
                  Motivo
                  <input name="reason" required minLength={3} />
                </label>
              </Form>
            </>
          )}
          {isAdmin && p?.state === "FAILED" && (
            <Form
              op="retry_payment"
              hidden={{ bill_id: id! }}
              submit="Reabrir verificación / reintento externo · máximo 3"
            />
          )}
          {p?.proof_version_id && (
            <Link href={"/dashboard/libro/archivo/" + p.proof_version_id}>
              Descargar comprobante aprobado
            </Link>
          )}
        </section>
        <section className="property-section">
          <h2>Incorporar a expensas</h2>
          <p>
            La factura representa el gasto. El pago cancela la obligación y no
            vuelve a cargarlo. La incorporación conserva período y regla y solo
            puede realizarse una vez.
          </p>
          {exports.some((e) => e.bill_id === id) ? (
            <p>
              Gasto ya incorporado. El vínculo se conserva para impedir su
              duplicación.
            </p>
          ) : (
            isAdmin &&
            ["APPROVED", "PROCESSING", "PAID", "FAILED"].includes(
              text(b, "state"),
            ) && (
              <Form
                op="export_bill"
                hidden={{ bill_id: id! }}
                submit="Incorporar gasto aprobado"
              >
                <label>
                  Destino
                  <select name="budget_id">
                    <option value="">
                      Gastos del período (para liquidación)
                    </option>
                    {budgets
                      .filter((b) => b.basis === "MONTHLY")
                      .map((b) => (
                        <option key={b.id} value={String(b.id)}>
                          {b.name}
                        </option>
                      ))}
                  </select>
                </label>
                <label>
                  Regla JSON (COEFFICIENT, AREA, EQUAL, CUSTOM o CONSUMPTION)
                  <textarea
                    name="rule"
                    required
                    defaultValue={JSON.stringify({
                      method: "COEFFICIENT",
                      weights: {},
                      excluded: [],
                      reason: "",
                    })}
                  />
                </label>
                <label>
                  Fundamento de responsabilidad
                  <input name="responsibility" required maxLength={2000} />
                </label>
                <label>
                  Clasificación
                  <select name="ordinary">
                    <option value="true">Ordinario</option>
                    <option value="false">Extraordinario</option>
                  </select>
                </label>
              </Form>
            )
          )}
        </section>
        {eventList(new Set([id, p?.id]))}
      </>
    );
  } else if (mode === "cotizaciones") {
    content = (
      <>
        <h2>Solicitudes y comparación de presupuestos</h2>
        <p>
          Crear una solicitud genera un expediente interno. Compartí su alcance
          con los proveedores mediante tus canales autorizados; no se envían
          mensajes automáticamente.
        </p>
        {requests.map((r) => (
          <p key={r.id}>
            <Link href={root + "/cotizacion/" + r.id}>
              {r.title} · vence {r.due_on} ·{" "}
              {quotes.filter((q) => q.request_id === r.id).length} cotizaciones
            </Link>
          </p>
        ))}
        {isAdmin && form("request")}
      </>
    );
  } else if (mode === "cotizacion") {
    if (!request) notFound();
    const comparison = quotes
      .filter((q) => q.request_id === id)
      .sort((a, b) =>
        Number(BigInt(String(a.amount_cents)) - BigInt(String(b.amount_cents))),
      );
    content = (
      <>
        <h2>{request.title}</h2>
        <p>{request.details}</p>
        <p>
          Fecha límite {request.due_on}. Importes totales en ARS; revisá
          alcance, impuestos y vigencia.
        </p>
        <div className="property-table">
          <table>
            <thead>
              <tr>
                <th>Proveedor</th>
                <th>Total</th>
                <th>Vigencia</th>
                <th>Condiciones</th>
                <th>Documento</th>
                <th>Orden</th>
              </tr>
            </thead>
            <tbody>
              {comparison.map((q) => (
                <tr key={q.id}>
                  <td>{name(suppliers, q.supplier_id)}</td>
                  <td>{cash(q.amount_cents)}</td>
                  <td>{q.valid_until}</td>
                  <td>{q.notes}</td>
                  <td>
                    {q.document_id && (
                      <Link href={"/dashboard/libro/" + q.document_id}>
                        Ver cotización
                      </Link>
                    )}
                  </td>
                  <td>
                    {isAdmin && (
                      <Form
                        op="work"
                        hidden={{
                          supplier_id: String(q.supplier_id),
                          quote_id: String(q.id),
                          title: String(request.title),
                          details: String(request.details),
                        }}
                        submit="Crear orden de trabajo"
                      >
                        <label>
                          Fecha comprometida
                          <input type="date" name="due_on" required />
                        </label>
                      </Form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {isAdmin && (
          <details className="property-section">
            <summary>Registrar cotización recibida</summary>
            {form("quote", { request_id: id! })}
          </details>
        )}
      </>
    );
  } else if (mode === "trabajos") {
    content = (
      <>
        <h2>Órdenes de trabajo</h2>
        {works.map((w) => (
          <article className="property-section" key={w.id}>
            <h3>{w.title}</h3>
            <p>
              {name(suppliers, w.supplier_id)} · {w.due_on} · {w.state} ·{" "}
              {w.details}
            </p>
            <p>{w.completion_notes}</p>
            {isAdmin && w.state === "OPEN" && (
              <Form
                op="work_state"
                hidden={{ id: String(w.id), state: "APPROVED" }}
                submit="Aprobar orden"
              />
            )}
            {isAdmin && w.state === "APPROVED" && (
              <Form
                op="work_state"
                hidden={{ id: String(w.id), state: "COMPLETED" }}
                submit="Registrar trabajo finalizado"
              >
                <label>
                  Informe de cierre
                  <input name="completion_notes" required minLength={3} />
                </label>
              </Form>
            )}
            {isAdmin && ["OPEN", "APPROVED"].includes(text(w, "state")) && (
              <Form
                op="work_state"
                hidden={{ id: String(w.id), state: "CANCELLED" }}
                submit="Cancelar orden"
              />
            )}
            {reviews
              .filter((r) => r.work_order_id === w.id)
              .map((r) => (
                <p key={r.id}>
                  {r.score}/5 · {r.comments}
                </p>
              ))}
            {isAdmin &&
              w.state === "COMPLETED" &&
              !reviews.some((r) => r.work_order_id === w.id) &&
              form("review", {
                work_order_id: String(w.id),
                supplier_id: String(w.supplier_id),
              })}
          </article>
        ))}
        {isAdmin && (
          <details className="property-section">
            <summary>Crear orden sin cotización</summary>
            {form("work")}
          </details>
        )}
      </>
    );
  } else if (mode === "configuracion") {
    content = (
      <>
        <h2>Categorías y controles</h2>
        <p>
          Límite para doble aprobación:{" "}
          {cash(settings[0]?.threshold_cents ?? 10000000)}. Se requieren dos
          personas distintas por encima de ese importe. Todo cambio del límite
          requiere verificación independiente.
        </p>
        {isAdmin && (
          <>
            <Form op="threshold" submit="Proponer nuevo límite">
              <label>
                Límite ARS
                <input name="threshold" required />
              </label>
            </Form>
            {form(
              "category",
              {},
              <label>
                Nueva categoría
                <input name="name" required maxLength={100} />
              </label>,
              "Crear categoría",
            )}
          </>
        )}
        {settings[0]?.proposed_threshold_cents && (
          <>
            <p>Límite propuesto {cash(settings[0].proposed_threshold_cents)}</p>
            {settings[0].proposed_by !== scope.userId && (
              <Form
                op="verify_threshold"
                submit="Verificar nuevo límite · MFA"
              />
            )}
          </>
        )}
        <ul>
          {categories.map((c) => (
            <li key={c.id}>{c.name}</li>
          ))}
        </ul>
        {isAdmin && (
          <Form op="setup" submit="Preparar / completar categorías estándar" />
        )}
      </>
    );
  } else if (mode === "") {
    const active = bills.filter(
        (b) => !["PAID", "CANCELLED"].includes(text(b, "state")),
      ),
      days = monthlyCalendar(period),
      alerts = banks.filter((b) => !b.verified_by);
    content = (
      <>
        <h2>Centro de vencimientos</h2>
        <div className="property-cards">
          {[
            ["Facturas pendientes", cash(sum(active))],
            [
              "Facturas vencidas",
              String(active.filter((b) => text(b, "due_on") < today).length),
            ],
            [
              "Pagos realizados",
              cash(sum(payments.filter((p) => p.state === "PAID"))),
            ],
            ["Revisión bancaria", String(alerts.length)],
          ].map(([title, value]) => (
            <section key={title} className="property-section">
              <h3>{title}</h3>
              <p>{value}</p>
            </section>
          ))}
        </div>
        <form method="get" className="property-form">
          <label>
            Mes
            <input name="month" type="month" defaultValue={period} />
          </label>
          <button className="outline">Ver calendario</button>
        </form>
        <div
          className="ap-calendar"
          role="list"
          aria-label={"Calendario " + period}
        >
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((day) => (
            <strong key={day}>{day}</strong>
          ))}
          {days.map((date, i) => (
            <div key={date || i} role="listitem">
              {date && (
                <>
                  <time dateTime={date}>{Number(date.slice(-2))}</time>
                  {bills
                    .filter((b) => b.due_on === date && b.state !== "CANCELLED")
                    .map((b) => (
                      <Link key={b.id} href={root + "/factura/" + b.id}>
                        {b.invoice_number} · {cash(b.amount_cents)} · {b.state}
                      </Link>
                    ))}
                  {services
                    .filter((s) => !s.archived_at && s.next_due_on === date)
                    .map((s) => (
                      <Link key={s.id} href={root + "/servicio/" + s.id}>
                        {s.name}
                      </Link>
                    ))}
                </>
              )}
            </div>
          ))}
        </div>
        <section className="property-section">
          <h2>Alertas y recordatorios</h2>
          {alerts.map((a) => (
            <p key={a.id} role="status">
              <Link href={root + "/proveedor/" + a.supplier_id}>
                Cambio bancario pendiente: {name(suppliers, a.supplier_id)}
              </Link>
            </p>
          ))}
          {active
            .filter((b) => text(b, "due_on") <= today)
            .map((b) => (
              <p key={b.id}>
                <Link href={root + "/factura/" + b.id}>
                  Vencimiento {b.due_on}: {b.invoice_number} ·{" "}
                  {cash(b.amount_cents)}
                </Link>
              </p>
            ))}
          {services
            .filter(
              (s) =>
                !s.archived_at &&
                s.next_due_on &&
                Math.ceil(
                  (Date.parse(String(s.next_due_on)) - Date.parse(today)) /
                    86400000,
                ) <= Number(s.reminder_days),
            )
            .map((s) => (
              <p key={s.id}>
                <Link href={root + "/servicio/" + s.id}>
                  Próximo servicio: {s.name} · {s.next_due_on}
                </Link>
              </p>
            ))}
          {contracts
            .filter((c) =>
              [
                c.insurance_expires_on,
                c.certificate_expires_on,
                c.ends_on,
              ].some((d) => d && String(d) <= today),
            )
            .map((c) => (
              <p key={c.id}>
                Revisar contrato / póliza / certificado: {c.name}
              </p>
            ))}
          {!bills.length && !services.length && !alerts.length && (
            <p>Sin vencimientos registrados.</p>
          )}
        </section>
        <section className="property-section">
          <h2>Servicios programados</h2>
          <p>
            Sin pagos automáticos programados. Los conectores de pago directo y
            programado requieren autorización y certificación.
          </p>
        </section>
        <section className="property-section">
          <h2>Pagos realizados</h2>
          {payments
            .filter((p) => p.state === "PAID")
            .map((p) => (
              <p key={p.id}>
                <Link href={root + "/factura/" + p.bill_id}>
                  {p.paid_at} · {cash(p.amount_cents)} · {p.reference}
                </Link>
              </p>
            ))}
        </section>
        {eventList(new Set(events.map((e) => e.resource_id)))}
      </>
    );
  } else notFound();
  return (
    <div className="payables">
      <header>
        <p className="eyebrow">{scope.consortiumName} · Economía</p>
        <h1>Proveedores, servicios y cuentas por pagar</h1>
        <p>
          Las operaciones sensibles requieren MFA. Los pagos reales por API
          permanecen deshabilitados.
        </p>
      </header>
      <nav className="property-actions" aria-label="Cuentas por pagar">
        {[
          ["", "Vencimientos"],
          ["proveedores", "Proveedores"],
          ["servicios", "Servicios"],
          ["facturas", "Facturas"],
          ["cotizaciones", "Cotizaciones"],
          ["trabajos", "Trabajos"],
          ["configuracion", "Configuración"],
        ].map(([path, label]) => (
          <Link
            key={path}
            className="outline"
            href={root + (path ? "/" + path : "")}
          >
            {label}
          </Link>
        ))}
      </nav>
      {!categories.length && isAdmin && (
        <section className="property-section">
          <h2>Preparar módulo</h2>
          <Form op="setup" submit="Crear las 15 categorías estándar" />
        </section>
      )}
      {content}
    </div>
  );
}
