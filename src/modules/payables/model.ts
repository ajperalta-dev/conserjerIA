import { z } from "zod";
export const billStates = [
  "PENDING",
  "APPROVED",
  "SCHEDULED",
  "PROCESSING",
  "PAID",
  "OVERDUE",
  "FAILED",
  "CANCELLED",
] as const;
export function effectiveState(state: string, due: string, today: string) {
  return ["APPROVED", "PENDING"].includes(state) && due < today
    ? "OVERDUE"
    : state;
}
export function validCuit(value: string) {
  if (!/^\d{11}$/.test(value)||value==="00000000000") return false;
  const sum = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2].reduce(
    (s, w, i) => s + w * Number(value[i]),
    0,
  );
  const digit = (11 - (sum % 11)) % 11;
  return digit < 10 && digit === Number(value[10]);
}
export function validCbu(value: string) {
  if (!/^\d{22}$/.test(value)||value==="0000000000000000000000") return false;
  const digit = (text: string, weights: number[]) =>
    (10 - (weights.reduce((s, w, i) => s + w * Number(text[i]), 0) % 10)) % 10;
  return (
    digit(value.slice(0, 7), [7, 1, 3, 9, 7, 1, 3]) === Number(value[7]) &&
    digit(value.slice(8, 21), [3, 9, 7, 1, 3, 9, 7, 1, 3, 9, 7, 1, 3]) ===
      Number(value[21])
  );
}
export function portalUrl(value: string) {
  if (!value) return "";
  const u = new URL(value);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    !u.hostname.includes(".") ||
    u.hostname === "localhost"
  )
    throw Error("Usá la URL HTTPS del portal oficial, sin credenciales.");
  return u.href;
}
export const operations = z.enum([
  "setup",
  "category",
  "supplier",
  "supplier_state",
  "bank",
  "verify_bank",
  "threshold",
  "verify_threshold",
  "contract",
  "service",
  "archive_service",
  "bill",
  "approve_bill",
  "cancel_bill",
  "export_bill",
  "external_payment",
  "confirm_external",
  "reject_payment",
  "retry_payment",
  "request",
  "quote",
  "work",
  "work_state",
  "review",
]);
export function monthlyCalendar(period: string) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) throw Error("Mes inválido");
  const [y, m] = period.split("-").map(Number),
    days = new Date(Date.UTC(y, m, 0)).getUTCDate(),
    offset = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  return [
    ...Array.from({ length: offset }, () => ""),
    ...Array.from(
      { length: days },
      (_, i) => period + "-" + String(i + 1).padStart(2, "0"),
    ),
  ];
}
