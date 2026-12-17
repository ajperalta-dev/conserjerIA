export type ResidentEntry = { unit_id: string; kind: string; amount_cents: string; effective_on: string };
export function unitBalances(entries: ResidentEntry[], today: string) {
  const balances = new Map<string, bigint>();
  for (const entry of entries) {
    if (entry.effective_on > today) continue;
    const amount = BigInt(entry.amount_cents);
    balances.set(entry.unit_id, (balances.get(entry.unit_id) ?? 0n) + (entry.kind === "DEBIT" ? amount : -amount));
  }
  let debt = 0n;
  let credit = 0n;
  for (const amount of balances.values()) {
    if (amount > 0n) debt += amount;
    else credit -= amount;
  }
  return { balances, debt, credit };
}
export const ticketLabels: Record<string, string> = {
 OPEN:"Abierta", IN_PROGRESS:"En seguimiento", WAITING_APPROVAL:"Esperando aprobación",
 SCHEDULED:"Programada", RESOLVED:"Resuelta", CLOSED:"Cerrada",
};
export const proofLabels: Record<string, string> = {
 pending:"En revisión", accepted:"Aceptado", rejected:"Rechazado",
};
