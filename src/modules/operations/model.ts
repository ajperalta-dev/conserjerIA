export const assetCategories = [
  "ASCENSOR",
  "BOMBA",
  "TANQUE",
  "EXTINTOR",
  "CAMARA",
  "PORTON",
  "TABLERO",
  "LUMINARIA",
  "MEDIDOR",
  "CLIMATIZACION",
  "INSTALACION",
] as const;
export const ticketStates = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_APPROVAL",
  "SCHEDULED",
  "RESOLVED",
  "CLOSED",
] as const;
export const transitions: Record<string, string[]> = {
  OPEN: ["IN_PROGRESS", "WAITING_APPROVAL", "SCHEDULED"],
  IN_PROGRESS: ["WAITING_APPROVAL", "SCHEDULED", "RESOLVED"],
  WAITING_APPROVAL: ["IN_PROGRESS", "SCHEDULED"],
  SCHEDULED: ["IN_PROGRESS"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: [],
};
export function recurrenceDate(
  scheduled: string,
  finished: string,
  days: number,
) {
  if (!Number.isInteger(days) || days < 1 || days > 3660)
    throw Error("Frecuencia inválida");
  const d = new Date(
    (scheduled > finished ? scheduled : finished) + "T12:00:00Z",
  );
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
