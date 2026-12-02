import {z} from 'zod';
export const draftKinds=['comunicacion','recordatorio','informe','resumen_financiero','convocatoria','acta','cotizacion','incidencia','mantenimiento'] as const;
export const replySchema=z.object({answer:z.string().max(6000),citations:z.array(z.string().max(100)).max(10),draft:z.object({kind:z.enum(draftKinds),title:z.string().max(160),body:z.string().max(5000)}).nullable()});
export type Reply=z.infer<typeof replySchema>;
export const tableSchema=z.object({caption:z.string().max(100),columns:z.array(z.string().max(100)).min(1).max(5),rows:z.array(z.array(z.string().max(200)).max(5)).max(24)});
export const seriesSchema=z.array(z.object({period:z.string().regex(/^\d{4}-\d{2}$/),cents:z.string().regex(/^\d+$/)})).max(24);
export const financialArgs=z.object({kind:z.enum(['gastos','saldos','expensas','presupuestos','proyeccion','simulacion']),from:z.iso.date(),to:z.iso.date(),category:z.string().max(100).nullable(),supplier_id:z.uuid().nullable(),change_bps:z.number().int().min(-10000).max(100000).nullable()}).strict();
export const documentArgs=z.object({query:z.string().trim().min(2).max(500)}).strict();
export const operationalArgs=z.object({kind:z.enum(['incidencias','activos','mantenimiento','ordenes','proveedores','reservas','asambleas','avisos','automatizaciones','vencimientos','calendario'])}).strict();
export const toolSchemas={financial:financialArgs,documents:documentArgs,operations:operationalArgs};
export const draftRoutes:Record<typeof draftKinds[number],string>={comunicacion:'/dashboard/comunidad/avisos',recordatorio:'/dashboard/comunidad/avisos',informe:'/dashboard/finanzas',resumen_financiero:'/dashboard/finanzas/inteligencia',convocatoria:'/dashboard/comunidad/asambleas',acta:'/dashboard/comunidad/asambleas',cotizacion:'/dashboard/servicios-y-pagos',incidencia:'/dashboard/mantenimiento',mantenimiento:'/dashboard/mantenimiento'};
export function toolArguments(name:string,raw:string){
 if(!Object.hasOwn(toolSchemas,name))throw Error('Herramienta no autorizada');
 return toolSchemas[name as keyof typeof toolSchemas].parse(JSON.parse(raw));
}
export function historyContext(turns:{question:string;answer:unknown}[]){
 let used=0;return turns.slice(-6).filter(t=>{const size=t.question.length+JSON.stringify(t.answer).length;if(used+size>6000)return false;used+=size;return true;}).flatMap(t=>[{role:'user',content:t.question},{role:'assistant',content:JSON.stringify(t.answer)}]);
}
