create table public.expense_categories(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null references public.consortiums(id),
 name text not null check(length(trim(name)) between 1 and 120),unique(consortium_id,id),unique(consortium_id,name)
);
create table public.budgets(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),
 name text not null check(length(trim(name)) between 1 and 160),
 starts_on date not null check(extract(day from starts_on)=1), months integer not null check(months in(1,3,6,12)),
 basis text not null default 'UNCONFIRMED' check(basis in('UNCONFIRMED','MONTHLY','PERIOD_TOTAL')),
 status text not null default 'DRAFT' check(status='DRAFT'),created_at timestamptz not null default now(),
 unique(consortium_id,id)
);
create table public.budget_items(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,budget_id uuid not null,
 category_id uuid not null,concept text not null check(length(trim(concept)) between 1 and 160),
 amount_cents bigint not null check(amount_cents<>0 and abs(amount_cents)<=9000000000000),
 periodicity text not null check(periodicity in('MONTHLY','ONCE')),expense_date date not null,
 ordinary boolean not null default true, habitual boolean not null default true,fixed boolean not null default false,
 scope text not null default 'COMMON' check(scope in('COMMON','INDIVIDUAL')),
 component text not null default 'EXPENSE' check(component in('EXPENSE','RESERVE','PARTICULAR','DISCOUNT','ADJUSTMENT','CREDIT_NOTE')),
 responsibility text not null check(length(trim(responsibility)) between 1 and 2000),
 supplier_id uuid,document_id uuid,rule jsonb not null,
 unique(consortium_id,id),foreign key(consortium_id,budget_id) references public.budgets(consortium_id,id),
 foreign key(consortium_id,category_id) references public.expense_categories(consortium_id,id),
 foreign key(consortium_id,supplier_id) references public.book_references(consortium_id,id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create table public.expenses(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),
 category_id uuid not null,concept text not null,amount_cents bigint not null check(amount_cents<>0 and abs(amount_cents)<=9000000000000),
 expense_date date not null,ordinary boolean not null,habitual boolean not null,fixed boolean not null,
 scope text not null check(scope in('COMMON','INDIVIDUAL')),component text not null,
 responsibility text not null,supplier_id uuid,document_id uuid,rule jsonb not null,
 unique(consortium_id,id),
 foreign key(consortium_id,category_id) references public.expense_categories(consortium_id,id),
 foreign key(consortium_id,supplier_id) references public.book_references(consortium_id,id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create table public.settlements(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),
 budget_id uuid,period date not null check(extract(day from period)=1),due_on date not null check(due_on>=period),
 state text not null default 'DRAFT' check(state in('DRAFT','PENDING_APPROVAL','APPROVED','PUBLISHED','CLOSED','CANCELLED')),
 snapshot jsonb,created_at timestamptz not null default now(),published_at timestamptz,
 unique(consortium_id,id),foreign key(consortium_id,budget_id) references public.budgets(consortium_id,id)
);
create unique index settlement_period on public.settlements(consortium_id,period) where state<>'CANCELLED';
create table public.unit_charges(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,settlement_id uuid not null,unit_id uuid not null,
 amount_cents bigint not null,prior_cents bigint not null,due_on date not null,snapshot jsonb not null,
 unique(settlement_id,unit_id),unique(consortium_id,id),
 foreign key(consortium_id,settlement_id) references public.settlements(consortium_id,id),
 foreign key(consortium_id,unit_id) references public.units(consortium_id,id)
);
create table public.account_entries(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,unit_id uuid not null,
 charge_id uuid,kind text not null check(kind in('DEBIT','CREDIT','PAYMENT')),
 amount_cents bigint not null check(amount_cents>0 and amount_cents<=9000000000000),
 effective_on date not null default current_date,due_on date,
 reason text not null check(length(trim(reason)) between 1 and 2000),
 request_key uuid not null,created_at timestamptz not null default now(),actor_id uuid references auth.users(id),
 interest_from date,interest_to date,rate_bps integer,
 unique(consortium_id,request_key),unique(charge_id),
 check((interest_from is null and interest_to is null and rate_bps is null) or
 (interest_from is not null and interest_to>interest_from and rate_bps between 0 and 10000 and kind='DEBIT')),
 foreign key(consortium_id,unit_id) references public.units(consortium_id,id),
 foreign key(consortium_id,charge_id) references public.unit_charges(consortium_id,id)
);
create table public.payment_plans(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,unit_id uuid not null,
 name text not null,amount_cents bigint not null check(amount_cents>0),installments integer not null check(installments between 1 and 120),
 first_due date not null,reason text not null,created_at timestamptz not null default now(),
 foreign key(consortium_id,unit_id) references public.units(consortium_id,id)
);
create table public.finance_events(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),
 resource_id uuid not null,action text not null,actor_id uuid references auth.users(id),created_at timestamptz not null default now()
);
create table public.finance_notices(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,unit_id uuid not null,settlement_id uuid not null,
 message text not null,created_at timestamptz not null default now(),unique(settlement_id,unit_id),
 foreign key(consortium_id,unit_id) references public.units(consortium_id,id),
 foreign key(consortium_id,settlement_id) references public.settlements(consortium_id,id)
);
do $$ declare t text;begin
 foreach t in array array['expense_categories','budgets','budget_items','expenses','settlements','unit_charges','account_entries','payment_plans','finance_events','finance_notices'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create index on public.%I(consortium_id)',t);
 if t in ('unit_charges','account_entries','payment_plans','finance_notices') then
  execute format('create index on public.%I(consortium_id,unit_id)',t);
  execute format('create policy financial_read on public.%I for select to authenticated using(public.has_permission(consortium_id,''finance.read'') or private.unit_read(unit_id,consortium_id) and not public.has_permission(consortium_id,''property.read_all''))',t);
 else
  execute format('create policy financial_read on public.%I for select to authenticated using(public.has_permission(consortium_id,''finance.read''))',t);
 end if;
 end loop;
end $$;
insert into public.role_permissions(role,permission) values('ADMIN','finance.read') on conflict do nothing;
create index on public.budget_items(consortium_id,budget_id);
create index on public.budget_items(consortium_id,category_id);
create index on public.expenses(consortium_id,expense_date);
create index on public.account_entries(consortium_id,charge_id);
create index on public.unit_charges(consortium_id,settlement_id);
create index on public.finance_notices(consortium_id,settlement_id);
create index on public.account_entries(actor_id);
create index on public.finance_events(actor_id);

create function private.fin_allocate(total numeric,weights jsonb)
returns table(key text,amount numeric) language sql immutable set search_path='' as $$
 with w as(select item->>'id' id,(item->>'weight')::numeric weight from jsonb_array_elements(weights) item),
 shares as(select id,trunc(abs(total)*weight/sum(weight) over()) base,
 mod(abs(total)*weight,sum(weight) over()) remainder from w),
 ranked as(select *,row_number() over(order by remainder desc,id collate "C") rank,
 abs(total)-sum(base) over() residue from shares)
 select id,sign(total)*(base+case when rank<=residue then 1 else 0 end) from ranked;
$$;
revoke all on function private.fin_allocate(numeric,jsonb) from public;

create function private.fin_validate_rule(rule jsonb,cid uuid) returns void language plpgsql set search_path='' as $$
declare unit_text text;value text;
begin
 if rule->>'method' is null or rule->>'method' not in('COEFFICIENT','AREA','EQUAL','CONSUMPTION','CUSTOM')
 or jsonb_typeof(coalesce(rule->'excluded','[]'))<>'array' or jsonb_typeof(coalesce(rule->'weights','{}'))<>'object' then raise exception 'Regla inválida';end if;
 if jsonb_array_length(coalesce(rule->'excluded','[]'))>0 and length(trim(coalesce(rule->>'reason','')))=0 then raise exception 'Documentá la exclusión autorizada';end if;
 for unit_text in select jsonb_array_elements_text(coalesce(rule->'excluded','[]')) union select jsonb_object_keys(coalesce(rule->'weights','{}')) loop
  if not exists(select 1 from public.units where id=unit_text::uuid and consortium_id=cid) then raise exception 'Unidad de otra organización';end if;
 end loop;
 for value in select jsonb_each_text.value from jsonb_each_text(coalesce(rule->'weights','{}')) loop
  if value !~ '^[0-9]+([.][0-9]{1,6})?$' or value::numeric>100000000 then raise exception 'Ponderación inválida';end if;
 end loop;
end $$;
revoke all on function private.fin_validate_rule(jsonb,uuid) from public;

create function private.fin_snapshot(sid uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.settlements;b public.budgets;u record;line record;pool record;group_row record;unit_row record;
 all_units jsonb:='[]';lines jsonb;weights jsonb;group_weights jsonb;shares jsonb:='[]';result jsonb:='[]';
 processed jsonb;pool_shares jsonb;component_row record;weight numeric;amount numeric;total numeric:=0;period_amount numeric;idx integer;coeff numeric;prior numeric;details jsonb;groupkey text;
begin
 select * into s from public.settlements where id=sid;
 if s.budget_id is not null then
  select * into b from public.budgets where id=s.budget_id;
  if b.basis='UNCONFIRMED' then raise exception 'Confirmá la periodicidad del presupuesto';end if;
  idx:=12*(extract(year from s.period)::int-extract(year from b.starts_on)::int)+extract(month from s.period)::int-extract(month from b.starts_on)::int;
  if idx<0 or idx>=b.months then raise exception 'Período fuera del presupuesto';end if;
  select jsonb_agg(to_jsonb(i) order by i.id) into lines from public.budget_items i where budget_id=b.id;
 else
  select jsonb_agg(to_jsonb(i) order by i.id) into lines from public.expenses i where consortium_id=s.consortium_id and date_trunc('month',expense_date)::date=s.period;
 end if;
 if lines is null then raise exception 'Cargá conceptos antes de calcular';end if;
 for u in select un.*,co.expenses coefficient,co.id coefficient_id,co.effective_from from public.units un
 left join lateral(select * from public.unit_coefficients c where c.unit_id=un.id and c.effective_from<=s.period order by effective_from desc limit 1) co on true
 where un.consortium_id=s.consortium_id and un.archived_at is null order by registry_code,id loop
  all_units:=all_units||jsonb_build_array(jsonb_build_object('id',u.id,'registry',u.registry_code,'name',u.name,'group_id',coalesce(u.billing_group_id,u.id),'coefficient',u.coefficient,'coefficient_id',u.coefficient_id,'coefficient_from',u.effective_from,'area',u.total_area,'responsibilities',(select jsonb_agg(to_jsonb(r)) from public.payment_responsibilities r where r.unit_id=u.id and daterange(r.starts_on,r.ends_on) @> s.period)));
 end loop;
 if jsonb_array_length(all_units)=0 then raise exception 'No hay unidades activas';end if;
 -- Consolidate equivalent distribution rules so the whole-budget example uses
 -- one largest-remainder allocation, preserving the group's exact quota.
 for pool in select item->'rule' rule,jsonb_agg(item) items from jsonb_array_elements(lines) item group by item->'rule',sign((item->>'amount_cents')::numeric) loop
  perform private.fin_validate_rule(pool.rule,s.consortium_id);
  period_amount:=0;processed:='[]';pool_shares:='[]';
  for line in select item from jsonb_array_elements(pool.items) item loop
   amount:=(line.item->>'amount_cents')::numeric;
   if b.id is not null and b.basis='PERIOD_TOTAL' then
    amount:=sign(amount)*(trunc(abs(amount)/b.months)+case when idx<mod(abs(amount),b.months) then 1 else 0 end);
   elsif b.id is not null and line.item->>'periodicity'='ONCE' and date_trunc('month',(line.item->>'expense_date')::date)::date<>s.period then amount:=0;
   end if;
   period_amount:=period_amount+amount;
   processed:=processed||jsonb_build_array(line.item||jsonb_build_object('period_amount_cents',amount::text));
  end loop;
  if period_amount=0 then continue;end if;
  if pool.rule->>'method'='COEFFICIENT' then
   select sum((item->>'coefficient')::numeric) into coeff from jsonb_array_elements(all_units) item;
   if coeff is distinct from 100 or exists(select 1 from jsonb_array_elements(all_units) item where item->>'coefficient' is null) then raise exception 'Los coeficientes deben sumar exactamente 100 por ciento';end if;
  end if;
  weights:='[]';
  for u in select item from jsonb_array_elements(all_units) item loop
   if coalesce(pool.rule->'excluded','[]') ? (u.item->>'id') then continue;end if;
   weight:=case pool.rule->>'method'
    when 'COEFFICIENT' then (u.item->>'coefficient')::numeric when 'AREA' then (u.item->>'area')::numeric
    when 'EQUAL' then 1 else coalesce((pool.rule->'weights'->>(u.item->>'id'))::numeric,0) end;
   if weight is null or weight<0 then raise exception 'Falta superficie o ponderación válida';end if;
   weights:=weights||jsonb_build_array(jsonb_build_object('id',u.item->>'id','weight',weight,'group_id',u.item->>'group_id'));
  end loop;
  if (select coalesce(sum((w->>'weight')::numeric),0) from jsonb_array_elements(weights) w)<=0 then raise exception 'La base de distribución debe ser positiva';end if;
  select jsonb_agg(jsonb_build_object('id',g,'weight',w)) into group_weights from (
   select item->>'group_id' g,sum((item->>'weight')::numeric) w from jsonb_array_elements(weights) item where (item->>'weight')::numeric>0 group by item->>'group_id') grouped;
  for group_row in select * from private.fin_allocate(period_amount,group_weights) loop
   for unit_row in select * from private.fin_allocate(group_row.amount,(select jsonb_agg(w) from jsonb_array_elements(weights) w where w->>'group_id'=group_row.key)) loop
    pool_shares:=pool_shares||jsonb_build_array(jsonb_build_object('id',unit_row.key,'weight',abs(unit_row.amount)));
   end loop;
  end loop;
  for line in select item from jsonb_array_elements(processed) item loop
   if (line.item->>'period_amount_cents')::numeric=0 then continue;end if;
   for component_row in select * from private.fin_allocate((line.item->>'period_amount_cents')::numeric,pool_shares) loop
    shares:=shares||jsonb_build_array(jsonb_build_object('unit_id',component_row.key,'amount_cents',component_row.amount::text,'rule',pool.rule,'concepts',jsonb_build_array(line.item)));
    select jsonb_agg(case when w->>'id'=component_row.key then jsonb_set(w,'{weight}',to_jsonb((w->>'weight')::numeric-abs(component_row.amount))) else w end) into pool_shares from jsonb_array_elements(pool_shares) w;
   end loop;
  end loop;
  total:=total+period_amount;
 end loop;
 for u in select item from jsonb_array_elements(all_units) item loop
  select coalesce(sum((item->>'amount_cents')::numeric),0),coalesce(jsonb_agg(item),'[]') into amount,details from jsonb_array_elements(shares) item where item->>'unit_id'=u.item->>'id';
  select coalesce(sum(case when kind='DEBIT' then amount_cents else -amount_cents end),0) into prior from public.account_entries where unit_id=(u.item->>'id')::uuid and consortium_id=s.consortium_id;
  result:=result||jsonb_build_array(u.item||jsonb_build_object('amount_cents',amount::text,'prior_cents',prior::text,'lines',details));
 end loop;
 return jsonb_build_object('units',result,'total_cents',total::text,'period',s.period,'due_on',s.due_on,'concepts',lines,'budget_basis',b.basis,'calculated_at',now(),
 'instructions',(select jsonb_build_object('bank',bank_name,'cbu',cbu,'alias',bank_alias,'holder',account_holder) from public.property_bank_details where consortium_id=s.consortium_id));
end $$;
revoke all on function private.fin_snapshot(uuid) from public;
create function private.fin_command(cid uuid,operation text,payload jsonb) returns uuid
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
    values(cid,s.id,(entry->>'id')::uuid,(entry->>'amount_cents')::bigint,(entry->>'prior_cents')::bigint,s.due_on,entry) returning id into bid;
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
revoke all on function private.fin_command(uuid,text,jsonb) from public;
grant execute on function private.fin_command(uuid,text,jsonb) to authenticated;
create function public.finance_command(cid uuid,operation text,payload jsonb) returns uuid
language sql security invoker set search_path='' as $$select private.fin_command(cid,operation,payload);$$;
revoke all on function public.finance_command(uuid,text,jsonb) from public,anon;
grant execute on function public.finance_command(uuid,text,jsonb) to authenticated;
