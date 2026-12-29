import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ArrowRight, Building2, CircleHelp, Plus, ShieldCheck } from "lucide-react";
import { Brand } from "@/components/brand";
import { serverClient } from "@/integrations/supabase/server";
import { selectScope } from "@/app/cuenta/actions";
import { OperationForm } from "@/modules/properties/forms";
import { portalProfileLabels, portalProfileRoles, portalProfileSchema } from "@/modules/identity/portal-profile";
import "@/modules/properties/properties.css";
import { EnterButton } from "./enter-button";
import "./selection.css";

const roleLabels: Record<string, string> = {
  ADMIN: "Administrador", OWNER: "Propietario", TENANT: "Inquilino",
  ACCOUNTANT: "Contador", BOARD_MEMBER: "Consejo", MAINTENANCE: "Mantenimiento",
};

export default async function Select({ searchParams }: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const client = await serverClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) redirect("/acceso");

  const profile = portalProfileSchema.safeParse(params.perfil);
  if (params.perfil !== undefined && !profile.success) redirect("/acceso?error=perfil");
  let memberships = client.from("consortium_members").select("consortium_id,role").eq("user_id", user.id);
  if (profile.success) memberships = memberships.in("role", portalProfileRoles[profile.data]);
  const [memberResult, organizations, admins] = await Promise.all([
    memberships,
    client.from("organizations").select("id,name").order("name"),
    !profile.success || profile.data === "ADMIN"
      ? client.from("organization_members").select("organization_id").eq("user_id", user.id).eq("role", "ADMIN")
      : { data: [], error: null },
  ]);
  const members = new Map(memberResult.data?.map(({ consortium_id, role }) => [consortium_id, role]));
  const consortiums = members.size
    ? await client.from("consortiums").select("id,organization_id,name")
        .in("id", [...members.keys()]).is("archived_at", null).order("name").order("id")
    : { data: [], error: null };
  const failed = memberResult.error || organizations.error || admins.error || consortiums.error;
  const options = consortiums.data ?? [];
  const orgNames = new Map(organizations.data?.map(({ id, name }) => [id, name]));
  const adminOrgs = (organizations.data ?? []).filter(({ id }) =>
    admins.data?.some(({ organization_id }) => organization_id === id));

  return (
    <main className="scope-page">
      <header className="scope-header">
        <Brand />
        <Link href="/acceso"><ArrowLeft size={16} aria-hidden="true" /> Cambiar perfil</Link>
      </header>

      <div className="scope-content">
        <div className="scope-intro">
          <span className="scope-icon"><Building2 size={24} aria-hidden="true" /></span>
          <h1>Elegí un consorcio</h1>
          <p>Seleccioná el consorcio al que querés ingresar.</p>
          {profile.success && <p className="scope-profile"><ShieldCheck size={16} aria-hidden="true" /> Perfil: {portalProfileLabels[profile.data]}</p>}
        </div>

        {params.error === "seleccion" && !failed && (
          <p className="scope-alert" role="alert">Ese consorcio no está disponible para tu perfil. Elegí una opción del listado.</p>
        )}
        {params.error === "consulta" && !failed && (
          <p className="scope-alert" role="alert">No pudimos verificar el acceso. Volvé a intentar.</p>
        )}

        {failed ? (
          <section className="scope-card scope-message" role="alert">
            <h2>No pudimos cargar tus consorcios</h2>
            <p>Volvé a intentar en unos instantes.</p>
            <form action="/seleccionar" method="get">
              {profile.success && <input type="hidden" name="perfil" value={profile.data} />}
              {params.calendario === "1" && <input type="hidden" name="calendario" value="1" />}
              <button className="primary">Volver a intentar</button>
            </form>
          </section>
        ) : options.length ? (
          <form className="scope-card scope-form" action={selectScope}>
            {profile.success && <input type="hidden" name="portal_profile" value={profile.data} />}
            {params.calendario === "1" && <input type="hidden" name="community_calendar" value="1" />}
            {options.length === 1 && <input type="hidden" name="consortium" value={options[0].id} />}
            <fieldset>
              <legend>{options.length === 1 ? "Tu consorcio" : "Consorcios disponibles"}</legend>
              <div className="scope-options">
                {options.map((option) => {
                  const details = [orgNames.get(option.organization_id), roleLabels[members.get(option.id) ?? ""]].filter(Boolean);
                  const info = <>
                    <span className="scope-option-icon"><Building2 size={20} aria-hidden="true" /></span>
                    <span><strong>{option.name}</strong><small>{details.join(" · ")}</small></span>
                  </>;
                  return options.length === 1
                    ? <div className="scope-option" key={option.id}>{info}</div>
                    : <label className="scope-option" key={option.id}>
                        {info}
                        <input type="radio" name="consortium" value={option.id} required />
                      </label>;
                })}
              </div>
            </fieldset>
            <div className="scope-footer"><EnterButton /></div>
          </form>
        ) : (
          <section className="scope-card scope-message">
            <h2>{adminOrgs.length ? "Creá tu primer consorcio" : "Todavía no tenés un consorcio disponible"}</h2>
            <p>{adminOrgs.length
              ? "Elegí la organización desde la que querés administrarlo."
              : "Si recibiste una invitación de la administración, podés aceptarla desde tu cuenta. Si ya tenés acceso con otro perfil, cambialo arriba."}</p>
            {!adminOrgs.length && <Link className="primary" href="/cuenta">Ir a mi cuenta <ArrowRight size={16} aria-hidden="true" /></Link>}
          </section>
        )}

        {!failed && adminOrgs.length > 0 && (
          <details className="scope-card scope-create" open={options.length === 0}>
            <summary><Plus size={18} aria-hidden="true" /> Crear consorcio</summary>
            {adminOrgs.map((org) => (
              <OperationForm key={org.id} hidden={{ entity: "consortium", operation: "create", organization_id: org.id }} submit="Crear consorcio">
                <label>{org.name} · Nombre del consorcio
                  <input name="name" placeholder="Ej. Consorcio Los Álamos" maxLength={120} required />
                </label>
              </OperationForm>
            ))}
          </details>
        )}

        {Boolean(options.length || adminOrgs.length || failed) && <Link className="scope-account" href="/cuenta"><CircleHelp size={16} aria-hidden="true" /> Mi cuenta e invitaciones</Link>}
      </div>
    </main>
  );
}

export const dynamic = "force-dynamic";
export const metadata = { title: "Elegir consorcio · ConserjerIA", robots: { index: false, follow: false } };
