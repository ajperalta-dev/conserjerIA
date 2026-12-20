"use server";
import { serverClient } from "@/integrations/supabase/server";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  portalProfileRoles,
  portalProfileSchema,
} from "../../modules/identity/portal-profile";
import { cookies } from "next/headers";

export async function authenticate(_: string, form: FormData) {
  const mode = z.enum(["password", "signup", "recovery", "resend"]).safeParse(form.get("mode"));
  const email = z
    .string()
    .trim()
    .email()
    .max(254)
    .transform((value) => value.toLowerCase())
    .safeParse(form.get("email"));
  if (!mode.success) return "Elegí una opción de acceso.";
  if (!email.success) return "Ingresá un email válido.";
  const profile = portalProfileSchema.safeParse(form.get("portal_profile"));
  if (mode.data === "password" && !profile.success)
    return "Elegí si ingresás como administrador, propietario, inquilino o colaborador.";
  let authenticated = false;
  let destination: string | null = null;
  try {
    const client = await serverClient();
    const redirectTo = process.env.APP_URL
      ? new URL("/auth/callback", process.env.APP_URL).toString()
      : null;
    if (mode.data === "password") {
      if (!profile.success)
        return "Elegí si ingresás como administrador, propietario, inquilino o colaborador.";
      const password = z.string().min(1).max(128).safeParse(form.get("password"));
      if (!password.success)
        return "Ingresá tu contraseña.";
      const { data, error } = await client.auth.signInWithPassword({
        email: email.data,
        password: password.data,
      });
      if (error) {
        if (error.code === "email_not_confirmed") return "Confirmá tu email antes de ingresar. Revisá tu bandeja de entrada y spam.";
        if (error.status === 429) return "Demasiados intentos. Esperá unos minutos antes de volver a ingresar.";
        return "El email o la contraseña no son correctos. Si no recordás tu contraseña, usá la opción de recuperación.";
      }
      const userId = data.user?.id;
      if (!userId) return "No se pudo verificar la cuenta. Intentá nuevamente.";
      const { data: membership, error: membershipError } = await client
        .from("consortium_members")
        .select("consortium_id")
        .eq("user_id", userId)
        .in("role", portalProfileRoles[profile.data]);
      if (membershipError) {
        await client.auth.signOut({ scope: "local" });
        return "No pudimos verificar tus permisos. Intentá nuevamente más tarde.";
      }
      let authorized = !!membership?.length;
      if (!authorized && profile.data === "ADMIN") {
        const { data: organizationMembership, error: organizationError } = await client
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", userId)
          .eq("role", "ADMIN");
        if (organizationError) {
          await client.auth.signOut({ scope: "local" });
          return "No pudimos verificar tus permisos. Intentá nuevamente más tarde.";
        }
        authorized = !!organizationMembership?.length;
        if (!authorized) {
          const { data: platformAdmin, error: platformError } = await client.rpc("is_platform_admin");
          if (platformError) {
            await client.auth.signOut({ scope: "local" });
            return "No pudimos verificar tus permisos. Intentá nuevamente más tarde.";
          }
          if (platformAdmin) {
            destination = "/superadmin";
            authorized = true;
          }
        }
      }
      if (!authorized) destination = "/acceso?error=perfil";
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
      destination = "/acceso?estado=registro-listo";
    } else if (mode.data === "resend") {
      if (!redirectTo) return "El envío de correos no está disponible en este momento.";
      const { error } = await client.auth.resend({ type: "signup", email: email.data, options: { emailRedirectTo: redirectTo } });
      return error ? "No pudimos reenviar el correo. Esperá unos minutos e intentá nuevamente." : "Si la cuenta necesita confirmación, recibirás un nuevo correo. Revisá también spam.";
    } else {
      if (!redirectTo) return "Falta configurar APP_URL en el servidor.";
      const result = await client.auth.resetPasswordForEmail(email.data, { redirectTo: `${redirectTo}?flow=recovery` });
      if (result.error) return result.error.status === 429
        ? "Esperá unos minutos antes de solicitar otro correo."
        : "No pudimos enviar el correo. Intentá nuevamente más tarde.";
      return "Si existe una cuenta con ese email, recibirás un enlace de recuperación. Revisá también spam.";
    }
  } catch {
    return "No se pudo conectar con Supabase. Revisá la configuración del servidor.";
  }
  if (destination) redirect(destination);
  if (!authenticated) return "No se pudo completar el acceso.";
  redirect(`/entrar?perfil=${mode.data === "password" && profile.success ? profile.data : ""}`);
}

export async function continueWithProfile(form: FormData) {
  const profile = portalProfileSchema.safeParse(form.get("portal_profile"));
  if (!profile.success) redirect("/acceso?error=perfil");
  const client = await serverClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) redirect("/acceso");
  const { data, error } = await client
    .from("consortium_members")
    .select("consortium_id")
    .eq("user_id", user.id)
    .in("role", portalProfileRoles[profile.data]);
  if (error) redirect("/acceso?error=verificacion");
  if (!data?.length && profile.data === "ADMIN") {
    const { data: organizationMembership, error: organizationError } = await client
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("role", "ADMIN");
    if (organizationError) redirect("/acceso?error=verificacion");
    if (organizationMembership?.length)
      redirect("/seleccionar?perfil=ADMIN");
    const { data: platformAdmin, error: platformError } = await client.rpc("is_platform_admin");
    if (platformError) redirect("/acceso?error=verificacion");
    if (platformAdmin) redirect("/superadmin");
  }
  if (!data?.length) redirect("/acceso?error=perfil");
  redirect(`/entrar?perfil=${profile.data}`);
}

export async function signOutCurrent() {
  const client = await serverClient();
  await client.auth.signOut({ scope: "local" });
  (await cookies()).delete("consortium");
  redirect("/acceso");
}

export async function resetPassword(_: string, form: FormData) {
  const password = z.string().min(12).max(128).safeParse(form.get("password"));
  if (!password.success) return "Usá entre 12 y 128 caracteres.";
  if (password.data !== form.get("password_confirmation")) return "Las contraseñas no coinciden.";
  try {
    const client = await serverClient();
    const { data: { user } } = await client.auth.getUser();
    if (!user) return "El enlace venció. Solicitá nuevamente la recuperación.";
    const { error } = await client.auth.updateUser({ password: password.data });
    if (error) return "No se pudo cambiar la contraseña. Solicitá un enlace nuevo e intentá con una contraseña diferente.";
  } catch { return "No se pudo conectar. Intentá nuevamente."; }
  redirect("/acceso?estado=contrasena-actualizada");
}
