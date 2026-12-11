import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
export default async function Access({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return (
    <main className="gate">
      <h1>Acceso al área privada</h1>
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
    </main>
  );
}
