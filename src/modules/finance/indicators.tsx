import Link from "next/link";
import { propertyWorkspace } from "@/modules/properties/repository";
import { money } from "./engine";
export async function FinancialKpis({ period }: { period: string }) {
  const { read, client, scope } = await propertyWorkspace();
  const [year, month] = period.split("-").map(Number);
  const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const [entries, charges, settlements, allocations] = await Promise.all([
    read("account_entries"),
    read("unit_charges"),
    client
      .from("settlements")
      .select("id")
      .eq("consortium_id", scope.consortium_id)
      .eq("period", period + "-01")
      .in("state", ["PUBLISHED", "CLOSED"]),
    read("payment_allocations"),
  ]);
  if (settlements.error)
    throw Error("No se pudieron consultar indicadores de expensas.");
  const ids = new Set(settlements.data.map((s) => s.id));
  const issued = charges
    .filter((row) => ids.has(String(row.settlement_id)))
    .reduce((s, row) => s + BigInt(String(row.amount_cents)), 0n);
  const relevant = entries.filter((row) => String(row.effective_on) < next);
  const gross = relevant
    .filter(
      (row) =>
        row.kind === "PAYMENT" && String(row.effective_on) >= period + "-01",
    )
    .reduce((s, row) => s + BigInt(String(row.amount_cents)), 0n);
  const monthEntryIds = new Set(
    relevant
      .filter((row) => String(row.effective_on) >= period + "-01")
      .map((row) => row.id),
  );
  const paid =
    gross +
    allocations
      .filter(
        (a) =>
          BigInt(String(a.amount_cents)) < 0n && monthEntryIds.has(a.entry_id),
      )
      .reduce((sum, a) => sum + BigInt(String(a.amount_cents)), 0n);
  const unitIds = new Set(relevant.map((row) => String(row.unit_id)));
  let debt = 0n,
    overdue = 0n,
    overdueBase = 0n;
  for (const id of unitIds) {
    const moves = relevant.filter((row) => row.unit_id === id);
    const credit = moves
      .filter((row) => row.kind !== "DEBIT")
      .reduce((s, row) => s + BigInt(String(row.amount_cents)), 0n);
    const debits = moves
      .filter((row) => row.kind === "DEBIT")
      .reduce((s, row) => s + BigInt(String(row.amount_cents)), 0n);
    const late = moves
      .filter(
        (row) =>
          row.kind === "DEBIT" && row.due_on && String(row.due_on) < next,
      )
      .reduce((s, row) => s + BigInt(String(row.amount_cents)), 0n);
    debt += debits > credit ? debits - credit : 0n;
    overdue += late > credit ? late - credit : 0n;
    overdueBase += late;
  }
  const kpis = [
    ["Expensas emitidas", money(issued), "Publicadas en " + period],
    [
      "Expensas cobradas",
      money(paid),
      "Pagos registrados netos de reversiones en " + period,
    ],
    [
      "Expensas pendientes",
      money(debt),
      "Deuda acumulada al cierre del período",
    ],
    [
      "Morosidad",
      overdueBase
        ? String((overdue * 10000n) / overdueBase / 100n) + " %"
        : "—",
      "Capital vencido menos créditos y pagos al cierre",
    ],
  ];
  return (
    <>
      {kpis.map(([title, value, caption]) => (
        <article className="property-section dashboard-kpi" key={title}>
          <h2>{title}</h2>
          <strong>{value}</strong>
          <p className="muted">{caption}</p>
        </article>
      ))}
    </>
  );
}

export async function ResidentFinance() {
  const { read } = await propertyWorkspace();
  const [entries, charges, notices] = await Promise.all([
    read("account_entries"),
    read("unit_charges"),
    read("finance_notices"),
  ]);
  const balance = entries.reduce(
    (sum, row) =>
      sum +
      (row.kind === "DEBIT"
        ? BigInt(String(row.amount_cents))
        : -BigInt(String(row.amount_cents))),
    0n,
  );
  const next = charges
    .filter(
      (row) => String(row.due_on) >= new Date().toISOString().slice(0, 10),
    )
    .sort((a, b) => String(a.due_on).localeCompare(String(b.due_on)))[0];
  return (
    <section className="property-section">
      <h2>Mis expensas</h2>
      <p>
        Saldo de mis unidades {money(balance)} {balance < 0n ? "a favor" : ""}
      </p>
      <p>
        Próximo vencimiento publicado{" "}
        {next ? String(next.due_on) : "Sin vencimientos publicados"}
      </p>
      <Link className="outline" href="/dashboard/expensas">
        Liquidaciones, pagos y cuenta corriente
      </Link>
      <Link href="/dashboard/cobranzas" className="outline">
        Pagar ahora
      </Link>
      <p className="muted">
        Consultá los medios habilitados por tu consorcio. Los comprobantes se
        verifican antes de imputarse.
      </p>
      {notices
        .sort((a, b) =>
          String(b.created_at).localeCompare(String(a.created_at)),
        )
        .slice(0, 10)
        .map((row) => (
          <p key={row.id} role="status">
            {row.message}
          </p>
        ))}
    </section>
  );
}
