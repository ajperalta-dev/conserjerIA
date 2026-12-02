create table public.chart_of_accounts(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),code text not null,name text not null,kind text not null check(kind in('ASSET','LIABILITY','EQUITY','INCOME','EXPENSE')),unique(consortium_id,code),unique(consortium_id,id));
create table public.accounting_periods(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),month date not null check(extract(day from month)=1),state text not null default 'OPEN' check(state in('OPEN','APPROVED','CLOSED')),approved_by uuid references auth.users(id),unique(consortium_id,month));
create table public.journal_entries(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),effective_on date not null,memo text not null check(length(trim(memo)) between 1 and 2000),source_key text not null,source_payload jsonb not null,reversal_of uuid unique,actor_id uuid not null references auth.users(id),created_at timestamptz not null default now(),unique(consortium_id,source_key),unique(consortium_id,id),foreign key(consortium_id,reversal_of) references public.journal_entries(consortium_id,id));
create table public.journal_lines(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,entry_id uuid not null,account_id uuid not null,debit_cents bigint not null default 0,credit_cents bigint not null default 0,check((debit_cents>0 and credit_cents=0) or (credit_cents>0 and debit_cents=0)),check(greatest(debit_cents,credit_cents)<=9000000000000),foreign key(consortium_id,entry_id) references public.journal_entries(consortium_id,id),foreign key(consortium_id,account_id) references public.chart_of_accounts(consortium_id,id));
create table public.accounting_events(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),action text not null,reason text not null,actor_id uuid not null references auth.users(id),created_at timestamptz not null default now());
do $$declare t text;begin foreach t in array array['chart_of_accounts','accounting_periods','journal_entries','journal_lines','accounting_events'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);execute format('create policy ledger_read on public.%I for select to authenticated using(public.has_permission(consortium_id,''finance.read''))',t);end loop;end$$;
create index journal_entry_date on public.journal_entries(consortium_id,effective_on);
create index journal_lines_entry on public.journal_lines(entry_id);
create index journal_lines_account on public.journal_lines(consortium_id,account_id);
create function private.accounting_command(cid uuid,op text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare result uuid; item jsonb; debit numeric;credit numeric; day date; period date; original public.journal_entries; state_now text;
begin
 if auth.uid() is null or not private.property_write(cid) then raise exception 'ADMIN con MFA requerido' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 if op='account' then
 insert into public.chart_of_accounts(consortium_id,code,name,kind) values(cid,p->>'code',p->>'name',p->>'kind') returning id into result;
 elsif op in('post','reverse') then
 day=(p->>'effective_on')::date;if day is null then raise exception 'Fecha requerida';end if;period=date_trunc('month',day)::date;
 if op='reverse' then
 select * into original from public.journal_entries where id=(p->>'id')::uuid and consortium_id=cid;
 if original.id is null then raise exception 'Asiento no autorizado';end if;
 p=jsonb_build_object('effective_on',day,'memo',p->>'memo','source_key','reversal:'||original.id,'lines',(select jsonb_agg(jsonb_build_object('account_id',account_id,'debit_cents',credit_cents::text,'credit_cents',debit_cents::text)) from public.journal_lines where entry_id=original.id));
 end if;
 if length(trim(coalesce(p->>'source_key','')))=0 then raise exception 'Referencia idempotente requerida';end if;
 select id into result from public.journal_entries where consortium_id=cid and source_key=p->>'source_key';
 if result is not null then
 if (select source_payload from public.journal_entries where id=result)<>p then raise exception 'Referencia reutilizada con otros datos';end if;return result;end if;
 insert into public.accounting_periods(consortium_id,month) values(cid,period) on conflict do nothing;
 if (select state from public.accounting_periods where consortium_id=cid and month=period)<>'OPEN' then raise exception 'Período bloqueado';end if;
 if jsonb_typeof(p->'lines') is distinct from 'array' or jsonb_array_length(p->'lines') not between 2 and 200 then raise exception 'Se requieren entre dos y doscientas líneas';end if;
 select sum((v->>'debit_cents')::numeric),sum((v->>'credit_cents')::numeric) into debit,credit from jsonb_array_elements(p->'lines') v;
 if debit is null or debit<=0 or debit is distinct from credit then raise exception 'Asiento desbalanceado';end if;
 insert into public.journal_entries(consortium_id,effective_on,memo,source_key,source_payload,reversal_of,actor_id) values(cid,day,p->>'memo',p->>'source_key',p,original.id,auth.uid()) returning id into result;
 for item in select * from jsonb_array_elements(p->'lines') loop
 if (item->>'debit_cents')!~'^[0-9]+$' or (item->>'credit_cents')!~'^[0-9]+$' then raise exception 'Usá centavos enteros';end if;
 insert into public.journal_lines(consortium_id,entry_id,account_id,debit_cents,credit_cents) values(cid,result,(item->>'account_id')::uuid,(item->>'debit_cents')::bigint,(item->>'credit_cents')::bigint);
 end loop;
 elsif op in('approve','close','reopen') then
 period=(p->>'month')::date;
 select id,state into result,state_now from public.accounting_periods where consortium_id=cid and month=period;
 if result is null or length(trim(coalesce(p->>'reason','')))<10 then raise exception 'Período y fundamento requeridos';end if;
 if op='approve' and state_now='OPEN' then update public.accounting_periods set state='APPROVED',approved_by=auth.uid() where id=result;
 elsif op='close' and state_now='APPROVED' then
 if (select approved_by from public.accounting_periods where id=result)=auth.uid() then raise exception 'Otra administración debe cerrar el período';end if;
 update public.accounting_periods set state='CLOSED' where id=result;
 elsif op='reopen' and state_now in('APPROVED','CLOSED') then update public.accounting_periods set state='OPEN',approved_by=null where id=result;
 else raise exception 'Transición no autorizada';end if;
 else raise exception 'Operación inválida';end if;
 insert into public.accounting_events(consortium_id,action,reason,actor_id) values(cid,op,coalesce(p->>'reason',p->>'memo',p->>'name','Operación contable'),auth.uid());return result;
end$$;
revoke all on function private.accounting_command(uuid,text,jsonb) from public;
grant execute on function private.accounting_command(uuid,text,jsonb) to authenticated;
create function public.accounting_command(cid uuid,op text,p jsonb) returns uuid language sql security invoker set search_path='' as $$select private.accounting_command(cid,op,p)$$;
revoke all on function public.accounting_command(uuid,text,jsonb) from public,anon;
grant execute on function public.accounting_command(uuid,text,jsonb) to authenticated;
