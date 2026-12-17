import { serverClient } from "@/integrations/supabase/server";
import {
  buildLedgerReport,
  reportDateBounds,
  type ReportFilters,
} from "./reporting";

const PAGE_SIZE = 250;

export async function loadLedgerReport(consortiumId: string, filters: ReportFilters) {
  const db = await serverClient();
  const bounds = reportDateBounds(filters);
  const entries: { id: string; effective_on: string }[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await db
      .from("journal_entries")
      .select("id,effective_on")
      .eq("consortium_id", consortiumId)
      .gte("effective_on", bounds.from)
      .lte("effective_on", bounds.to)
      .order("effective_on", { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error || !data) throw new Error("No se pudo consultar el libro diario.");
    entries.push(...data);
    if (data.length < PAGE_SIZE) break;
  }

  const accountsResult = await db
    .from("chart_of_accounts")
    .select("id,code,name,kind")
    .eq("consortium_id", consortiumId)
    .order("code", { ascending: true });
  if (accountsResult.error || !accountsResult.data)
    throw new Error("No se pudo consultar el plan de cuentas.");

  const lines: {
    entry_id: string;
    account_id: string;
    debit_cents: number;
    credit_cents: number;
  }[] = [];
  const entryIds = entries.map((entry) => entry.id);
  for (let chunk = 0; chunk < entryIds.length; chunk += 100) {
    const ids = entryIds.slice(chunk, chunk + 100);
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await db
        .from("journal_lines")
        .select("entry_id,account_id,debit_cents,credit_cents")
        .eq("consortium_id", consortiumId)
        .in("entry_id", ids)
        .order("entry_id", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);
      if (error || !data)
        throw new Error("No se pudieron consultar los mayores contables.");
      lines.push(...data);
      if (data.length < PAGE_SIZE) break;
    }
  }

  return buildLedgerReport(accountsResult.data, entries, lines, filters);
}
