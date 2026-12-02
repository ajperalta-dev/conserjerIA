export async function verifyDocumentAI({db,asUser,assert,cid}){
 await db.exec('reset role');const version=(await db.query('select id from book_versions where consortium_id=$1 limit 1',[cid])).rows[0].id;
 const p={version_id:version,file_hash:'a'.repeat(64),schema_key:'v1:factura',kind:'factura'};
 const cmd=(op,payload)=>db.query('select document_ai_command($1,$2,$3) r',[cid,op,payload]);
 async function denied(fn){let bad=false;try{await fn();}catch{bad=true;}assert(bad,'IA rechaza acceso o transición inválida');}
 await asUser(2);await denied(()=>cmd('claim',p));await asUser(1,'aal1');await denied(()=>cmd('claim',p));
 await asUser(1,'aal2');const id=(await cmd('claim',p)).rows[0].r.id;assert((await cmd('claim',p)).rows[0].r.claimed===false,'Hash y esquema deduplican documento');
 await denied(()=>cmd('approve',{id,data:{}}));
 await cmd('finish',{id,result:{kind:'factura',fields:[],warnings:[]},checks:['Documento ficticio'],usage:{input_tokens:10}});
 await cmd('approve',{id,data:{kind:'factura',fields:[],warnings:[]}});
 await denied(()=>cmd('finish',{id,result:{}}));
 assert((await db.query('select state from document_extractions where id=$1',[id])).rows[0].state==='APPROVED','Aprobación humana persiste borrador');
 await asUser(4,'aal2');await denied(()=>cmd('reject',{id}));assert((await db.query('select * from document_extractions')).rows.length===0,'Aislamiento de extracciones entre consorcios');
}
