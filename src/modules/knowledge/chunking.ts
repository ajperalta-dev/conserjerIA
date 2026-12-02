export type Chunk={content:string;page:number|null;section:string|null;position:number};
export function chunkText(text:string,size=1800,overlap=150):Chunk[]{
 if(!Number.isInteger(size)||size<500||size>3000||!Number.isInteger(overlap)||overlap<0||overlap>300||overlap>=size)throw Error('Fragmentación inválida');
 if(text.length>30000)throw Error('Texto excede límite');
 const pages=text.normalize('NFC').replace(/\r\n?/g,'\n').split(/\[Página (\d+)\]/);
 const chunks:Chunk[]=[];
 const append=(body:string,page:number|null)=>{
  let buffer='',section:string|null=null;
  const flush=()=>{if(buffer.trim()){chunks.push({content:buffer.trim(),page,section,position:chunks.length});buffer=overlap?buffer.slice(-overlap):'';}};
  for(const para of body.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean)){
   // Preserve clauses/tables as a block; reject oversized blocks instead of silently cutting them.
   if(para.length>6000)throw Error('Sección demasiado extensa: preparar extracto con párrafos.');
   if(buffer&&buffer.length+para.length>size)flush();
   if(/^#{1,6}\s|^[A-ZÁÉÍÓÚÑ\s]{5,100}$/.test(para))section=para.slice(0,120);
   buffer+=(buffer?'\n\n':'')+para;
  }
  if(buffer.trim()&&(!chunks.length||buffer.trim()!==chunks.at(-1)?.content))chunks.push({content:buffer.trim(),page,section,position:chunks.length});
 };
 if(pages.length===1)append(text,null);else {if(pages[0].trim())append(pages[0],null);for(let i=1;i<pages.length;i+=2)append(pages[i+1],Number(pages[i]));}
 if(chunks.length>100)throw Error('Demasiados fragmentos');
 return chunks;
}
export function contextBudget<T extends {content:string}>(rows:T[],maximum=8000){let used=0;const seen=new Set<string>();return rows.filter(r=>{const key=r.content.trim();if(seen.has(key)||used+key.length>maximum)return false;seen.add(key);used+=key.length;return true;});}
export function retrievalMetrics(expected:string[],retrieved:string[]){const hits=new Set(retrieved.filter(id=>expected.includes(id))),first=retrieved.findIndex(id=>expected.includes(id));return {recall:expected.length?hits.size/expected.length:null,mrr:first<0?0:1/(first+1)};}
