create function private.ops_staff(cid uuid) returns boolean language sql stable security invoker set search_path='' as $$select exists(select 1 from public.consortium_members where consortium_id=cid and user_id=(select auth.uid()) and role in('ADMIN','MAINTENANCE'))$$;
revoke all on function private.ops_staff(uuid) from public;grant execute on function private.ops_staff(uuid) to authenticated;
create table public.assets(
 id uuid primary key,consortium_id uuid not null,name text not null check(length(trim(name)) between 1 and 160),
 category text not null check(category in('ASCENSOR','BOMBA','TANQUE','EXTINTOR','CAMARA','PORTON','TABLERO','LUMINARIA','MEDIDOR','CLIMATIZACION','INSTALACION')),
 location text not null,brand text not null default '',model text not null default '',serial_number text not null default '',installed_on date,
 state text not null default 'ACTIVE' check(state in('ACTIVE','FAULT','OUT_OF_SERVICE','RETIRED')),useful_life_months integer check(useful_life_months between 1 and 1200),warranty_until date,supplier_id uuid,next_review_on date,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(consortium_id,id),
 foreign key(consortium_id,id) references public.book_references(consortium_id,id),
 foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id));
create table public.maintenance_tickets(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),reporter_id uuid not null references auth.users(id),
 title text not null check(length(trim(title)) between 1 and 160),description text not null check(length(trim(description)) between 1 and 4000),location text not null,category text not null,
 priority text not null check(priority in('LOW','NORMAL','HIGH','CRITICAL')),asset_id uuid,assignee_id uuid,supplier_id uuid,
 state text not null default 'OPEN' check(state in('OPEN','IN_PROGRESS','WAITING_APPROVAL','SCHEDULED','RESOLVED','CLOSED')),
 scheduled_on date,resolution text,resident_confirmed_at timestamptz,resolved_at timestamptz,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),
 unique(consortium_id,id),foreign key(consortium_id,asset_id) references public.assets(consortium_id,id),
 foreign key(consortium_id,assignee_id) references public.consortium_members(consortium_id,user_id),
 foreign key(consortium_id,supplier_id) references public.suppliers(consortium_id,id));
