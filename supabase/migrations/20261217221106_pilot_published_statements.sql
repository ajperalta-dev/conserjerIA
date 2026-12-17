create table public.monthly_statements (
  id uuid primary key default gen_random_uuid(),
  consortium_id uuid not null references public.consortiums(id),
  month date not null check(extract(day from month)=1),
  version integer not null check(version > 0),
  state text not null default 'DRAFT' check(state in ('DRAFT','APPROVED','PUBLISHED')),
  snapshot jsonb not null default '{}',
  request_key uuid not null,
  reason text not null check(length(trim(reason)) between 10 and 2000),
  created_by uuid not null references auth.users(id),
  approved_by uuid references auth.users(id),
  published_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  published_at timestamptz,
  unique(consortium_id,request_key),
  unique(consortium_id,month,version)
);
alter table public.monthly_statements enable row level security;
grant select,insert,update on public.monthly_statements to authenticated;
create policy statement_read on public.monthly_statements for select to authenticated using(
  public.has_permission(consortium_id,'finance.read')
  or (state='PUBLISHED' and exists(select 1 from public.consortium_members m where m.consortium_id=monthly_statements.consortium_id and m.user_id=auth.uid() and m.role in ('OWNER','BOARD_MEMBER')))
);
create policy statement_create on public.monthly_statements for insert to authenticated with check(
  created_by=auth.uid() and public.saas_can_use(consortium_id,'accounting.manage')
  and exists(select 1 from public.consortium_members m where m.consortium_id=monthly_statements.consortium_id and m.user_id=auth.uid() and m.role='ADMIN')
  and auth.jwt()->>'aal'='aal2'
);
create policy statement_change on public.monthly_statements for update to authenticated using(
  public.saas_can_use(consortium_id,'accounting.manage')
  and exists(select 1 from public.consortium_members m where m.consortium_id=monthly_statements.consortium_id and m.user_id=auth.uid() and m.role='ADMIN')
  and auth.jwt()->>'aal'='aal2'
) with check(
  public.saas_can_use(consortium_id,'accounting.manage')
  and exists(select 1 from public.consortium_members m where m.consortium_id=monthly_statements.consortium_id and m.user_id=auth.uid() and m.role='ADMIN')
  and auth.jwt()->>'aal'='aal2'
);
create function public.monthly_statement_data(cid uuid, period date) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object(
   'month',period::text,
   'consortium',(select name from public.consortiums where id=cid),
   'movements',coalesce((select jsonb_agg(jsonb_build_object(
      'date',effective_on::text,'kind',kind,'count',n,'cents',cents::text
   ) order by effective_on,kind) from (
     select effective_on,kind,count(*) n,sum(amount_cents) cents
     from public.account_entries
     where consortium_id=cid and effective_on>=period and effective_on<(period+interval '1 month')
     group by effective_on,kind
   ) moves),'[]'::jsonb),
   'pending_bank_count',(select count(*) from public.pilot_bank_movements where consortium_id=cid and effective_on>=period and effective_on<(period+interval '1 month') and entry_id is null),
   'journal',coalesce((select jsonb_agg(jsonb_build_object('account',code,'name',name,'debit_cents',debit::text,'credit_cents',credit::text) order by code)
      from (select a.code,a.name,sum(l.debit_cents) debit,sum(l.credit_cents) credit
       from public.journal_lines l join public.journal_entries e on e.id=l.entry_id
       join public.chart_of_accounts a on a.id=l.account_id
       where e.consortium_id=cid and e.effective_on>=period and e.effective_on<(period+interval '1 month')
       group by a.code,a.name) totals),'[]'::jsonb)
 );
