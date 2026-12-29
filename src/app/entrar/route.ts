import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/integrations/supabase/server";
import {
  portalProfileRoles,
  portalProfileSchema,
} from "../../modules/identity/portal-profile";

export async function GET(request: NextRequest) {
  const profile = portalProfileSchema.safeParse(
    request.nextUrl.searchParams.get("perfil"),
  );
  if (!profile.success)
    return NextResponse.redirect(new URL("/acceso", request.url));
  const client = await serverClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/acceso", request.url));
  const { data: members, error } = await client
    .from("consortium_members")
    .select("consortium_id")
    .eq("user_id", user.id)
    .in("role", portalProfileRoles[profile.data]);
  if (error)
    return NextResponse.redirect(new URL("/acceso?error=verificacion", request.url));
  if (!members?.length) {
    if (profile.data === "ADMIN") {
      const { data: organizationAdmins, error: organizationError } = await client
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .eq("role", "ADMIN");
      if (organizationError)
        return NextResponse.redirect(new URL("/acceso?error=verificacion", request.url));
      if (organizationAdmins?.length)
        return NextResponse.redirect(new URL("/seleccionar?perfil=ADMIN", request.url));
      const { data: platformAdmin, error: platformError } = await client.rpc("is_platform_admin");
      if (platformError)
        return NextResponse.redirect(new URL("/acceso?error=verificacion", request.url));
      if (platformAdmin)
        return NextResponse.redirect(new URL("/superadmin", request.url));
    }
    return NextResponse.redirect(new URL("/acceso?error=perfil", request.url));
  }
  const { data: consortiums, error: consortiumError } = await client
    .from("consortiums")
    .select("id")
    .in("id", members.map(member => member.consortium_id))
    .is("archived_at", null);
  if (consortiumError)
    return NextResponse.redirect(new URL("/acceso?error=verificacion", request.url));
  if (!consortiums?.length)
    return NextResponse.redirect(new URL("/seleccionar?perfil=" + profile.data, request.url));
  const selected = consortiums?.find(consortium => consortium.id === request.cookies.get("consortium")?.value) ?? (consortiums?.length === 1 ? consortiums[0] : undefined);
  if (!selected)
    return NextResponse.redirect(new URL(`/seleccionar?perfil=${profile.data}`, request.url));
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.set("consortium", selected.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
