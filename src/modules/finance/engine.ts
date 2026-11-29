export const states = [
  "DRAFT",
  "PENDING_APPROVAL",
  "APPROVED",
  "PUBLISHED",
  "CLOSED",
  "CANCELLED",
] as const;
export type SettlementState = (typeof states)[number];
export const transitions: Record<SettlementState, readonly SettlementState[]> =
  {
    DRAFT: ["PENDING_APPROVAL", "CANCELLED"],
    PENDING_APPROVAL: ["DRAFT", "APPROVED", "CANCELLED"],
    APPROVED: ["DRAFT", "PUBLISHED", "CANCELLED"],
    PUBLISHED: ["CLOSED"],
    CLOSED: [],
    CANCELLED: [],
  };
export function cents(value: string): bigint {
  const match = /^(-?)(\d{1,12})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match)
    throw Error(
      "Ingresá un importe sin separadores de miles y con hasta dos decimales.",
    );
  return BigInt(match[1] + (match[2] + (match[3] ?? "").padEnd(2, "0")));
}
export function decimalUnits(value: string, places = 6): bigint {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(value.trim());
  if (!match || (match[2]?.length ?? 0) > places)
    throw Error("Coeficiente o ponderación inválidos.");
  return BigInt(match[1] + (match[2] ?? "").padEnd(places, "0"));
}
export function allocate(
  total: bigint,
  weights: { id: string; weight: bigint }[],
): { id: string; cents: bigint }[] {
  if (
    !weights.length ||
    new Set(weights.map((w) => w.id)).size !== weights.length ||
    weights.some((w) => w.weight < 0n)
  )
    throw Error("Ponderaciones inválidas.");
  const denominator = weights.reduce((sum, w) => sum + w.weight, 0n);
  if (denominator <= 0n)
    throw Error("La base de distribución debe ser mayor que cero.");
  const sign = total < 0n ? -1n : 1n,
    absolute = total * sign;
  const shares = weights.map((w) => ({
    id: w.id,
    cents: (absolute * w.weight) / denominator,
    remainder: (absolute * w.weight) % denominator,
  }));
  let residue = absolute - shares.reduce((sum, w) => sum + w.cents, 0n);
  const ranked = [...shares].sort((a, b) =>
    a.remainder === b.remainder
      ? a.id < b.id
        ? -1
        : 1
      : a.remainder > b.remainder
        ? -1
        : 1,
  );
  for (const entry of ranked) {
    if (residue === 0n) break;
    entry.cents++;
    residue--;
  }
  return shares.map((w) => ({ id: w.id, cents: w.cents * sign }));
}
export function coefficientAllocation(
  total: bigint,
  weights: { id: string; percent: string }[],
) {
  const parsed = weights.map((w) => ({
    id: w.id,
    weight: decimalUnits(w.percent),
  }));
  if (
    parsed.some((w) => w.weight > 100000000n) ||
    parsed.reduce((sum, w) => sum + w.weight, 0n) !== 100000000n
  )
    throw Error("Los coeficientes deben sumar exactamente 100 %.");
  return allocate(total, parsed);
}
export function balance(
  entries: { kind: "DEBIT" | "CREDIT" | "PAYMENT"; cents: bigint }[],
) {
  if (entries.some((e) => e.cents <= 0n))
    throw Error("El importe del movimiento debe ser positivo.");
  return entries.reduce(
    (sum, e) => sum + (e.kind === "DEBIT" ? e.cents : -e.cents),
    0n,
  );
}
export function installment(total: bigint, count: number, index: number) {
  if (
    !Number.isInteger(count) ||
    count < 1 ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= count
  )
    throw Error("Cuota inválida.");
  return allocate(
    total,
    Array.from({ length: count }, (_, i) => ({
      id: String(i).padStart(3, "0"),
      weight: 1n,
    })),
  )[index].cents;
}
export function periodAmount(
  total: bigint,
  basis: "UNCONFIRMED" | "MONTHLY" | "PERIOD_TOTAL",
  months: number,
  index: number,
) {
  if (basis === "UNCONFIRMED")
    throw Error("Confirmá si el importe es mensual o total del período.");
  return basis === "MONTHLY" ? total : installment(total, months, index);
}
export function money(value: bigint | string | number) {
  const n = BigInt(value);
  const sign = n < 0n ? "-" : "";
  const abs = n < 0n ? -n : n;
  return (
    sign +
    "$ " +
    (abs / 100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".") +
    "," +
    (abs % 100n).toString().padStart(2, "0")
  );
}
export const pilotItems = [
  ["Cooperativa eléctrica", "120000.00"],
  ["Limpieza", "130000.00"],
  ["Monotributo noviembre", "19813.00"],
  ["Seguro integral", "33393.00"],
  ["Mantenimiento", "40000.00"],
  ["Honorarios administración", "270000.00"],
] as const;
export const pilotGroups = [
  ["PB 1", "12.14"],
  ["PB 2", "22.52"],
  ["Primer piso", "10.61"],
  ["Segundo piso", "14.12"],
  ["Dúplex 1 + cochera", "20.23"],
  ["Dúplex 2 + cochera", "20.38"],
] as const;

export function decimalMoney(value: string) {
  const n = BigInt(value),
    a = n < 0n ? -n : n;
  return (
    (n < 0n ? "-" : "") +
    (a / 100n).toString() +
    "." +
    (a % 100n).toString().padStart(2, "0")
  );
}
export function installmentDate(first: string, index: number) {
  const [year, month, day] = first.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + index, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + index, Math.min(day, last)))
    .toISOString()
    .slice(0, 10);
}
