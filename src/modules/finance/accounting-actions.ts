"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireScope } from "@/modules/identity/context";
import { serverClient } from "@/integrations/supabase/server";
import { assertBalanced } from "./accounting";
import type { Json } from "@/types/database";
import type { ActionResult } from "@/modules/properties/actions";
import { assertPlanFeature } from "@/modules/saas/access";
export async function accountingAction(
  _: ActionResult,
  form: FormData,
): Promise<ActionResult> {
  const scope = await requireScope(),
    db = await serverClient();
  try {
    await assertPlanFeature("accounting.manage", scope.consortium_id);
    let op = z
      .enum([
        "account",
        "post",
        "reverse",
        "approve",
        "close",
        "reopen",
        "source",
      ])
      .parse(form.get("operation"));
    const p: Record<string, Json> = Object.fromEntries(
      [...form].filter((e): e is [string, string] => typeof e[1] === "string"),
    );
    if (op === "source") {
      const source = z
        .enum(["account_entries", "payable_movements"])
        .parse(form.get("source"));
      const id = z.uuid().parse(form.get("id"));
      const result = await db
        .from(source)
        .select("*")
        .eq("id", id)
        .eq("consortium_id", scope.consortium_id)
        .single();
      if (result.error || !result.data) throw Error("Movimiento no autorizado");
      const row = result.data as unknown as {
        amount_cents: number;
        effective_on?: string;
        created_at?: string;
      };
      p.effective_on =
        row.effective_on ??
        new Date(row.created_at!).toLocaleDateString("en-CA", {
          timeZone: "America/Argentina/Mendoza",
        });
      p.source_key = source + ":" + id;
      p.lines = [
        {
          account_id: z.uuid().parse(form.get("debit")),
          debit_cents: String(row.amount_cents),
          credit_cents: "0",
        },
        {
          account_id: z.uuid().parse(form.get("credit")),
          debit_cents: "0",
          credit_cents: String(row.amount_cents),
        },
      ];
      op = "post";
    } else if (op === "post") {
      p.lines = JSON.parse(String(form.get("lines"))) as Json;
      p.source_key = "manual:" + z.uuid().parse(form.get("request_key"));
    }
    if (op === "post")
      assertBalanced(
        p.lines as unknown as Parameters<typeof assertBalanced>[0],
      );
    // Only business payload is stored so retries do not depend on form framework fields.
    const payload =
      op === "post"
        ? {
            effective_on: p.effective_on,
            memo: p.memo,
            source_key: p.source_key,
            lines: p.lines,
          }
        : op === "account"
          ? { code: p.code, name: p.name, kind: p.kind }
          : op === "reverse"
            ? { id: p.id, effective_on: p.effective_on, memo: p.memo }
            : { month: p.month, reason: p.reason };
    const { error } = await db.rpc("accounting_command", {
      cid: scope.consortium_id,
      op,
      p: payload,
    });
    if (error) throw Error(error.message.slice(0, 220));
    revalidatePath("/dashboard", "layout");
    return { message: "Operación contable registrada." };
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Operación inválida" };
  }
}
