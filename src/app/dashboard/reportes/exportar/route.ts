import { type NextRequest } from "next/server";
import * as XLSX from "xlsx";
import { textPdf } from "@/modules/finance/pdf";
import { loadLedgerReport } from "@/modules/finance/report-repository";
import { ledgerExportRows, canReadLedgerReports, parseReportFilters, safeReportCsv, spreadsheetSafeRows } from "@/modules/finance/reporting";
import { requirePlanFeature } from "@/modules/saas/access";

export async function GET(request: NextRequest) {
  const scope = await requirePlanFeature("reports.advanced");
  if (!canReadLedgerReports(scope.role)) return new Response(null, { status: 403 });
  const params = request.nextUrl.searchParams;
  const from = params.getAll("from");
  const to = params.getAll("to");
  const parsed = parseReportFilters({
    from: from.length === 1 ? from[0] : from.length ? from : undefined,
    to: to.length === 1 ? to[0] : to.length ? to : undefined,
  });
  const format = params.get("formato");
  if (!parsed.success || !["csv", "xlsx", "pdf"].includes(format ?? ""))
    return new Response("Filtros o formato inválido.", { status: 400 });

  let rows: string[][];
  try {
    const report = await loadLedgerReport(scope.consortium_id, parsed.data);
    rows = ledgerExportRows(report);
  } catch {
    return new Response("No se pudo generar el informe.", { status: 503, headers: { "Cache-Control": "private, no-store" } });
  }

  const period = `${parsed.data.from}-${parsed.data.to}`;
  const headers = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };
  if (format === "pdf")
    return new Response(new Uint8Array(textPdf([`ConserjerIA · Informe contable · ${period}`, "Libro interno, no es comprobante fiscal.", ...rows.map((row) => row.join(" | "))])), {
      headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="informe-contable-${period}.pdf"` },
    });
  if (format === "xlsx") {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(spreadsheetSafeRows(rows)), "Informe contable");
    return new Response(new Uint8Array(XLSX.write(workbook, { type: "array", bookType: "xlsx" })), {
      headers: { ...headers, "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Content-Disposition": `attachment; filename="informe-contable-${period}.xlsx"` },
    });
  }

  const csv = safeReportCsv(rows);
  return new Response(csv, {
    headers: { ...headers, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="informe-contable-${period}.csv"` },
  });
}
