import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { propertyWorkspace } from "@/modules/properties/repository";
import { OperationForm } from "@/modules/properties/forms";
import { currentDate, type PropertyRow } from "@/modules/properties/fields";
import { money } from "@/modules/finance/engine";
import { operationAction } from "./actions";
import { OperationsCalendar } from "./calendar";
import { assetCategories, ticketStates, transitions } from "./model";
import "@/modules/properties/properties.css";
import "./operations.css";
const root = "/dashboard/mantenimiento";
type Options = Record<string, PropertyRow[]>;
type Field = {
  key: string;
  label: string;
  type?: string;
  options?: string[];
  source?: string;
  required?: boolean;
};
const fields: Record<string, Field[]> = {
  asset: [
    { key: "name", label: "Identificación", required: true },
    { key: "category", label: "Categoría", options: [...assetCategories] },
    { key: "location", label: "Ubicación", required: true },
    { key: "brand", label: "Marca" },
    { key: "model", label: "Modelo" },
    { key: "serial_number", label: "Número de serie" },
    { key: "installed_on", label: "Instalación", type: "date" },
    {
      key: "state",
      label: "Estado",
      options: ["ACTIVE", "FAULT", "OUT_OF_SERVICE", "RETIRED"],
    },
    {
      key: "useful_life_months",
      label: "Vida útil estimada en meses",
      type: "number",
    },
    { key: "warranty_until", label: "Garantía hasta", type: "date" },
    { key: "supplier_id", label: "Proveedor", source: "suppliers" },
    { key: "next_review_on", label: "Próxima revisión", type: "date" },
    {
      key: "reference_id",
      label: "Vincular referencia existente del Libro Digital",
      source: "references",
    },
  ],
  ticket: [
    { key: "title", label: "Título", required: true },
    {
      key: "description",
      label: "Descripción",
      type: "textarea",
      required: true,
    },
    { key: "location", label: "Ubicación", required: true },
    { key: "category", label: "Categoría", required: true },
    {
      key: "priority",
      label: "Prioridad",
      options: ["NORMAL", "LOW", "HIGH", "CRITICAL"],
    },
    { key: "asset_id", label: "Activo relacionado", source: "assets" },
  ],
  assign: [
    { key: "assignee_id", label: "Responsable", source: "members" },
    { key: "supplier_id", label: "Proveedor", source: "suppliers" },
    { key: "scheduled_on", label: "Fecha programada", type: "date" },
  ],
  plan: [
    { key: "asset_id", label: "Activo", source: "assets", required: true },
    { key: "title", label: "Nombre del plan", required: true },
    {
      key: "interval_days",
      label: "Frecuencia en días",
      type: "number",
      required: true,
    },
    {
      key: "procedure",
      label: "Procedimiento",
      type: "textarea",
      required: true,
    },
    {
      key: "checklist",
      label: "Checklist: un control por línea",
      type: "textarea",
      required: true,
    },
    {
      key: "assignee_id",
      label: "Responsable",
      source: "members",
      required: true,
    },
    { key: "estimate", label: "Costo estimado ARS", required: true },
    {
      key: "next_due_on",
      label: "Próxima ejecución",
      type: "date",
      required: true,
    },
    {
      key: "reminder_days",
      label: "Anticipación del recordatorio en días",
      type: "number",
      required: true,
    },
    {
      key: "certificate_required",
      label: "Exigir certificado del activo",
      type: "checkbox",
    },
  ],
  work_link: [
    {
      key: "id",
      label: "Orden existente de proveedor",
      source: "works",
      required: true,
    },
    {
      key: "ticket_id",
      label: "Incidencia",
      source: "tickets",
      required: true,
    },
    {
      key: "bill_id",
      label: "Factura asociada (mismo proveedor)",
      source: "bills",
    },
    { key: "materials", label: "Materiales" },
    { key: "hours", label: "Horas (hasta 2 decimales)", type: "number" },
    { key: "starts_on", label: "Inicio", type: "date" },
    { key: "ends_on", label: "Finalización", type: "date" },
    { key: "notes", label: "Informe / condiciones", type: "textarea" },
  ],
};
function Form({
  op,
  hidden = {},
  entry = {},
  options = {},
  children,
  submit = "Guardar",
}: {
  op: string;
  hidden?: Record<string, string>;
  entry?: PropertyRow;
  options?: Options;
  children?: React.ReactNode;
  submit?: string;
}) {
  return (
    <OperationForm
      action={operationAction}
      hidden={{
        operation: op,
        ...(entry.id ? { id: String(entry.id) } : {}),
        ...hidden,
      }}
      submit={submit}
    >
      <div className="property-fields">
        {(fields[op] ?? [])
          .filter(
            (f) =>
              !(f.key in hidden) && !(entry.id && f.key === "reference_id"),
          )
          .map((f) => (
            <label key={f.key}>
              {f.label}
              {f.source ? (
                <select
                  name={f.key}
                  defaultValue={String(entry[f.key] ?? "")}
                  required={f.required}
                >
                  <option value="">Seleccionar</option>
                  {(options[f.source] ?? []).map((r) => (
                    <option
                      key={String(r.id ?? r.user_id)}
                      value={String(r.id ?? r.user_id)}
                    >
                      {r.name ?? r.title ?? r.invoice_number ?? r.role ?? r.id}{" "}
                      {r.role ? String(r.user_id) : ""}
                    </option>
                  ))}
                </select>
              ) : f.options ? (
                <select
                  name={f.key}
                  defaultValue={String(entry[f.key] ?? f.options[0])}
                >
                  {f.options.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea
                  name={f.key}
                  defaultValue={String(entry[f.key] ?? "")}
                  required={f.required}
                  maxLength={4000}
                />
              ) : (
                <input
                  name={f.key}
                  type={f.type ?? "text"}
                  defaultValue={
                    f.type === "checkbox"
                      ? undefined
                      : String(entry[f.key] ?? "")
                  }
                  required={f.required}
                  maxLength={f.type ? undefined : 4000}
                  step={f.key === "hours" ? "0.01" : undefined}
                />
              )}
            </label>
          ))}
      </div>
      {children}
    </OperationForm>
  );
}
export async function OperationsView({
  route,
  filters,
}: {
  route: string[];
  filters: Record<string, string | undefined>;
}) {
  const { scope, client, read, isAdmin } = await propertyWorkspace(),
    staff = ["ADMIN", "MAINTENANCE"].includes(scope.role);
  const [
    assets,
    tickets,
    comments,
    plans,
    runs,
    workDetails,
    files,
    notices,
    events,
    refs,
    docs,
    markers,
    members,
    works,
    bills,
    suppliers,
    certificates,
  ] = await Promise.all([
    read("assets"),
    read("maintenance_tickets"),
    read("maintenance_comments"),
    read("maintenance_plans"),
    read("maintenance_runs"),
    read("maintenance_work_details"),
    read("operation_files"),
    read("operation_notifications"),
    read("operation_events"),
    read("book_references"),
    read("book_documents"),
    read("book_markers"),
    client
      .from("consortium_members")
      .select("user_id,role")
      .eq("consortium_id", scope.consortium_id)
      .in("role", ["ADMIN", "MAINTENANCE"]),
    read("work_orders"),
    read("supplier_bills"),
    read("suppliers"),
    read("book_versions"),
  ]);
  const options: Options = {
    assets,
    tickets,
    suppliers,
    members: (members.data ?? []) as unknown as PropertyRow[],
    works,
    bills,
    references: refs.filter(
      (r) => r.kind === "activo" && !assets.some((a) => a.id === r.id),
    ),
  };
  const today = currentDate(),
    mode = route[0] ?? "",
    id = route[1];
  if (route.length > 2 || (id && !z.uuid().safeParse(id).success)) notFound();
  const name = (rows: PropertyRow[], id: unknown) =>
    String(
      rows.find((r) => r.id === id)?.name ??
        rows.find((r) => r.id === id)?.title ??
        "Sin asignar",
    );
  const attachment = (rows: PropertyRow[]) => (
    <ul>
      {rows.map((f) => (
        <li key={f.id}>
          <Link href={root + "/archivo/" + f.id}>
            {f.phase} · {f.name}
          </Link>
        </li>
      ))}
    </ul>
  );
  const upload = (kind: "asset_id" | "ticket_id", id: string) => (
    <Form op="file" hidden={{ [kind]: id }} submit="Cargar archivo privado">
      <label>
        Etapa
        <select name="phase">
          {["PHOTO", "BEFORE", "AFTER", "EVIDENCE", "DOCUMENT"].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label>
        PDF, PNG o JPG · hasta 10 MB
        <input type="file" name="file" accept=".pdf,.png,.jpg,.jpeg" required />
      </label>
    </Form>
  );
  const history = (id: string) => (
    <details className="property-section">
      <summary>Historial auditado</summary>
      {events
        .filter((e) => e.resource_id === id)
        .map((e) => (
          <p key={e.id}>
            {e.created_at} · {e.action} · {e.actor_id}
          </p>
        ))}
    </details>
  );
  let body: React.ReactNode;
  if (mode === "activos") {
    body = (
      <>
        <h2>Inventario de activos</h2>
        <div className="property-cards">
          {assets.map((a) => (
            <article className="property-section" key={a.id}>
              <h3>
                <Link href={root + "/activo/" + a.id}>{a.name}</Link>
              </h3>
              <p>
                {a.category} · {a.location} · {a.state}
              </p>
              <p>
                Próxima revisión: {a.next_review_on || "Sin fecha registrada"}
              </p>
            </article>
          ))}
        </div>
        {!assets.length && <p>No hay activos registrados.</p>}
        {isAdmin && (
          <details className="property-section">
            <summary>Registrar activo</summary>
            <Form op="asset" options={options} />
          </details>
        )}
      </>
    );
  } else if (mode === "activo") {
    const a = assets.find((a) => a.id === id);
    if (!a) {
      const reference = refs.find((r) => r.id === id && r.kind === "activo");
      if (!reference) notFound();
      return (
        <div className="operations">
          <h1>{reference.name}</h1>
          <p>
            Referencia existente del Libro Digital. La ficha de inventario aún
            requiere completar sus datos.
          </p>
          {isAdmin && (
            <Form
              op="asset"
              hidden={{ reference_id: id! }}
              entry={{
                name: reference.name,
                location: reference.details ?? "",
              }}
              options={options}
            />
          )}
          <Link href={root + "/activos"}>Volver al inventario</Link>
        </div>
      );
    }
    const linked = tickets.filter((t) => t.asset_id === id),
      linkedWorks = workDetails.filter((w) =>
        linked.some((t) => t.id === w.ticket_id),
      ),
      costs = bills
        .filter(
          (b) =>
            linkedWorks.some((w) => w.bill_id === b.id) &&
            b.state !== "CANCELLED",
        )
        .reduce((s, b) => s + BigInt(String(b.amount_cents)), 0n);
    body = (
      <>
        <h2>{a.name}</h2>
        <dl className="property-data">
          {Object.entries(a)
            .filter(([key]) => !["consortium_id", "id"].includes(key))
            .map(([key, value]) => (
              <div key={key}>
                <dt>{key}</dt>
                <dd>{String(value ?? "Sin registrar")}</dd>
              </div>
            ))}
        </dl>
        <p>Proveedor: {name(suppliers, a.supplier_id)}</p>
        {isAdmin && (
          <p>
            Costos facturados vinculados: {money(costs)}. Los presupuestos
            estimados no se cuentan como pagos.
          </p>
        )}
        <Link className="outline" href={root + "/qr/" + id}>
          Descargar QR identificativo
        </Link>
        <p>
          El QR dirige a esta ficha protegida. Se requiere sesión y selección
          del consorcio autorizado.
        </p>
        <section className="property-section">
          <h3>Planos y documentación</h3>
          {markers
            .filter((m) => m.reference_id === id)
            .map((m) => (
              <p key={m.id}>
                <Link
                  href={
                    "/dashboard/libro/" +
                    certificates.find((v) => v.id === m.version_id)?.document_id
                  }
                >
                  Plano: {m.label} · página {m.page}
                </Link>
              </p>
            ))}
          {docs
            .filter((d) => d.reference_id === id)
            .map((d) => (
              <p key={d.id}>
                <Link href={"/dashboard/libro/" + d.id}>{d.title}</Link>
              </p>
            ))}
          <p>
            Los marcadores se ubican sobre los planos originales desde el Libro
            Digital; no se crean ubicaciones automáticamente.
          </p>
          {attachment(files.filter((f) => f.asset_id === id))}
          {isAdmin && upload("asset_id", id!)}
        </section>
        <section className="property-section">
          <h3>Incidencias e historial</h3>
          {linked.map((t) => (
            <p key={t.id}>
              <Link href={root + "/incidencia/" + t.id}>
                {t.title} · {t.state}
              </Link>
            </p>
          ))}
          <Form
            op="ticket"
            hidden={{ asset_id: id! }}
            options={options}
            submit="Reportar incidencia de este activo"
          />
        </section>
        {staff &&
          plans
            .filter((p) => p.asset_id === id)
            .map((p) => (
              <p key={p.id}>
                {p.title} · próxima ejecución {p.next_due_on}
              </p>
            ))}
        {isAdmin && (
          <details className="property-section">
            <summary>Editar ficha</summary>
            <Form op="asset" entry={a} options={options} />
          </details>
        )}
        {history(id!)}
      </>
    );
  } else if (mode === "incidencia") {
    const t = tickets.find((t) => t.id === id);
    if (!t) notFound();
    body = (
      <>
        <h2>{t.title}</h2>
        <p>
          {t.state} · {t.priority} · {t.location} · {t.category}
        </p>
        <p>{t.description}</p>
        {t.asset_id && (
          <Link href={root + "/activo/" + t.asset_id}>Activo relacionado</Link>
        )}
        <p>
          Programación: {t.scheduled_on || "Sin fecha"} · Responsable:{" "}
          {t.assignee_id || "Sin asignar"} · Proveedor:{" "}
          {name(suppliers, t.supplier_id)}
        </p>
        <p>
          Resolución: {t.resolution || "Sin resolver"} · {t.resolved_at}
        </p>
        <p>
          {t.resident_confirmed_at
            ? "Resolución confirmada por el reportante"
            : "Confirmación del reportante pendiente"}
        </p>
        {staff && (
          <details className="property-section">
            <summary>Asignar responsable, proveedor y fecha · MFA</summary>
            <Form op="assign" entry={t} options={options} />
          </details>
        )}
        {staff &&
          (transitions[String(t.state)] ?? [])
            .filter(() => t.state !== "WAITING_APPROVAL" || isAdmin)
            .map((s) => (
              <Form
                key={s}
                op="transition"
                hidden={{ id: id!, state: s }}
                submit={"Cambiar a " + s}
              >
                {s === "RESOLVED" && (
                  <label>
                    Informe de resolución (mínimo 10 caracteres)
                    <textarea name="resolution" minLength={10} required />
                  </label>
                )}
              </Form>
            ))}
        {t.state === "RESOLVED" &&
          t.reporter_id === scope.userId &&
          !t.resident_confirmed_at && (
            <Form
              op="confirm"
              hidden={{ id: id! }}
              submit="Confirmar resolución"
            />
          )}
        <section className="property-section">
          <h3>Imágenes y evidencias</h3>
          {attachment(files.filter((f) => f.ticket_id === id))}
          {upload("ticket_id", id!)}
        </section>
        <section className="property-section">
          <h3>Comentarios</h3>
          {comments
            .filter((c) => c.ticket_id === id)
            .map((c) => (
              <p key={c.id}>
                {c.created_at} · {c.body}
              </p>
            ))}
          <Form op="comment" hidden={{ id: id! }} submit="Agregar comentario">
            <label>
              Comentario
              <textarea name="body" maxLength={4000} required />
            </label>
          </Form>
        </section>
        {staff && (
          <section className="property-section">
            <h3>Trabajos vinculados</h3>
            {workDetails
              .filter((w) => w.ticket_id === id)
              .map((w) => (
                <p key={w.id}>
                  {name(works, w.id)} · {w.hours} horas · {w.materials} ·{" "}
                  {w.bill_id ? (
                    <Link
                      href={"/dashboard/servicios-y-pagos/factura/" + w.bill_id}
                    >
                      Factura y costo final
                    </Link>
                  ) : (
                    "Sin factura"
                  )}
                </p>
              ))}
            {isAdmin && (
              <Form
                op="work_link"
                hidden={{ ticket_id: id! }}
                options={options}
              />
            )}
            <Link href="/dashboard/servicios-y-pagos/trabajos">
              Crear, presupuestar y aprobar órdenes con proveedores
            </Link>
          </section>
        )}
        {history(id!)}
      </>
    );
  } else if (mode === "preventivo") {
    if (!staff) notFound();
    body = (
      <>
        <h2>Mantenimiento preventivo</h2>
        <p>
          Los recordatorios se generan automáticamente en el centro de avisos.
          La próxima fecha avanza al registrar una ejecución completa.
        </p>
        {plans.map((p) => (
          <article className="property-section" key={p.id}>
            <h3>
              {p.title} · {name(assets, p.asset_id)}
            </h3>
            <p>{p.active ? "Plan activo" : "Plan pausado"}</p>
            {isAdmin && (
              <Form
                op="pause_plan"
                hidden={{ id: String(p.id) }}
                submit={p.active ? "Pausar plan" : "Reactivar plan"}
              />
            )}
            <p>
              Cada {p.interval_days} días · próxima ejecución {p.next_due_on} ·
              Estimado {money(BigInt(String(p.estimated_cents)))}
            </p>
            <p>{p.procedure}</p>
            <ul>
              {(p.checklist as unknown as string[]).map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            {runs
              .filter((r) => r.plan_id === p.id)
              .map((r) => (
                <section key={r.id}>
                  <p>
                    Programado {r.scheduled_on} ·{" "}
                    {r.completed_at
                      ? "Completado " + r.completed_at
                      : "Pendiente"}{" "}
                    · {r.notes}
                  </p>
                  {!r.completed_at && (
                    <Form
                      op="complete_run"
                      hidden={{ id: String(r.id) }}
                      submit="Registrar ejecución · MFA"
                    >
                      <label>
                        Checklist JSON: un true por cada control realizado
                        <textarea
                          name="checks"
                          required
                          defaultValue={JSON.stringify(
                            (p.checklist as unknown as string[]).map(
                              () => false,
                            ),
                          )}
                        />
                      </label>
                      <label>
                        Informe y evidencia (mínimo 10 caracteres)
                        <textarea name="notes" minLength={10} required />
                      </label>
                      <label>
                        Versión de certificado del Libro Digital{" "}
                        {p.certificate_required ? "(obligatorio)" : ""}
                        <select
                          name="certificate_version_id"
                          required={Boolean(p.certificate_required)}
                        >
                          <option value="">Seleccionar</option>
                          {certificates
                            .filter((v) =>
                              docs.some(
                                (d) =>
                                  d.id === v.document_id &&
                                  d.reference_id === p.asset_id &&
                                  d.category === "certificados",
                              ),
                            )
                            .map((v) => (
                              <option key={v.id} value={String(v.id)}>
                                {v.file_name}
                              </option>
                            ))}
                        </select>
                      </label>
                    </Form>
                  )}
                </section>
              ))}
          </article>
        ))}
        {isAdmin && (
          <details className="property-section">
            <summary>Crear plan preventivo</summary>
            <Form op="plan" options={options} />
          </details>
        )}
      </>
    );
  } else if (mode === "trabajos") {
    if (!staff) notFound();
    body = (
      <>
        <h2>Órdenes, materiales y costos</h2>
        <p>
          Se reutilizan las órdenes y presupuestos de proveedores. Vincular una
          factura no crea deuda, asiento ni gasto adicional. Los circuitos de
          aprobación y pago se ejecutan en cuentas por pagar.
        </p>
        <Link href="/dashboard/servicios-y-pagos/trabajos">
          Administrar órdenes y aprobar costos
        </Link>
        {workDetails.map((w) => (
          <article className="property-section" key={w.id}>
            <h3>{name(works, w.id)}</h3>
            <Link href={root + "/incidencia/" + w.ticket_id}>
              Incidencia y fotografías antes/después
            </Link>
            <p>
              {w.starts_on} / {w.ends_on} · {w.hours} horas · {w.materials} ·{" "}
              {w.notes}
            </p>
            {w.bill_id && (
              <Link href={"/dashboard/servicios-y-pagos/factura/" + w.bill_id}>
                Factura / importe final / integración financiera
              </Link>
            )}
          </article>
        ))}
        {isAdmin && <Form op="work_link" options={options} />}
      </>
    );
  } else if (mode === "avisos") {
    body = (
      <>
        <h2>Notificaciones operativas</h2>
        {notices.length ? (
          notices
            .sort((a, b) =>
              String(b.created_at).localeCompare(String(a.created_at)),
            )
            .map((n) => (
              <article key={n.id} className="property-section">
                <p>
                  {n.created_at} · {n.message}
                </p>
                <Link
                  href={
                    root +
                    (tickets.some((t) => t.id === n.resource_id)
                      ? "/incidencia/" + n.resource_id
                      : "/preventivo")
                  }
                >
                  Consultar evolución
                </Link>
              </article>
            ))
        ) : (
          <p>Sin notificaciones operativas.</p>
        )}
      </>
    );
  } else if (mode === "") {
    const active = tickets.filter(
        (t) => !["RESOLVED", "CLOSED"].includes(String(t.state)),
      ),
      resolved = tickets.filter((t) => t.resolved_at),
      avg = resolved.length
        ? resolved.reduce(
            (n, t) =>
              n +
              (Date.parse(String(t.resolved_at)) -
                Date.parse(String(t.created_at))) /
                3600000,
            0,
          ) / resolved.length
        : 0;
    const costs = bills
      .filter(
        (b) =>
          workDetails.some((w) => w.bill_id === b.id) &&
          b.state !== "CANCELLED",
      )
      .reduce((n, b) => n + BigInt(String(b.amount_cents)), 0n);
    const filtered = tickets.filter(
      (t) =>
        (!filters.state || t.state === filters.state) &&
        (!filters.priority || t.priority === filters.priority),
    );
    body = (
      <>
        <h2>{staff ? "Dashboard operativo" : "Mis incidencias"}</h2>
        <div className="property-cards">
          {[
            ["Incidencias abiertas", String(active.length)],
            [
              "Críticas abiertas",
              String(active.filter((t) => t.priority === "CRITICAL").length),
            ],
            [
              "Tiempo medio de resolución",
              resolved.length ? avg.toFixed(1) + " horas" : "Sin resoluciones",
            ],
            ...(staff
              ? [
                  [
                    "Trabajos pendientes",
                    String(
                      workDetails.filter((w) =>
                        works.some(
                          (o) =>
                            o.id === w.id &&
                            !["COMPLETED", "CANCELLED"].includes(
                              String(o.state),
                            ),
                        ),
                      ).length,
                    ),
                  ],
                  [
                    "Mantenimientos vencidos",
                    String(
                      plans.filter((p) => String(p.next_due_on) < today).length,
                    ),
                  ],
                  [
                    "Próximos 30 días",
                    String(
                      plans.filter(
                        (p) =>
                          String(p.next_due_on) >= today &&
                          String(p.next_due_on) <=
                            new Date(Date.parse(today) + 30 * 86400000)
                              .toISOString()
                              .slice(0, 10),
                      ).length,
                    ),
                  ],
                  [
                    "Costos facturados",
                    isAdmin ? money(costs) : "Acceso restringido",
                  ],
                  [
                    "Activos con fallos recurrentes",
                    String(
                      assets.filter(
                        (a) =>
                          tickets.filter((t) => t.asset_id === a.id).length > 1,
                      ).length,
                    ),
                  ],
                ]
              : []),
          ].map(([label, value]) => (
            <section className="property-section" key={label}>
              <h3>{label}</h3>
              <p>{value}</p>
            </section>
          ))}
        </div>
        <details className="property-section">
          <summary>Reportar una incidencia</summary>
          <Form op="ticket" options={options} submit="Crear incidencia" />
        </details>
        <form method="get" className="property-form">
          <div className="property-fields">
            <label>
              Vista
              <select name="vista" defaultValue={filters.vista ?? "tabla"}>
                <option value="tabla">Tabla</option>
                <option value="kanban">Kanban</option>
                <option value="calendario">Calendario</option>
              </select>
            </label>
            <label>
              Estado
              <select name="state" defaultValue={filters.state ?? ""}>
                <option value="">Todos</option>
                {ticketStates.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Prioridad
              <select name="priority" defaultValue={filters.priority ?? ""}>
                <option value="">Todas</option>
                {["LOW", "NORMAL", "HIGH", "CRITICAL"].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
            <label>
              Mes
              <input
                type="month"
                name="month"
                defaultValue={filters.month ?? today.slice(0, 7)}
              />
            </label>
          </div>
          <button className="outline">Aplicar filtros</button>
        </form>
        {filters.vista === "kanban" ? (
          <div className="ops-kanban">
            {ticketStates.map((s) => (
              <section className="property-section" key={s}>
                <h3>{s}</h3>
                {filtered
                  .filter((t) => t.state === s)
                  .map((t) => (
                    <p key={t.id}>
                      <Link href={root + "/incidencia/" + t.id}>
                        {t.title} · {t.priority}
                      </Link>
                    </p>
                  ))}
              </section>
            ))}
          </div>
        ) : filters.vista === "calendario" ? (
          <OperationsCalendar
            month={filters.month ?? today.slice(0, 7)}
            events={[
              ...filtered
                .filter((t) => t.scheduled_on)
                .map((t) => ({
                  id: String(t.id),
                  date: String(t.scheduled_on),
                  title: String(t.title),
                  href: root + "/incidencia/" + t.id,
                })),
              ...(staff
                ? plans
                    .filter((p) => p.active)
                    .map((p) => ({
                      id: String(p.id),
                      date: String(p.next_due_on),
                      title: "Preventivo: " + p.title,
                      href: root + "/preventivo",
                    }))
                : []),
            ]}
          />
        ) : (
          <div className="property-table">
            <table>
              <thead>
                <tr>
                  <th>Incidencia</th>
                  <th>Prioridad</th>
                  <th>Estado</th>
                  <th>Ubicación</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <Link href={root + "/incidencia/" + t.id}>{t.title}</Link>
                    </td>
                    <td>{t.priority}</td>
                    <td>{t.state}</td>
                    <td>{t.location}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && <p>No hay incidencias para estos filtros.</p>}
          </div>
        )}
      </>
    );
  } else notFound();
  return (
    <div className="operations">
      <header>
        <p className="eyebrow">{scope.consortiumName}</p>
        <h1>Operaciones del edificio</h1>
      </header>
      <nav className="property-actions" aria-label="Operaciones">
        <Link className="outline" href={root}>
          Incidencias
        </Link>
        <Link className="outline" href={root + "/activos"}>
          Activos
        </Link>
        {staff && (
          <>
            <Link className="outline" href={root + "/preventivo"}>
              Preventivo
            </Link>
            <Link className="outline" href={root + "/trabajos"}>
              Trabajos
            </Link>
          </>
        )}
        <Link className="outline" href={root + "/avisos"}>
          Notificaciones ({notices.length})
        </Link>
      </nav>
      {body}
    </div>
  );
}
