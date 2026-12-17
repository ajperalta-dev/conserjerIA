import { z } from "zod";
import { cents } from "./engine";

export const bankRowSchema = z.object({
  account: z.string().trim().min(1).max(120),
  reference: z.string().trim().min(1).max(200),
  date: z.iso.date(),
  amount_cents: z.string().regex(/^-?\d+$/).refine(value => BigInt(value) !== 0n && BigInt(value) <= 9000000000000n && BigInt(value) >= -9000000000000n),
  entry_id: z.uuid().nullable(),
});
export type BankRow = z.infer<typeof bankRowSchema>;
export function bankRows(rows: string[][], account: string): BankRow[] {
  if (rows.length < 2 || rows.length > 501) throw Error("Importá entre 1 y 500 movimientos.");
  const headers = rows[0].map(value => value.trim().toLowerCase());
  const columns = ["fecha", "referencia", "importe"].map(name => headers.indexOf(name));
  if (columns.some(index => index < 0)) throw Error("Usá las columnas fecha, referencia e importe.");
  return rows.slice(1).filter(row => row.some(value => value.trim())).map(row => bankRowSchema.parse({
    account, date: row[columns[0]], reference: row[columns[1]],
    amount_cents: cents(row[columns[2]]).toString(), entry_id: null,
  }));
}
