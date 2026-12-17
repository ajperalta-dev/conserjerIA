import Link from "next/link";
import { BankImport } from "@/modules/finance/bank-import-form";
import { randomUUID } from "node:crypto";
import { propertyWorkspace } from "@/modules/properties/repository";
import { OperationForm } from "@/modules/properties/forms";
import { accountingAction } from "@/modules/finance/accounting-actions";
import { money } from "@/modules/finance/engine";
import { requirePlanFeature } from "@/modules/saas/access";
import "@/modules/properties/properties.css";
export default async function Page() {
  await requirePlanFeature("accounting.manage");
  const { read, isAdmin, client, scope } = await propertyWorkspace();
  const bankReader = client as unknown as { from(table: "pilot_bank_movements"): { select(columns: string): { eq(column: string, value: string): { order(column: string, options: {ascending: boolean}): {limit(count:number): Promise<{data:{id:string;effective_on:string;bank_reference:string;amount_cents:string;entry_id:string|null}[]|null;error:unknown}>} } } } };
  const bankResult = await bankReader.from("pilot_bank_movements").select("id,effective_on,bank_reference,amount_cents,entry_id").eq("consortium_id",scope.consortium_id).order("effective_on",{ascending:false}).limit(100);

  const [accounts, entries, lines, periods, unitMoves, apMoves] =
    await Promise.all([
      read("chart_of_accounts"),
      read("journal_entries"),
      read("journal_lines"),
      read("accounting_periods"),
      read("account_entries"),
      read("payable_movements"),
    ]);
  const options = accounts.map((a) => (
    <option key={a.id} value={String(a.id)}>
      {a.code} · {a.name}
    </option>
  ));
  const amount = (v: unknown) => money(BigInt(String(v ?? 0)));
  return (
    <>
      <h1>Contabilidad</h1>
      <Link href="/dashboard/finanzas/rendicion">Rendición de cobranzas y movimientos</Link>
      <Link href="/dashboard/finanzas/inteligencia">Inteligencia financiera</Link>
      <p>
        Libro interno en ARS. Las correcciones se registran por reversión. Los
        asientos no constituyen comprobantes fiscales; integración ARCA
        pendiente.
      </p>
      <Link href="/dashboard/finanzas/exportar">
        Exportar sumas y saldos CSV
      </Link>
      <section className="property-section">
        <h2>Plan de cuentas y mayor</h2>
        {accounts.map((a) => {
          const moves = lines.filter((l) => l.account_id === a.id);
          return (
            <details key={a.id}>
              <summary>
                {a.code} · {a.name} · {a.kind} · Saldo deudor{" "}
                {amount(
                  moves.reduce(
                    (n, l) =>
                      n +
                      BigInt(String(l.debit_cents)) -
                      BigInt(String(l.credit_cents)),
                    0n,
                  ),
                )}
              </summary>
              {moves.map((l) => (
                <p key={l.id}>
                  {entries.find((e) => e.id === l.entry_id)?.effective_on} ·
                  Debe {amount(l.debit_cents)} · Haber {amount(l.credit_cents)}
                </p>
              ))}
            </details>
          );
        })}
        {isAdmin && (
          <OperationForm
            action={accountingAction}
            hidden={{ operation: "account" }}
          >
            <label>
              Código
              <input name="code" required />
            </label>
            <label>
              Nombre
              <input name="name" required />
            </label>
            <label>
              Tipo
              <select name="kind">
                {["ASSET", "LIABILITY", "EQUITY", "INCOME", "EXPENSE"].map(
                  (k) => (
                    <option key={k}>{k}</option>
                  ),
                )}
              </select>
            </label>
          </OperationForm>
        )}
      </section>
      <section className="property-section">
        <h2>Libro diario</h2>
        {entries.map((e) => (
          <article key={e.id}>
            <p>
              {e.effective_on} · {e.memo} · {e.source_key}
            </p>
            {lines
              .filter((l) => l.entry_id === e.id)
              .map((l) => (
                <p key={l.id}>
                  {accounts.find((a) => a.id === l.account_id)?.name} · Debe{" "}
                  {amount(l.debit_cents)} · Haber {amount(l.credit_cents)}
                </p>
              ))}
            {isAdmin && !entries.some((r) => r.reversal_of === e.id) && (
              <OperationForm
                action={accountingAction}
                hidden={{ operation: "reverse", id: String(e.id) }}
                submit="Registrar reversión"
              >
                <label>
                  Fecha
                  <input name="effective_on" type="date" required />
                </label>
                <label>
                  Fundamento
                  <input name="memo" required />
                </label>
              </OperationForm>
            )}
          </article>
        ))}
      </section>
      {isAdmin && (
        <section className="property-section">
          <h2>Apertura, ajustes y transferencias</h2>
          <p>
            Usá cuentas específicas para bancos, caja chica y fondos afectados.
            Registrá una transferencia como débito del destino y crédito del
            origen.
          </p>
          <OperationForm
            action={accountingAction}
            hidden={{ operation: "post", request_key: randomUUID() }}
            submit="Registrar asiento balanceado"
          >
            <label>
              Fecha
              <input name="effective_on" type="date" required />
            </label>
            <label>
              Concepto
              <input name="memo" required />
            </label>
            <label>
              Líneas JSON: account_id, debit_cents, credit_cents
              <textarea name="lines" required defaultValue="[]" />
            </label>
          </OperationForm>
        </section>
      )}
      <section className="property-section">
        <h2>Movimientos pendientes de contabilizar</h2>
        <p>
          Seleccioná las cuentas según la naturaleza: devengamiento, cobranza,
          ajuste, obligación o pago. Cada origen solo se incorpora una vez.
        </p>
        {[
          ["account_entries", unitMoves],
          ["payable_movements", apMoves],
        ].map(([source, rows]) =>
          (rows as typeof unitMoves)
            .filter(
              (m) => !entries.some((e) => e.source_key === source + ":" + m.id),
            )
            .map((m) => (
              <article key={m.id}>
                <p>
                  {String(source)} · {m.kind} · {amount(m.amount_cents)} ·{" "}
                  {m.id}
                </p>
                {isAdmin && (
                  <OperationForm
                    action={accountingAction}
                    hidden={{
                      operation: "source",
                      source: String(source),
                      id: String(m.id),
                    }}
                    submit="Contabilizar origen"
                  >
                    <label>
                      Debe
                      <select name="debit" required>
                        {options}
                      </select>
                    </label>
                    <label>
                      Haber
                      <select name="credit" required>
                        {options}
                      </select>
                    </label>
                    <label>
                      Fundamento
                      <input name="memo" required />
                    </label>
                  </OperationForm>
                )}
              </article>
            )),
        )}
      </section>
      <section className="property-section">
        <h2>Períodos</h2>
        <p>
          Revisá movimientos de origen antes de aprobar. El cierre requiere otra
          administración con MFA; una reapertura exige fundamento y deja
          auditoría.
        </p>
        {periods.map((p) => (
          <article key={p.id}>
            <p>
              {p.month} · {p.state}
            </p>
            {isAdmin &&
              ["approve", "close", "reopen"].map((op) => (
                <OperationForm
                  key={op}
                  action={accountingAction}
                  hidden={{ operation: op, month: String(p.month) }}
                  submit={
                    op === "approve"
                      ? "Aprobar"
                      : op === "close"
                        ? "Cerrar"
                        : "Reabrir"
                  }
                >
                  <label>
                    Fundamento (mínimo 10 caracteres)
                    <input name="reason" minLength={10} required />
                  </label>
                </OperationForm>
              ))}
          </article>
        ))}
      </section>
      <section className="property-section"><h2>Últimos movimientos bancarios</h2>
      {bankResult.error ? <p role="alert">No se pudo consultar el extracto. Verificá que la migración de conciliación esté aplicada.</p> : !bankResult.data?.length ? <p>Todavía no hay movimientos importados.</p> : <div className="property-table"><table><thead><tr><th>Fecha</th><th>Referencia</th><th>ARS</th><th>Estado</th></tr></thead><tbody>{bankResult.data.map(row=><tr key={row.id}><td>{row.effective_on}</td><td>{row.bank_reference}</td><td>{money(String(row.amount_cents))}</td><td>{row.entry_id?"Conciliado":"Pendiente de identificar"}</td></tr>)}</tbody></table></div>}
      <p>Se muestran hasta 100 movimientos recientes. Para asociar un pendiente, reimportá su referencia con el pago correcto.</p></section>
      {isAdmin && <BankImport payments={unitMoves.filter(move=>move.kind==="PAYMENT").map(move=>({id:String(move.id),date:String(move.effective_on),amount:String(move.amount_cents),reference:String(move.reason)}))} />}
    </>
  );
}

export const metadata = { title: "Finanzas · ConserjerIA" };
