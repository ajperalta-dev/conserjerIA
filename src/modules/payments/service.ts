import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
export function paymentService() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key)
    throw Error("Falta la configuración de servidor para cobranzas.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
