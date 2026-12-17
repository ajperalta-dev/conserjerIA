import { z } from "zod";
export const statementSnapshot = z.object({
 month:z.string(),
 consortium:z.string(),
 movements:z.array(z.object({date:z.string(),kind:z.string(),count:z.number(),cents:z.string().regex(/^\d+$/)})),
 pending_bank_count:z.number(),
 journal:z.array(z.object({account:z.string(),name:z.string(),debit_cents:z.string().regex(/^\d+$/),credit_cents:z.string().regex(/^\d+$/)})),
});
export const statementSchema = z.object({
 id:z.uuid(),month:z.string(),version:z.number(),state:z.enum(["DRAFT","APPROVED","PUBLISHED"]),
 snapshot:statementSnapshot,reason:z.string(),created_at:z.string(),
 approved_at:z.string().nullable(),published_at:z.string().nullable(),
});
export type Statement = z.infer<typeof statementSchema>;
export const stateLabels = {DRAFT:"Borrador",APPROVED:"Aprobada",PUBLISHED:"Publicada"};
export function statementRows(statement:Statement) {
 const snapshot=statement.snapshot;
 return [
  ["Fecha","Tipo","Cantidad","Centavos ARS"],
  ...snapshot.movements.map(row=>[row.date,row.kind,String(row.count),row.cents]),
  ["Cuenta","Nombre","Debe en centavos ARS","Haber en centavos ARS"],
  ...snapshot.journal.map(row=>[row.account,row.name,row.debit_cents,row.credit_cents]),
 ];
}
export function safeCsv(rows: string[][]) {
  const escape = (value: string) =>
    '"' + (/^[=+@-]/.test(value) ? "'" : "") + value.replaceAll('"', '""') + '"';
  return "\uFEFF" + rows.map(row => row.map(escape).join(";")).join("\r\n");
}
