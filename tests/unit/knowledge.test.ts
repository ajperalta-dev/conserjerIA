import {describe,it,expect} from 'vitest';
import {chunkText,contextBudget,retrievalMetrics} from '../../src/modules/knowledge/chunking';
describe('Base de conocimiento',()=>{
 it('Conserva página, cláusulas y posición',()=>{const c=chunkText('[Página 1] CLAUSULA PRIMERA\n\nEl SUM abre a las 9.\n\n[Página 2] El SUM cierra a las 20.',500,0);expect(c.map(x=>x.page)).toEqual([1,2]);expect(c[0].section).toBe('CLAUSULA PRIMERA');expect(c[1].position).toBe(1);});
 it('No corta silenciosamente tablas o cláusulas extensas',()=>{expect(()=>chunkText('x'.repeat(6001))).toThrow('Sección');expect(()=>chunkText('x',100)).toThrow();});
 it('Controla contexto y duplicados',()=>{expect(contextBudget([{content:'abc'},{content:'abc'},{content:'1234'}],5)).toEqual([{content:'abc'}]);});
 it('Evalúa Recall@k y MRR en fixtures',()=>{expect(retrievalMetrics(['reglamento'],['poliza','reglamento'])).toEqual({recall:1,mrr:0.5});expect(retrievalMetrics(['reglamento'],[])).toEqual({recall:0,mrr:0});});
 it('Ausencia de páginas no inventa referencias',()=>{expect(chunkText('Manual ficticio sin paginación.')[0].page).toBeNull();});
});
