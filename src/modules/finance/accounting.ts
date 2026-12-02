export type LedgerLine = {
  account_id: string;
  debit_cents: string;
  credit_cents: string;
};
export function assertBalanced(lines: LedgerLine[]) {
  if (lines.length < 2 || lines.length > 200)
    throw Error("Cantidad de líneas inválida");
  let debit = 0n,
    credit = 0n;
  for (const l of lines) {
    if (!/^\d+$/.test(l.debit_cents) || !/^\d+$/.test(l.credit_cents))
      throw Error("Centavos enteros requeridos");
    const d = BigInt(l.debit_cents),
      c = BigInt(l.credit_cents);
    if (
      !l.account_id ||
      !((d > 0n && c === 0n) || (c > 0n && d === 0n)) ||
      d > 9000000000000n ||
      c > 9000000000000n
    )
      throw Error("Línea inválida");
    debit += d;
    credit += c;
  }
  if (debit !== credit) throw Error("Asiento desbalanceado");
  return debit;
}
export type BankCandidate = {
  id: string;
  cents: string;
  date: string;
  reference: string;
};
export function bankMatches(row: BankCandidate, candidates: BankCandidate[]) {
  return candidates.filter(
    (c) =>
      c.cents === row.cents &&
      c.date === row.date &&
      row.reference.trim() !== "" &&
      c.reference.trim().toUpperCase() === row.reference.trim().toUpperCase(),
  );
}
