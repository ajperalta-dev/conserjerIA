import 'server-only';
import {aiConfig,type AIFeature} from './config';
export type AIScope={consortium_id:string;userId:string};
export async function governedFetch(feature:AIFeature,url:string,init:RequestInit,workerScope?:AIScope){
 const config=aiConfig(process.env);if(!config.enabled)throw Error('IA deshabilitada por gobernanza; usá las funciones tradicionales.');
 if(!['https://api.openai.com/v1/responses','https://api.openai.com/v1/embeddings'].includes(url))throw Error('Proveedor no autorizado');
 const scope=workerScope??await(await import('../identity/context')).requireScope();
 const db=(await import('../payments/service')).paymentService();
 const body=JSON.parse(String(init.body));
 if(body.max_output_tokens)body.max_output_tokens=Math.min(body.max_output_tokens,config.maxOutputTokens);
 const reservation=await db.rpc('ai_reserve',{cid:scope.consortium_id,usr:scope.userId,feature_name:feature,model_name:String(body.model)});
 if(reservation.error||!reservation.data)throw Error('IA bloqueada: revisar permisos, presupuesto, cuotas o concurrencia.');
 const start=Date.now();
 try{
  const response=await fetch(url,{...init,body:JSON.stringify(body),signal:AbortSignal.any([AbortSignal.timeout(config.timeoutMs),...(init.signal?[init.signal]:[])])});
  const data=await response.clone().json().catch(()=>({}));
  const logged=await db.rpc('ai_finish',{target:reservation.data,ok:response.ok,metrics:data.usage??{},elapsed:Date.now()-start,code:response.ok?'OK':'HTTP_'+response.status});
  if(logged.error)throw Error('No se pudo confirmar el registro de consumo.');return response;
 }catch(error){await db.rpc('ai_finish',{target:reservation.data,ok:false,metrics:{},elapsed:Date.now()-start,code:'TRANSPORT_ERROR'});throw error;}
}