create function private.ops_ticket_read(cid uuid,tid uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and public.has_permission(cid,'consortium.read') and exists(select 1 from public.maintenance_tickets where consortium_id=cid and id=tid and (reporter_id=auth.uid() or private.ops_staff(cid)))$$;
revoke all on function private.ops_ticket_read(uuid,uuid) from public;grant execute on function private.ops_ticket_read(uuid,uuid) to authenticated;
create table public.maintenance_comments(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,ticket_id uuid not null,author_id uuid not null references auth.users(id),body text not null check(length(trim(body)) between 1 and 4000),created_at timestamptz not null default now(),foreign key(consortium_id,ticket_id) references public.maintenance_tickets(consortium_id,id));
create table public.maintenance_plans(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,asset_id uuid not null,title text not null check(length(trim(title)) between 1 and 160),
 interval_days integer not null check(interval_days between 1 and 3660),procedure text not null check(length(trim(procedure)) between 1 and 4000),
 checklist jsonb not null check(jsonb_typeof(checklist)='array' and jsonb_array_length(checklist) between 1 and 100),assignee_id uuid not null,
 estimated_cents bigint not null check(estimated_cents between 0 and 9000000000000),next_due_on date not null,reminder_days integer not null check(reminder_days between 0 and 60),
 certificate_required boolean not null default false,active boolean not null default true,created_at timestamptz not null default now(),unique(consortium_id,id),
 foreign key(consortium_id,asset_id) references public.assets(consortium_id,id),foreign key(consortium_id,assignee_id) references public.consortium_members(consortium_id,user_id));
create table public.maintenance_runs(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,plan_id uuid not null,scheduled_on date not null,completed_at timestamptz,completed_by uuid references auth.users(id),
 checks jsonb,notes text,certificate_version_id uuid,created_at timestamptz not null default now(),unique(plan_id,scheduled_on),unique(consortium_id,id),
 foreign key(consortium_id,plan_id) references public.maintenance_plans(consortium_id,id),foreign key(consortium_id,certificate_version_id) references public.book_versions(consortium_id,id));
create table public.maintenance_work_details(
 id uuid primary key,consortium_id uuid not null,ticket_id uuid not null,bill_id uuid unique,materials text not null default '',hours numeric(8,2) not null default 0 check(hours>=0),
 starts_on date,ends_on date,notes text not null default '',created_at timestamptz not null default now(),check(ends_on is null or starts_on is null or ends_on>=starts_on),
 foreign key(consortium_id,id) references public.work_orders(consortium_id,id),foreign key(consortium_id,ticket_id) references public.maintenance_tickets(consortium_id,id),
 foreign key(consortium_id,bill_id) references public.supplier_bills(consortium_id,id));
create table public.operation_files(id uuid primary key,consortium_id uuid not null references public.consortiums(id),asset_id uuid,ticket_id uuid,
 phase text not null check(phase in('DOCUMENT','PHOTO','BEFORE','AFTER','EVIDENCE')),name text not null,path text not null unique,mime text not null check(mime in('application/pdf','image/png','image/jpeg')),created_at timestamptz not null default now(),
 check((asset_id is null)<>(ticket_id is null)),foreign key(consortium_id,asset_id) references public.assets(consortium_id,id),
 foreign key(consortium_id,ticket_id) references public.maintenance_tickets(consortium_id,id));
create table public.operation_notifications(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,user_id uuid not null,message text not null,resource_id uuid not null,dedupe_key text not null,created_at timestamptz not null default now(),unique(user_id,dedupe_key),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
create table public.operation_events(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),resource_id uuid not null,action text not null,actor_id uuid references auth.users(id),created_at timestamptz not null default now());
do $$declare t text;begin foreach t in array array['assets','maintenance_tickets','maintenance_comments','maintenance_plans','maintenance_runs','maintenance_work_details','operation_files','operation_notifications','operation_events'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);end loop;end$$;
create policy asset_read on public.assets for select to authenticated using(public.has_permission(consortium_id,'consortium.read'));
create policy ticket_read on public.maintenance_tickets for select to authenticated using(private.ops_ticket_read(consortium_id,id));
create policy comment_read on public.maintenance_comments for select to authenticated using(private.ops_ticket_read(consortium_id,ticket_id));
create policy plan_read on public.maintenance_plans for select to authenticated using(private.ops_staff(consortium_id));
create policy run_read on public.maintenance_runs for select to authenticated using(private.ops_staff(consortium_id));
create policy work_read on public.maintenance_work_details for select to authenticated using(private.ops_staff(consortium_id));
create policy file_read on public.operation_files for select to authenticated using((asset_id is not null and public.has_permission(consortium_id,'consortium.read')) or private.ops_ticket_read(consortium_id,ticket_id));
create policy notice_read on public.operation_notifications for select to authenticated using(user_id=(select auth.uid()));
create policy event_read on public.operation_events for select to authenticated using(private.ops_staff(consortium_id) or private.ops_ticket_read(consortium_id,resource_id));
create index tickets_scope_state on public.maintenance_tickets(consortium_id,state);
create index tickets_reporter on public.maintenance_tickets(reporter_id);
create index plans_due on public.maintenance_plans(consortium_id,next_due_on) where active;
create index comments_ticket on public.maintenance_comments(ticket_id,created_at);
create index ops_files_ticket on public.operation_files(ticket_id);
create index ops_files_asset on public.operation_files(asset_id);
create index ops_notices_user on public.operation_notifications(user_id,created_at);
create function private.operations_command(cid uuid,op text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid; a uuid; t public.maintenance_tickets; plan public.maintenance_plans; run public.maintenance_runs; requested text; staff boolean; admin boolean;
begin
 if auth.uid() is null or not public.has_permission(cid,'consortium.read') then raise exception 'Sin membresía' using errcode='42501';end if;
 staff=private.ops_staff(cid);admin=coalesce(private.property_write(cid),false);
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));target=nullif(p->>'id','')::uuid;
 if op='asset' then
 if not admin then raise insufficient_privilege;end if;
 if target is null then
 target=nullif(p->>'reference_id','')::uuid;
 if target is null then insert into public.book_references(consortium_id,kind,name,details) values(cid,'activo',p->>'name',p->>'location') returning id into target;
 elsif not exists(select 1 from public.book_references where id=target and consortium_id=cid and kind='activo') then raise exception 'Referencia inválida';end if;
 elsif not exists(select 1 from public.assets where id=target and consortium_id=cid) then raise exception 'Activo no disponible';end if;
 insert into public.assets(id,consortium_id,name,category,location,brand,model,serial_number,installed_on,state,useful_life_months,warranty_until,supplier_id,next_review_on)
 values(target,cid,p->>'name',p->>'category',p->>'location',coalesce(p->>'brand',''),coalesce(p->>'model',''),coalesce(p->>'serial_number',''),nullif(p->>'installed_on','')::date,coalesce(p->>'state','ACTIVE'),nullif(p->>'useful_life_months','')::integer,nullif(p->>'warranty_until','')::date,nullif(p->>'supplier_id','')::uuid,nullif(p->>'next_review_on','')::date)
 on conflict(id) do update set name=excluded.name,category=excluded.category,location=excluded.location,brand=excluded.brand,model=excluded.model,serial_number=excluded.serial_number,installed_on=excluded.installed_on,state=excluded.state,useful_life_months=excluded.useful_life_months,warranty_until=excluded.warranty_until,supplier_id=excluded.supplier_id,next_review_on=excluded.next_review_on,updated_at=now();
 update public.book_references set name=p->>'name',details=p->>'location' where id=target;
 elsif op='ticket' then
 insert into public.maintenance_tickets(consortium_id,reporter_id,title,description,location,category,priority,asset_id)
 values(cid,auth.uid(),p->>'title',p->>'description',p->>'location',p->>'category',p->>'priority',nullif(p->>'asset_id','')::uuid) returning id into target;
 elsif op in('comment','assign','transition','confirm') then
 select * into t from public.maintenance_tickets where id=target and consortium_id=cid;
 if t.id is null or not private.ops_ticket_read(cid,target) then raise insufficient_privilege;end if;
 if op='comment' then insert into public.maintenance_comments(consortium_id,ticket_id,author_id,body) values(cid,target,auth.uid(),p->>'body');
 elsif op='confirm' then
 if t.reporter_id<>auth.uid() or t.state<>'RESOLVED' then raise insufficient_privilege;end if;
 update public.maintenance_tickets set resident_confirmed_at=now(),updated_at=now() where id=target;
 else
 if not staff or (auth.jwt()->>'aal') is distinct from 'aal2' then raise insufficient_privilege;end if;
 if op='assign' then
 if nullif(p->>'assignee_id','') is not null and not exists(select 1 from public.consortium_members where consortium_id=cid and user_id=(p->>'assignee_id')::uuid and role in('ADMIN','MAINTENANCE')) then raise exception 'Responsable no autorizado';end if;
 update public.maintenance_tickets set assignee_id=nullif(p->>'assignee_id','')::uuid,supplier_id=nullif(p->>'supplier_id','')::uuid,scheduled_on=nullif(p->>'scheduled_on','')::date,updated_at=now() where id=target;
 else
 requested=p->>'state';
 if not ((t.state='OPEN' and requested in('IN_PROGRESS','WAITING_APPROVAL','SCHEDULED')) or (t.state='IN_PROGRESS' and requested in('WAITING_APPROVAL','SCHEDULED','RESOLVED')) or (t.state='WAITING_APPROVAL' and requested in('IN_PROGRESS','SCHEDULED') and admin) or (t.state='SCHEDULED' and requested='IN_PROGRESS') or (t.state='RESOLVED' and requested in('IN_PROGRESS','CLOSED'))) then raise exception 'Transición no autorizada';end if;
 if requested='SCHEDULED' and t.scheduled_on is null then raise exception 'Asigná una fecha';end if;
 if requested='RESOLVED' and length(trim(coalesce(p->>'resolution','')))<10 then raise exception 'Documentá la resolución';end if;
 if requested='CLOSED' and t.resident_confirmed_at is null and not admin then raise exception 'Falta confirmación del reportante';end if;
 update public.maintenance_tickets set state=requested,resolution=case when requested='RESOLVED' then p->>'resolution' else resolution end,resolved_at=case when requested='RESOLVED' then now() when requested='IN_PROGRESS' then null else resolved_at end,resident_confirmed_at=case when requested='IN_PROGRESS' then null else resident_confirmed_at end,updated_at=now() where id=target;
 end if;end if;
 insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key) values(cid,t.reporter_id,'La incidencia fue actualizada: '||t.title,target,gen_random_uuid()::text);
 elsif op='pause_plan' then
 if not admin then raise insufficient_privilege;end if;
 update public.maintenance_plans set active=not active where id=target and consortium_id=cid;
 if not found then raise exception 'Plan no disponible';end if;
 elsif op='file_access' then
 if not exists(select 1 from public.operation_files f where f.id=target and f.consortium_id=cid and ((f.asset_id is not null and public.has_permission(cid,'consortium.read')) or private.ops_ticket_read(cid,f.ticket_id))) then raise insufficient_privilege;end if;
 insert into private.operation_file_tickets(user_id,file_id,expires_at) values(auth.uid(),target,now()+interval '60 seconds') on conflict(user_id,file_id) do update set expires_at=excluded.expires_at;
 elsif op='plan' then
 if not admin then raise insufficient_privilege;end if;
 if exists(select 1 from jsonb_array_elements(p->'checklist') x where jsonb_typeof(x)<>'string' or length(trim(x#>>'{}'))=0) then raise exception 'Checklist inválido';end if;
 if not exists(select 1 from public.consortium_members where consortium_id=cid and user_id=(p->>'assignee_id')::uuid and role in('ADMIN','MAINTENANCE')) then raise exception 'Responsable no autorizado';end if;
 insert into public.maintenance_plans(consortium_id,asset_id,title,interval_days,procedure,checklist,assignee_id,estimated_cents,next_due_on,reminder_days,certificate_required)
 values(cid,(p->>'asset_id')::uuid,p->>'title',(p->>'interval_days')::integer,p->>'procedure',p->'checklist',(p->>'assignee_id')::uuid,(p->>'estimated_cents')::bigint,(p->>'next_due_on')::date,(p->>'reminder_days')::integer,coalesce((p->>'certificate_required')::boolean,false)) returning id into target;
 elsif op='complete_run' then
 if not staff or (auth.jwt()->>'aal') is distinct from 'aal2' then raise insufficient_privilege;end if;
 select * into run from public.maintenance_runs where id=target and consortium_id=cid and completed_at is null;
 select * into plan from public.maintenance_plans where id=run.plan_id;
 if run.id is null or jsonb_array_length(p->'checks') is distinct from jsonb_array_length(plan.checklist) or exists(select 1 from jsonb_array_elements(p->'checks') x where x<>'true'::jsonb) or length(trim(coalesce(p->>'notes','')))<10 then raise exception 'Completá todos los controles y el informe';end if;
 if plan.certificate_required and not exists(select 1 from public.book_versions v join public.book_documents d on d.id=v.document_id where v.id=nullif(p->>'certificate_version_id','')::uuid and v.consortium_id=cid and d.reference_id=plan.asset_id and d.category='certificados') then raise exception 'Certificado del activo requerido';end if;
 update public.maintenance_runs set checks=p->'checks',notes=p->>'notes',certificate_version_id=nullif(p->>'certificate_version_id','')::uuid,completed_by=auth.uid(),completed_at=now() where id=target;
 update public.maintenance_plans set next_due_on=greatest(run.scheduled_on,(now() at time zone 'America/Argentina/Mendoza')::date)+interval_days where id=plan.id;
 update public.assets set next_review_on=(select min(next_due_on) from public.maintenance_plans where asset_id=plan.asset_id and active) where id=plan.asset_id;
 elsif op='work_link' then
 if not admin then raise insufficient_privilege;end if;
 if not exists(select 1 from public.work_orders where id=target and consortium_id=cid) then raise exception 'Orden no autorizada';end if;
 if nullif(p->>'bill_id','') is not null and not exists(select 1 from public.supplier_bills b join public.work_orders w on w.supplier_id=b.supplier_id and w.consortium_id=b.consortium_id where w.id=target and b.id=(p->>'bill_id')::uuid) then raise exception 'Factura de otro proveedor';end if;
 insert into public.maintenance_work_details(id,consortium_id,ticket_id,bill_id,materials,hours,starts_on,ends_on,notes)
 values(target,cid,(p->>'ticket_id')::uuid,nullif(p->>'bill_id','')::uuid,coalesce(p->>'materials',''),coalesce(nullif(p->>'hours','')::numeric,0),nullif(p->>'starts_on','')::date,nullif(p->>'ends_on','')::date,coalesce(p->>'notes',''))
 on conflict(id) do update set bill_id=excluded.bill_id,materials=excluded.materials,hours=excluded.hours,starts_on=excluded.starts_on,ends_on=excluded.ends_on,notes=excluded.notes where maintenance_work_details.ticket_id=excluded.ticket_id;
 if not found then raise exception 'La orden ya está vinculada a otra incidencia';end if;
 elsif op='file' then
 if (nullif(p->>'asset_id','') is not null and not admin) or (nullif(p->>'ticket_id','') is not null and not private.ops_ticket_read(cid,(p->>'ticket_id')::uuid)) then raise insufficient_privilege;end if;
 if p->>'path'<>cid::text||'/'||coalesce(nullif(p->>'asset_id',''),nullif(p->>'ticket_id',''))||'/'||target::text or not exists(select 1 from storage.objects where bucket_id='operations' and name=p->>'path') then raise exception 'Archivo no disponible';end if;
 insert into public.operation_files(id,consortium_id,asset_id,ticket_id,phase,name,path,mime) values(target,cid,nullif(p->>'asset_id','')::uuid,nullif(p->>'ticket_id','')::uuid,p->>'phase',p->>'name',p->>'path',p->>'mime');
 else raise exception 'Operación inválida';end if;
 if op='ticket' then insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key) select cid,user_id,'Nueva incidencia: '||(p->>'title'),target,'ticket:'||target from public.consortium_members where consortium_id=cid and role in('ADMIN','MAINTENANCE') on conflict do nothing;end if;
 insert into public.operation_events(consortium_id,resource_id,action,actor_id) values(cid,target,op,auth.uid());return target;
end$$;
revoke all on function private.operations_command(uuid,text,jsonb) from public;grant execute on function private.operations_command(uuid,text,jsonb) to authenticated;
create function public.operations_command(cid uuid,op text,p jsonb) returns uuid language sql security invoker set search_path='' as $$select private.operations_command(cid,op,p)$$;
revoke all on function public.operations_command(uuid,text,jsonb) from public,anon;grant execute on function public.operations_command(uuid,text,jsonb) to authenticated;
create function private.operations_reminders() returns void language plpgsql security definer set search_path='' as $$
declare plan public.maintenance_plans;day date:=(now() at time zone 'America/Argentina/Mendoza')::date;
begin
 for plan in select * from public.maintenance_plans where active and next_due_on<=day+reminder_days loop
 insert into public.maintenance_runs(consortium_id,plan_id,scheduled_on) values(plan.consortium_id,plan.id,plan.next_due_on) on conflict do nothing;
 insert into public.operation_notifications(consortium_id,user_id,message,resource_id,dedupe_key) values(plan.consortium_id,plan.assignee_id,'Mantenimiento preventivo: '||plan.title||' · '||plan.next_due_on,plan.id,'plan:'||plan.id||':'||plan.next_due_on) on conflict do nothing;
 end loop;
end$$;revoke all on function private.operations_reminders() from public,anon,authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('operations','operations',false,10485760,array['application/pdf','image/png','image/jpeg']);
create policy ops_upload on storage.objects for insert to authenticated with check(bucket_id='operations' and
 ((private.property_write(split_part(name,'/',1)::uuid) and exists(select 1 from public.assets where id::text=split_part(name,'/',2) and consortium_id::text=split_part(name,'/',1)))
 or private.ops_ticket_read(split_part(name,'/',1)::uuid,split_part(name,'/',2)::uuid)));
create policy ops_download on storage.objects for select to authenticated using(bucket_id='operations' and exists(select 1 from public.operation_files f where f.path=name));
create table private.operation_file_tickets(user_id uuid not null references auth.users(id),file_id uuid not null references public.operation_files(id),expires_at timestamptz not null,primary key(user_id,file_id));
alter table private.operation_file_tickets enable row level security;
revoke all on private.operation_file_tickets from public,anon,authenticated;
create function private.operation_file_read(path text) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from private.operation_file_tickets t join public.operation_files f on f.id=t.file_id where t.user_id=auth.uid() and t.expires_at>now() and f.path=path and public.has_permission(f.consortium_id,'consortium.read') and (f.asset_id is not null or private.ops_ticket_read(f.consortium_id,f.ticket_id)))$$;
revoke all on function private.operation_file_read(text) from public;grant execute on function private.operation_file_read(text) to authenticated;
drop policy ops_download on storage.objects;
create policy ops_download on storage.objects for select to authenticated using(bucket_id='operations' and private.operation_file_read(name));
do $$begin if exists(select 1 from pg_available_extensions where name='pg_cron') then
 execute 'create extension if not exists pg_cron';
 execute $job$select cron.schedule('conserjeria-operations-reminders','0 * * * *','select private.operations_reminders()')$job$;
 end if;end$$;


