import Link from "next/link";
import { requirePlanFeature } from "@/modules/saas/access";
import { money } from "@/modules/finance/engine";
import { loadLedgerReport } from "@/modules/finance/report-repository";
import { canReadLedgerReports, parseReportFilters } from "@/modules/finance/reporting";
import "@/modules/properties/properties.css";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const scope = await requirePlanFeature("reports.advanced");
  if (!canReadLedgerReports(scope.role))
    return (
      <section className="property-section" aria-labelledby="report-access-title">
        <h1 id="report-access-title">Acceso restringido</h1>
        <p>Los informes contables están disponibles para administración y contabilidad.</p>
      </section>
    );

  const parsed = parseReportFilters(await searchParams);
  if (!parsed.success)
    return (
      <section className="property-section" aria-labelledby="report-filter-title">
        <h1 id="report-filter-title">Reportes</h1>
        <p role="alert">{parsed.error}</p>
        <Link href="/dashboard/reportes">Restablecer filtros</Link>
      </section>
    );

  let report;
  try {
    report = await loadLedgerReport(scope.consortium_id, parsed.data);
  } catch {
    return (
      <section className="property-section" aria-labelledby="report-error-title">
        <h1 id="report-error-title">Reportes</h1>
        <p role="alert">No pudimos cargar el libro diario. Intentá nuevamente.</p>
        <Link href="/dashboard/reportes">Reintentar</Link>
      </section>
    );
  }

  const query = new URLSearchParams(parsed.data).toString();
  const monthLabel = (month: string) =>
    new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
      new Date(`${month}-01T00:00:00Z`),
    );
  return (
    <section aria-labelledby="reports-title">
      <h1 id="reports-title">Reportes contables</h1>
      <p>
        {scope.consortiumName}. Movimientos contabilizados en el libro diario del período seleccionado.
        Moneda ARS. Los informes son internos y no constituyen comprobantes fiscales.
      </p>
      <form className="property-form" method="get" aria-label="Filtrar informes">
        <label>
          Desde
          <input type="month" name="from" required defaultValue={parsed.data.from} />
        </label>
        <label>
          Hasta
          <input type="month" name="to" required defaultValue={parsed.data.to} />
        </label>
        <button className="primary">Aplicar período</button>
      </form>

      <section className="property-section" aria-labelledby="period-summary-title">
        <h2 id="period-summary-title">Resultado del período</h2>
        <dl>
          <dt>Ingresos netos</dt><dd>{money(report.income)}</dd>
          <dt>Egresos netos</dt><dd>{money(report.expenses)}</dd>
          <dt>Resultado neto</dt><dd>{money(report.result)}</dd>
          <dt>Débitos del mayor</dt><dd>{money(report.totals.debit)}</dd>
          <dt>Créditos del mayor</dt><dd>{money(report.totals.credit)}</dd>
        </dl>
        {!report.ledger.some((row) => row.debit !== 0n || row.credit !== 0n) && (
          <p>No hay asientos contables en este período.</p>
        )}
      </section>

      <section className="property-section" aria-labelledby="monthly-title">
        <h2 id="monthly-title">Ingresos y egresos por mes</h2>
        {report.monthly.length ? (
          <div className="property-table" role="region" aria-label="Tabla mensual, desplazable horizontalmente" tabIndex={0}>
            <table>
              <thead><tr><th>Mes</th><th>Ingresos</th><th>Egresos</th><th>Resultado</th></tr></thead>
              <tbody>{report.monthly.map((row) => (
                <tr key={row.month}>
                  <th scope="row">{monthLabel(row.month)}</th>
                  <td>{money(row.income)}</td><td>{money(row.expenses)}</td><td>{money(row.income - row.expenses)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p>No hay ingresos ni egresos contabilizados en el período.</p>}
      </section>

      <section className="property-section" aria-labelledby="trial-balance-title">
        <h2 id="trial-balance-title">Sumas y saldos por cuenta</h2>
        <div className="property-table" role="region" aria-label="Sumas y saldos, desplazable horizontalmente" tabIndex={0}>
          <table>
            <thead><tr><th>Código</th><th>Cuenta</th><th>Tipo</th><th>Debe</th><th>Haber</th><th>Saldo normal</th></tr></thead>
            <tbody>{report.ledger.map((row) => (
              <tr key={row.id}>
                <td>{row.code}</td><th scope="row">{row.name}</th><td>{row.kind}</td>
                <td>{money(row.debit)}</td><td>{money(row.credit)}</td><td>{money(row.balance)}</td>
              </tr>
            ))}</tbody>
            <tfoot><tr><th colSpan={3}>Totales</th><td>{money(report.totals.debit)}</td><td>{money(report.totals.credit)}</td><td>—</td></tr></tfoot>
          </table>
        </div>
        <p>El saldo normal se calcula como debe menos haber para activos y egresos, y haber menos debe para pasivos, patrimonio e ingresos.</p>
      </section>

      <section className="property-section" aria-labelledby="export-title">
        <h2 id="export-title">Descargas y rendición</h2>
        <p>Período {parsed.data.from} a {parsed.data.to}. Exportá la misma información filtrada.</p>
        <div className="property-actions">
          {(["csv", "xlsx", "pdf"] as const).map((format) => (
            <a className="outline" key={format} href={`/dashboard/reportes/exportar?${query}&formato=${format}`}>
              Descargar {format.toUpperCase()}
            </a>
          ))}
          <Link className="outline" href="/dashboard/finanzas/rendicion">Ver rendiciones aprobadas</Link>
          <Link className="outline" href="/dashboard/finanzas/inteligencia">Inteligencia financiera</Link>
        </div>
      </section>
    </section>
  );
}

export const metadata = { title: "Reportes · ConserjerIA" };
