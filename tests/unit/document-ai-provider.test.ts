import {vi,it,expect,afterEach} from 'vitest';
vi.mock('server-only',()=>({}));
vi.mock('../../src/modules/ai-governance/transport',()=>({governedFetch:(_feature:string,url:string,init:RequestInit)=>fetch(url,init)}));
import {OpenAIProvider} from '../../src/modules/document-ai/provider';
import {extractText} from '../../src/modules/document-ai/extract';
import {textPdf} from '../../src/modules/finance/pdf';
it('PDF con texto evita OCR',async()=>{const result=await extractText(textPdf(['Factura ficticia con texto accesible para prueba de procesamiento sin OCR ni servicios externos.']),'application/pdf');expect(result).toContain('Factura ficticia');});
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals();});
it('Errores de API no se convierten en resultados',async()=>{
 vi.stubEnv('OPENAI_API_KEY','fake-fixture');vi.stubEnv('DOCUMENT_AI_TEXT_MODEL','fixture-model');vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('',{status:429})));
 await expect(new OpenAIProvider().extract({kind:'factura',text:'Factura ficticia'})).rejects.toThrow('429');
});
it('Sin configuración no envía documentos',async()=>{vi.stubEnv('OPENAI_API_KEY','');const call=vi.fn();vi.stubGlobal('fetch',call);await expect(new OpenAIProvider().extract({kind:'factura',text:'Ficticio'})).rejects.toThrow('no configurada');expect(call).not.toHaveBeenCalled();});
it('Rechaza tamaño excesivo antes de OCR',async()=>{await expect(extractText(new Uint8Array(5*1024*1024+1),'image/png')).rejects.toThrow('5 MB');});
it('Rechaza respuestas truncadas',async()=>{vi.stubEnv('OPENAI_API_KEY','fake-fixture');vi.stubEnv('DOCUMENT_AI_TEXT_MODEL','fixture-model');vi.stubGlobal('fetch',vi.fn().mockResolvedValue(Response.json({status:'incomplete'})));await expect(new OpenAIProvider().extract({kind:'acta',text:'Acta ficticia'})).rejects.toThrow('incompleta');});
