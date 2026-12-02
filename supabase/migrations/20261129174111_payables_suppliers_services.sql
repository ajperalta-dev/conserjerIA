insert into public.role_permissions(role,permission) values('ADMIN','payables.read'),('ADMIN','payables.approve'),('ACCOUNTANT','payables.read'),('ACCOUNTANT','payables.approve') on conflict do nothing;
create table public.supplier_categories(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),name text not null check(length(trim(name)) between 1 and 100),created_at timestamptz not null default now(),unique(consortium_id,name),unique(consortium_id,id));
create table public.suppliers(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),reference_id uuid not null,category_id uuid not null,
 name text not null check(length(trim(name)) between 1 and 160),cuit text check(cuit~'^[0-9]{11}$'),contact text not null default '',email text not null default '',phone text not null default '',address text not null default '',
 state text not null default 'PENDING' check(state in('PENDING','APPROVED','ARCHIVED')),created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(consortium_id,id),unique(consortium_id,cuit),unique(consortium_id,reference_id),
 foreign key(consortium_id,category_id) references public.supplier_categories(consortium_id,id),
 foreign key(consortium_id,reference_id) references public.book_references(consortium_id,id)
);
create table public.supplier_bank_versions(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,supplier_id uuid not null,holder text not null check(length(trim(holder)) between 1 and 160),
 cbu text not null check(cbu~'^[0-9]{22}$'),alias text not null default '',bank_name text not null default '',evidence text not null check(length(trim(evidence)) between 10 and 2000),
 proposed_by uuid not null references auth.users(id),verified_by uuid references auth.users(id),verified_at timestamptz,created_at timestamptz not null default now(),
 check((verified_by is null and verified_at is null) or (verified_by is not null and verified_at is not null and verified_by<>proposed_by)),
 unique(consortium_id,id),foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id)
);
create table public.supplier_contracts(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,supplier_id uuid not null,name text not null check(length(trim(name)) between 1 and 160),
 starts_on date not null,ends_on date,tariff_cents bigint not null check(tariff_cents between 0 and 9000000000000),period_months integer not null check(period_months in(1,3,6,12)),
 document_id uuid,insurance_expires_on date,certificate_expires_on date,details text not null default '',created_at timestamptz not null default now(),
 check(ends_on is null or ends_on>=starts_on),unique(consortium_id,id),
 foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create table public.service_accounts(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,supplier_id uuid not null,category_id uuid not null,name text not null check(length(trim(name)) between 1 and 160),
 customer_number text not null default '',supply_number text not null default '',electronic_code text not null default '',period_months integer not null check(period_months in(1,3,6,12)),
 next_due_on date,portal_url text not null default '' check(portal_url='' or portal_url~'^https://[^[:space:]]+$'),payment_mode text not null check(payment_mode in('EXTERNAL','DIRECT','SCHEDULED')),
 reminder_days integer not null default 7 check(reminder_days between 0 and 60),contract_id uuid,document_id uuid,archived_at timestamptz,
 created_at timestamptz not null default now(),unique(consortium_id,id),
 foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id),
 foreign key(consortium_id,category_id) references public.supplier_categories(consortium_id,id),
 foreign key(consortium_id,contract_id) references public.supplier_contracts(consortium_id,id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create unique index service_supply_duplicate on public.service_accounts(consortium_id,supplier_id,supply_number) where supply_number<>'' and archived_at is null;
create table public.payable_settings(consortium_id uuid primary key references public.consortiums(id),threshold_cents bigint not null default 10000000 check(threshold_cents>0),proposed_threshold_cents bigint check(proposed_threshold_cents>0),proposed_by uuid references auth.users(id),updated_at timestamptz not null default now());
create table public.supplier_bills(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,supplier_id uuid not null,category_id uuid not null,service_id uuid,document_id uuid,
 invoice_number text not null check(length(trim(invoice_number)) between 1 and 80),invoice_key text generated always as (upper(regexp_replace(invoice_number,'[^[:alnum:]]','','g'))) stored,
 concept text not null check(length(trim(concept)) between 1 and 160),issued_on date not null,due_on date not null,period date not null check(extract(day from period)=1),
 net_cents bigint not null check(net_cents between 0 and 9000000000000),tax_cents bigint not null check(tax_cents between 0 and 9000000000000),
 amount_cents bigint generated always as(net_cents+tax_cents) stored check(amount_cents between 1 and 9000000000000),
 state text not null default 'PENDING' check(state in('PENDING','APPROVED','SCHEDULED','PROCESSING','PAID','OVERDUE','FAILED','CANCELLED')),
 recurring boolean not null default false,created_by uuid not null references auth.users(id),created_at timestamptz not null default now(),
 check(due_on>=issued_on),unique(consortium_id,id),unique(consortium_id,supplier_id,invoice_key),
 foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id),
 foreign key(consortium_id,category_id) references public.supplier_categories(consortium_id,id),
 foreign key(consortium_id,service_id) references public.service_accounts(consortium_id,id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create index supplier_bills_due on public.supplier_bills(consortium_id,due_on,state);
create table public.bill_approvals(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,bill_id uuid not null,user_id uuid not null references auth.users(id),created_at timestamptz not null default now(),
 unique(bill_id,user_id),foreign key(consortium_id,bill_id) references public.supplier_bills(consortium_id,id)
);
create table public.supplier_payments(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,bill_id uuid not null,bank_version_id uuid,amount_cents bigint not null check(amount_cents>0),
 mode text not null check(mode in('EXTERNAL','DIRECT','SCHEDULED')),state text not null check(state in('SCHEDULED','PROCESSING','PAID','FAILED','CANCELLED')),
 request_key uuid not null,reference text,proof_version_id uuid,verified_by uuid references auth.users(id),scheduled_on date,attempts integer not null default 0 check(attempts between 0 and 3),
 failure_reason text,created_at timestamptz not null default now(),paid_at timestamptz,
 unique(consortium_id,id),unique(consortium_id,request_key),unique(consortium_id,reference),
 foreign key(consortium_id,bill_id) references public.supplier_bills(consortium_id,id),
 foreign key(consortium_id,bank_version_id) references public.supplier_bank_versions(consortium_id,id),
 foreign key(consortium_id,proof_version_id) references public.book_versions(consortium_id,id)
);
create unique index one_payable_payment on public.supplier_payments(bill_id) where state<>'CANCELLED';
create table public.payable_movements(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,bill_id uuid not null,payment_id uuid,kind text not null check(kind in('ACCRUAL','PAYMENT','REVERSAL')),
 amount_cents bigint not null check(amount_cents>0),created_at timestamptz not null default now(),unique(bill_id,kind),
 foreign key(consortium_id,bill_id) references public.supplier_bills(consortium_id,id),
 foreign key(consortium_id,payment_id) references public.supplier_payments(consortium_id,id)
);
create table public.supplier_bill_exports(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,bill_id uuid not null unique,expense_id uuid unique references public.expenses(id),budget_item_id uuid unique references public.budget_items(id),
 created_at timestamptz not null default now(),check((expense_id is null)<>(budget_item_id is null)),foreign key(consortium_id,bill_id) references public.supplier_bills(consortium_id,id)
);
create table public.supplier_requests(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),title text not null check(length(trim(title)) between 1 and 160),details text not null check(length(trim(details)) between 1 and 2000),due_on date not null,created_at timestamptz not null default now(),unique(consortium_id,id)
);
create table public.supplier_quotes(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,request_id uuid not null,supplier_id uuid not null,amount_cents bigint not null check(amount_cents between 1 and 9000000000000),
 valid_until date not null,document_id uuid,notes text not null default '',created_at timestamptz not null default now(),unique(request_id,supplier_id),
 foreign key(consortium_id,request_id) references public.supplier_requests(consortium_id,id),foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create table public.work_orders(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,supplier_id uuid not null,quote_id uuid references public.supplier_quotes(id),title text not null check(length(trim(title)) between 1 and 160),details text not null default '',
 due_on date not null,state text not null default 'OPEN' check(state in('OPEN','APPROVED','COMPLETED','CANCELLED')),completion_notes text,
 created_at timestamptz not null default now(),completed_at timestamptz,unique(consortium_id,id),foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id)
);
create table public.supplier_reviews(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,work_order_id uuid not null unique,supplier_id uuid not null,score integer not null check(score between 1 and 5),comments text not null check(length(trim(comments)) between 1 and 2000),created_by uuid not null references auth.users(id),created_at timestamptz not null default now(),
 foreign key(consortium_id,work_order_id) references public.work_orders(consortium_id,id),foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id)
);
create table public.payable_events(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),resource_id uuid not null,action text not null,details text not null default '',actor_id uuid references auth.users(id),created_at timestamptz not null default now());
do $$declare t text;begin
 foreach t in array array['supplier_categories','suppliers','supplier_bank_versions','supplier_contracts','service_accounts','payable_settings','supplier_bills','bill_approvals','supplier_payments','payable_movements','supplier_bill_exports','supplier_requests','supplier_quotes','work_orders','supplier_reviews','payable_events'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy payable_read on public.%I for select to authenticated using(public.has_permission(consortium_id,''payables.read''))',t);
 end loop;end$$;
create index supplier_bills_supplier on public.supplier_bills(supplier_id);
create index supplier_payments_bill on public.supplier_payments(bill_id);
create index supplier_bank_supplier on public.supplier_bank_versions(supplier_id,created_at desc);
create index service_accounts_supplier on public.service_accounts(supplier_id);
create index payable_events_scope on public.payable_events(consortium_id,created_at desc);
create index bill_approvals_bill on public.bill_approvals(bill_id);
create index payable_movements_scope on public.payable_movements(consortium_id,created_at);
create function private.payable_command(cid uuid,op text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; sid uuid; ref uuid; cat uuid; b public.supplier_bills; pay public.supplier_payments; bank public.supplier_bank_versions; setting public.payable_settings; threshold bigint; n integer; amt bigint; doc uuid; version uuid; dest uuid; rule jsonb; result uuid;
begin
 if auth.uid() is null or ((auth.jwt())->>'aal') is distinct from 'aal2' or not public.has_permission(cid,'payables.read') then raise exception 'Permisos y MFA requeridos' using errcode='42501';end if;
 if op not in('approve_bill','verify_bank','verify_threshold') and not private.property_write(cid) then raise exception 'Administración requerida' using errcode='42501';end if;
 if op in('approve_bill','verify_bank','verify_threshold') and not public.has_permission(cid,'payables.approve') then raise exception 'Sin permiso de aprobación' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 insert into public.payable_settings(consortium_id) values(cid) on conflict do nothing;
 select * into setting from public.payable_settings where consortium_id=cid;threshold=setting.threshold_cents;
 target=nullif(p->>'id','')::uuid;
 if op='setup' then
 insert into public.supplier_categories(consortium_id,name) select cid,name from unnest(array['Electricidad','Agua','Gas','Internet','Limpieza','Seguridad','Ascensores','Jardinería','Seguros','Impuestos','Monotributo','Honorarios','Mantenimiento','Reparaciones','Servicios profesionales']) name on conflict do nothing;target=cid;
 elsif op='category' then
 insert into public.supplier_categories(consortium_id,name) values(cid,trim(p->>'name')) returning id into target;
 elsif op='supplier' then
 if target is null then
 ref=nullif(p->>'reference_id','')::uuid;
 if ref is null then insert into public.book_references(consortium_id,kind,name,details) values(cid,'proveedor',p->>'name','Ficha de proveedor') returning id into ref;
 elsif not exists(select 1 from public.book_references where id=ref and consortium_id=cid and kind='proveedor') then raise exception 'Referencia inválida';end if;
 insert into public.suppliers(consortium_id,reference_id,category_id,name,cuit,contact,email,phone,address)
 values(cid,ref,(p->>'category_id')::uuid,p->>'name',nullif(p->>'cuit',''),coalesce(p->>'contact',''),coalesce(p->>'email',''),coalesce(p->>'phone',''),coalesce(p->>'address','')) returning id into target;
 else
 update public.suppliers set category_id=(p->>'category_id')::uuid,name=p->>'name',cuit=nullif(p->>'cuit',''),contact=coalesce(p->>'contact',''),email=coalesce(p->>'email',''),phone=coalesce(p->>'phone',''),address=coalesce(p->>'address',''),updated_at=now() where id=target and consortium_id=cid;
 if not found then raise exception 'Proveedor no disponible';end if;
 end if;
 elsif op='supplier_state' then
 if p->>'state' not in('APPROVED','ARCHIVED','PENDING') then raise exception 'Estado inválido';end if;
 update public.suppliers set state=p->>'state',updated_at=now() where id=target and consortium_id=cid;
 if not found then raise exception 'Proveedor no disponible';end if;
 elsif op='bank' then
 insert into public.supplier_bank_versions(consortium_id,supplier_id,holder,cbu,alias,bank_name,evidence,proposed_by)
 values(cid,(p->>'supplier_id')::uuid,p->>'holder',p->>'cbu',coalesce(p->>'alias',''),coalesce(p->>'bank_name',''),p->>'evidence',auth.uid()) returning id into target;
 insert into public.payable_events(consortium_id,resource_id,action,details,actor_id) values(cid,target,'SECURITY_BANK_CHANGE','Datos bancarios nuevos pendientes de verificación independiente',auth.uid());
 elsif op='verify_bank' then
 update public.supplier_bank_versions set verified_by=auth.uid(),verified_at=now() where id=target and consortium_id=cid and verified_by is null and proposed_by<>auth.uid();
 if not found then raise exception 'Debe verificar otra persona autorizada';end if;
 elsif op='threshold' then
 update public.payable_settings set proposed_threshold_cents=(p->>'threshold_cents')::bigint,proposed_by=auth.uid(),updated_at=now() where consortium_id=cid;target=cid;
 elsif op='verify_threshold' then
 update public.payable_settings set threshold_cents=proposed_threshold_cents,proposed_threshold_cents=null,proposed_by=null,updated_at=now()
 where consortium_id=cid and proposed_by<>auth.uid() and proposed_threshold_cents is not null;
 if not found then raise exception 'Otra persona debe verificar el límite';end if;target=cid;
 elsif op='contract' then
 insert into public.supplier_contracts(consortium_id,supplier_id,name,starts_on,ends_on,tariff_cents,period_months,document_id,insurance_expires_on,certificate_expires_on,details)
 values(cid,(p->>'supplier_id')::uuid,p->>'name',(p->>'starts_on')::date,nullif(p->>'ends_on','')::date,(p->>'tariff_cents')::bigint,(p->>'period_months')::integer,nullif(p->>'document_id','')::uuid,nullif(p->>'insurance_expires_on','')::date,nullif(p->>'certificate_expires_on','')::date,coalesce(p->>'details','')) returning id into target;
 elsif op='service' then
 sid=(p->>'supplier_id')::uuid;
 if p->>'contract_id' is not null and nullif(p->>'contract_id','') is not null and not exists(select 1 from public.supplier_contracts where id=(p->>'contract_id')::uuid and consortium_id=cid and supplier_id=sid) then raise exception 'Contrato ajeno';end if;
 if target is null then target=gen_random_uuid();end if;
 insert into public.service_accounts(id,consortium_id,supplier_id,category_id,name,customer_number,supply_number,electronic_code,period_months,next_due_on,portal_url,payment_mode,reminder_days,contract_id,document_id)
 values(target,cid,sid,(p->>'category_id')::uuid,p->>'name',coalesce(p->>'customer_number',''),coalesce(p->>'supply_number',''),coalesce(p->>'electronic_code',''),(p->>'period_months')::integer,nullif(p->>'next_due_on','')::date,coalesce(p->>'portal_url',''),p->>'payment_mode',coalesce(nullif(p->>'reminder_days','')::integer,7),nullif(p->>'contract_id','')::uuid,nullif(p->>'document_id','')::uuid)
 on conflict(id) do update set category_id=excluded.category_id,name=excluded.name,customer_number=excluded.customer_number,supply_number=excluded.supply_number,electronic_code=excluded.electronic_code,period_months=excluded.period_months,next_due_on=excluded.next_due_on,portal_url=excluded.portal_url,payment_mode=excluded.payment_mode,reminder_days=excluded.reminder_days,contract_id=excluded.contract_id,document_id=excluded.document_id where service_accounts.consortium_id=cid and service_accounts.supplier_id=sid;
 if not found then raise exception 'Servicio ajeno';end if;
 elsif op='archive_service' then
 update public.service_accounts set archived_at=now() where id=target and consortium_id=cid;
 if not found then raise exception 'Servicio no disponible';end if;
 elsif op='bill' then
 sid=(p->>'supplier_id')::uuid;
 if nullif(p->>'service_id','') is not null and not exists(select 1 from public.service_accounts where id=(p->>'service_id')::uuid and consortium_id=cid and supplier_id=sid and archived_at is null) then raise exception 'Servicio ajeno';end if;
 insert into public.supplier_bills(consortium_id,supplier_id,category_id,service_id,document_id,invoice_number,concept,issued_on,due_on,period,net_cents,tax_cents,recurring,created_by)
 values(cid,sid,(p->>'category_id')::uuid,nullif(p->>'service_id','')::uuid,nullif(p->>'document_id','')::uuid,p->>'invoice_number',p->>'concept',(p->>'issued_on')::date,(p->>'due_on')::date,(p->>'period')::date,(p->>'net_cents')::bigint,(p->>'tax_cents')::bigint,coalesce((p->>'recurring')::boolean,false),auth.uid()) returning id into target;
 elsif op in('approve_bill','cancel_bill','export_bill','external_payment','reject_payment','confirm_external','retry_payment') then
 select * into b from public.supplier_bills where id=(p->>'bill_id')::uuid and consortium_id=cid;
 if b.id is null then raise exception 'Factura no disponible';end if;target=b.id;
 if op='approve_bill' then
 if b.state not in('PENDING','APPROVED') then raise exception 'No se puede aprobar';end if;
 if not exists(select 1 from public.suppliers where id=b.supplier_id and state='APPROVED') then raise exception 'Aprobá primero el proveedor';end if;
 insert into public.bill_approvals(consortium_id,bill_id,user_id) values(cid,b.id,auth.uid()) on conflict do nothing;
 if (select count(*) from public.bill_approvals where bill_id=b.id)>=(case when b.amount_cents>threshold then 2 else 1 end) then
 update public.supplier_bills set state='APPROVED' where id=b.id;
 insert into public.payable_movements(consortium_id,bill_id,kind,amount_cents) values(cid,b.id,'ACCRUAL',b.amount_cents) on conflict(bill_id,kind) do nothing;
 end if;
 elsif op='cancel_bill' then
 if b.state not in('PENDING','APPROVED','FAILED') or exists(select 1 from public.supplier_payments where bill_id=b.id and state not in('CANCELLED','FAILED')) or exists(select 1 from public.supplier_bill_exports where bill_id=b.id) then raise exception 'Factura con movimiento activo o incorporada a expensas';end if;
 update public.supplier_bills set state='CANCELLED' where id=b.id;
 insert into public.payable_movements(consortium_id,bill_id,kind,amount_cents) select cid,b.id,'REVERSAL',b.amount_cents where exists(select 1 from public.payable_movements where bill_id=b.id and kind='ACCRUAL') on conflict do nothing;
 elsif op='export_bill' then
 if b.state not in('APPROVED','SCHEDULED','PROCESSING','PAID','FAILED') then raise exception 'Factura sin aprobación';end if;
 if exists(select 1 from public.supplier_bill_exports where bill_id=b.id) then raise exception 'Gasto ya incorporado';end if;
 rule=p->'rule';perform private.fin_validate_rule(rule,cid);
 if length(trim(coalesce(p->>'responsibility','')))=0 then raise exception 'Fundamentá la responsabilidad';end if;
 select reference_id into ref from public.suppliers where id=b.supplier_id;
 insert into public.expense_categories(consortium_id,name) select cid,name from public.supplier_categories where id=b.category_id on conflict(consortium_id,name) do nothing;
 select id into cat from public.expense_categories where consortium_id=cid and name=(select name from public.supplier_categories where id=b.category_id);
 dest=nullif(p->>'budget_id','')::uuid;
 if dest is null then
 insert into public.expenses(consortium_id,category_id,concept,amount_cents,expense_date,ordinary,habitual,fixed,scope,component,responsibility,supplier_id,document_id,rule)
 values(cid,cat,b.concept,b.amount_cents,b.period,coalesce((p->>'ordinary')::boolean,true),b.recurring,false,'COMMON','EXPENSE',p->>'responsibility',ref,b.document_id,rule) returning id into result;
 insert into public.supplier_bill_exports(consortium_id,bill_id,expense_id) values(cid,b.id,result);
 else
 if not exists(select 1 from public.budgets where id=dest and consortium_id=cid and status='DRAFT' and basis='MONTHLY' and b.period>=starts_on and b.period<starts_on+make_interval(months=>months)) then raise exception 'Elegí un presupuesto mensual en borrador que abarque el período';end if;
 insert into public.budget_items(consortium_id,budget_id,category_id,concept,amount_cents,periodicity,expense_date,ordinary,habitual,fixed,scope,component,responsibility,supplier_id,document_id,rule)
 values(cid,dest,cat,b.concept,b.amount_cents,'ONCE',b.period,coalesce((p->>'ordinary')::boolean,true),b.recurring,false,'COMMON','EXPENSE',p->>'responsibility',ref,b.document_id,rule) returning id into result;
 insert into public.supplier_bill_exports(consortium_id,bill_id,budget_item_id) values(cid,b.id,result);
 end if;
 else
 if b.state not in('APPROVED','PROCESSING','FAILED') then raise exception 'Factura no aprobada o ya pagada';end if;
 if (select count(*) from public.bill_approvals where bill_id=b.id)<(case when b.amount_cents>threshold then 2 else 1 end) then raise exception 'Faltan aprobaciones vigentes';end if;
 select * into pay from public.supplier_payments where bill_id=b.id and state<>'CANCELLED';
 if op<>'external_payment' and pay.id is null then raise exception 'Falta registrar la operación externa';end if;
 if op='external_payment' then
 if pay.id is not null then return pay.id;end if;
 select * into bank from public.supplier_bank_versions where supplier_id=b.supplier_id and consortium_id=cid order by created_at desc,id desc limit 1;
 if bank.id is not null and bank.verified_by is null then raise exception 'Datos bancarios pendientes de verificar';end if;
 insert into public.supplier_payments(consortium_id,bill_id,bank_version_id,amount_cents,mode,state,request_key,attempts)
 values(cid,b.id,bank.id,b.amount_cents,'EXTERNAL','PROCESSING',(p->>'request_key')::uuid,1) returning id into target;
 update public.supplier_bills set state='PROCESSING' where id=b.id;
 elsif op='reject_payment' then
 if pay.state<>'PROCESSING' or length(trim(coalesce(p->>'reason','')))<3 then raise exception 'Estado o motivo inválido';end if;
 update public.supplier_payments set state='FAILED',failure_reason=p->>'reason' where id=pay.id;update public.supplier_bills set state='FAILED' where id=b.id;
 elsif op='retry_payment' then
 if pay.state<>'FAILED' or pay.attempts>=3 then raise exception 'Reintento no permitido';end if;
 update public.supplier_payments set state='PROCESSING',attempts=attempts+1 where id=pay.id;
 update public.supplier_bills set state='PROCESSING' where id=b.id;
 elsif op='confirm_external' then
 if p->>'attestation' is distinct from 'on' then raise exception 'Confirmá la verificación del comprobante';end if;
 if pay.state<>'PROCESSING' or pay.mode<>'EXTERNAL' then raise exception 'Pago no verificable';end if;
 version=(p->>'proof_version_id')::uuid;
 if not exists(select 1 from public.book_versions v join public.book_documents d on d.id=v.document_id where v.id=version and v.consortium_id=cid and d.category='comprobantes' and v.mime in('application/pdf','image/png','image/jpeg') and d.reference_id=(select reference_id from public.suppliers where id=b.supplier_id)) then raise exception 'Comprobante privado no vinculado al proveedor';end if;
 if length(trim(coalesce(p->>'reference','')))<3 or (p->>'amount_cents')::bigint is distinct from b.amount_cents then raise exception 'Referencia o importe no coincide';end if;
 update public.supplier_payments set state='PAID',reference=p->>'reference',proof_version_id=version,verified_by=auth.uid(),paid_at=now() where id=pay.id;
 update public.supplier_bills set state='PAID' where id=b.id;
 insert into public.payable_movements(consortium_id,bill_id,payment_id,kind,amount_cents) values(cid,b.id,pay.id,'PAYMENT',b.amount_cents);
 if b.recurring and b.service_id is not null then update public.service_accounts set next_due_on=(b.due_on+make_interval(months=>period_months))::date where id=b.service_id and (next_due_on is null or next_due_on<=b.due_on);end if;
 end if;
 end if;
 elsif op='request' then
 insert into public.supplier_requests(consortium_id,title,details,due_on) values(cid,p->>'title',p->>'details',(p->>'due_on')::date) returning id into target;
 elsif op='quote' then
 insert into public.supplier_quotes(consortium_id,request_id,supplier_id,amount_cents,valid_until,document_id,notes) values(cid,(p->>'request_id')::uuid,(p->>'supplier_id')::uuid,(p->>'amount_cents')::bigint,(p->>'valid_until')::date,nullif(p->>'document_id','')::uuid,coalesce(p->>'notes','')) returning id into target;
 elsif op='work' then
 sid=(p->>'supplier_id')::uuid;
 if not exists(select 1 from public.suppliers where id=sid and consortium_id=cid and state='APPROVED') then raise exception 'Proveedor no aprobado';end if;
 if nullif(p->>'quote_id','') is not null and not exists(select 1 from public.supplier_quotes where id=(p->>'quote_id')::uuid and consortium_id=cid and supplier_id=sid and valid_until>=current_date) then raise exception 'Cotización ajena o vencida';end if;
 insert into public.work_orders(consortium_id,supplier_id,quote_id,title,details,due_on) values(cid,sid,nullif(p->>'quote_id','')::uuid,p->>'title',coalesce(p->>'details',''),(p->>'due_on')::date) returning id into target;
 elsif op='work_state' then
 if not exists(select 1 from public.work_orders where id=target and consortium_id=cid and ((state='OPEN' and p->>'state' in('APPROVED','CANCELLED')) or (state='APPROVED' and p->>'state' in('COMPLETED','CANCELLED')))) then raise exception 'Transición inválida';end if;
 if p->>'state'='COMPLETED' and length(trim(coalesce(p->>'completion_notes','')))<3 then raise exception 'Documentá el trabajo';end if;
 update public.work_orders set state=p->>'state',completion_notes=p->>'completion_notes',completed_at=case when p->>'state'='COMPLETED' then now() else null end where id=target;
 elsif op='review' then
 if not exists(select 1 from public.work_orders where id=(p->>'work_order_id')::uuid and consortium_id=cid and supplier_id=(p->>'supplier_id')::uuid and state='COMPLETED') then raise exception 'Trabajo no finalizado';end if;
 insert into public.supplier_reviews(consortium_id,work_order_id,supplier_id,score,comments,created_by) values(cid,(p->>'work_order_id')::uuid,(p->>'supplier_id')::uuid,(p->>'score')::integer,p->>'comments',auth.uid()) returning id into target;
 else raise exception 'Operación no disponible';end if;
 insert into public.payable_events(consortium_id,resource_id,action,actor_id) values(cid,target,op,auth.uid());
 return target;
end$$;
revoke all on function private.payable_command(uuid,text,jsonb) from public;
grant execute on function private.payable_command(uuid,text,jsonb) to authenticated;
create function public.payable_command(cid uuid,op text,p jsonb) returns uuid language sql security invoker set search_path='' as $$select private.payable_command(cid,op,p)$$;
revoke all on function public.payable_command(uuid,text,jsonb) from public,anon;
grant execute on function public.payable_command(uuid,text,jsonb) to authenticated;

create function private.ap_valid_identifier(value text,kind text) returns boolean language plpgsql immutable security invoker set search_path='' as $$
declare weights integer[];n integer;total integer:=0;digit integer;
begin
 if value is null then return kind='cuit';end if;
 if kind='cuit' then
 if value!~'^[0-9]{11}$' or value=repeat('0',11) then return false;end if;
 weights=array[5,4,3,2,7,6,5,4,3,2];for n in 1..10 loop total=total+substring(value,n,1)::integer*weights[n];end loop;
 digit=(11-total%11)%11;return digit<10 and digit=substring(value,11,1)::integer;
 end if;
 if value!~'^[0-9]{22}$' or value=repeat('0',22) then return false;end if;
 weights=array[7,1,3,9,7,1,3];for n in 1..7 loop total=total+substring(value,n,1)::integer*weights[n];end loop;
 if (10-total%10)%10<>substring(value,8,1)::integer then return false;end if;
 total=0;weights=array[3,9,7,1,3,9,7,1,3,9,7,1,3];for n in 1..13 loop total=total+substring(value,n+8,1)::integer*weights[n];end loop;
 return (10-total%10)%10=substring(value,22,1)::integer;
end$$;
revoke all on function private.ap_valid_identifier(text,text) from public;
alter table public.suppliers add constraint supplier_cuit_checksum check(private.ap_valid_identifier(cuit,'cuit'));
alter table public.supplier_bank_versions add constraint supplier_cbu_checksum check(private.ap_valid_identifier(cbu,'cbu'));
alter table public.supplier_bills add constraint supplier_invoice_key check(length(invoice_key)>0);


