import Link from "next/link";
import { Brand } from "@/components/brand";
import { AuthForm } from "@/components/auth-form";
export default async function Access({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <main className="access-page">
      <aside className="access-story"><Brand /><div><span className="access-eyebrow">TU EDIFICIO, EN UN SOLO LUGAR</span><h1>Todo en orden.<br />Más cerca de casa.</h1><p>Administración inteligente de edificios, con información clara y acceso seguro a tu consorcio.</p></div><Link href="/vista-previa">Explorar la demo Pellegrini 802</Link></aside>
      <section className="access-card"><span className="access-eyebrow">CONSERJERIA</span><h2>Tu espacio de administración</h2><p className="muted">Ingresá o creá tu cuenta para empezar.</p>
      {params.error === "verificacion" && (
        <p role="alert" className="demo-note">
          El enlace no se pudo verificar o venció. Volvé a solicitar un magic
          link o revisá que abriste el email más reciente.
        </p>
      )}
      <AuthForm />
      <Link className="outline" href="/vista-previa">
        Recorrer la vista previa
      </Link>
      </section>
    </main>
  );
}
