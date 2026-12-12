import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/integrations/supabase/server";
export async function GET(request: NextRequest) {
  const client = await serverClient();
  const { data: { user } } = await client.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/acceso", request.url));
  const { data: members, error } = await client.from("consortium_members").select("consortium_id").eq("user_id", user.id);
  if (error || !members?.length) return NextResponse.redirect(new URL("/cuenta", request.url));
  const { data: consortiums } = await client.from("consortiums").select("id").in("id", members.map(member => member.consortium_id)).is("archived_at", null);
  const selected = consortiums?.find(consortium => consortium.id === request.cookies.get("consortium")?.value) ?? (consortiums?.length === 1 ? consortiums[0] : undefined);
  if (!selected) return NextResponse.redirect(new URL("/seleccionar", request.url));
  const response = NextResponse.redirect(new URL("/dashboard", request.url));
  response.cookies.set("consortium", selected.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
