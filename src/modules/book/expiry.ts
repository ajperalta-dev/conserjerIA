// Fechas ISO locales. En el mes actual solo interesan los vencimientos pendientes.
export function documentExpiryStart(period: string, today: string) {
  return period === today.slice(0, 7) ? today : period + "-01";
}
