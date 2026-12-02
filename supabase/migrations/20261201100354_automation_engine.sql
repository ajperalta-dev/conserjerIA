-- Bounded, transactional jobs. Financial writes remain in their domain services.
create table public.automation_rules(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null references public.consortiums(id),
 kind text not null check(kind in('ADMIN_SUMMARY','DUE_REMINDERS','INCIDENT_FOLLOWUP')),
 enabled boolean not null default false, timezone text not null default 'America/Argentina/Mendoza',
 hour integer not null check(hour between 0 and 23), every_days integer not null check(every_days between 1 and 31),
 advance_days integer not null check(advance_days between 0 and 60),
 next_at timestamptz not null, last_at timestamptz, created_by uuid not null references auth.users(id),
 unique(consortium_id,kind), unique(consortium_id,id));
create table public.automation_runs(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null, rule_id uuid not null,
 scheduled_at timestamptz not null, state text not null default 'PENDING' check(state in('PENDING','SUCCEEDED','FAILED')),
 attempts integer not null default 0 check(attempts between 0 and 3), next_attempt_at timestamptz not null default now(),
 finished_at timestamptz, result jsonb, error_code text, unique(rule_id,scheduled_at),
 foreign key(consortium_id,rule_id) references public.automation_rules(consortium_id,id));
create index automation_due on public.automation_rules(next_at) where enabled;
create index automation_retry on public.automation_runs(next_attempt_at) where state='PENDING';
alter table public.automation_rules enable row level security;
alter table public.automation_runs enable row level security;
revoke all on public.automation_rules,public.automation_runs from public,anon,authenticated;
grant select on public.automation_rules,public.automation_runs to authenticated;
create policy automation_rules_read on public.automation_rules for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=automation_rules.consortium_id and m.user_id=auth.uid() and m.role='ADMIN'));
create policy automation_runs_read on public.automation_runs for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=automation_runs.consortium_id and m.user_id=auth.uid() and m.role='ADMIN'));
create function private.automation_tick() returns void language plpgsql security definer set search_path='' set statement_timeout='20s' as $$
declare r public.automation_rules; j public.automation_runs; n integer; d date; msg text;
begin
 if not pg_try_advisory_xact_lock(hashtextextended('automation_tick',0)) then return; end if;
 for r in select * from public.automation_rules where enabled and next_at<=now() order by next_at limit 50 for update skip locked loop
  insert into public.automation_runs(consortium_id,rule_id,scheduled_at) values(r.consortium_id,r.id,r.next_at) on conflict do nothing;
  update public.automation_rules set next_at=((greatest((next_at at time zone timezone)::date,(now() at time zone timezone)::date)+every_days)+make_time(hour,0,0)) at time zone timezone where id=r.id;
 end loop;
 for j in select x.* from public.automation_runs x join public.automation_rules a on a.id=x.rule_id where a.enabled and x.state='PENDING' and x.next_attempt_at<=now() and x.attempts<3 order by x.next_attempt_at limit 50 for update of x skip locked loop
  select * into strict r from public.automation_rules where id=j.rule_id;
  begin
   if not exists(select 1 from public.consortium_members where consortium_id=r.consortium_id and user_id=r.created_by and role='ADMIN') then raise exception 'Authorization revoked' using errcode='42501';end if;
   d=(now() at time zone r.timezone)::date;
   if r.kind='DUE_REMINDERS' then
    select count(*) into n from public.supplier_bills where consortium_id=r.consortium_id and state not in('PAID','CANCELLED') and due_on<=d+r.advance_days;
    msg='Facturas pendientes o próximas a vencer: '||n;
   elsif r.kind='INCIDENT_FOLLOWUP' then
    select count(*) into n from public.maintenance_tickets where consortium_id=r.consortium_id and state not in('RESOLVED','CLOSED');
    msg='Incidencias pendientes: '||n;
   else
    select count(*) into n from public.maintenance_plans where consortium_id=r.consortium_id and active and next_due_on<=d+r.advance_days;
    msg='Resumen administrativo · mantenimientos próximos o vencidos: '||n;
   end if;
   insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key)
    select r.consortium_id,m.user_id,msg,r.id,'automation:'||j.id from public.consortium_members m where m.consortium_id=r.consortium_id and m.role='ADMIN' on conflict do nothing;
   update public.automation_runs set state='SUCCEEDED',attempts=attempts+1,result=jsonb_build_object('matched',n,'channel','INTERNAL'),finished_at=now(),error_code=null where id=j.id;
   update public.automation_rules set last_at=now() where id=r.id;
  exception when others then
   update public.automation_runs set attempts=attempts+1,state=case when attempts+1>=3 then 'FAILED' else 'PENDING' end,error_code=sqlstate,next_attempt_at=now()+make_interval(mins=>power(2,j.attempts)::integer),finished_at=case when attempts+1>=3 then now() end where id=j.id;
   if j.attempts>=2 then
    insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key) select r.consortium_id,m.user_id,'Automatización fallida: revisar historial',r.id,'automation-failed:'||j.id from public.consortium_members m where m.consortium_id=r.consortium_id and m.role='ADMIN' on conflict do nothing;
   end if;
  end;
 end loop;
end$$;
revoke all on function private.automation_tick() from public,anon,authenticated;
create function public.automation_command(cid uuid,op text,p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare target uuid; tz text;
begin
 if not coalesce(private.property_write(cid),false) then raise exception 'Permission denied' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('automation:'||cid,0));
 if op='save' then
  tz=coalesce(p->>'timezone','America/Argentina/Mendoza');
  if not exists(select 1 from pg_timezone_names where name=tz) then raise exception 'Invalid timezone';end if;
  insert into public.automation_rules(consortium_id,kind,enabled,timezone,hour,every_days,advance_days,next_at,created_by)
  values(cid,p->>'kind',(p->>'enabled')::boolean,tz,(p->>'hour')::integer,(p->>'every_days')::integer,(p->>'advance_days')::integer,((p->>'next_on')::date+make_time((p->>'hour')::integer,0,0)) at time zone tz,auth.uid())
  on conflict(consortium_id,kind) do update set enabled=excluded.enabled,timezone=excluded.timezone,hour=excluded.hour,every_days=excluded.every_days,advance_days=excluded.advance_days,next_at=excluded.next_at,created_by=excluded.created_by returning id into target;
 elsif op='run' then
  select id into strict target from public.automation_rules where id=(p->>'id')::uuid and consortium_id=cid and enabled for update;
  insert into public.automation_runs(consortium_id,rule_id,scheduled_at) values(cid,target,date_trunc('minute',now())) on conflict do nothing;
 else raise exception 'Unsupported operation';end if;
 insert into public.community_events(consortium_id,kind,resource_id,actor_id,details) values(cid,'automation.'||op,target,auth.uid(),jsonb_build_object('operation',op));
end$$;
revoke all on function public.automation_command(uuid,text,jsonb) from public,anon;
grant execute on function public.automation_command(uuid,text,jsonb) to authenticated;
do $$begin if exists(select 1 from pg_available_extensions where name='pg_cron') then execute $j$select cron.schedule('conserjeria-automation','* * * * *','select private.automation_tick()')$j$;end if;end$$;
