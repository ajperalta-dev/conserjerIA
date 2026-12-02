export async function verifyCopilot({db,asUser,assert,uid,cid}){
 await asUser(1,'aal2');
 const admin=(await db.query('insert into copilot_turns(consortium_id,user_id,conversation_id,audience_role,question) values($1,$2,gen_random_uuid(),\'ADMIN\',\'Consulta ficticia\') returning id',[cid,uid(1)])).rows[0].id;
 await asUser(2);assert((await db.query('select * from copilot_turns where id=$1',[admin])).rows.length===0,'Copilot: conversaciones privadas por usuario');
 let rejected=false;try{await db.query("insert into copilot_turns(consortium_id,user_id,conversation_id,audience_role,question) values($1,$2,gen_random_uuid(),'ADMIN','Escalamiento ficticio')",[cid,uid(2)]);}catch{rejected=true;}assert(rejected,'Copilot rechaza rol manipulado');
 await asUser(4,'aal2');assert((await db.query('select * from copilot_turns where consortium_id=$1',[cid])).rows.length===0,'Copilot aislado entre consorcios');
 await asUser(1,'aal2');const doc=(await db.query("insert into book_documents(consortium_id,title,category) values($1,'Fixture Copilot','reglamento') returning id",[cid])).rows[0].id;
 await asUser(2);const turn=(await db.query('select gen_random_uuid() id')).rows[0].id;
 await db.query("insert into copilot_turns(id,consortium_id,user_id,conversation_id,audience_role,question,document_ids) values($1,$2,$3,gen_random_uuid(),'OWNER','Consulta documental ficticia',array[$4::uuid])",[turn,cid,uid(2),doc]);
 assert((await db.query('select * from copilot_turns where id=$1',[turn])).rows.length===0,'Copilot no revela evidencia sin permiso documental');
 await asUser(1,'aal2');await db.query('insert into book_permissions(consortium_id,document_id,user_id) values($1,$2,$3)',[cid,doc,uid(2)]);
 await asUser(2);assert((await db.query('select * from copilot_turns where id=$1',[turn])).rows.length===1,'Conversación autorizada visible');
 await asUser(1,'aal2');await db.query('delete from book_permissions where document_id=$1',[doc]);
 await asUser(2);assert((await db.query('select * from copilot_turns where id=$1',[turn])).rows.length===0,'Revocación documental invalida lectura del historial');
}
