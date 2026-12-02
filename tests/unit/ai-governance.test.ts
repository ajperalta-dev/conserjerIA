import {vi,it,expect} from 'vitest';
import {aiConfig} from '../../src/modules/ai-governance/config';
vi.mock('server-only',()=>({}));
import {governedFetch} from '../../src/modules/ai-governance/transport';
it('Gobernanza cerrada por defecto, sin precios ni modelos inventados',()=>{const c=aiConfig({});expect(c.enabled).toBe(false);expect(c.models.copilot).toBeUndefined();expect(c.retries).toBe(0);});
it('Rechaza límites inválidos',()=>{expect(()=>aiConfig({AI_TIMEOUT_MS:'Infinity'})).toThrow();expect(()=>aiConfig({AI_MAX_OUTPUT_TOKENS:'999999'})).toThrow();});
it('Bloquea transporte sin activar gobernanza antes de llamadas externas',async()=>{const before=process.env.AI_GOVERNANCE_ENABLED;process.env.AI_GOVERNANCE_ENABLED='false';const fetch=vi.spyOn(globalThis,'fetch');try{await expect(governedFetch('copilot','https://api.openai.com/v1/responses',{})).rejects.toThrow('deshabilitada');expect(fetch).not.toHaveBeenCalled();}finally{fetch.mockRestore();if(before===undefined)delete process.env.AI_GOVERNANCE_ENABLED;else process.env.AI_GOVERNANCE_ENABLED=before;}});
