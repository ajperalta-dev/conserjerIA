"use client";
import { useState } from "react";
import { bankRows, type BankRow } from "./bank-import";
import { importBankRows } from "./bank-actions";
import { money } from "./engine";

export function BankImport({ payments }: { payments: {id: string; date: string; amount: string; reference: string}[] }) {
 const [rows, setRows] = useState<BankRow[]>([]);
 const [account, setAccount] = useState("");
 const [message, setMessage] = useState("");
 const [pending, setPending] = useState(false);
 async function preview(file?: File) {
  setRows([]); setMessage("");
  if (!file) return;
  if (file.size > 1000000 || !file.name.toLowerCase().endsWith(".csv")) {setMessage("Elegí un CSV de hasta 1 MB.");return;}
  try {
   const XLSX = await import("xlsx");
   const workbook = XLSX.read(await file.arrayBuffer(), {type:"array", raw:true});
   const values = XLSX.utils.sheet_to_json<string[]>(workbook.Sheets[workbook.SheetNames[0]], {header:1,raw:false,defval:""});
   setRows(bankRows(values,account).map(row => {
    const matches = payments.filter(payment => payment.date === row.date && payment.amount === row.amount_cents && payment.reference.trim() === row.reference.trim());
    return {...row, entry_id: matches.length === 1 ? matches[0].id : null};
   }));
  } catch {setMessage("Revisá cuenta y columnas fecha (AAAA-MM-DD), referencia e importe sin separadores de miles.");}
 }
 async function save() {
  setPending(true);
  try {const result = await importBankRows(rows);setMessage(result.error ?? result.message ?? "");if(!result.error)setRows([]);}
  catch {setMessage("No se pudo conectar. Podés reintentar sin duplicar movimientos.");}
  finally {setPending(false);}
 }
 return <section className="property-section">
  <h2>Conciliación de cobranzas por CSV</h2>
  <p>Importá fecha, referencia e importe. Seleccioná el pago registrado correspondiente antes de confirmar. El extracto se conserva como evidencia y no registra nuevos pagos.</p>
  <label>Cuenta bancaria de origen<input value={account} onChange={event=>{setAccount(event.target.value);setRows([]);}} maxLength={120}/></label>
  <label>Extracto CSV<input type="file" accept=".csv,text/csv" disabled={pending} onChange={event=>void preview(event.target.files?.[0])}/></label>
  {rows.length>0 && <><p>{rows.length} movimientos para revisar. Los movimientos sin pago asociado quedarán pendientes.</p><div className="property-table"><table><thead><tr><th>Fecha</th><th>Referencia</th><th>Importe</th><th>Pago registrado</th></tr></thead><tbody>{rows.map((row,index)=><tr key={index}><td>{row.date}</td><td>{row.reference}</td><td>{money(row.amount_cents)}</td><td><select aria-label={`Pago para ${row.reference}`} value={row.entry_id ?? ""} onChange={event=>setRows(current=>current.map((item,i)=>i===index?{...item,entry_id:event.target.value||null}:item))}><option value="">Pendiente de identificar</option>{payments.filter(payment=>payment.date===row.date && payment.amount===row.amount_cents).map(payment=><option key={payment.id} value={payment.id}>{payment.reference}</option>)}</select></td></tr>)}</tbody></table></div><button className="primary" disabled={pending} onClick={()=>void save()}>{pending?"Importando…":"Confirmar importación"}</button></>}
  {message && <p role="status">{message}</p>}
 </section>;
}
