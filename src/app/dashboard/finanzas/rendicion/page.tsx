import { randomUUID } from "node:crypto";
import Link from "next/link";
import { propertyWorkspace } from "@/modules/properties/repository";
import { money } from "@/modules/finance/engine";
import { readStatements } from "@/modules/finance/statement-repository";
import { stateLabels, type Statement } from "@/modules/finance/statements";
import { statementAction } from "@/modules/finance/statement-actions";
import { OperationForm } from "@/modules/properties/forms";
import { currentDate } from "@/modules/properties/fields";

export const metadata = {title:"Rendición · ConserjerIA"};

export default async function StatementPage({searchParams}:{searchParams:Promise<{mes?:string}>}) {
 const ws=await propertyWorkspace();
 const params=await searchParams;
 const month=/^\d{4}-(0[1-9]|1[0-2])$/.test(params.mes??"")?params.mes!:currentDate().slice(0,7);
 let statements:Statement[]=[];
 let error="";
 try {statements=await readStatements(ws.scope.consortium_id,month);}
 catch(e){error=e instanceof Error?e.message:"No se pudo consultar.";}
 return <>
  <h1>Rendición mensual</h1><p>{ws.scope.consortiumName}</p>
  <form className="property-form"><label>Mes<input type="month" name="mes" defaultValue={month} required/></label><button className="outline">Consultar</button></form>
  {error && <p role="alert">{error}</p>}
  {ws.isAdmin && !error && <OperationForm action={statementAction} hidden={{operation:"create",month,request_key:randomUUID()}} submit={statements.length?"Crear revisión documentada":"Preparar rendición"}>
   <label>Fundamento<input name="reason" required minLength={10} maxLength={2000}/></label>
   <p>Se guarda una versión del resumen de movimientos y del libro contable. Revisá extractos, pagos y asientos antes de aprobar.</p>
  </OperationForm>}
  {!error&&!statements.length&&<p>No hay rendiciones disponibles para este mes.</p>}
  {statements.map(statement=><section className="property-section" key={statement.id}>
   <h2>{month} · Versión {statement.version} · {stateLabels[statement.state]}</h2>
   <p>{statement.reason}</p><p>Creada {statement.created_at}{statement.approved_at&&" · Aprobada "+statement.approved_at}{statement.published_at&&" · Publicada "+statement.published_at}</p>
   <p>Movimientos bancarios pendientes de identificar al preparar esta versión {statement.snapshot.pending_bank_count}.</p>
   <div className="property-table"><table><thead><tr><th>Fecha</th><th>Tipo</th><th>Movimientos</th><th>ARS</th></tr></thead><tbody>
    {statement.snapshot.movements.map(row=><tr key={row.date+row.kind}><td>{row.date}</td><td>{row.kind}</td><td>{row.count}</td><td>{money(row.cents)}</td></tr>)}
   </tbody></table></div>
   <h3>Resumen contable</h3><div className="property-table"><table><thead><tr><th>Cuenta</th><th>Debe</th><th>Haber</th></tr></thead><tbody>{statement.snapshot.journal.map(row=><tr key={row.account}><td>{row.account} · {row.name}</td><td>{money(row.debit_cents)}</td><td>{money(row.credit_cents)}</td></tr>)}</tbody></table></div>
   {ws.isAdmin&&statement.state!=="PUBLISHED"&&<OperationForm action={statementAction} hidden={{operation:statement.state==="DRAFT"?"approve":"publish",id:statement.id,month}} submit={statement.state==="DRAFT"?"Aprobar versión":"Publicar para propietarios"}/>}
   <div className="property-actions">{["pdf","csv"].map(format=><a className="outline" key={format} href={`/dashboard/finanzas/rendicion/exportar?mes=${month}&id=${statement.id}&formato=${format}`}>Descargar {format.toUpperCase()}</a>)}</div>
  </section>)}
  <Link href="/dashboard">Volver al panel</Link>
 </>;
}
