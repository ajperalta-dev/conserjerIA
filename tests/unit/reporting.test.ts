import { describe, expect, it } from "vitest";
import {
  buildLedgerReport,
  canReadLedgerReports,
  ledgerExportRows,
  parseReportFilters,
  safeReportCsv,
  spreadsheetSafeRows,
} from "../../src/modules/finance/reporting";

const accounts = [
  { id: "cash", code: "1", name: "Banco", kind: "ASSET" },
  { id: "income", code: "4", name: "Expensas cobradas", kind: "INCOME" },
  { id: "cleaning", code: "5", name: "Limpieza", kind: "EXPENSE" },
];

describe("Reportes contables", () => {
  it("valida el período y rechaza rangos extensos o invertidos", () => {
    expect(parseReportFilters({}, new Date("2027-01-01T03:00:00Z"))).toEqual({
      success: true,
      data: { from: "2027-01", to: "2027-01" },
    });
    expect(parseReportFilters({ from: "2027-02", to: "2027-01" }).success).toBe(false);
    expect(parseReportFilters({ from: "2020-01", to: "2025-01" }).success).toBe(false);
    expect(parseReportFilters({ from: ["2027-01", "2027-02"], to: "2027-02" }).success).toBe(false);
  });

  it("calcula saldos, ingresos y egresos exactos por período, sin traer meses ajenos", () => {
    const filters = { from: "2027-01", to: "2027-02" };
    const report = buildLedgerReport(
      accounts,
      [
        { id: "jan-income", effective_on: "2027-01-15" },
        { id: "jan-expense", effective_on: "2027-01-20" },
        { id: "mar-income", effective_on: "2027-03-01" },
      ],
      [
        { entry_id: "jan-income", account_id: "cash", debit_cents: 61320600, credit_cents: 0 },
        { entry_id: "jan-income", account_id: "income", debit_cents: 0, credit_cents: 61320600 },
        { entry_id: "jan-expense", account_id: "cleaning", debit_cents: 7000000, credit_cents: 0 },
        { entry_id: "jan-expense", account_id: "cash", debit_cents: 0, credit_cents: 7000000 },
        { entry_id: "mar-income", account_id: "income", debit_cents: 0, credit_cents: 999999 },
      ],
      filters,
    );

    expect(report.income).toBe(61320600n);
    expect(report.expenses).toBe(7000000n);
    expect(report.result).toBe(54320600n);
    expect(report.totals).toEqual({ debit: 68320600n, credit: 68320600n });
    expect(report.monthly).toEqual([{ month: "2027-01", income: 61320600n, expenses: 7000000n }]);
    expect(report.ledger.find((row) => row.id === "cash")?.balance).toBe(54320600n);
  });

  it("limita la vista del libro a administración y contabilidad", () => {
    expect(canReadLedgerReports("ADMIN")).toBe(true);
    expect(canReadLedgerReports("ACCOUNTANT")).toBe(true);
    for (const role of ["OWNER", "TENANT", "BOARD_MEMBER", "MAINTENANCE", "UNKNOWN"])
      expect(canReadLedgerReports(role)).toBe(false);
  });

  it("exporta importes decimales exactos y neutraliza fórmulas de planilla", () => {
    const report = buildLedgerReport(
      [{ id: "x", code: "=1+1", name: "=HYPERLINK(1)", kind: "EXPENSE" }],
      [{ id: "a", effective_on: "2027-01-01" }],
      [{ entry_id: "a", account_id: "x", debit_cents: 12345, credit_cents: 0 }],
      { from: "2027-01", to: "2027-01" },
    );
    const rows = ledgerExportRows(report);
    expect(rows[1]?.[3]).toBe("123.45");
    expect(spreadsheetSafeRows(rows)[1]?.slice(0, 2)).toEqual(["'=1+1", "'=HYPERLINK(1)"]);
    expect(safeReportCsv(rows)).toContain("'=HYPERLINK(1)");
  });
});
