export const messageKinds = [
  "GENERAL",
  "INDIVIDUAL",
  "EMERGENCY",
  "SERVICE_CUT",
  "MAINTENANCE",
  "EXPENSE_REMINDER",
  "ASSEMBLY",
] as const;
export const communityRoles = [
  "ADMIN",
  "ACCOUNTANT",
  "BOARD_MEMBER",
  "OWNER",
  "TENANT",
  "MAINTENANCE",
] as const;
export function pushEndpoint(value: string) {
  const u = new URL(value);
  return (
    u.protocol === "https:" &&
    !u.username &&
    !u.password &&
    (!u.port || u.port === "443") &&
    (u.hostname === "fcm.googleapis.com" ||
      u.hostname === "updates.push.services.mozilla.com" ||
      u.hostname === "web.push.apple.com" ||
      u.hostname.endsWith(".notify.windows.com"))
  );
}
export function voteResult(
  yes: string,
  cast: string,
  present: string,
  total: string,
  basis: "TOTAL" | "PRESENT" | "CAST",
  percent: string,
  strict: boolean,
) {
  const scale = (v: string) => {
    if (!/^\d+(\.\d{1,6})?$/.test(v)) throw Error("Coeficiente inválido");
    const [a, b = ""] = v.split(".");
    return BigInt(a + b.padEnd(6, "0"));
  };
  const y = scale(yes),
    den = scale(
      basis === "TOTAL" ? total : basis === "PRESENT" ? present : cast,
    ),
    p = scale(percent);
  return (
    den > 0n && (strict ? y * 100000000n > den * p : y * 100000000n >= den * p)
  );
}
