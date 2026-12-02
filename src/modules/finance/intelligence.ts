export type Observation={period:string;cents:bigint};
const abs=(n:bigint)=>n<0n?-n:n;
export function rounded(n:bigint,d:bigint){if(d<=0n)throw Error('Divisor inválido');return n<0n?-((-n+d/2n)/d):(n+d/2n)/d;}
export function variationBps(current:bigint,previous:bigint){return previous===0n?null:rounded((current-previous)*10000n,abs(previous));}
export function median(values:bigint[]){if(!values.length)throw Error('Sin observaciones');const sorted=[...values].sort((a,b)=>a<b?-1:a>b?1:0),i=Math.floor(sorted.length/2);return sorted.length%2?sorted[i]:rounded(sorted[i-1]+sorted[i],2n);}
export function statistics(values:bigint[]){
 if(values.length<4)return null;
 const sorted=[...values].sort((a,b)=>a<b?-1:a>b?1:0),mean=rounded(values.reduce((a,b)=>a+b,0n),BigInt(values.length));
 const q1=median(sorted.slice(0,Math.floor(sorted.length/2))),q3=median(sorted.slice(Math.ceil(sorted.length/2))),mid=median(values);
 // Descriptive statistics are approximate; monetary totals remain integer cents.
 const variance=values.reduce((n,x)=>n+Number(x-mean)**2,0)/values.length;
 return {mean,median:mid,q1,q3,std:Math.sqrt(variance)};
}
export function anomaly(observed:bigint,history:Observation[],thresholdBps=3000,zThreshold=3){
 if(!Number.isInteger(thresholdBps)||thresholdBps<0||thresholdBps>100000||!Number.isFinite(zThreshold)||zThreshold<1||zThreshold>10)throw Error('Umbral inválido');
 const stats=statistics(history.map(x=>x.cents));if(!stats)return null;
 const delta=variationBps(observed,stats.median),z=stats.std===0?null:Number(observed-stats.mean)/stats.std;
 const iqr=stats.q3-stats.q1;
 const methods=[...(delta!==null&&abs(delta)>BigInt(thresholdBps)?['variación contra mediana']:[]),...(z!==null&&Math.abs(z)>zThreshold?['z-score']:[]),...(observed>stats.q3+rounded(iqr*3n,2n)||observed<stats.q1-rounded(iqr*3n,2n)?['rango intercuartílico']:[])];
 return methods.length?{observed,reference:stats.median,mean:stats.mean,deltaBps:delta,z,methods,from:history[0].period,to:history.at(-1)!.period,explanation:'El importe difiere del historial comparable; no confirma un error ni su causa.',suggestion:'Revisar factura, alcance del servicio y contrato.'}:null;
}
export type ModelName='BASELINE'|'MOVING_AVERAGE'|'LINEAR'|'EXPONENTIAL'|'SEASONAL';
export interface ForecastModel{name:ModelName;minimum:number;predict(values:bigint[]):bigint;}
export const models:ForecastModel[]=[
 {name:'BASELINE',minimum:1,predict:v=>v.at(-1)!},
 {name:'MOVING_AVERAGE',minimum:3,predict:v=>rounded(v.slice(-3).reduce((a,b)=>a+b,0n),3n)},
 {name:'LINEAR',minimum:6,predict:v=>{const n=BigInt(v.length),sx=n*(n-1n)/2n,sxx=n*(n-1n)*(2n*n-1n)/6n,sy=v.reduce((a,b)=>a+b,0n),sxy=v.reduce((a,b,i)=>a+BigInt(i)*b,0n),den=n*sxx-sx*sx;return rounded(sy*den+(n*sxy-sx*sy)*(n*n-sx),n*den);}},
 {name:'EXPONENTIAL',minimum:3,predict:v=>v.slice(1).reduce((a,b)=>rounded(a*7n+b*3n,10n),v[0])},
 {name:'SEASONAL',minimum:24,predict:v=>v[v.length-12]},
];
export function backtest(values:bigint[],model:ForecastModel,start:number){
 if(start<model.minimum||start>=values.length)throw Error('Ventana inválida');
 const errors:bigint[]=[],actual:bigint[]=[];
 for(let i=start;i<values.length;i++){errors.push(model.predict(values.slice(0,i))-values[i]);actual.push(values[i]);}
 const mae=rounded(errors.reduce((a,b)=>a+abs(b),0n),BigInt(errors.length)),den=actual.reduce((a,b)=>a+abs(b),0n);
 return {mae,rmse:Math.sqrt(errors.reduce((a,b)=>a+Number(b)**2,0)/errors.length),wapeBps:den===0n?null:rounded(errors.reduce((a,b)=>a+abs(b),0n)*10000n,den),samples:errors.length};
}
export function project(series:Observation[]){
 if(series.length<9)return null;
 const sorted=[...series].sort((a,b)=>a.period.localeCompare(b.period));
 for(let i=1;i<sorted.length;i++){const prev=new Date(sorted[i-1].period+'-01T00:00:00Z');prev.setUTCMonth(prev.getUTCMonth()+1);if(prev.toISOString().slice(0,7)!==sorted[i].period)return null;}
 const v=sorted.map(x=>x.cents),start=Math.max(6,v.length-6),candidates=models.filter(m=>m.minimum<=start).map(m=>({model:m,metrics:backtest(v,m,start)}));
 candidates.sort((a,b)=>a.metrics.mae<b.metrics.mae?-1:a.metrics.mae>b.metrics.mae?1:models.indexOf(a.model)-models.indexOf(b.model));
 const selected=candidates[0],forecast=selected.model.predict(v);
 return {model:selected.model.name,cents:forecast<0n?0n:forecast,metrics:selected.metrics,baseline:candidates.find(x=>x.model.name==='BASELINE')!.metrics};
}
export function scenario(base:bigint,changeBps:number,collectionBps:number,extra:bigint,reserveBps:number){
 if(!Number.isInteger(changeBps)||changeBps< -10000||changeBps>100000||!Number.isInteger(collectionBps)||collectionBps<0||collectionBps>10000||!Number.isInteger(reserveBps)||reserveBps<0||reserveBps>10000||base<0n||extra<0n)throw Error('Escenario inválido');
 const expenses=rounded(base*BigInt(10000+changeBps),10000n)+extra,reserve=rounded(expenses*BigInt(reserveBps),10000n),issued=expenses+reserve,income=rounded(issued*BigInt(collectionBps),10000n);
 return {expenses,reserve,issued,income,cashDelta:income-expenses};
}
export function aging(entries:{kind:string;amount:bigint;due:string|null;date:string;unit:string}[],asOf:string){
 const groups=new Map<string,typeof entries>();
 for(const e of entries.filter(x=>x.date<=asOf)){const list=groups.get(e.unit)??[];list.push(e);groups.set(e.unit,list);}
 const buckets=[0n,0n,0n,0n],today=Date.parse(asOf+'T00:00:00Z');let credit=0n;
 for(const moves of groups.values()){
  let credits=moves.filter(e=>e.kind!=='DEBIT').reduce((n,e)=>n+e.amount,0n);
  for(const d of moves.filter(e=>e.kind==='DEBIT').sort((a,b)=>(a.due??a.date).localeCompare(b.due??b.date))){const used=credits<d.amount?credits:d.amount;credits-=used;const remaining=d.amount-used,days=Math.floor((today-Date.parse((d.due??asOf)+'T00:00:00Z'))/86400000);buckets[days<=0?0:days<=30?1:days<=60?2:3]+=remaining;}
  credit+=credits;
 }
 return {buckets,credit,method:'Estimación FIFO por unidad; no reemplaza imputaciones de pago.'};
}
