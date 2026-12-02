export async function verifyAIGovernance({db,asUser,assert,uid,cid}){
 async function denied(fn){let bad=false;try{await fn();}catch{bad=true;}assert(bad,'Gobernanza rechaza operación fuera de cuota o permiso');}
 const reserve=(user=uid(1))=>db.query("select ai_reserve($1,$2,'copilot','fixture') id",[cid,user]);
 await asUser(1,'aal2');await denied(()=>reserve());
 await db.exec('reset role');await db.query("insert into ai_policies(consortium_id,enabled,features,monthly_requests,concurrency,budget_micro_usd) values($1,true,array['copilot'],10,1,200000)",[cid]);
 await denied(()=>reserve(uid(99999)));
 const id=(await reserve()).rows[0].id;await denied(()=>reserve());
 await db.query('select ai_finish($1,true,$2,10,\'OK\')',[id,{input_tokens:10,prompt:'NO REGISTRAR'}]);
 assert(!JSON.stringify((await db.query('select usage from ai_operations where id=$1',[id])).rows[0]).includes('NO REGISTRAR'),'Telemetría excluye prompts');
 const second=(await reserve()).rows[0].id;await db.query('select ai_finish($1,true,\'{}\',10,\'OK\')',[second]);await denied(()=>reserve());
 assert(Number((await db.query('select count(*) n from ai_operations where consortium_id=$1',[cid])).rows[0].n)===2,'Rechazos no consumen operaciones adicionales');
 await asUser(2);assert((await db.query('select * from ai_operations where consortium_id=$1',[cid])).rows.length===0,'Residentes no consultan telemetría administrativa');
 await asUser(4,'aal2');assert((await db.query('select * from ai_operations where consortium_id=$1',[cid])).rows.length===0,'Telemetría aislada entre consorcios');
}
