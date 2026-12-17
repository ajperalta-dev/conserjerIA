create table public.pilot_bank_movements (
 id uuid primary key default gen_random_uuid(),
 consortium_id uuid not null references public.consortiums(id),
 account_label text not null check(length(account_label) between 1 and 120),
 bank_reference text not null check(length(bank_reference) between 1 and 200),
 effective_on date not null,
 amount_cents numeric(18,0) not null check(amount_cents <> 0 and abs(amount_cents)<=9000000000000),
 entry_id uuid,
 created_at timestamptz not null default now(),
 unique(consortium_id,account_label,bank_reference),
 foreign key(entry_id) references public.account_entries(id)
);
create unique index pilot_bank_entry_once on public.pilot_bank_movements(entry_id) where entry_id is not null;
alter table public.pilot_bank_movements enable row level security;
grant select,insert,update on public.pilot_bank_movements to authenticated;
create policy bank_read on public.pilot_bank_movements for select to authenticated using(public.has_permission(consortium_id,'finance.read'));
create policy bank_insert on public.pilot_bank_movements for insert to authenticated with check(public.has_permission(consortium_id,'finance.read') and exists(select 1 from public.consortium_members m where m.consortium_id=pilot_bank_movements.consortium_id and m.user_id=auth.uid() and m.role='ADMIN') and public.saas_can_use(consortium_id,'accounting.manage') and auth.jwt()->>'aal'='aal2');
create policy bank_update on public.pilot_bank_movements for update to authenticated using(public.has_permission(consortium_id,'finance.read') and exists(select 1 from public.consortium_members m where m.consortium_id=pilot_bank_movements.consortium_id and m.user_id=auth.uid() and m.role='ADMIN') and public.saas_can_use(consortium_id,'accounting.manage') and auth.jwt()->>'aal'='aal2') with check(public.has_permission(consortium_id,'finance.read') and exists(select 1 from public.consortium_members m where m.consortium_id=pilot_bank_movements.consortium_id and m.user_id=auth.uid() and m.role='ADMIN') and public.saas_can_use(consortium_id,'accounting.manage') and auth.jwt()->>'aal'='aal2');
create function public.pilot_bank_guard() returns trigger language plpgsql security invoker set search_path='' as $$
declare entry public.account_entries;
begin
 if TG_OP='UPDATE' and (old.entry_id is not null or (new.consortium_id,new.account_label,new.bank_reference,new.effective_on,new.amount_cents) is distinct from (old.consortium_id,old.account_label,old.bank_reference,old.effective_on,old.amount_cents)) then
  raise exception 'Movimiento inmutable';
 end if;
 if new.entry_id is not null then
  select * into entry from public.account_entries where id=new.entry_id and consortium_id=new.consortium_id;
  if not found or entry.kind<>'PAYMENT' or entry.amount_cents<>new.amount_cents or entry.effective_on<>new.effective_on then raise exception 'Pago, fecha o importe no coincide'; end if;
 end if;
 return new;
end $$;
create trigger pilot_bank_validate before insert or update on public.pilot_bank_movements for each row execute function public.pilot_bank_guard();
create function public.pilot_bank_command(cid uuid, rows jsonb) returns integer language plpgsql security invoker set search_path='' as $$
declare item jsonb; existing public.pilot_bank_movements; counter integer:=0;
begin
 if not public.saas_can_use(cid,'accounting.manage') or not exists(select 1 from public.consortium_members m where m.consortium_id=cid and m.user_id=auth.uid() and m.role='ADMIN') or auth.jwt()->>'aal' is distinct from 'aal2' then raise exception 'Permiso y MFA requeridos' using errcode='42501';end if;
 if jsonb_typeof(rows)<>'array' or jsonb_array_length(rows) not between 1 and 500 then raise exception 'Entre 1 y 500 filas requeridas';end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 for item in select value from jsonb_array_elements(rows) loop
  select * into existing from public.pilot_bank_movements where consortium_id=cid and account_label=item->>'account' and bank_reference=item->>'reference';
  if found then
   if existing.amount_cents<>(item->>'amount_cents')::numeric or existing.effective_on<>(item->>'date')::date then raise exception 'Referencia duplicada con datos diferentes';end if;
   if existing.entry_id is null and nullif(item->>'entry_id','') is not null then
    update public.pilot_bank_movements set entry_id=(item->>'entry_id')::uuid where id=existing.id;
   elsif existing.entry_id is not null and nullif(item->>'entry_id','') is not null and existing.entry_id<>(item->>'entry_id')::uuid then raise exception 'Movimiento ya conciliado';
   end if;
  else
   insert into public.pilot_bank_movements(consortium_id,account_label,bank_reference,effective_on,amount_cents,entry_id)
   values(cid,item->>'account',item->>'reference',(item->>'date')::date,(item->>'amount_cents')::numeric,nullif(item->>'entry_id','')::uuid);
   counter:=counter+1;
  end if;
 end loop;
 return counter;
end $$;
revoke all on function public.pilot_bank_command(uuid,jsonb) from public,anon;
grant execute on function public.pilot_bank_command(uuid,jsonb) to authenticated;

-- Trigger-only audit function. It accepts no payload and cannot be called as an RPC.
create function private.audit_pilot_bank() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.audit_logs(actor_id,organization_id,action,resource_id)
 select auth.uid(),organization_id,'bank.'||TG_OP,new.id from public.consortiums where id=new.consortium_id;
 return new;
end $$;
revoke all on function private.audit_pilot_bank() from public,anon,authenticated;
create trigger pilot_bank_audit after insert or update on public.pilot_bank_movements for each row execute function private.audit_pilot_bank();

create function private.notify_published_expenses() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.state='PUBLISHED' and old.state is distinct from new.state then
  insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key)
  select new.consortium_id,m.user_id,'Liquidación publicada. Consultá tus expensas y comprobantes.',new.id,'settlement-published:'||new.id
  from public.consortium_members m where m.consortium_id=new.consortium_id and m.role in('OWNER','TENANT')
  on conflict(user_id,dedupe_key) do nothing;
 end if;
 return new;
end $$;
revoke all on function private.notify_published_expenses() from public,anon,authenticated;
create trigger pilot_expenses_notification after update of state on public.settlements for each row execute function private.notify_published_expenses();
