import {describe,it,expect} from 'vitest';
import {toolArguments,replySchema,historyContext,draftRoutes} from '../../src/modules/copilot/schema';
describe('Copilot: contratos y límites',()=>{
 it('Bloquea pagos, SQL y escalamiento por argumentos',()=>{expect(()=>toolArguments('pay','{}')).toThrow();expect(()=>toolArguments('execute_sql','{}')).toThrow();expect(()=>toolArguments('operations',JSON.stringify({kind:'reservas',consortium_id:'otro'}))).toThrow();});
 it('Valida borradores y rechaza acciones sensibles',()=>{expect(()=>replySchema.parse({answer:'',citations:[],draft:{kind:'payment',title:'Pagar',body:'Pagar'}})).toThrow();expect(draftRoutes.incidencia).toBe('/dashboard/mantenimiento');});
 it('Limita historial y excluye mensajes extensos',()=>{const turns=Array.from({length:20},(_,i)=>({question:String(i),answer:null}));expect(historyContext(turns)).toHaveLength(12);expect(historyContext([{question:'x'.repeat(6001),answer:null}])).toHaveLength(0);});
});
