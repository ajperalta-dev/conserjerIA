export type SnapshotUnit = {
  id: string;
  name: string;
  registry: string;
  group_id: string;
  coefficient: string | number | null;
  amount_cents: string;
  prior_cents: string;
  lines: {
    amount_cents: string;
    rule: { method: string; reason?: string };
    concepts: { concept: string; responsibility: string }[];
  }[];
};
export type FinanceSnapshot = {
  units: SnapshotUnit[];
  total_cents: string;
  period: string;
  due_on: string;
  calculated_at: string;
  instructions: {
    bank?: string;
    cbu?: string;
    alias?: string;
    holder?: string;
  } | null;
  concepts: unknown[];
};
export function snapshot(value: unknown): FinanceSnapshot | null {
  if (
    !value ||
    typeof value !== "object" ||
    !("units" in value) ||
    !Array.isArray(value.units)
  )
    return null;
  return value as FinanceSnapshot;
}
