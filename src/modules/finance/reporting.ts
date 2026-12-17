import { z } from "zod";
import { decimalMoney } from "./engine";

const monthSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const filterSchema = z
  .object({ from: monthSchema, to: monthSchema })
  .refine(({ from, to }) => from <= to, "El período inicial debe ser anterior al final.")
  .refine(({ from, to }) => {
    const start = Number(from.slice(0, 4)) * 12 + Number(from.slice(5, 7));
    const end = Number(to.slice(0, 4)) * 12 + Number(to.slice(5, 7));
    return end - start < 60;
  }, "El rango máximo es de 60 meses.");

export type ReportFilters = z.infer<typeof filterSchema>;

function currentMendozaMonth(now: Date) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Argentina/Mendoza",
    year: "numeric",
    month: "2-digit",
  }).format(now);
}

export function parseReportFilters(
  params: Record<string, string | string[] | undefined>,
  now = new Date(),
) {
  const current = currentMendozaMonth(now);
  const from = params.from ?? current;
  const to = params.to ?? current;
  if (typeof from !== "string" || typeof to !== "string")
    return { success: false as const, error: "Los filtros deben tener un único valor." };
  const result = filterSchema.safeParse({ from, to });
  return result.success
    ? { success: true as const, data: result.data }
    : { success: false as const, error: result.error.issues[0]?.message ?? "Período inválido." };
}

export function reportDateBounds(filters: ReportFilters) {
  const [year, month] = filters.to.split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return { from: `${filters.from}-01`, to: `${filters.to}-${String(lastDay).padStart(2, "0")}` };
}

export type ReportAccount = { id: string; code: string; name: string; kind: string };
export type ReportEntry = { id: string; effective_on: string };
export type ReportLine = {
  entry_id: string;
  account_id: string;
  debit_cents: string | number;
  credit_cents: string | number;
};

export function canReadLedgerReports(role: string) {
  return role === "ADMIN" || role === "ACCOUNTANT";
}

export function buildLedgerReport(
  accounts: ReportAccount[],
  entries: ReportEntry[],
  lines: ReportLine[],
  filters: ReportFilters,
) {
  const datedEntries = new Map(
    entries
      .filter((entry) => entry.effective_on >= `${filters.from}-01` && entry.effective_on <= reportDateBounds(filters).to)
      .map((entry) => [entry.id, entry.effective_on]),
  );
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const rows = new Map(
    accounts.map((account) => [account.id, { account, debit: 0n, credit: 0n }]),
  );
  const monthly = new Map<string, { income: bigint; expenses: bigint }>();

  for (const line of lines) {
    const effectiveOn = datedEntries.get(line.entry_id);
    const row = rows.get(line.account_id);
    if (!effectiveOn || !row) continue;
    const debit = BigInt(String(line.debit_cents));
    const credit = BigInt(String(line.credit_cents));
    row.debit += debit;
    row.credit += credit;

    const account = accountById.get(line.account_id);
    if (!account || (account.kind !== "INCOME" && account.kind !== "EXPENSE")) continue;
    const month = effectiveOn.slice(0, 7);
    const totals = monthly.get(month) ?? { income: 0n, expenses: 0n };
    if (account.kind === "INCOME") totals.income += credit - debit;
    else totals.expenses += debit - credit;
    monthly.set(month, totals);
  }

  const ledger = [...rows.values()].map(({ account, debit, credit }) => ({
    ...account,
    debit,
    credit,
    balance:
      account.kind === "ASSET" || account.kind === "EXPENSE"
        ? debit - credit
        : credit - debit,
  }));
  const totals = ledger.reduce(
    (sum, row) => ({ debit: sum.debit + row.debit, credit: sum.credit + row.credit }),
    { debit: 0n, credit: 0n },
  );
  const income = ledger
    .filter((row) => row.kind === "INCOME")
    .reduce((sum, row) => sum + row.credit - row.debit, 0n);
  const expenses = ledger
    .filter((row) => row.kind === "EXPENSE")
    .reduce((sum, row) => sum + row.debit - row.credit, 0n);

  return {
    ledger,
    totals,
    income,
    expenses,
    result: income - expenses,
    monthly: [...monthly].sort(([a], [b]) => a.localeCompare(b)).map(([month, values]) => ({ month, ...values })),
  };
}

export function ledgerExportRows(report: ReturnType<typeof buildLedgerReport>) {
  return [
    ["Código", "Cuenta", "Tipo", "Debe ARS", "Haber ARS", "Saldo normal ARS"],
    ...report.ledger.map((row) => [
      row.code,
      row.name,
      row.kind,
      decimalMoney(row.debit.toString()),
      decimalMoney(row.credit.toString()),
      decimalMoney(row.balance.toString()),
    ]),
    ["", "Totales del período", "", decimalMoney(report.totals.debit.toString()), decimalMoney(report.totals.credit.toString()), ""],
    ["", "Ingresos netos", "", decimalMoney(report.income.toString())],
    ["", "Egresos netos", "", decimalMoney(report.expenses.toString())],
    ["", "Resultado neto", "", decimalMoney(report.result.toString())],
    ["", "Evolución mensual", "Ingresos ARS", "Egresos ARS"],
    ...report.monthly.map((row) => [row.month, "", decimalMoney(row.income.toString()), decimalMoney(row.expenses.toString())]),
  ];
}

export function spreadsheetSafeRows(rows: string[][]) {
  return rows.map((row) => row.map((value) => /^[=+@-]/.test(value) ? `'${value}` : value));
}

export function safeReportCsv(rows: string[][]) {
  const quote = (value: string) => `"${value.replace(/"/g, '""')}"`;
  return "\ufeff" + spreadsheetSafeRows(rows).map((row) => row.map(quote).join(";")).join("\r\n");
}
