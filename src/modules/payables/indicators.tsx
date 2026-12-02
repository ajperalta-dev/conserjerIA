import Link from "next/link";
import {propertyWorkspace} from "@/modules/properties/repository";
import {money} from "@/modules/finance/engine";
export async function PayableKpis({period}:{period:string}){
 const {read}=await propertyWorkspace();
 const [bills,payments,moves]=await Promise.all([read("supplier_bills"),read("supplier_payments"),read("payable_movements")]);
 const active=bills.filter(b=>!["PAID","CANCELLED"].includes(String(b.state)));
 const paid=payments.filter(p=>p.state==="PAID"&&new Date(String(p.paid_at)).toLocaleDateString("en-CA",{timeZone:"America/Argentina/Mendoza"}).startsWith(period)).reduce((sum,p)=>sum+BigInt(String(p.amount_cents)),0n);
 const liabilities=moves.reduce((sum,m)=>sum+BigInt(String(m.amount_cents))*(m.kind==="ACCRUAL"?1n:-1n),0n);
 return <>{[["Servicios pendientes de pago",String(active.filter(b=>b.service_id).length),"Facturas de servicios registradas sin cancelar"],["Egresos mensuales",money(paid),"Pagos externos verificados; sin conciliación bancaria"],["Cuentas por pagar",money(liabilities),"Devengamientos aprobados menos pagos y anulaciones"]].map(([title,value,detail])=><section className="property-section dashboard-kpi" key={title}><h2>{title}</h2><p>{value}</p><p className="muted">{detail}</p><Link href="/dashboard/servicios-y-pagos">Ver obligaciones</Link></section>)}</>;
}
