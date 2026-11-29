create or replace function private.fin_command(cid uuid,operation text,payload jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid;bid uuid;entry jsonb;item record;s public.settlements;b public.budgets;
new_state text;unit uuid;request uuid;amount bigint;existing public.account_entries;
from_date date;to_date date;rate integer;principal numeric;snap jsonb;interest_total numeric;
begin
 if auth.uid() is null or ((select auth.jwt())->>'aal') is distinct from 'aal2'
 or not exists(select 1 from public.consortium_members m join public.consortiums c on c.id=m.consortium_id
 where m.user_id=auth.uid() and m.consortium_id=cid and m.role='ADMIN' and c.archived_at is null)
 then raise insufficient_privilege;end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 target:=nullif(payload->>'id','')::uuid;
 if operation='category' then
  insert into public.expense_categories(consortium_id,name) values(cid,trim(payload->>'name')) returning id into target;
 elsif operation in('budget','duplicate') then
  if operation='duplicate' then
   select * into b from public.budgets where id=target and consortium_id=cid;
   if not found then raise insufficient_privilege;end if;
   insert into public.budgets(consortium_id,name,starts_on,months,basis)
    values(cid,b.name||' · copia',b.starts_on,b.months,b.basis) returning id into bid;
   insert into public.budget_items(consortium_id,budget_id,category_id,concept,amount_cents,periodicity,expense_date,ordinary,habitual,fixed,scope,component,responsibility,supplier_id,document_id,rule)
   select cid,bid,category_id,concept,amount_cents,periodicity,expense_date,ordinary,habitual,fixed,scope,component,responsibility,supplier_id,document_id,rule
   from public.budget_items where budget_id=b.id;
   target:=bid;
  else
   if target is null then
    insert into public.budgets(consortium_id,name,starts_on,months,basis)
    values(cid,payload->>'name',(payload->>'starts_on')::date,(payload->>'months')::integer,payload->>'basis') returning id into target;
   else
    update public.budgets set name=payload->>'name',starts_on=(payload->>'starts_on')::date,months=(payload->>'months')::integer,basis=payload->>'basis' where id=target and consortium_id=cid;
    if not found then raise insufficient_privilege;end if;
   end if;
  end if;
 elsif operation in('budget_items','expense') then
  if operation='budget_items' and not exists(select 1 from public.budgets where id=target and consortium_id=cid) then raise insufficient_privilege;end if;
  if jsonb_typeof(payload->'items') is distinct from 'array' or jsonb_array_length(payload->'items') not between 1 and 200 then raise exception 'Cargá entre 1 y 200 conceptos';end if;
  if operation='budget_items' then delete from public.budget_items where budget_id=target and consortium_id=cid;end if;
  for entry in select value from jsonb_array_elements(payload->'items') loop
   perform private.fin_validate_rule(entry->'rule',cid);
   if not exists(select 1 from public.expense_categories where id=(entry->>'category_id')::uuid and consortium_id=cid) then raise exception 'Categoría de otro consorcio';end if;
   if length(trim(coalesce(entry->>'responsibility','')))=0 then raise exception 'Documentá el fundamento del responsable de pago';end if;
   if entry->>'supplier_id' is not null and not exists(select 1 from public.book_references where id=(entry->>'supplier_id')::uuid and consortium_id=cid and kind='proveedor') then raise exception 'Proveedor inválido';end if;
   if entry->>'scope'='INDIVIDUAL' and (entry->'rule'->>'method' not in('CUSTOM','CONSUMPTION') or (select count(*) from jsonb_object_keys(entry->'rule'->'weights'))<>1) then raise exception 'Elegí una unidad para el gasto individual';end if;
   if operation='budget_items' then
    insert into public.budget_items(consortium_id,budget_id,category_id,concept,amount_cents,periodicity,expense_date,ordinary,habitual,fixed,scope,component,responsibility,supplier_id,document_id,rule)
    values(cid,target,(entry->>'category_id')::uuid,entry->>'concept',(entry->>'amount_cents')::bigint,entry->>'periodicity',(entry->>'expense_date')::date,
    (entry->>'ordinary')::boolean,(entry->>'habitual')::boolean,(entry->>'fixed')::boolean,entry->>'scope',entry->>'component',entry->>'responsibility',nullif(entry->>'supplier_id','')::uuid,nullif(entry->>'document_id','')::uuid,entry->'rule');
   else
    insert into public.expenses(consortium_id,category_id,concept,amount_cents,expense_date,ordinary,habitual,fixed,scope,component,responsibility,supplier_id,document_id,rule)
    values(cid,(entry->>'category_id')::uuid,entry->>'concept',(entry->>'amount_cents')::bigint,(entry->>'expense_date')::date,
    (entry->>'ordinary')::boolean,(entry->>'habitual')::boolean,(entry->>'fixed')::boolean,entry->>'scope',entry->>'component',entry->>'responsibility',nullif(entry->>'supplier_id','')::uuid,nullif(entry->>'document_id','')::uuid,entry->'rule')
    returning id into target;
   end if;
  end loop;
 elsif operation='settlement' then
  insert into public.settlements(consortium_id,budget_id,period,due_on)
  values(cid,nullif(payload->>'budget_id','')::uuid,(payload->>'period')::date,(payload->>'due_on')::date) returning id into target;
 elsif operation='calculate' then
  select * into s from public.settlements where id=target and consortium_id=cid for update;
  if not found or s.state<>'DRAFT' then raise exception 'Solo se calcula un borrador';end if;
  snap:=private.fin_snapshot(target);
  update public.settlements set snapshot=snap where id=target;
 elsif operation='transition' then
  select * into s from public.settlements where id=target and consortium_id=cid for update;
  if not found then raise insufficient_privilege;end if;
  new_state:=payload->>'state';
  if not ((s.state='DRAFT' and new_state in('PENDING_APPROVAL','CANCELLED'))
   or(s.state='PENDING_APPROVAL' and new_state in('DRAFT','APPROVED','CANCELLED'))
   or(s.state='APPROVED' and new_state in('DRAFT','PUBLISHED','CANCELLED'))
   or(s.state='PUBLISHED' and new_state='CLOSED')) then raise exception 'Transición inválida';end if;
  if new_state in('PENDING_APPROVAL','APPROVED','PUBLISHED') and s.snapshot is null then raise exception 'Calculá y revisá antes de aprobar';end if;
  if new_state='CLOSED' and exists(select 1 from public.unit_charges c where c.settlement_id=s.id and
   (select coalesce(sum(case when kind='DEBIT' then amount_cents else -amount_cents end),0) from public.account_entries where unit_id=c.unit_id)>0)
  then raise exception 'Existen unidades con deuda pendiente';end if;
  if new_state='PUBLISHED' then
   for entry in select value from jsonb_array_elements(s.snapshot->'units') loop
    insert into public.unit_charges(consortium_id,settlement_id,unit_id,amount_cents,prior_cents,due_on,snapshot)
    values(cid,s.id,(entry->>'id')::uuid,(entry->>'amount_cents')::bigint,(entry->>'prior_cents')::bigint,s.due_on,entry||jsonb_build_object('period',s.period,'instructions',s.snapshot->'instructions')) returning id into bid;
    amount:=(entry->>'amount_cents')::bigint;
    if amount<>0 then
     insert into public.account_entries(consortium_id,unit_id,charge_id,kind,amount_cents,effective_on,due_on,reason,request_key,actor_id)
     values(cid,(entry->>'id')::uuid,bid,case when amount>0 then 'DEBIT' else 'CREDIT' end,abs(amount),s.period,s.due_on,'Expensas '||s.period,bid,auth.uid());
    end if;
    insert into public.finance_notices(consortium_id,unit_id,settlement_id,message) values(cid,(entry->>'id')::uuid,s.id,'Se publicaron las expensas de '||s.period||'. Vencen el '||s.due_on||'.');
   end loop;
  end if;
  update public.settlements set state=new_state,snapshot=case when new_state='DRAFT' then null else snapshot end,
   published_at=case when new_state='PUBLISHED' then now() else published_at end where id=target;
 elsif operation in('entry','interest','plan') then
  unit:=(payload->>'unit_id')::uuid;
  if not exists(select 1 from public.units where id=unit and consortium_id=cid) then raise insufficient_privilege;end if;
  if length(trim(coalesce(payload->>'reason','')))=0 then raise exception 'Documentá el movimiento';end if;
  if operation='plan' then
   select coalesce(sum(case when kind='DEBIT' then amount_cents else -amount_cents end),0) into principal from public.account_entries where unit_id=unit;
   amount:=(payload->>'amount_cents')::bigint;
   if amount>principal then raise exception 'El plan supera la deuda actual';end if;
   insert into public.payment_plans(consortium_id,unit_id,name,amount_cents,installments,first_due,reason)
   values(cid,unit,payload->>'name',amount,(payload->>'installments')::integer,(payload->>'first_due')::date,payload->>'reason') returning id into target;
  else
   request:=(payload->>'request_key')::uuid;
   select * into existing from public.account_entries where consortium_id=cid and request_key=request;
   if found then
    if existing.unit_id<>unit or existing.reason<>payload->>'reason'
    or(operation='entry' and (existing.kind is distinct from payload->>'kind' or existing.amount_cents is distinct from (payload->>'amount_cents')::bigint or existing.effective_on is distinct from (payload->>'effective_on')::date))
    or(operation='interest' and (existing.interest_from is distinct from (payload->>'interest_from')::date or existing.interest_to is distinct from (payload->>'interest_to')::date or existing.rate_bps is distinct from (payload->>'rate_bps')::integer)) then raise exception 'La clave de operación ya está usada';end if;
    return existing.id;
   end if;
   if operation='interest' then
    from_date:=(payload->>'interest_from')::date;to_date:=(payload->>'interest_to')::date;rate:=(payload->>'rate_bps')::integer;
    if rate not between 1 and 10000 or to_date<=from_date or to_date>current_date then raise exception 'Fechas o tasa inválidas';end if;
    if exists(select 1 from public.account_entries where unit_id=unit and interest_from is not null and daterange(interest_from,interest_to)&&daterange(from_date,to_date)) then raise exception 'Intereses ya calculados en ese rango';end if;
    -- Daily simple interest on principal overdue on each day, excluding prior interest.
    interest_total:=0;
    for item in select day::date value from generate_series(from_date::timestamp,(to_date-1)::timestamp,interval '1 day') day loop
     select coalesce(sum(case when kind='DEBIT' then amount_cents else -amount_cents end),0) into principal
     from public.account_entries e where e.unit_id=unit and e.interest_from is null and e.effective_on<=item.value
     and(e.kind<>'DEBIT' or e.due_on<item.value);
     interest_total:=interest_total+greatest(principal,0)*rate/300000;
    end loop;
    amount:=round(interest_total);
    if amount<=0 then raise exception 'No hay intereses a devengar';end if;
   else
    amount:=(payload->>'amount_cents')::bigint;
    if payload->>'kind' not in('DEBIT','CREDIT','PAYMENT') then raise exception 'Tipo inválido';end if;
   end if;
   insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,due_on,reason,request_key,actor_id,interest_from,interest_to,rate_bps)
   values(cid,unit,case when operation='interest' then 'DEBIT' else payload->>'kind' end,amount,
    case when operation='interest' then to_date else (payload->>'effective_on')::date end,
    nullif(payload->>'due_on','')::date,payload->>'reason',request,auth.uid(),from_date,to_date,rate) returning id into target;
  end if;
 else raise exception 'Operación inválida';end if;
 insert into public.finance_events(consortium_id,resource_id,action,actor_id) values(cid,target,operation||coalesce('.'||new_state,''),auth.uid());
 return target;
end $$;
