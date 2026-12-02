import {governedFetch} from '../ai-governance/transport';
import 'server-only';
export interface EmbeddingProvider{embed(texts:string[],model:string):Promise<{vectors:number[][];tokens:number;model:string}>;}
export class OpenAIEmbeddings implements EmbeddingProvider{
 async embed(texts:string[],model:string,workerScope?:import('../ai-governance/transport').AIScope){
  if(!process.env.OPENAI_API_KEY||!model)throw Error('Configurar embeddings.');
  if(!texts.length||texts.length>100||texts.some(t=>!t||t.length>6000))throw Error('Límite de embeddings');
  const r=await governedFetch('embeddings','https://api.openai.com/v1/embeddings',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({input:texts,model,dimensions:1536,encoding_format:'float'}),signal:AbortSignal.timeout(45000)},workerScope);
  if(!r.ok)throw Error('Proveedor de embeddings no disponible');
  const response=await r.json();
  const vectors=response.data?.sort((a:{index:number},b:{index:number})=>a.index-b.index).map((d:{embedding:number[]})=>d.embedding);
  if(!Array.isArray(vectors)||vectors.length!==texts.length||vectors.some(v=>!Array.isArray(v)||v.length!==1536||v.some(x=>!Number.isFinite(x))))throw Error('Dimensión o respuesta incompatible');
  return {vectors:vectors as number[][],tokens:Number(response.usage?.total_tokens??0),model:String(response.model??model)};
 }
}
