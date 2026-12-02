import {money} from './engine';
import type {Observation} from './intelligence';
export function HistoryChart({series}:{series:Observation[]}){
 if(!series.length)return null;
 const values=series.slice(-24),maximum=values.reduce((n,x)=>x.cents>n?x.cents:n,1n),width=720,step=width/values.length;
 return <figure><figcaption>Facturas nominales por mes (últimos 24 períodos con datos)</figcaption><svg viewBox="0 0 720 240" role="img" aria-label="Histórico de facturas. Los importes exactos están en la tabla." style={{width:'100%',maxWidth:900}}>{values.map((p,i)=>{const height=Number(p.cents*180n/maximum);return <g key={p.period}><rect tabIndex={0} x={i*step+4} y={200-height} width={Math.max(1,step-8)} height={height} fill="#2563EB"><title>{p.period+' · '+money(p.cents)}</title></rect><text x={i*step+step/2} y={220} textAnchor="middle" fontSize="9" fill="currentColor">{p.period.slice(2)}</text></g>;})}</svg></figure>;
}
