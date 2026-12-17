"use server";
import { z } from "zod";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { assertPlanFeature } from "@/modules/saas/access";
import { revalidatePath } from "next/cache";
import { bankRowSchema } from "./bank-import";
import type { Json } from "@/types/database";

export async function importBankRows(raw: unknown) {
  try {
    const scope = await requireScope();
    if (scope.role !== "ADMIN") throw Error("Se requiere administración del consorcio.");
    await assertPlanFeature("accounting.manage", scope.consortium_id);
    const rows = z.array(bankRowSchema).min(1).max(500).parse(raw);
    const client = await serverClient();
    // New incremental RPC, isolated until PostgreSQL types are regenerated.
    const rpc = client as unknown as { rpc(name: "pilot_bank_command", args: { cid: string; rows: Json }): Promise<{data: number | null; error: {message: string} | null}> };
    const { data, error } = await rpc.rpc("pilot_bank_command", {cid: scope.consortium_id, rows});
    if (error) throw Error("No se pudo importar. Verificá MFA, duplicados y que los pagos coincidan en fecha e importe.");
    revalidatePath("/dashboard/finanzas");
    return { message: `${data} movimientos importados. Los registros existentes se conservaron.` };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Archivo inválido." };
  }
}