$$;
create function public.guard_monthly_statement() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if TG_OP='INSERT' then
  if new.state<>'DRAFT' then raise exception 'Primero crear borrador';end if;
  new.snapshot:=public.monthly_statement_data(new.consortium_id,new.month);
  new.approved_by:=null;new.published_by:=null;
  new.approved_at:=null;new.published_at:=null;new.created_at:=now();
  return new;
 end if;
 if old.state='PUBLISHED' or (new.id,new.consortium_id,new.month,new.version,new.snapshot,new.created_by,new.created_at,new.reason,new.request_key) is distinct from
 (old.id,old.consortium_id,old.month,old.version,old.snapshot,old.created_by,old.created_at,old.reason,old.request_key) then raise exception 'Rendición inmutable. Crear revisión documentada';end if;
 if old.state='DRAFT' and new.state='APPROVED' then
  if old.snapshot is distinct from public.monthly_statement_data(old.consortium_id,old.month) then raise exception 'Datos modificados. Crear nueva versión antes de aprobar';end if;
  new.approved_by:=auth.uid();new.approved_at:=now();
  new.published_by:=null;new.published_at:=null;
 elsif old.state='APPROVED' and new.state='PUBLISHED' then
  if (new.approved_by,new.approved_at) is distinct from (old.approved_by,old.approved_at) then raise exception 'Aprobación inmutable';end if;
  if old.snapshot is distinct from public.monthly_statement_data(old.consortium_id,old.month) then raise exception 'Datos modificados después de aprobar';end if;
  new.published_by:=auth.uid();new.published_at:=now();
 else raise exception 'Transición inválida';end if;
 return new;
end $$;
create trigger statement_guard before insert or update on public.monthly_statements for each row execute function public.guard_monthly_statement();
create function private.audit_monthly_statement() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit_logs(actor_id,organization_id,action,resource_id)
 select auth.uid(),organization_id,'statement.'||new.state,new.id from public.consortiums where id=new.consortium_id;
 if new.state='PUBLISHED' then
  insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key)
  select new.consortium_id,user_id,'Rendición mensual publicada. Disponible en Finanzas.',new.id,'statement:'||new.id
  from public.consortium_members where consortium_id=new.consortium_id and role in ('OWNER','BOARD_MEMBER')
  on conflict(user_id,dedupe_key) do nothing;
 end if;
 return new;
end $$;
revoke all on function private.audit_monthly_statement() from public,anon,authenticated;
create trigger statement_audit after insert or update on public.monthly_statements for each row execute function private.audit_monthly_statement();
create function public.monthly_statement_command(cid uuid, period date, op text, target uuid default null, reason text default null, request_key uuid default null) returns uuid
language plpgsql security invoker set search_path='' as $$
declare result uuid;
begin
 if not exists(select 1 from public.consortium_members where consortium_id=cid and user_id=auth.uid() and role='ADMIN') or auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'ADMIN y MFA requeridos' using errcode='42501';end if;
 if extract(day from period)<>1 then raise exception 'Mes inválido';end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text||period::text,0));
 if op='create' then
  if request_key is null then raise exception 'Clave requerida';end if;
  select id into result from public.monthly_statements s where s.consortium_id=cid and s.request_key=monthly_statement_command.request_key;
  if result is not null then
   if not exists(select 1 from public.monthly_statements s where s.id=result and s.month=period and s.reason=monthly_statement_command.reason) then raise exception 'Clave ya utilizada con datos diferentes';end if;
   return result;
  end if;
  insert into public.monthly_statements(consortium_id,month,version,reason,created_by,request_key)
  select cid,period,coalesce(max(version),0)+1,monthly_statement_command.reason,auth.uid(),monthly_statement_command.request_key from public.monthly_statements where consortium_id=cid and month=period returning id into result;
 elsif op in ('approve','publish') then
  update public.monthly_statements set state=case op when 'approve' then 'APPROVED' else 'PUBLISHED' end
  where id=target and consortium_id=cid and month=period and state=case op when 'approve' then 'DRAFT' else 'APPROVED' end returning id into result;
  if result is null then
   select id into result from public.monthly_statements where id=target and consortium_id=cid and month=period and state=case op when 'approve' then 'APPROVED' else 'PUBLISHED' end;
  end if;
 else raise exception 'Operación inválida';end if;
 if result is null then raise exception 'Rendición no disponible';end if;
 return result;
end $$;
revoke all on function public.monthly_statement_command(uuid,date,text,uuid,text,uuid) from public,anon;
grant execute on function public.monthly_statement_command(uuid,date,text,uuid,text,uuid) to authenticated;
revoke all on function public.monthly_statement_data(uuid,date) from public,anon;
grant execute on function public.monthly_statement_data(uuid,date) to authenticated;
