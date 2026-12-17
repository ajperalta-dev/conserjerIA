import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { BookViewer } from "@/modules/book/viewer";
import { VersionUpload } from "@/modules/book/upload";
import { Disclosure, OperationForm } from "@/modules/properties/forms";
import { saveBook } from "@/modules/book/actions";
import { bookPath, categories } from "@/modules/book/model";
import { propertyWorkspace } from "@/modules/properties/repository";
import { requirePlanFeature } from "@/modules/saas/access";
import { currentDate } from "@/modules/properties/fields";
import type { Database } from "@/types/database";
type Document = Database["public"]["Tables"]["book_documents"]["Row"];
type Option = { id: string; name: string };
type Filters = Record<string, string | string[] | undefined>;
const label = (value: string) =>
  categories[value as keyof typeof categories] ?? value;
function Metadata({
  doc,
  units,
  references,
}: {
  doc?: Document;
  units: Option[];
  references: Option[];
}) {
  return (
    <OperationForm
      action={saveBook}
      hidden={{
        operation: doc ? "edit" : "create",
        ...(doc ? { id: doc.id } : {}),
      }}
      submit={doc ? "Guardar ficha" : "Crear documento"}
    >
      <div className="property-fields">
        <label>
          Título
          <input
            name="title"
            defaultValue={doc?.title}
            maxLength={160}
            required
          />
        </label>
        <label>
          Categoría
          <select
            name="category"
            defaultValue={doc?.category ?? "arquitectura"}
          >
            {Object.entries(categories).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Carpeta
          <input
            name="folder"
            defaultValue={doc?.folder}
            placeholder="Ej. Edificio / Planos"
            maxLength={160}
          />
        </label>
        <label>
          Etiquetas separadas por coma
          <input
            name="tags"
            defaultValue={doc?.tags.join(", ")}
            maxLength={500}
          />
        </label>
        <label>
          Vencimiento
          <input
            type="date"
            name="expires_on"
            defaultValue={doc?.expires_on ?? ""}
          />
        </label>
        <label>
          Unidad
          <select name="unit_id" defaultValue={doc?.unit_id ?? ""}>
            <option value="">Consorcio</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Proveedor o activo
          <select name="reference_id" defaultValue={doc?.reference_id ?? ""}>
            <option value="">Sin referencia</option>
            {references.map((ref) => (
              <option key={ref.id} value={ref.id}>
                {ref.name}
              </option>
            ))}
          </select>
        </label>
      </div>
    </OperationForm>
  );
}
const normalize = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function safe(filter: Filters, key: string) {
  return typeof filter[key] === "string" ? filter[key] : "";
}
export default async function BookPage({
  params,
  searchParams,
}: {
  params: Promise<{ ruta?: string[] }>;
  searchParams: Promise<Filters>;
}) {
  await requirePlanFeature("documents.manage");
  const [{ ruta = [] }, filters, ws] = await Promise.all([
    params,
    searchParams,
    propertyWorkspace(),
  ]);
  if (ruta.length > 1 || (ruta[0] && !z.uuid().safeParse(ruta[0]).success))
    notFound();
  const { client, scope, isAdmin } = ws;
  const target = scope.consortium_id;
  const [unitRows, refRows] = await Promise.all([
    client.from("units").select("id,name").eq("consortium_id", target),
    client
      .from("book_references")
      .select("id,name,kind,details")
      .eq("consortium_id", target),
  ]);
  if (unitRows.error || refRows.error)
    throw Error("No se pudieron consultar las referencias.");
  const units = unitRows.data;
  const refs = refRows.data;
  const refsOptions = refs.map((item) => ({
    ...item,
    name: item.name + " · " + item.kind,
  }));
  if (!ruta[0]) {
    let query = client
      .from("book_documents")
      .select("*")
      .eq("consortium_id", target)
      .order("folder")
      .order("title");
    const category = safe(filters, "categoria");
    if (category && Object.hasOwn(categories, category))
      query = query.eq("category", category);
    const { data, error } = await query;
    if (error) throw Error("No se pudo consultar el Libro Digital.");
    const folders = Array.from(
      new Set(data.map((doc) => doc.folder).filter(Boolean)),
    );
    const folder = safe(filters, "carpeta");
    const q = normalize(safe(filters, "q").trim());
    const today = currentDate();
    const expiry = safe(filters, "estado");
    const results = data.filter(
      (doc) =>
        (!folder || folder === doc.folder) &&
        (!q ||
          normalize(
            [doc.title, doc.folder, label(doc.category), ...doc.tags].join(" "),
          ).includes(q)) &&
        (!expiry ||
          (expiry === "vencido"
            ? !!doc.expires_on && doc.expires_on < today
            : !!doc.expires_on && doc.expires_on >= today)),
    );
    const list = safe(filters, "vista") === "lista";
    return (
      <>
        <h1>Libro Digital del Edificio</h1>
        <p className="muted">{scope.consortiumName}</p>
        {isAdmin && (
          <div className="property-actions">
            <Disclosure title="Nuevo documento">
              <Metadata units={units} references={refsOptions} />
            </Disclosure>
            <Disclosure title="Registrar proveedor o activo">
              <OperationForm
                action={saveBook}
                hidden={{ operation: "reference" }}
              >
                <label>
                  Tipo
                  <select name="kind">
                    <option value="activo">Activo</option>
                    <option value="proveedor">Proveedor</option>
                  </select>
                </label>
                <label>
                  Nombre
                  <input name="name" required maxLength={160} />
                </label>
                <label>
                  Ficha
                  <textarea name="details" maxLength={1000} />
                </label>
              </OperationForm>
            </Disclosure>
          </div>
        )}
        <form className="property-fields property-section" method="get">
          <label>
            Buscar
            <input
              name="q"
              defaultValue={safe(filters, "q")}
              placeholder="Título o etiqueta"
            />
          </label>
          <label>
            Categoría
            <select name="categoria" defaultValue={category}>
              <option value="">Todas</option>
              {Object.entries(categories).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label>
            Carpeta
            <select name="carpeta" defaultValue={folder}>
              <option value="">Todas</option>
              {folders.map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label>
            Estado
            <select name="estado" defaultValue={expiry}>
              <option value="">Todos</option>
              <option value="vigente">Con vencimiento vigente</option>
              <option value="vencido">Vencido</option>
            </select>
          </label>
          <label>
            Vista
            <select name="vista" defaultValue={list ? "lista" : "tarjetas"}>
              <option value="tarjetas">Tarjetas</option>
              <option value="lista">Listado</option>
            </select>
          </label>
          <button className="outline">Aplicar filtros</button>
        </form>
        {!results.length ? (
          <p className="property-section">
            No hay documentos para estos filtros.
          </p>
        ) : list ? (
          <div className="property-table">
            <table>
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Categoría</th>
                  <th>Carpeta</th>
                  <th>Vencimiento</th>
                </tr>
              </thead>
              <tbody>
                {results.map((doc) => (
                  <tr key={doc.id}>
                    <td>
                      <Link href={bookPath + "/" + doc.id}>{doc.title}</Link>
                    </td>
                    <td>{label(doc.category)}</td>
                    <td>{doc.folder || "General"}</td>
                    <td>{doc.expires_on ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="property-cards">
            {results.map((doc) => (
              <article className="property-section" key={doc.id}>
                <p className="muted">
                  {label(doc.category)} · {doc.folder || "General"}
                </p>
                <h2>
                  <Link href={bookPath + "/" + doc.id}>{doc.title}</Link>
                </h2>
                {doc.tags.length > 0 && <p>{doc.tags.join(" · ")}</p>}
                {doc.expires_on && <p>Vence {doc.expires_on}</p>}
              </article>
            ))}
          </div>
        )}
      </>
    );
  }
  const id = ruta[0];
  const [document, versions, grants, people, events] = await Promise.all([
    client
      .from("book_documents")
      .select("*")
      .eq("id", id)
      .eq("consortium_id", target)
      .maybeSingle(),
    client
      .from("book_versions")
      .select("*")
      .eq("document_id", id)
      .eq("consortium_id", target)
      .order("created_at", { ascending: false })
      .order("id"),
    isAdmin
      ? client
          .from("book_permissions")
          .select("user_id")
          .eq("document_id", id)
          .eq("consortium_id", target)
      : null,
    isAdmin
      ? client
          .from("residents")
          .select("user_id,name")
          .eq("consortium_id", target)
          .is("archived_at", null)
          .not("user_id", "is", null)
      : null,
    isAdmin
      ? client
          .from("book_events")
          .select("*")
          .eq("document_id", id)
          .eq("consortium_id", target)
          .order("created_at", { ascending: false })
          .limit(50)
      : null,
  ]);
  const doc = document.data;
  if (!doc) notFound();
  if (versions.error || grants?.error || people?.error || events?.error)
    throw Error("No se pudo consultar el documento.");
  const requested = safe(filters, "version");
  const selected = requested
    ? versions.data.find((entry) => entry.id === requested)
    : versions.data[0];
  if (requested && !selected) notFound();
  const plan = ["arquitectura", "mensura"].includes(doc.category);
  const markers =
    selected && plan
      ? await client
          .from("book_markers")
          .select("*")
          .eq("version_id", selected.id)
          .eq("consortium_id", target)
      : null;
  if (markers?.error) throw Error("No se pudieron consultar los marcadores.");
  const access = bookPath + "/archivo/" + selected?.id;
  return (
    <>
      <Link href={bookPath}>‹ Libro Digital del Edificio</Link>
      <h1>{doc.title}</h1>
      {isAdmin && selected && <Link className="outline" href={bookPath+"/ia/"+selected.id}>Procesar con IA</Link>}
      <p className="muted">
        {label(doc.category)} · {doc.folder || "General"}
        {doc.expires_on && " · Vence " + doc.expires_on}
      </p>
      <div className="property-section">
        <h2>{plan ? "Visor de planos" : "Vista previa"}</h2>
        {selected ? (
          <>
            <div className="book-toolbar">
              <form method="get">
                <label>
                  Versión{" "}
                  <select name="version" defaultValue={selected.id}>
                    {versions.data.map((item, index) => (
                      <option value={item.id} key={item.id}>
                        v{versions.data.length - index} · {item.file_name}
                      </option>
                    ))}
                  </select>
                </label>{" "}
                <button className="outline">Abrir versión</button>
              </form>
              <a className="outline" href={access + "?modo=descarga"}>
                Descarga segura
              </a>
            </div>
            <BookViewer
              key={selected.id}
              id={selected.id}
              mime={selected.mime}
              url={access}
              plan={plan}
              editable={isAdmin}
              markers={markers?.data ?? []}
              units={units}
              assets={refs.filter((ref) => ref.kind === "activo")}
            />
          </>
        ) : (
          <p>El archivo original todavía no se cargó.</p>
        )}
        {isAdmin && (
          <Disclosure title="Cargar archivo o nueva versión">
            <VersionUpload id={doc.id} />
          </Disclosure>
        )}
      </div>
      {isAdmin && (
        <>
          <Disclosure title="Editar metadatos">
            <Metadata doc={doc} units={units} references={refsOptions} />
          </Disclosure>
          <Disclosure title="Permisos por documento">
            <p>
              Para documentos ligados a una unidad, el residente también
              necesita acceso vigente a esa unidad.
            </p>
            {people?.data.filter(
              (person) =>
                !grants?.data.some((grant) => grant.user_id === person.user_id),
            ).length ? (
              <OperationForm
                action={saveBook}
                hidden={{ operation: "grant", id: doc.id }}
                submit="Otorgar acceso"
              >
                <label>
                  Residente
                  <select name="user_id" required>
                    <option value="">Elegir</option>
                    {people.data
                      .filter(
                        (person) =>
                          !grants?.data.some(
                            (grant) => grant.user_id === person.user_id,
                          ),
                      )
                      .map((person) => (
                        <option
                          key={person.user_id}
                          value={person.user_id ?? ""}
                        >
                          {person.name}
                        </option>
                      ))}
                  </select>
                </label>
              </OperationForm>
            ) : (
              <p>
                No hay cuentas de residentes disponibles para otorgar acceso.
              </p>
            )}
            {grants?.data.map((grant) => (
              <OperationForm
                key={grant.user_id}
                action={saveBook}
                hidden={{
                  operation: "revoke",
                  id: doc.id,
                  user_id: grant.user_id,
                }}
                submit="Revocar acceso"
                outline
              >
                <p>
                  {people?.data.find(
                    (person) => person.user_id === grant.user_id,
                  )?.name ?? "Cuenta vinculada"}
                </p>
              </OperationForm>
            ))}
          </Disclosure>
          <Disclosure title="Historial y accesos">
            {events?.data.length ? (
              <div className="property-table">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Evento</th>
                      <th>Cuenta</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.data.map((event) => (
                      <tr key={event.id}>
                        <td>
                          {new Date(event.created_at).toLocaleString("es-AR", {
                            timeZone: "America/Argentina/Mendoza",
                          })}
                        </td>
                        <td>{event.action}</td>
                        <td>{event.actor_id ?? "Sistema"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p>Sin actividad registrada.</p>
            )}
          </Disclosure>
        </>
      )}
    </>
  );
}

export const metadata = { title: "Libro Digital · ConserjerIA" };
