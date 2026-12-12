import { NextResponse, type NextRequest } from "next/server";
import { serverClient } from "@/integrations/supabase/server";
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  if (!code)
    return NextResponse.redirect(new URL(request.nextUrl.searchParams.get("flow") === "recovery" ? "/auth/complete?flow=recovery" : "/auth/complete", request.url));
  if (code) {
    const client = await serverClient();
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(request.nextUrl.searchParams.get("flow") === "recovery" ? "/acceso/nueva-contrasena" : "/seleccionar", request.url));
  }
  return NextResponse.redirect(
    new URL("/acceso?error=verificacion", request.url),
  );
}
