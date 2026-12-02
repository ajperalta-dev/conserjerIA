import {describe,it,expect} from 'vitest';
import {aging,anomaly,backtest,models,project,scenario,statistics,variationBps} from '../../src/modules/finance/intelligence';
describe('Inteligencia financiera determinista',()=>{
 it('Conserva centavos en variaciones y escenarios',()=>{expect(variationBps(110n,100n)).toBe(1000n);expect(variationBps(100n,0n)).toBeNull();expect(scenario(101n,1000,9000,0n,1000)).toEqual({expenses:111n,reserve:11n,issued:122n,income:110n,cashDelta:-1n});});
 it('Rechaza hipótesis fuera de límites',()=>{expect(()=>scenario(10n,0,10001,0n,0)).toThrow();expect(()=>anomaly(100n,[],NaN)).toThrow();});
 it('Distingue insuficiencia histórica y alertas explicables',()=>{expect(statistics([1n])).toBeNull();const history=[100n,101n,99n,100n].map((cents,i)=>({period:'2026-0'+(i+1),cents}));const alert=anomaly(300n,history);expect(alert?.reference).toBe(100n);expect(alert?.methods).toContain('z-score');expect(alert?.deltaBps).toBe(20000n);});
 it('Tendencia lineal extrapola en centavos',()=>{expect(models.find(m=>m.name==='LINEAR')!.predict([100n,200n,300n,400n,500n,600n])).toBe(700n);});
 it('Backtesting nunca entrena con el futuro',()=>{const lengths:number[]=[];backtest([10n,20n,30n,40n],{name:'BASELINE',minimum:1,predict:v=>{lengths.push(v.length);return v.at(-1)!;}},1);expect(lengths).toEqual([1,2,3]);});
 it('Compara modelos con idéntica ventana y base',()=>{const series=Array.from({length:12},(_,i)=>({period:'2026-'+String(i+1).padStart(2,'0'),cents:100n*BigInt(i+1)}));const p=project(series);expect(p?.model).toBe('LINEAR');expect(p?.metrics.mae).toBe(0n);expect(p?.baseline.mae).toBe(100n);});
 it('No rellena meses ausentes ni predice con pocos datos',()=>{expect(project([])).toBeNull();expect(project(Array.from({length:10},(_,i)=>({period:'2026-'+String(i===5?12:i+1).padStart(2,'0'),cents:100n})))).toBeNull();});
 it('Envejecimiento no mezcla créditos entre unidades ni usa movimientos futuros',()=>{const r=aging([{unit:'A',kind:'DEBIT',amount:100n,due:'2026-01-01',date:'2026-01-01'},{unit:'A',kind:'PAYMENT',amount:20n,due:null,date:'2026-01-02'},{unit:'B',kind:'PAYMENT',amount:200n,due:null,date:'2026-01-02'},{unit:'A',kind:'PAYMENT',amount:80n,due:null,date:'2027-01-01'}],'2026-04-01');expect(r.buckets).toEqual([0n,0n,0n,80n]);expect(r.credit).toBe(200n);});
});
