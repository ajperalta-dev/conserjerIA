export async function verifyAutomations({db,asUser,assert,uid,cid}){
 const p={kind:'ADMIN_SUMMARY',enabled:true,hour:9,every_days:1,advance_days:7,timezone:'America/Argentina/Mendoza',next_on:'2020-01-01'};
 const cmd=(scope=cid,op='save',payload=p)=>db.query('select automation_command($1,$2,$3)',[scope,op,payload]);
 async function denied(fn){let bad=false;try{await fn();}catch{bad=true;}assert(bad,'Automatización rechaza acceso inválido');}
 await asUser(2);await denied(()=>cmd());
 await asUser(1,'aal1');await denied(()=>cmd());
 await asUser(1,'aal2');await denied(()=>cmd(uid(22)));
 await denied(()=>cmd(cid,'save',{...p,timezone:'Fake/Zone'}));
 await cmd();await cmd();
 assert(Number((await db.query('select count(*) n from automation_rules where consortium_id=$1',[cid])).rows[0].n)===1,'Configuración única por tipo y consorcio');
 await db.exec('reset role');await db.query('select private.automation_tick()');await db.query('select private.automation_tick()');
 const rows=(await db.query('select * from automation_runs where consortium_id=$1',[cid])).rows;
 assert(rows.length===1&&rows[0].state==='SUCCEEDED'&&rows[0].attempts===1,'Cron idempotente y resultado real');
 assert((await db.query('select next_at>now() future from automation_rules where consortium_id=$1',[cid])).rows[0].future,'Siguiente ejecución futura en zona configurada');
 await asUser(2);assert((await db.query('select * from automation_runs where consortium_id=$1',[cid])).rows.length===0,'Residente no lee historial administrativo');
 await asUser(1,'aal2');const id=(await db.query('select id from automation_rules where consortium_id=$1',[cid])).rows[0].id;
 await cmd(cid,'run',{id});await cmd(cid,'run',{id});
 assert(Number((await db.query('select count(*) n from automation_runs where consortium_id=$1',[cid])).rows[0].n)===2,'Ejecución manual deduplicada por minuto');
 await cmd(cid,'save',{...p,enabled:false});await db.exec('reset role');await db.query('select private.automation_tick()');
 assert(Number((await db.query("select count(*) n from automation_runs where consortium_id=$1 and state='PENDING'",[cid])).rows[0].n)===1,'Desactivar impide ejecutar cola pendiente');
 await db.exec(`create function private.fail_automation_notice() returns trigger language plpgsql as $$begin if new.dedupe_key like 'automation:%' then raise exception 'test failure';end if;return new;end$$;
 create trigger test_automation_failure before insert on operation_notifications for each row execute function private.fail_automation_notice();`);
 await asUser(1,'aal2');await cmd(cid,'save',{...p,next_on:'2099-01-01'});await db.exec('reset role');
 for(let i=1;i<=3;i++){
  await db.query("update automation_runs set next_attempt_at=now() where consortium_id=$1 and state='PENDING'",[cid]);
  await db.query('select private.automation_tick()');
  const run=(await db.query("select * from automation_runs where consortium_id=$1 and state<>'SUCCEEDED'",[cid])).rows[0];
  assert(run.attempts===i,'Reintento controlado '+i);
  assert(i===3?run.state==='FAILED':new Date(run.next_attempt_at)>new Date(),'Backoff y límite de reintentos');
 }
 await db.exec('drop trigger test_automation_failure on operation_notifications;drop function private.fail_automation_notice()');
}
