import Link from "next/link";
import Image from "next/image";
import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { z } from "zod";
import { propertyWorkspace } from "@/modules/properties/repository";
import type { PropertyRow } from "@/modules/properties/fields";
import { currentDate } from "@/modules/properties/fields";
import { OperationForm } from "@/modules/properties/forms";
import { communityAction, dispatchCommunityAction } from "./actions";
import { communityFields } from "./fields";
import { communityRoles } from "./model";
import { PushSetup } from "./push";
import { money, decimalMoney } from "@/modules/finance/engine";
import { monthlyCalendar } from "@/modules/payables/model";
import { selectScope } from "@/app/cuenta/actions";
import "@/modules/properties/properties.css";
import "./community.css";
const root = "/dashboard/comunidad";
type Options = Record<string, PropertyRow[]>;
function Form({
  op,
  hidden = {},
  entry = {},
  options = {},
  submit = "Guardar",
  children,
}: {
  op: string;
  hidden?: Record<string, string>;
  entry?: PropertyRow;
  options?: Options;
  submit?: string;
  children?: React.ReactNode;
}) {
  return (
    <OperationForm
      action={communityAction}
      hidden={{ operation: op, ...hidden }}
      submit={submit}
    >
      <div className="property-fields">
        {(communityFields[op] ?? [])
          .filter((f) => !(f.key in hidden))
          .map((f) => (
            <label key={f.key}>
              {f.label}
              {f.source ? (
                <select
                  name={f.key}
                  required={f.required}
                  defaultValue={String(entry[f.key] ?? "")}
                >
                  <option value="">Seleccionar</option>
                  {(options[f.source] ?? []).map((r) => (
                    <option
                      key={String(r.id ?? r.user_id)}
                      value={String(r.id ?? r.user_id)}
                    >
                      {r.name ?? r.title ?? r.role ?? r.id} {r.user_id ?? ""}
                    </option>
                  ))}
                </select>
              ) : f.choices ? (
                <select
                  name={f.key}
                  defaultValue={String(entry[f.key] ?? f.choices[0])}
                >
                  {f.choices.map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea
                  name={f.key}
                  required={f.required}
                  defaultValue={String(entry[f.key] ?? "")}
                  maxLength={10000}
                />
              ) : (
                <input
                  name={f.key}
                  type={f.type ?? "text"}
                  required={f.required}
                  defaultValue={
                    f.type === "checkbox"
                      ? undefined
                      : String(entry[f.key] ?? f.value ?? "")
                  }
                  defaultChecked={
                    f.type === "checkbox" ? Boolean(entry[f.key]) : undefined
                  }
                  step={f.type === "number" ? "1" : undefined}
                  maxLength={f.type ? undefined : 2000}
                />
              )}
            </label>
          ))}
      </div>
      {children}
    </OperationForm>
  );
}
function RoleSelection() {
  return (
    <fieldset>
      <legend>
        Roles destinatarios (vacío: todos los roles del consorcio)
      </legend>
      {communityRoles.map((r) => (
        <label key={r}>
          <input name="roles" type="checkbox" value={r} />
          {r}
        </label>
      ))}
    </fieldset>
  );
}
function Channels() {
  return (
    <fieldset>
      <legend>
        Canales solicitados, sujetos a consentimiento y configuración
      </legend>
      {["INTERNAL", "EMAIL", "PUSH", "WHATSAPP"].map((c) => (
        <label key={c}>
          <input
            name="channels"
            type="checkbox"
            value={c}
            defaultChecked={c === "INTERNAL"}
          />
          {c}
        </label>
      ))}
    </fieldset>
  );
}
export async function CommunityView({
  route,
  filters,
}: {
  route: string[];
  filters: Record<string, string | undefined>;
}) {
  const { scope, client, read, isAdmin } = await propertyWorkspace();
  const [
    messages,
    receipts,
    deliveries,
    templates,
    preferences,
    assemblies,
    electors,
    ballots,
    votes,
    decisions,
    areas,
    reservations,
    events,
    files,
    units,
    buildings,
    documents,
    memberResult,
    availability,
  ] = await Promise.all([
    read("announcements"),
    read("announcement_receipts"),
    read("community_deliveries"),
    read("message_templates"),
    read("community_preferences"),
    read("assemblies"),
    read("assembly_electors"),
    read("assembly_ballots"),
    read("votes"),
    read("assembly_decisions"),
    read("common_areas"),
    read("reservations"),
    read("community_calendar_events"),
    read("community_files"),
    read("units"),
    read("buildings"),
    read("book_documents"),
    client
      .from("consortium_members")
      .select("user_id,role")
      .eq("consortium_id", scope.consortium_id),
    client.rpc("community_availability", { cid: scope.consortium_id }),
  ]);
  if (memberResult.error || availability.error)
    throw Error("No se pudo consultar el contexto comunitario");
  const options: Options = {
    units,
    buildings,
    documents,
    members: (memberResult.data ?? []) as unknown as PropertyRow[],
  };
  const mode = route[0] ?? "",
    id = route[1];
  const consortia =
    mode === "calendario"
      ? await client
          .from("consortiums")
          .select("id,name")
          .is("archived_at", null)
      : null;
  if (route.length > 2 || (id && !z.uuid().safeParse(id).success)) notFound();
  const today = currentDate(),
    month = /^\d{4}-(0[1-9]|1[0-2])$/.test(filters.month ?? "")
      ? filters.month!
      : today.slice(0, 7);
  const date = (v: unknown) =>
    new Date(String(v)).toLocaleString("es-AR", {
      timeZone: "America/Argentina/Mendoza",
    });
  const day = (v: unknown) =>
    new Date(String(v)).toLocaleDateString("en-CA", {
      timeZone: "America/Argentina/Mendoza",
    });
  const cash = (v: unknown) => money(BigInt(String(v ?? 0)));
  const fileLinks = (rows: PropertyRow[]) => (
    <ul>
      {rows.map((f) => (
        <li key={f.id}>
          {String(f.mime).startsWith("image/") && (
            <Image
              unoptimized
              src={root + "/archivo/" + f.id + "?inline=1"}
              alt={String(f.name)}
              width={640}
              height={360}
              style={{
                width: "100%",
                maxWidth: 640,
                height: "auto",
                objectFit: "contain",
              }}
            />
          )}
          <Link href={root + "/archivo/" + f.id}>{f.name}</Link>
        </li>
      ))}
    </ul>
  );
  const upload = (key: string, value: string) =>
    isAdmin && (
      <Form
        op="file"
        hidden={{ [key]: value }}
        submit="Adjuntar archivo privado"
      >
        <label>
          PDF, PNG o JPG, máximo 10 MB
          <input
            type="file"
            name="file"
            accept=".pdf,.png,.jpg,.jpeg"
            required
          />
        </label>
      </Form>
    );
  const calendar = (
    rows: {
      id: string;
      category: string;
      title: string;
      date: string;
      href: string;
    }[],
  ) => {
    const filtered = rows.filter(
      (e) =>
        (!filters.category || filters.category === e.category) &&
        e.date.startsWith(month),
    );
    return (
      <>
        {mode === "calendario" && (
          <form action={selectScope} className="property-form">
            <input type="hidden" name="community_calendar" value="1" />
            <label>
              Consorcio autorizado
              <select name="consortium" defaultValue={scope.consortium_id}>
                {consortia?.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <button className="outline">Cambiar consorcio</button>
          </form>
        )}
        <form method="get" className="property-form">
          <label>
            Consorcio
            <input readOnly value={scope.consortiumName} />
          </label>
          <Link href="/seleccionar">Cambiar consorcio autorizado</Link>
          <label>
            Mes
            <input name="month" type="month" defaultValue={month} />
          </label>
          <label>
            Categoría
            <select name="category" defaultValue={filters.category ?? ""}>
              <option value="">Todas las autorizadas</option>
              {[...new Set(rows.map((e) => e.category))].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <button className="outline">Filtrar calendario</button>
        </form>
        <div className="community-calendar">
          {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => (
            <strong key={d}>{d}</strong>
          ))}
          {monthlyCalendar(month).map((d, i) =>
            d ? (
              <article key={d}>
                <time dateTime={d}>{Number(d.slice(-2))}</time>
                {filtered
                  .filter((e) => e.date === d)
                  .map((e) => (
                    <p key={e.id}>
                      <Link href={e.href}>
                        {e.category} · {e.title}
                      </Link>
                    </p>
                  ))}
              </article>
            ) : (
              <div key={"blank" + i} />
            ),
          )}
        </div>
        {!filtered.length && <p>Sin eventos autorizados para estos filtros.</p>}
      </>
    );
  };
  let body: React.ReactNode;
  if (mode === "avisos" || mode === "") {
    const published = messages
      .filter((m) => m.state === "PUBLISHED")
      .sort((a, b) => String(b.publish_at).localeCompare(String(a.publish_at)));
    body = (
      <>
        <h2>{mode ? "Avisos" : "Mi comunidad"}</h2>
        {mode === "" && (
          <div className="property-cards">
            {[
              ["avisos", "Avisos del consorcio"],
              ["/dashboard/mantenimiento", "Incidencias propias"],
              ["reservas", "Reservar espacios"],
              ["calendario", "Calendario central"],
              ["asambleas", "Asambleas autorizadas"],
              ["preferencias", "Mis canales y consentimientos"],
            ].map(([path, title]) => (
              <section className="property-section" key={path}>
                <h3>
                  <Link href={path.startsWith("/") ? path : root + "/" + path}>
                    {title}
                  </Link>
                </h3>
              </section>
            ))}
          </div>
        )}
        {!published.length && <p>No hay avisos publicados para tu segmento.</p>}
        {published.map((m) => (
          <article className="property-section" key={m.id}>
            <h3>
              <Link href={root + "/aviso/" + m.id}>{m.title}</Link>
            </h3>
            <p>
              {m.kind} · {date(m.publish_at)} ·{" "}
              {receipts.find(
                (r) => r.announcement_id === m.id && r.user_id === scope.userId,
              )?.read_at
                ? "Leído"
                : "Lectura pendiente"}
            </p>
            <p>{String(m.body).slice(0, 250)}</p>
          </article>
        ))}
        {isAdmin && (
          <>
            <section className="property-section">
              <h3>Programados e historial</h3>
              {messages
                .filter((m) => m.state !== "PUBLISHED")
                .map((m) => (
                  <p key={m.id}>
                    <Link href={root + "/aviso/" + m.id}>
                      {m.title} · {m.state} · {date(m.publish_at)}
                    </Link>
                  </p>
                ))}
            </section>
            <details className="property-section">
              <summary>Crear o programar aviso</summary>
              <Form
                op="announcement"
                options={options}
                submit="Guardar programación"
              >
                <RoleSelection />
                <Channels />
              </Form>
            </details>
            <details className="property-section">
              <summary>Plantillas</summary>
              {templates.map((t) => (
                <details key={t.id}>
                  <summary>{t.name}</summary>
                  <Form
                    op="announcement"
                    options={options}
                    entry={t}
                    submit="Programar desde plantilla"
                  >
                    <RoleSelection />
                    <Channels />
                  </Form>
                </details>
              ))}
              <Form op="template" submit="Guardar plantilla" />
            </details>
          </>
        )}
      </>
    );
  } else if (mode === "aviso") {
    const m = messages.find((m) => m.id === id);
    if (!m) notFound();
    const receipt = receipts.find(
      (r) => r.announcement_id === id && r.user_id === scope.userId,
    );
    body = (
      <>
        <h2>{m.title}</h2>
        <p>
          {m.kind} · {m.state} · {date(m.publish_at)}
        </p>
        <p className="community-body">{m.body}</p>
        {m.state === "PUBLISHED" && (
          <Form
            op="read"
            hidden={{ id: id! }}
            submit={
              receipt?.read_at ? "Lectura ya confirmada" : "Confirmar lectura"
            }
          />
        )}
        {fileLinks(files.filter((f) => f.announcement_id === id))}
        {upload("announcement_id", id!)}
        {isAdmin && (
          <section className="property-section">
            <h3>Historial y confirmaciones</h3>
            <OperationForm
              action={dispatchCommunityAction}
              submit="Procesar cola configurada · MFA"
            />
            <p>
              Las confirmaciones internas son del destinatario. ACCEPTED
              significa aceptación del proveedor, no entrega o lectura.
            </p>
            {receipts
              .filter((r) => r.announcement_id === id)
              .map((r) => (
                <p key={r.id}>
                  {r.user_id} ·{" "}
                  {r.read_at
                    ? "Leído " + date(r.read_at)
                    : "Sin lectura confirmada"}{" "}
                  ·{" "}
                  {r.notify
                    ? "Aviso interno"
                    : "Sin alerta interna por preferencia"}
                </p>
              ))}
            {deliveries
              .filter((d) => d.announcement_id === id)
              .map((d) => (
                <div key={d.id}>
                  {d.user_id} · {d.channel} · {d.state} · {d.last_error || ""}
                  {["FAILED", "BLOCKED"].includes(String(d.state)) && (
                    <Form
                      op="retry_delivery"
                      hidden={{ id: String(d.id) }}
                      submit="Reintentar tras verificar configuración"
                    />
                  )}
                </div>
              ))}
            {m.state === "SCHEDULED" && (
              <Form
                op="cancel_announcement"
                hidden={{ id: id! }}
                submit="Cancelar mensaje sin publicar"
              />
            )}
          </section>
        )}
      </>
    );
  } else if (mode === "preferencias") {
    const pref = preferences[0];
    body = (
      <>
        <h2>Consentimientos y preferencias</h2>
        <p>
          Podés revocar cada canal. Email usa tu dirección verificada de Auth;
          WhatsApp exige teléfono verificado en Auth y una plantilla aprobada.
          La suscripción push se guarda solo al confirmar.
        </p>
        <OperationForm
          action={communityAction}
          hidden={{ operation: "preferences" }}
          submit="Guardar consentimientos"
        >
          {[
            ["internal", "Alertas internas"],
            ["email", "Email"],
            ["push", "Push"],
            ["whatsapp", "WhatsApp"],
          ].map(([key, label]) => (
            <label key={key}>
              <input
                name={key}
                type="checkbox"
                defaultChecked={pref ? Boolean(pref[key]) : key === "internal"}
              />
              {label}
            </label>
          ))}
          <PushSetup />
          <p>
            Al guardar autorizo los canales marcados para comunicaciones de este
            consorcio, versión de consentimiento 1.
          </p>
        </OperationForm>
      </>
    );
  } else if (mode === "asambleas") {
    body = (
      <>
        <h2>Asambleas autorizadas</h2>
        {assemblies.map((a) => (
          <article className="property-section" key={a.id}>
            <h3>
              <Link href={root + "/asamblea/" + a.id}>{a.title}</Link>
            </h3>
            <p>
              {a.kind} · {date(a.starts_at)} · {a.location} · {a.state}
            </p>
          </article>
        ))}
        {!assemblies.length && <p>No hay asambleas autorizadas.</p>}
        {isAdmin && (
          <details className="property-section">
            <summary>Crear convocatoria</summary>
            <p>
              Ingresá reglas del reglamento y normativa aplicables. TOTAL:
              padrón completo; PRESENT: asistencia acreditada; CAST: votos
              emitidos, incluidas abstenciones. No se usan coeficientes de
              expensas.
            </p>
            <Form op="assembly" submit="Guardar convocatoria">
              <RoleSelection />
            </Form>
          </details>
        )}
      </>
    );
  } else if (mode === "asamblea") {
    const a = assemblies.find((a) => a.id === id);
    if (!a) notFound();
    const roster = electors.filter((e) => e.assembly_id === id),
      polls = ballots.filter((b) => b.assembly_id === id);
    body = (
      <>
        <h2>{a.title}</h2>
        <p>
          {a.kind} · {date(a.starts_at)} · {a.location} · {a.state}
        </p>
        <h3>Orden del día</h3>
        <p className="community-body">{a.agenda}</p>
        <h3>Reglas registradas</h3>
        <p>{a.rules_basis}</p>
        <p>
          Quórum {a.quorum_percent}%. Mayoría {a.majority_percent}% sobre{" "}
          {a.majority_basis},{" "}
          {a.strict_majority ? "debe superarse" : "alcanza igualarse"}.
        </p>
        <p>
          Los cálculos no acreditan validez jurídica automática. Verificá
          convocatoria, poderes, reglamento, firmas y normativa.
        </p>
        <Link className="outline" href={root + "/acta/" + id}>
          Descargar borrador de acta PDF
        </Link>
        {fileLinks(files.filter((f) => f.assembly_id === id))}
        {upload("assembly_id", id!)}
        <section className="property-section">
          <h3>Padrón y asistencia</h3>
          <p>
            Los coeficientes de VOTO se documentan por unidad. El padrón total
            debe sumar 100%. La asistencia queda congelada al abrir la primera
            votación.
          </p>
          {roster.map((e) => (
            <article key={e.id}>
              <p>
                Unidad{" "}
                {units.find((u) => u.id === e.unit_id)?.name ?? e.unit_id} ·
                peso {e.weight}% · {e.present ? "Presente" : "Ausente"} · vota{" "}
                {e.voter_id}
              </p>
              <p>
                {e.evidence} ·{" "}
                {e.power_document_id
                  ? "Poder registrado · versión fijada " +
                    String(e.power_version_id)
                  : "Titular acreditado"}
              </p>
              {isAdmin && a.state !== "CLOSED" && !polls.length && (
                <Form
                  op="attendance"
                  hidden={{
                    assembly_id: id!,
                    elector_id: String(e.id),
                    present: e.present ? "false" : "true",
                  }}
                  submit={e.present ? "Marcar ausente" : "Acreditar asistencia"}
                />
              )}
            </article>
          ))}
          {isAdmin && a.state === "DRAFT" && (
            <>
              <Form
                op="elector"
                hidden={{ assembly_id: id! }}
                options={options}
                submit="Registrar derecho y representación verificados"
              />
              <Form
                op="open_assembly"
                hidden={{ assembly_id: id! }}
                submit="Abrir convocatoria y congelar padrón"
              />
            </>
          )}
        </section>
        <section className="property-section">
          <h3>Votaciones</h3>
          {polls.map((b) => {
            const snapshot = b.roster as unknown as {
              unit_id: string;
              voter_id: string;
              weight: string;
            }[];
            const result = b.result as unknown as {
              yes: string;
              cast: string;
              denominator: string;
              passed: boolean;
            } | null;
            return (
              <article key={b.id} className="property-section">
                <h4>{b.question}</h4>
                <p>
                  {b.state} · Presencia acreditada {b.present_weight}% · Base{" "}
                  {b.majority_basis}
                </p>
                {b.state === "OPEN" &&
                  snapshot
                    .filter((e) => e.voter_id === scope.userId)
                    .map((e) => (
                      <div key={e.unit_id}>
                        <p>
                          Derecho de unidad{" "}
                          {units.find((u) => u.id === e.unit_id)?.name ??
                            e.unit_id}{" "}
                          · {e.weight}%
                        </p>
                        {votes.some(
                          (v) =>
                            v.ballot_id === b.id && v.unit_id === e.unit_id,
                        ) ? (
                          <p>Voto ya registrado e inmutable.</p>
                        ) : (
                          <Form
                            op="vote"
                            hidden={{
                              ballot_id: String(b.id),
                              unit_id: e.unit_id,
                            }}
                            submit="Emitir voto irreversible"
                          >
                            <label>
                              Voto
                              <select name="choice">
                                <option value="YES">A favor</option>
                                <option value="NO">En contra</option>
                                <option value="ABSTAIN">Abstención</option>
                              </select>
                            </label>
                          </Form>
                        )}
                      </div>
                    ))}
                {result && (
                  <p>
                    Resultado aritmético:{" "}
                    {result.passed ? "Umbral alcanzado" : "Umbral no alcanzado"}{" "}
                    · A favor {result.yes} · Emitido {result.cast} · Denominador
                    congelado {result.denominator}. Sujeto a revisión jurídica.
                  </p>
                )}
                {isAdmin && b.state === "OPEN" && (
                  <Form
                    op="close_ballot"
                    hidden={{ id: String(b.id) }}
                    submit="Cerrar votación y conservar resultado"
                  />
                )}
              </article>
            );
          })}
          {isAdmin && a.state === "OPEN" && (
            <>
              <Form
                op="open_ballot"
                hidden={{ assembly_id: id! }}
                submit="Abrir votación"
              >
                <label>
                  Punto a votar
                  <input name="question" required maxLength={2000} />
                </label>
              </Form>
              <Form
                op="close_assembly"
                hidden={{ assembly_id: id! }}
                submit="Finalizar asamblea"
              />
            </>
          )}
        </section>
        <section className="property-section">
          <h3>Seguimiento de decisiones</h3>
          {decisions
            .filter((d) => d.assembly_id === id)
            .map((d) => (
              <article key={d.id}>
                <p>
                  {d.description} · {d.state} · Vence {d.due_on} · {d.evidence}
                </p>
                {isAdmin && (
                  <Form
                    op="decision_state"
                    hidden={{ id: String(d.id) }}
                    submit="Actualizar seguimiento"
                  >
                    <label>
                      Estado
                      <select name="state">
                        <option>PENDING</option>
                        <option>IN_PROGRESS</option>
                        <option>DONE</option>
                      </select>
                    </label>
                    <label>
                      Evidencia de seguimiento
                      <input name="evidence" required minLength={5} />
                    </label>
                  </Form>
                )}
              </article>
            ))}
          {isAdmin && (
            <Form
              op="decision"
              hidden={{ assembly_id: id! }}
              options={options}
              submit="Registrar decisión"
            />
          )}
        </section>
      </>
    );
  } else if (mode === "reservas") {
    body = (
      <>
        <h2>Espacios y reservas</h2>
        <div className="property-cards">
          {areas.map((a) => (
            <article className="property-section" key={a.id}>
              <h3>
                <Link href={root + "/espacio/" + a.id}>{a.name}</Link>
              </h3>
              <p>
                {a.category} · Capacidad {a.capacity} ·{" "}
                {a.active ? "Activo" : "No disponible"}
              </p>
              <p>
                Uso {cash(a.price_cents)} · Depósito {cash(a.deposit_cents)}
              </p>
            </article>
          ))}
        </div>
        <section className="property-section">
          <h3>Mis reservas {isAdmin ? "y solicitudes a aprobar" : ""}</h3>
          {reservations.map((r) => (
            <article key={r.id}>
              <p>
                {areas.find((a) => a.id === r.area_id)?.name} ·{" "}
                {date(r.starts_at)} / {date(r.ends_at)} · {r.state} · Uso{" "}
                {cash(r.price_cents)} · Depósito {cash(r.deposit_cents)}
              </p>
              {isAdmin && r.state === "PENDING" && (
                <Form
                  op="approve_reservation"
                  hidden={{ id: String(r.id) }}
                  submit="Aprobar y generar cargos únicos"
                />
              )}
              {r.state !== "CANCELLED" && (
                <Form
                  op="cancel_reservation"
                  hidden={{ id: String(r.id) }}
                  submit="Cancelar y revertir cargos según condiciones"
                >
                  <label>
                    Fundamento
                    <input name="reason" required minLength={5} />
                  </label>
                </Form>
              )}
            </article>
          ))}
        </section>
        {calendar(
          (availability.data ?? []).map((r) => ({
            id: r.id,
            category: "RESERVAS",
            title:
              (areas.find((a) => a.id === r.area_id)?.name ?? "Espacio") +
              " · " +
              date(r.starts_at) +
              " / " +
              date(r.ends_at),
            date: day(r.starts_at),
            href: root + "/espacio/" + r.area_id,
          })),
        )}
        {isAdmin && (
          <details className="property-section">
            <summary>Configurar espacio común</summary>
            <Form op="area" submit="Crear espacio" />
          </details>
        )}
      </>
    );
  } else if (mode === "espacio") {
    const a = areas.find((a) => a.id === id);
    if (!a) notFound();
    body = (
      <>
        <h2>{a.name}</h2>
        <p>{a.description}</p>
        <p>
          Capacidad {a.capacity} · Horario {a.open_hour}:00 a {a.close_hour}:00
          · Duración máxima {a.max_minutes} minutos ·{" "}
          {a.approval_required
            ? "Requiere aprobación"
            : "Aprobación automática"}
        </p>
        <p>
          Uso {cash(a.price_cents)} y depósito {cash(a.deposit_cents)}. Ambos se
          cargan una sola vez a la unidad al aprobar; las cancelaciones
          aceptadas generan créditos, no devoluciones bancarias automáticas.
        </p>
        <h3>Reglamento y restricciones</h3>
        <p className="community-body">{a.rules}</p>
        <p>{a.restrictions}</p>
        <p>
          Cancelación del residente hasta {a.cancellation_hours} horas antes;
          luego requiere administración.
        </p>
        {fileLinks(files.filter((f) => f.area_id === id))}
        {upload("area_id", id!)}
        {a.active && (
          <Form
            op="reserve"
            hidden={{
              area_id: id!,
              area_version: String(a.version),
              request_key: randomUUID(),
            }}
            options={options}
            submit="Solicitar reserva y aceptar cargos"
          >
            <p>
              El horario se verifica en Mendoza. Consultá la disponibilidad y
              respetá días habilitados {JSON.stringify(a.weekdays)}.
            </p>
          </Form>
        )}
        {isAdmin && (
          <Form
            op="area_toggle"
            hidden={{ id: id! }}
            submit={
              a.active ? "Deshabilitar nuevas reservas" : "Habilitar reservas"
            }
          />
        )}
        {isAdmin && (
          <details className="property-section">
            <summary>Editar configuración futura del espacio</summary>
            <p>
              Las reservas existentes conservan sus reglas e importes
              originales.
            </p>
            <Form
              op="area"
              hidden={{ id: id! }}
              entry={{
                ...a,
                price: decimalMoney(String(a.price_cents)),
                deposit: decimalMoney(String(a.deposit_cents)),
              }}
              submit="Actualizar configuración"
            />
          </details>
        )}
        {calendar(
          (availability.data ?? [])
            .filter((r) => r.area_id === id)
            .map((r) => ({
              id: r.id,
              category: "RESERVAS",
              title: date(r.starts_at) + " / " + date(r.ends_at),
              date: day(r.starts_at),
              href: root + "/reservas",
            })),
        )}
      </>
    );
  } else if (mode === "calendario") {
    const [charges, services, bookDocs, plans, tickets, workOrders] =
      await Promise.all([
        read("unit_charges"),
        read("service_accounts"),
        read("book_documents"),
        read("maintenance_plans"),
        read("maintenance_tickets"),
        read("work_orders"),
      ]);
    const rows = [
      ...assemblies
        .filter((a) => a.state !== "DRAFT")
        .map((a) => ({
          id: "a" + a.id,
          category: "ASAMBLEAS",
          title: String(a.title),
          date: day(a.starts_at),
          href: root + "/asamblea/" + a.id,
        })),
      ...(availability.data ?? []).map((r) => ({
        id: "r" + r.id,
        category: "RESERVAS",
        title: String(areas.find((a) => a.id === r.area_id)?.name ?? "Espacio"),
        date: day(r.starts_at),
        href: root + "/espacio/" + r.area_id,
      })),
      ...charges.map((c) => ({
        id: "c" + c.id,
        category: "EXPENSAS",
        title: "Vencimiento autorizado",
        date: String(c.due_on),
        href: "/dashboard/cobranzas",
      })),
      ...services
        .filter((s) => s.next_due_on && !s.archived_at)
        .map((s) => ({
          id: "s" + s.id,
          category: "SERVICIOS",
          title: String(s.name),
          date: String(s.next_due_on),
          href: "/dashboard/servicios-y-pagos/servicio/" + s.id,
        })),
      ...bookDocs
        .filter((d) => d.category === "polizas" && d.expires_on)
        .map((d) => ({
          id: "p" + d.id,
          category: "POLIZAS",
          title: String(d.title),
          date: String(d.expires_on),
          href: "/dashboard/libro/" + d.id,
        })),
      ...plans
        .filter((p) => p.active)
        .map((p) => ({
          id: "m" + p.id,
          category: "MANTENIMIENTO",
          title: String(p.title),
          date: String(p.next_due_on),
          href: "/dashboard/mantenimiento/preventivo",
        })),
      ...tickets
        .filter(
          (t) =>
            t.scheduled_on && !["RESOLVED", "CLOSED"].includes(String(t.state)),
        )
        .map((t) => ({
          id: "t" + t.id,
          category: "MANTENIMIENTO",
          title: String(t.title),
          date: String(t.scheduled_on),
          href: "/dashboard/mantenimiento/incidencia/" + t.id,
        })),
      ...workOrders
        .filter((w) => !["COMPLETED", "CANCELLED"].includes(String(w.state)))
        .map((w) => ({
          id: "w" + w.id,
          category: "TRABAJOS",
          title: String(w.title),
          date: String(w.due_on),
          href: "/dashboard/servicios-y-pagos/trabajos",
        })),
      ...events.map((e) => ({
        id: "e" + e.id,
        category: "EVENTOS",
        title: String(e.title),
        date: day(e.starts_at),
        href: root + "/calendario",
      })),
    ];
    body = (
      <>
        <h2>Calendario centralizado</h2>
        <p>
          Solo se muestran fuentes autorizadas para tu cuenta en el consorcio
          seleccionado.
        </p>
        {calendar(rows)}
        {isAdmin && (
          <details className="property-section">
            <summary>Agregar evento comunitario</summary>
            <Form op="event" submit="Registrar evento" />
          </details>
        )}
      </>
    );
  } else notFound();
  return (
    <div className="community">
      <header>
        <p className="eyebrow">{scope.consortiumName}</p>
        <h1>Comunidad</h1>
      </header>
      <nav className="property-actions" aria-label="Comunidad">
        {[
          ["avisos", "Avisos"],
          ["/dashboard/mantenimiento", "Incidencias"],
          ["reservas", "Reservas"],
          ["calendario", "Calendario"],
          ["asambleas", "Asambleas"],
          ["preferencias", "Preferencias"],
        ].map(([path, title]) => (
          <Link
            key={path}
            className="outline"
            href={path.startsWith("/") ? path : root + "/" + path}
          >
            {title}
          </Link>
        ))}
      </nav>
      {body}
    </div>
  );
}
