import Link from "next/link";
import { FinancialKpis, ResidentFinance } from "@/modules/finance/indicators";
import { PayableKpis } from "@/modules/payables/indicators";
import { OperationsSummary } from "@/modules/operations/indicators";
import { CommunitySummary } from "@/modules/community/indicators";
import { selectScope } from "@/app/cuenta/actions";
import {
  propertyWorkspace,
  type Workspace,
} from "@/modules/properties/repository";
import { currentDate, currentPeriod } from "@/modules/properties/fields";
import { bookPath, categories } from "./model";
const residents = ["OWNER", "TENANT"];
const pending = [
  ["Expensas emitidas", "Expensas"],
  ["Expensas cobradas", "Cobranzas"],
  ["Expensas pendientes", "Cobranzas"],
  ["Morosidad", "Cobranzas"],
  ["Ingresos mensuales", "Finanzas"],
  ["Egresos mensuales", "Finanzas"],
  ["Saldo bancario conciliado", "Finanzas"],
  ["Fondo de reserva", "Finanzas"],
  ["Servicios pendientes de pago", "Servicios y pagos"],
  ["Incidencias abiertas", "Mantenimiento"],
];
const charts = [
  ["Evolución mensual de ingresos y egresos", "Finanzas"],
  ["Distribución de gastos por categoría", "Expensas"],
  ["Presupuesto versus gastos reales", "Finanzas"],
  ["Evolución de la morosidad", "Cobranzas"],
  ["Flujo de caja", "Finanzas"],
  ["Estado de cobranzas", "Cobranzas"],
];
const portalPending = [
  ["Avisos del edificio", "Comunicaciones"],
  ["Incidencias propias", "Mantenimiento"],
  ["Reservas", "Reservas"],
];
function kpi(title: string, value: string, caption: string) {
  return (
    <article className="property-section dashboard-kpi" key={title}>
      <h2>{title}</h2>
      <strong>{value}</strong>
      <p className="muted">{caption}</p>
    </article>
  );
}
function ReaderPortal({
  ws,
  units,
  docs,
  contact,
}: {
  ws: Workspace;
  units: { id: string; name: string }[];
  docs: { id: string; title: string }[];
  contact?: string;
}) {
  return (
    <div className="resident-panel">
      <h1>Mi edificio</h1>
      <p className="muted">{ws.scope.consortiumName}</p>
      <section className="property-section">
        <h2>Mi unidad</h2>
        {units.length ? (
          units.map((unit) => (
            <p key={unit.id}>
              <Link href={"/dashboard/propiedades/unidades/" + unit.id}>
                {unit.name}
              </Link>
            </p>
          ))
        ) : (
          <p>Tu cuenta todavía no tiene una unidad vigente vinculada.</p>
        )}
      </section>
      <section className="property-section">
        <h2>Documentación autorizada</h2>
        {docs.length ? (
          <ul>
            {docs.map((doc) => (
              <li key={doc.id}>
                <Link href={bookPath + "/" + doc.id}>{doc.title}</Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>
            La administración todavía no compartió documentos con tu cuenta.
          </p>
        )}
        <Link className="outline" href={bookPath}>
          Abrir Libro Digital
        </Link>
      </section>
      <section className="property-section">
        <h2>Contacto con administración</h2>
        <p style={{ whiteSpace: "pre-wrap" }}>
          {contact ||
            "La administración todavía no publicó un contacto para este consorcio."}
        </p>
      </section>
      <ResidentFinance />
      <OperationsSummary />
      <CommunitySummary />
      <Link className="outline" href="/dashboard/expensas">
        Mis expensas y cuenta corriente
      </Link>
      <div className="dashboard-grid">
        {portalPending
          .filter(
            ([title]) =>
              ![
                "Incidencias propias",
                "Avisos del edificio",
                "Reservas",
              ].includes(title),
          )
          .map(([title, module]) => (
            <section className="property-section dashboard-kpi" key={title}>
              <h2>{title}</h2>
              <p className="muted">Pendiente · {module}</p>
            </section>
          ))}
      </div>
    </div>
  );
}
type Filter = Record<string, string | string[] | undefined>;
const filter = (data: Filter, key: string) =>
  typeof data[key] === "string" ? data[key] : "";
export async function Dashboard({ filters }: { filters: Filter }) {
  const ws = await propertyWorkspace();
  const { client, scope, read, isAdmin } = ws;
  const cid = scope.consortium_id;
  const today = currentDate();
  if (residents.includes(scope.role)) {
    const [units, documents, details] = await Promise.all([
      client
        .from("units")
        .select("id,name")
        .eq("consortium_id", cid)
        .is("archived_at", null),
      client
        .from("book_documents")
        .select("id,title")
        .eq("consortium_id", cid)
        .order("title")
        .limit(10),
      read("consortium_details"),
    ]);
    if (units.error || documents.error)
      throw Error("No se pudo cargar el portal residente.");
    return (
      <ReaderPortal
        ws={ws}
        units={units.data}
        docs={documents.data}
        contact={[
          details[0]?.administration_email,
          details[0]?.administration_phone,
        ]
          .filter(Boolean)
          .join("\n")}
      />
    );
  }
  const periodInput = filter(filters, "periodo");
  const period =
    /^20\d\d-(0[1-9]|1[0-2])$/.test(periodInput) &&
    periodInput <= today.slice(0, 7)
      ? periodInput
      : today.slice(0, 7);
  const [year, month] = period.split("-").map(Number);
  const start = period + "-01";
  const cutoff =
    period === today.slice(0, 7)
      ? today
      : period + "-" + new Date(Date.UTC(year, month, 0)).getUTCDate();
  const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
  const category = filter(filters, "categoria");
  const activity = filter(filters, "estado");
  const [consortia, units, occupancies, docs, changes, bookChanges] =
    await Promise.all([
      client
        .from("consortiums")
        .select("id,name")
        .is("archived_at", null)
        .order("name"),
      read("units"),
      isAdmin ? read("occupancies") : [],
      client
        .from("book_documents")
        .select("id,title,category,expires_on")
        .eq("consortium_id", cid),
      isAdmin
        ? client
            .from("property_history")
            .select("id,entity,operation,created_at")
            .eq("consortium_id", cid)
            .gte("created_at", start + "T00:00:00-03:00")
            .lt("created_at", next + "T00:00:00-03:00")
            .order("created_at", { ascending: false })
            .limit(60)
        : null,
      isAdmin
        ? client
            .from("book_events")
            .select("id,document_id,action,created_at")
            .eq("consortium_id", cid)
            .gte("created_at", start + "T00:00:00-03:00")
            .lt("created_at", next + "T00:00:00-03:00")
            .order("created_at", { ascending: false })
            .limit(60)
        : null,
    ]);
  if (consortia.error || docs.error || changes?.error || bookChanges?.error)
    throw Error("No se pudo cargar el tablero.");
  const activeUnits = units.filter((unit) => !unit.archived_at);
  const activeIds = new Set(activeUnits.map((unit) => unit.id));
  const occupied = new Set(
    occupancies
      .filter((row) => activeIds.has(row.unit_id) && currentPeriod(row, cutoff))
      .map((row) => row.unit_id),
  ).size;
  const percentage =
    isAdmin && activeUnits.length
      ? new Intl.NumberFormat("es-AR", {
          style: "percent",
          maximumFractionDigits: 1,
        }).format(occupied / activeUnits.length)
      : "—";
  const relevantDocs = docs.data.filter(
    (doc) => !category || category === doc.category,
  );
  const expiry = relevantDocs
    .filter(
      (doc) =>
        doc.expires_on &&
        doc.expires_on >= today &&
        doc.expires_on >= start &&
        doc.expires_on < next,
    )
    .sort((a, b) => a.expires_on!.localeCompare(b.expires_on!));
  const recent = [
    ...(activity === "accesos" || category ? [] : (changes?.data ?? [])).map(
      (item) => ({
        id: item.id,
        kind: "Propiedades",
        event:
          item.operation === "INSERT"
            ? "Alta"
            : item.operation === "DELETE"
              ? "Baja"
              : "Edición",
        date: item.created_at,
      }),
    ),
    ...(bookChanges?.data ?? [])
      .filter((item) => relevantDocs.some((doc) => doc.id === item.document_id))
      .filter((item) =>
        activity === "accesos"
          ? ["vista", "descarga"].includes(item.action)
          : activity === "cambios"
            ? !["vista", "descarga"].includes(item.action)
            : true,
      )
      .map((item) => ({
        id: item.id,
        kind: "Libro Digital",
        event:
          item.action === "vista"
            ? "Vista previa"
            : item.action === "descarga"
              ? "Descarga"
              : item.action.endsWith(".INSERT")
                ? "Alta"
                : item.action.endsWith(".DELETE")
                  ? "Baja"
                  : "Edición",
        date: item.created_at,
      })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 30);
  return (
    <>
      <h1>Dashboard administrativo</h1>
      <p className="muted">{scope.consortiumName}</p>
      <div className="property-section property-fields">
        <form action={selectScope} className="property-form">
          <label>
            Consorcio
            <select name="consortium" defaultValue={cid}>
              {consortia.data.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name}
                </option>
              ))}
            </select>
          </label>
          <button className="outline">Cambiar consorcio</button>
        </form>
        <form method="get" className="property-form">
          <label>
            Período
            <input
              type="month"
              name="periodo"
              defaultValue={period}
              max={today.slice(0, 7)}
            />
          </label>
          <label>
            Categoría documental
            <select name="categoria" defaultValue={category}>
              <option value="">Todas</option>
              {Object.entries(categories).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label>
            Estado de actividad
            <select name="estado" defaultValue={activity}>
              <option value="">Todos</option>
              <option value="cambios">Cambios</option>
              <option value="accesos">Accesos</option>
            </select>
          </label>
          <button className="outline">Aplicar filtros</button>
        </form>
      </div>
      <div className="dashboard-grid">
        {kpi(
          "Consorcios administrados",
          String(consortia.data.length),
          "Consorcios accesibles para tu cuenta",
        )}
        {kpi(
          "Unidades funcionales",
          String(activeUnits.length),
          "Unidades activas del consorcio",
        )}
        {kpi(
          "Tasa de ocupación",
          percentage,
          isAdmin
            ? "Sobre unidades hoy activas · corte " + cutoff
            : "Disponible para administración",
        )}
        {kpi(
          "Próximos vencimientos",
          String(expiry.length),
          "Vencimientos documentales del período · expensas pendientes",
        )}
        <FinancialKpis period={period} />
        <PayableKpis period={period} />
        <OperationsSummary />
        <CommunitySummary />
        {pending
          .filter(
            ([title]) =>
              ![
                "Expensas emitidas",
                "Expensas cobradas",
                "Expensas pendientes",
                "Morosidad",
                "Servicios pendientes de pago",
                "Egresos mensuales",
                "Incidencias abiertas",
              ].includes(title),
          )
          .map(([title, module]) => kpi(title, "—", "Pendiente · " + module))}
      </div>
      <section className="property-section">
        <h2>Próximos vencimientos documentales</h2>
        {expiry.length ? (
          <ul>
            {expiry.map((doc) => (
              <li key={doc.id}>
                <Link href={bookPath + "/" + doc.id}>
                  {doc.title} · {doc.expires_on}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p>Sin vencimientos documentales para estos filtros.</p>
        )}
      </section>
      <section>
        <h2>Visualizaciones</h2>
        <div className="dashboard-grid">
          {charts.map(([name, module]) => (
            <details
              className="property-section dashboard-kpi dashboard-chart"
              key={name}
            >
              <summary>{name}</summary>
              <p className="muted">Pendiente de datos de {module}.</p>
            </details>
          ))}
        </div>
      </section>
      <section className="property-section">
        <h2>Actividad reciente</h2>
        {recent.length ? (
          <div className="property-table">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Área</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {new Date(row.date).toLocaleString("es-AR", {
                        timeZone: "America/Argentina/Mendoza",
                      })}
                    </td>
                    <td>{row.kind}</td>
                    <td>{row.event}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p>Sin actividad visible para estos filtros.</p>
        )}
      </section>
    </>
  );
}
