import {it,expect,vi,afterEach} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('../../src/modules/ai-governance/transport',()=>({governedFetch:(_feature:string,url:string,init:RequestInit)=>fetch(url,init)}));
import {OpenAIEmbeddings} from '../../src/modules/knowledge/embeddings';
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it('No envía documentos sin configuración',async()=>{vi.stubEnv('OPENAI_API_KEY','');const call=vi.fn();vi.stubGlobal('fetch',call);await expect(new OpenAIEmbeddings().embed(['ficticio'],'fixture')).rejects.toThrow();expect(call).not.toHaveBeenCalled();});
it('Rechaza dimensión incompatible',async()=>{vi.stubEnv('OPENAI_API_KEY','fixture');vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({data:[{index:0,embedding:[1,2]}]})));await expect(new OpenAIEmbeddings().embed(['ficticio'],'fixture')).rejects.toThrow('Dimensión');});
