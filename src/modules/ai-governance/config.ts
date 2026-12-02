export const features=['document','copilot','embeddings'] as const;
export type AIFeature=typeof features[number];
export function aiConfig(env:Record<string,string|undefined>){
 const integer=(name:string,fallback:number,min:number,max:number)=>{const n=env[name]?Number(env[name]):fallback;if(!Number.isInteger(n)||n<min||n>max)throw Error('Configuración IA inválida: '+name);return n;};
 return {enabled:env.AI_GOVERNANCE_ENABLED==='true',timeoutMs:integer('AI_TIMEOUT_MS',45000,1000,60000),maxOutputTokens:integer('AI_MAX_OUTPUT_TOKENS',3000,128,3000),retries:0,provider:'openai' as const,models:{document:env.DOCUMENT_AI_TEXT_MODEL,vision:env.DOCUMENT_AI_VISION_MODEL,copilot:env.COPILOT_MODEL,embeddings:env.KNOWLEDGE_EMBEDDING_MODEL}};
}
