"use server";
import { serverClient } from "@/integrations/supabase/server";
import { redirect } from "next/navigation";
import { z } from "zod";
export async function authenticate(_: string, form: FormData) {
  const mode = z.enum(["password", "signup", "magic", "recovery"]).safeParse(form.get("mode"));
  const email = z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((value) => value.toLowerCase())
    .safeParse(form.get("email"));
  if (!mode.success) return "Elegí una opción de acceso.";
  if (!email.success) return "Ingresá un email válido.";
  let authenticated = false;
  try {
    const client = await serverClient();
    const redirectTo = process.env.APP_URL
      ? new URL("/auth/callback", process.env.APP_URL).toString()
      : null;
    if (mode.data === "password") {
      const password = z.string().min(8).max(128).safeParse(form.get("password"));
      if (!password.success)
        return "La contraseña debe tener al menos 8 caracteres.";
      const { error } = await client.auth.signInWithPassword({
        email: email.data,
        password: password.data,
      });
      if (error)
        return "No se pudo iniciar sesión. Revisá tus datos y la confirmación de email.";
      authenticated = true;
    } else if (mode.data === "signup") {
      const password = z.string().min(12).max(128).safeParse(form.get("password"));
      const confirmation = z.string().safeParse(form.get("password_confirmation"));
      if (!password.success)
        return "Para crear una cuenta, usá una contraseña de 12 a 128 caracteres.";
      if (!confirmation.success || confirmation.data !== password.data)
        return "Las contraseñas no coinciden.";
      if (!redirectTo) return "Falta configurar APP_URL para confirmar tu email.";
      const { data, error } = await client.auth.signUp({
        email: email.data,
        password: password.data,
        options: { emailRedirectTo: redirectTo },
      });
      if (error)
        return "No se pudo crear la cuenta. Verificá los datos, que el registro esté habilitado y que el callback de producción esté autorizado en Supabase.";
      if (!data.session)
        return "Si el email puede registrarse, recibirás un correo para confirmar la cuenta. Revisá también spam.";
      authenticated = true;
    } else {
      if (!redirectTo) return "Falta configurar APP_URL en el servidor.";
      const result = mode.data === "recovery"
        ? await client.auth.resetPasswordForEmail(email.data, { redirectTo })
        : await client.auth.signInWithOtp({
            email: email.data,
            options: { shouldCreateUser: false, emailRedirectTo: redirectTo },
          });
      if (result.error)
        return "No se pudo procesar la solicitud. Intentá nuevamente más tarde.";
      return mode.data === "recovery"
        ? "Si la cuenta está habilitada, recibirás un email para recuperar el acceso."
        : "Si la cuenta ya existe, recibirás un magic link de un solo uso. Revisá también spam.";
    }
  } catch {
    return "No se pudo conectar con Supabase. Revisá la configuración del servidor.";
  }
  if (!authenticated) return "No se pudo completar el acceso.";
  redirect("/seleccionar");
}
