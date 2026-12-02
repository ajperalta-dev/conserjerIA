create extension if not exists btree_gist;
create table public.community_preferences(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,user_id uuid not null,internal boolean not null default true,email boolean not null default false,push boolean not null default false,whatsapp boolean not null default false,subscription jsonb,consent_text text not null,updated_at timestamptz not null default now(),unique(consortium_id,user_id),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
create table public.message_templates(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),name text not null,title text not null,body text not null,kind text not null,created_at timestamptz not null default now());
create table public.announcements(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),title text not null check(length(trim(title)) between 1 and 160),body text not null check(length(trim(body)) between 1 and 10000),kind text not null check(kind in('GENERAL','INDIVIDUAL','EMERGENCY','SERVICE_CUT','MAINTENANCE','EXPENSE_REMINDER','ASSEMBLY')),
 building_id uuid,unit_id uuid,recipient_id uuid,roles public.app_role[] not null default '{}',channels text[] not null default array['INTERNAL'],publish_at timestamptz not null,state text not null default 'SCHEDULED' check(state in('SCHEDULED','PUBLISHED','CANCELLED')),created_by uuid not null references auth.users(id),created_at timestamptz not null default now(),unique(consortium_id,id),
 check(channels<@array['INTERNAL','EMAIL','PUSH','WHATSAPP']),foreign key(consortium_id,building_id) references public.buildings(consortium_id,id),foreign key(consortium_id,unit_id) references public.units(consortium_id,id),foreign key(consortium_id,recipient_id) references public.consortium_members(consortium_id,user_id));
create table public.announcement_receipts(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,announcement_id uuid not null,user_id uuid not null,notify boolean not null,read_at timestamptz,created_at timestamptz not null default now(),unique(announcement_id,user_id),foreign key(consortium_id,announcement_id) references public.announcements(consortium_id,id),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
create table public.community_deliveries(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,announcement_id uuid not null,user_id uuid not null,channel text not null,state text not null default 'PENDING' check(state in('PENDING','PROCESSING','ACCEPTED','DELIVERED','FAILED','BLOCKED','SKIPPED','UNKNOWN')),attempts integer not null default 0,next_attempt_at timestamptz not null default now(),provider_id text,last_error text,created_at timestamptz not null default now(),updated_at timestamptz not null default now(),unique(announcement_id,user_id,channel),foreign key(consortium_id,announcement_id) references public.announcements(consortium_id,id),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
create function private.community_recipient(mid uuid,usr uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.announcements a join public.consortium_members m on m.consortium_id=a.consortium_id and m.user_id=usr where a.id=mid
 and (a.recipient_id is null or a.recipient_id=usr) and (cardinality(a.roles)=0 or m.role=any(a.roles))
 and ((a.unit_id is null and a.building_id is null) or exists(
 select 1 from public.residents r join public.units u on u.consortium_id=r.consortium_id join public.floors f on f.id=u.floor_id where r.user_id=usr and r.archived_at is null and r.consortium_id=a.consortium_id and u.archived_at is null
 and (a.unit_id is null or u.id=a.unit_id) and (a.building_id is null or f.building_id=a.building_id)
 and (exists(select 1 from public.unit_ownerships o where o.unit_id=u.id and o.resident_id=r.id and daterange(o.starts_on,o.ends_on) @> (now() at time zone 'America/Argentina/Mendoza')::date)
 or exists(select 1 from public.occupancies o where o.unit_id=u.id and o.resident_id=r.id and daterange(o.starts_on,o.ends_on) @> (now() at time zone 'America/Argentina/Mendoza')::date)))));
$$;revoke all on function private.community_recipient(uuid,uuid) from public,anon,authenticated;
create function private.announcement_read(mid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.announcements a where a.id=mid and public.has_permission(a.consortium_id,'consortium.read') and (public.has_permission(a.consortium_id,'consortium.update') or (a.state='PUBLISHED' and a.publish_at<=now() and private.community_recipient(mid,auth.uid()))))
$$;revoke all on function private.announcement_read(uuid) from public;grant execute on function private.announcement_read(uuid) to authenticated;
create table public.assemblies(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),title text not null,kind text not null check(kind in('ORDINARY','EXTRAORDINARY')),starts_at timestamptz not null,location text not null,agenda text not null,rules_basis text not null check(length(trim(rules_basis))>=10),quorum_percent numeric(9,6) not null check(quorum_percent between 0 and 100),majority_percent numeric(9,6) not null check(majority_percent between 0 and 100),majority_basis text not null check(majority_basis in('TOTAL','PRESENT','CAST')),strict_majority boolean not null,roles public.app_role[] not null,state text not null default 'DRAFT' check(state in('DRAFT','OPEN','CLOSED')),created_at timestamptz not null default now(),unique(consortium_id,id));
create table public.assembly_electors(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,assembly_id uuid not null,unit_id uuid not null,owner_id uuid not null,voter_id uuid not null,weight numeric(9,6) not null check(weight>0 and weight<=100),evidence text not null check(length(trim(evidence))>=10),power_document_id uuid,present boolean not null default false,created_at timestamptz not null default now(),unique(assembly_id,unit_id),foreign key(consortium_id,assembly_id) references public.assemblies(consortium_id,id),foreign key(consortium_id,unit_id) references public.units(consortium_id,id),foreign key(consortium_id,owner_id) references public.consortium_members(consortium_id,user_id),foreign key(consortium_id,voter_id) references public.consortium_members(consortium_id,user_id),foreign key(consortium_id,power_document_id) references public.book_documents(consortium_id,id));
create function private.assembly_read(aid uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and exists(select 1 from public.assemblies a join public.consortium_members m on m.consortium_id=a.consortium_id and m.user_id=auth.uid() where a.id=aid and (m.role='ADMIN' or (a.state<>'DRAFT' and (m.role=any(a.roles) or exists(select 1 from public.assembly_electors e where e.assembly_id=a.id and (e.voter_id=auth.uid() or e.owner_id=auth.uid()))))))$$;
revoke all on function private.assembly_read(uuid) from public;grant execute on function private.assembly_read(uuid) to authenticated;
create table public.assembly_ballots(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,assembly_id uuid not null,question text not null,roster jsonb not null,total_weight numeric not null,present_weight numeric not null,majority_basis text not null,majority_percent numeric not null,strict_majority boolean not null,quorum_met boolean not null,state text not null default 'OPEN' check(state in('OPEN','CLOSED')),result jsonb,created_at timestamptz not null default now(),closed_at timestamptz,unique(consortium_id,id),foreign key(consortium_id,assembly_id) references public.assemblies(consortium_id,id));
create table public.votes(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,ballot_id uuid not null,unit_id uuid not null,user_id uuid not null,weight numeric not null,choice text not null check(choice in('YES','NO','ABSTAIN')),created_at timestamptz not null default now(),unique(ballot_id,unit_id),foreign key(consortium_id,ballot_id) references public.assembly_ballots(consortium_id,id),foreign key(consortium_id,unit_id) references public.units(consortium_id,id),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
create table public.assembly_decisions(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,assembly_id uuid not null,description text not null,assignee_id uuid,due_on date,state text not null default 'PENDING' check(state in('PENDING','IN_PROGRESS','DONE')),evidence text,created_at timestamptz not null default now(),foreign key(consortium_id,assembly_id) references public.assemblies(consortium_id,id),foreign key(consortium_id,assignee_id) references public.consortium_members(consortium_id,user_id));
create table public.common_areas(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),name text not null,category text not null check(category in('SUM','GRILL','POOL','GYM','TERRACE','PARKING','ROOM')),description text not null,capacity integer not null check(capacity>0),open_hour integer not null check(open_hour between 0 and 23),close_hour integer not null check(close_hour between 1 and 24),max_minutes integer not null check(max_minutes between 1 and 1440),weekdays integer[] not null check(weekdays<@array[1,2,3,4,5,6,7] and cardinality(weekdays)>0),rules text not null,restrictions text not null,price_cents bigint not null check(price_cents between 0 and 9000000000000),deposit_cents bigint not null check(deposit_cents between 0 and 9000000000000),cancellation_hours integer not null check(cancellation_hours>=0),approval_required boolean not null,active boolean not null default true,created_at timestamptz not null default now(),check(close_hour>open_hour),unique(consortium_id,id));
create table public.reservations(id uuid primary key default gen_random_uuid(),consortium_id uuid not null,area_id uuid not null,unit_id uuid not null,user_id uuid not null,starts_at timestamptz not null,ends_at timestamptz not null,people integer not null check(people>0),state text not null default 'PENDING' check(state in('PENDING','APPROVED','CANCELLED')),price_cents bigint not null,deposit_cents bigint not null,rules_snapshot jsonb not null,fee_entry_id uuid references public.account_entries(id),deposit_entry_id uuid references public.account_entries(id),request_key uuid not null,reason text,created_at timestamptz not null default now(),check(ends_at>starts_at),unique(consortium_id,id),unique(consortium_id,request_key),foreign key(consortium_id,area_id) references public.common_areas(consortium_id,id),foreign key(consortium_id,unit_id) references public.units(consortium_id,id),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
alter table public.reservations add constraint reservation_no_overlap exclude using gist(area_id with =,tstzrange(starts_at,ends_at,'[)') with &&) where(state in('PENDING','APPROVED'));
create table public.community_events(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),kind text not null,resource_id uuid not null,actor_id uuid references auth.users(id),details jsonb not null default '{}',created_at timestamptz not null default now());
create table public.community_calendar_events(id uuid primary key default gen_random_uuid(),consortium_id uuid not null references public.consortiums(id),title text not null,starts_at timestamptz not null,ends_at timestamptz,description text not null,created_at timestamptz not null default now(),check(ends_at is null or ends_at>=starts_at));
create table public.community_files(id uuid primary key,consortium_id uuid not null references public.consortiums(id),announcement_id uuid,assembly_id uuid,area_id uuid,name text not null,path text not null unique,mime text not null,created_at timestamptz not null default now(),check(num_nonnulls(announcement_id,assembly_id,area_id)=1),foreign key(consortium_id,announcement_id) references public.announcements(consortium_id,id),foreign key(consortium_id,assembly_id) references public.assemblies(consortium_id,id),foreign key(consortium_id,area_id) references public.common_areas(consortium_id,id));
do $$declare t text;begin foreach t in array array['community_preferences','message_templates','announcements','announcement_receipts','community_deliveries','assemblies','assembly_electors','assembly_ballots','votes','assembly_decisions','common_areas','reservations','community_events','community_calendar_events','community_files'] loop execute format('alter table public.%I enable row level security',t);execute format('revoke all on public.%I from public,anon,authenticated',t);execute format('grant select on public.%I to authenticated',t);end loop;end$$;
create policy preference_read on public.community_preferences for select to authenticated using(user_id=(select auth.uid()));
create policy template_read on public.message_templates for select to authenticated using(public.has_permission(consortium_id,'consortium.update'));
create policy announcement_read on public.announcements for select to authenticated using(private.announcement_read(id));
create policy receipt_read on public.announcement_receipts for select to authenticated using(user_id=(select auth.uid()) or public.has_permission(consortium_id,'consortium.update'));
create policy delivery_read on public.community_deliveries for select to authenticated using(user_id=(select auth.uid()) or public.has_permission(consortium_id,'consortium.update'));
create policy assembly_read on public.assemblies for select to authenticated using(private.assembly_read(id));
create policy elector_read on public.assembly_electors for select to authenticated using(public.has_permission(consortium_id,'consortium.update') or (private.assembly_read(assembly_id) and (voter_id=(select auth.uid()) or owner_id=(select auth.uid()))));
create policy ballot_read on public.assembly_ballots for select to authenticated using(private.assembly_read(assembly_id));
create policy vote_read on public.votes for select to authenticated using(public.has_permission(consortium_id,'consortium.update') or user_id=(select auth.uid()));
create policy decision_read on public.assembly_decisions for select to authenticated using(private.assembly_read(assembly_id));
create policy area_read on public.common_areas for select to authenticated using(public.has_permission(consortium_id,'consortium.read'));
create policy reservation_read on public.reservations for select to authenticated using(user_id=(select auth.uid()) or public.has_permission(consortium_id,'consortium.update'));
create policy community_event_read on public.community_events for select to authenticated using(public.has_permission(consortium_id,'consortium.update'));
create policy calendar_read on public.community_calendar_events for select to authenticated using(public.has_permission(consortium_id,'consortium.read'));
create policy community_file_read on public.community_files for select to authenticated using((announcement_id is not null and private.announcement_read(announcement_id)) or (assembly_id is not null and private.assembly_read(assembly_id)) or (area_id is not null and public.has_permission(consortium_id,'consortium.read')));
create index announcements_due on public.announcements(publish_at) where state='SCHEDULED';
create index community_delivery_due on public.community_deliveries(state,next_attempt_at);
create index assembly_electors_parent on public.assembly_electors(assembly_id);
create index ballots_parent on public.assembly_ballots(assembly_id);
create index votes_parent on public.votes(ballot_id);
create index receipts_user on public.announcement_receipts(user_id);
create function private.community_tick(target_cid uuid default null) returns void language plpgsql security definer set search_path='' as $$
declare a public.announcements;m record;pref public.community_preferences;ch text;allowed boolean;
begin
 for a in select * from public.announcements where state='SCHEDULED' and publish_at<=now() and (target_cid is null or consortium_id=target_cid) for update skip locked loop
 for m in select user_id from public.consortium_members where consortium_id=a.consortium_id loop
 if private.community_recipient(a.id,m.user_id) then
 select * into pref from public.community_preferences where consortium_id=a.consortium_id and user_id=m.user_id;
 insert into public.announcement_receipts(consortium_id,announcement_id,user_id,notify) values(a.consortium_id,a.id,m.user_id,coalesce(pref.internal,true)) on conflict do nothing;
 foreach ch in array a.channels loop
 allowed=case ch when 'INTERNAL' then coalesce(pref.internal,true) when 'EMAIL' then coalesce(pref.email,false) when 'PUSH' then coalesce(pref.push,false) when 'WHATSAPP' then coalesce(pref.whatsapp,false) else false end;
 insert into public.community_deliveries(consortium_id,announcement_id,user_id,channel,state)
 values(a.consortium_id,a.id,m.user_id,ch,case when not allowed then 'SKIPPED' when ch='INTERNAL' then 'DELIVERED' else 'PENDING' end) on conflict do nothing;
 end loop;end if;end loop;
 update public.announcements set state='PUBLISHED' where id=a.id;
 end loop;
end$$;revoke all on function private.community_tick(uuid) from public,anon,authenticated;
create function private.community_command(cid uuid,op text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid;admin boolean;meeting public.assemblies;ballot public.assembly_ballots;area public.common_areas;r public.reservations;total numeric;v_present numeric;weight numeric;yes_total numeric;cast_total numeric;denominator numeric;start_local timestamp;end_local timestamp;entry uuid;recipient uuid;
begin
 if auth.uid() is null or not public.has_permission(cid,'consortium.read') then raise insufficient_privilege;end if;
 admin=coalesce(private.property_write(cid),false);perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 target=nullif(p->>'id','')::uuid;
 if op='preferences' then
 insert into public.community_preferences(consortium_id,user_id,internal,email,push,whatsapp,subscription,consent_text)
 values(cid,auth.uid(),(p->>'internal')::boolean,(p->>'email')::boolean,(p->>'push')::boolean,(p->>'whatsapp')::boolean,p->'subscription',p->>'consent_text')
 on conflict(consortium_id,user_id) do update set internal=excluded.internal,email=excluded.email,push=excluded.push,whatsapp=excluded.whatsapp,subscription=excluded.subscription,consent_text=excluded.consent_text,updated_at=now() returning id into target;
 elsif op='read' then
 if not private.announcement_read(target) then raise insufficient_privilege;end if;
 update public.announcement_receipts set read_at=coalesce(read_at,now()) where announcement_id=target and user_id=auth.uid();
 elsif op='file_access' then
 if not private.community_file_can_read(target) then raise insufficient_privilege;end if;
 insert into private.community_file_tickets(user_id,file_id,expires_at) values(auth.uid(),target,now()+interval '60 seconds') on conflict(user_id,file_id) do update set expires_at=excluded.expires_at;
 elsif op='reserve' then
 select * into area from public.common_areas where id=(p->>'area_id')::uuid and consortium_id=cid and active;
 if area.id is null or not private.unit_read((p->>'unit_id')::uuid,cid) then raise insufficient_privilege;end if;
 if p->>'accept_rules' is distinct from 'on' then raise exception 'Aceptá reglamento, precio y depósito';end if;
 if (area.price_cents>0 or area.deposit_cents>0) and public.has_permission(cid,'consortium.update') and (auth.jwt()->>'aal') is distinct from 'aal2' then raise insufficient_privilege;end if;
 start_local=(p->>'starts_at')::timestamptz at time zone 'America/Argentina/Mendoza';end_local=(p->>'ends_at')::timestamptz at time zone 'America/Argentina/Mendoza';
 if (p->>'starts_at')::timestamptz<=now() or end_local<=start_local or end_local-start_local>make_interval(mins=>area.max_minutes) or extract(isodow from start_local)::integer<>all(area.weekdays) or start_local::date<>end_local::date or extract(epoch from start_local::time)<area.open_hour*3600 or extract(epoch from end_local::time)>area.close_hour*3600 or (p->>'people')::integer>area.capacity then raise exception 'Horario, duración o capacidad no permitidos';end if;
 select * into r from public.reservations where consortium_id=cid and request_key=(p->>'request_key')::uuid;
 if r.id is not null then
 if r.user_id<>auth.uid() or r.area_id<>area.id or r.unit_id<>(p->>'unit_id')::uuid or r.starts_at<>(p->>'starts_at')::timestamptz or r.ends_at<>(p->>'ends_at')::timestamptz or r.people<>(p->>'people')::integer then raise exception 'Referencia reutilizada';end if;return r.id;end if;
 insert into public.reservations(consortium_id,area_id,unit_id,user_id,starts_at,ends_at,people,price_cents,deposit_cents,rules_snapshot,request_key)
 values(cid,area.id,(p->>'unit_id')::uuid,auth.uid(),(p->>'starts_at')::timestamptz,(p->>'ends_at')::timestamptz,(p->>'people')::integer,area.price_cents,area.deposit_cents,to_jsonb(area),(p->>'request_key')::uuid) returning id into target;
 if not area.approval_required then perform private.community_command(cid,'approve_reservation',jsonb_build_object('id',target,'auto',true));end if;
 elsif op in('approve_reservation','cancel_reservation') then
 select * into r from public.reservations where id=target and consortium_id=cid;
 if r.id is null then raise insufficient_privilege;end if;
 if op='approve_reservation' then
 if not admin and not (r.user_id=auth.uid() and not (r.rules_snapshot->>'approval_required')::boolean) then raise insufficient_privilege;end if;
 if r.state='APPROVED' then return target;end if;if r.state<>'PENDING' then raise exception 'Reserva no aprobable';end if;
 if r.price_cents>0 then insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,due_on,reason,request_key,actor_id) values(cid,r.unit_id,'DEBIT',r.price_cents,current_date,(r.starts_at at time zone 'America/Argentina/Mendoza')::date,'Reserva: uso de espacio común',r.id,auth.uid()) returning id into entry;update public.reservations set fee_entry_id=entry where id=r.id;end if;
 if r.deposit_cents>0 then insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,due_on,reason,request_key,actor_id) values(cid,r.unit_id,'DEBIT',r.deposit_cents,current_date,(r.starts_at at time zone 'America/Argentina/Mendoza')::date,'Reserva: depósito en garantía',gen_random_uuid(),auth.uid()) returning id into entry;update public.reservations set deposit_entry_id=entry where id=r.id;end if;
 update public.reservations set state='APPROVED' where id=target;
 else
 if not admin and (r.user_id<>auth.uid() or now()>r.starts_at-make_interval(hours=>(r.rules_snapshot->>'cancellation_hours')::integer)) then raise insufficient_privilege;end if;
 if r.state='CANCELLED' then return target;end if;
 if length(trim(coalesce(p->>'reason','')))<5 then raise exception 'Fundamentá la cancelación';end if;
 if r.state='APPROVED' then
 if r.price_cents>0 then insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,reason,request_key,actor_id) values(cid,r.unit_id,'CREDIT',r.price_cents,current_date,'Cancelación de reserva: '||(p->>'reason'),gen_random_uuid(),auth.uid());end if;
 if r.deposit_cents>0 then insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,reason,request_key,actor_id) values(cid,r.unit_id,'CREDIT',r.deposit_cents,current_date,'Cancelación de depósito de reserva',gen_random_uuid(),auth.uid());end if;
 end if;update public.reservations set state='CANCELLED',reason=p->>'reason' where id=target;end if;
 elsif op='vote' then
 select * into ballot from public.assembly_ballots where id=(p->>'ballot_id')::uuid and consortium_id=cid and state='OPEN';
 if ballot.id is null then raise exception 'Votación cerrada';end if;
 select (x->>'weight')::numeric into weight from jsonb_array_elements(ballot.roster) x where x->>'unit_id'=p->>'unit_id' and x->>'voter_id'=auth.uid()::text;
 if weight is null then raise insufficient_privilege;end if;
 insert into public.votes(consortium_id,ballot_id,unit_id,user_id,weight,choice) values(cid,ballot.id,(p->>'unit_id')::uuid,auth.uid(),weight,p->>'choice') returning id into target;
 else
 if not admin then raise insufficient_privilege;end if;
 if op='template' then insert into public.message_templates(consortium_id,name,title,body,kind) values(cid,p->>'name',p->>'title',p->>'body',p->>'kind') returning id into target;
 elsif op='retry_delivery' then
 update public.community_deliveries set state=case when provider_id is null then 'PENDING' else 'ACCEPTED' end,attempts=0,next_attempt_at=now(),updated_at=now() where id=target and consortium_id=cid and state in('BLOCKED','FAILED') and (channel<>'EMAIL' or created_at>now()-interval '23 hours' or provider_id is not null);
 if not found then raise exception 'Entrega no reintentable: verificá el estado real en el proveedor';end if;
 elsif op='announcement' then
 insert into public.announcements(consortium_id,title,body,kind,building_id,unit_id,recipient_id,roles,channels,publish_at,created_by)
 values(cid,p->>'title',p->>'body',p->>'kind',nullif(p->>'building_id','')::uuid,nullif(p->>'unit_id','')::uuid,nullif(p->>'recipient_id','')::uuid,array(select jsonb_array_elements_text(p->'roles'))::public.app_role[],array(select jsonb_array_elements_text(p->'channels')),(p->>'publish_at')::timestamptz,auth.uid()) returning id into target;
 perform private.community_tick(cid);
 elsif op='cancel_announcement' then update public.announcements set state='CANCELLED' where id=target and consortium_id=cid and state='SCHEDULED';if not found then raise exception 'Solo se cancelan mensajes sin publicar';end if;
 elsif op='assembly' then
 insert into public.assemblies(consortium_id,title,kind,starts_at,location,agenda,rules_basis,quorum_percent,majority_percent,majority_basis,strict_majority,roles)
 values(cid,p->>'title',p->>'kind',(p->>'starts_at')::timestamptz,p->>'location',p->>'agenda',p->>'rules_basis',(p->>'quorum_percent')::numeric,(p->>'majority_percent')::numeric,p->>'majority_basis',(p->>'strict_majority')::boolean,array(select jsonb_array_elements_text(p->'roles'))::public.app_role[]) returning id into target;
 elsif op in('elector','attendance','open_assembly','open_ballot','close_assembly','decision') then
 select * into meeting from public.assemblies where id=(p->>'assembly_id')::uuid and consortium_id=cid;
 if meeting.id is null then raise insufficient_privilege;end if;target=meeting.id;
 if op='elector' then
 if meeting.state<>'DRAFT' then raise exception 'Padrón congelado';end if;
 if not exists(select 1 from public.unit_ownerships o join public.residents person on person.id=o.resident_id where o.unit_id=(p->>'unit_id')::uuid and o.consortium_id=cid and person.user_id=(p->>'owner_id')::uuid and daterange(o.starts_on,o.ends_on) @> (meeting.starts_at at time zone 'America/Argentina/Mendoza')::date) then raise exception 'Titularidad no acreditada para esa unidad y fecha';end if;
 if p->>'owner_id'<>p->>'voter_id' and (nullif(p->>'power_document_id','') is null or not exists(select 1 from public.book_versions where document_id=(p->>'power_document_id')::uuid and consortium_id=cid)) then raise exception 'Representación requiere poder documentado y verificado';end if;
 insert into public.assembly_electors(consortium_id,assembly_id,unit_id,owner_id,voter_id,weight,evidence,power_document_id) values(cid,meeting.id,(p->>'unit_id')::uuid,(p->>'owner_id')::uuid,(p->>'voter_id')::uuid,(p->>'weight')::numeric,p->>'evidence',nullif(p->>'power_document_id','')::uuid) returning id into target;
 elsif op='attendance' then
 if meeting.state='CLOSED' or exists(select 1 from public.assembly_ballots where assembly_id=meeting.id) then raise exception 'Asistencia congelada al abrir la primera votación';end if;
 update public.assembly_electors set present=(p->>'present')::boolean where id=(p->>'elector_id')::uuid and assembly_id=meeting.id;
 if not found then raise exception 'Elector no autorizado';end if;
 elsif op='open_assembly' then
 if meeting.state<>'DRAFT' or (select sum(e.weight) from public.assembly_electors e where assembly_id=meeting.id) is distinct from 100::numeric then raise exception 'El padrón debe totalizar 100 con coeficientes de voto documentados';end if;
 update public.assemblies set state='OPEN' where id=meeting.id;
 elsif op='open_ballot' then
 if meeting.state<>'OPEN' then raise exception 'Asamblea no abierta';end if;
 select coalesce(sum(e.weight),0) into v_present from public.assembly_electors e where assembly_id=meeting.id and e.present;
 if v_present<meeting.quorum_percent then raise exception 'Quórum insuficiente según la regla registrada';end if;
 insert into public.assembly_ballots(consortium_id,assembly_id,question,roster,total_weight,present_weight,majority_basis,majority_percent,strict_majority,quorum_met)
 select cid,meeting.id,p->>'question',coalesce(jsonb_agg(jsonb_build_object('unit_id',unit_id,'voter_id',voter_id,'weight',e.weight)), '[]'::jsonb),100,v_present,meeting.majority_basis,meeting.majority_percent,meeting.strict_majority,true from public.assembly_electors e where assembly_id=meeting.id and e.present returning id into target;
 elsif op='close_assembly' then
 if meeting.state<>'OPEN' or exists(select 1 from public.assembly_ballots where assembly_id=meeting.id and state='OPEN') then raise exception 'Cerrá las votaciones primero';end if;update public.assemblies set state='CLOSED' where id=meeting.id;
 elsif op='decision' then
 insert into public.assembly_decisions(consortium_id,assembly_id,description,assignee_id,due_on) values(cid,meeting.id,p->>'description',nullif(p->>'assignee_id','')::uuid,nullif(p->>'due_on','')::date) returning id into target;
 end if;
 elsif op='close_ballot' then
 select * into ballot from public.assembly_ballots where id=target and consortium_id=cid and state='OPEN';
 if ballot.id is null then raise exception 'Votación no abierta';end if;
 select coalesce(sum(v.weight) filter(where choice='YES'),0),coalesce(sum(v.weight),0) into yes_total,cast_total from public.votes v where ballot_id=target;
 denominator=case ballot.majority_basis when 'TOTAL' then ballot.total_weight when 'PRESENT' then ballot.present_weight else cast_total end;
 update public.assembly_ballots set state='CLOSED',closed_at=now(),result=jsonb_build_object('yes',yes_total,'cast',cast_total,'denominator',denominator,'basis',ballot.majority_basis,'percent',ballot.majority_percent,'strict',ballot.strict_majority,'passed',denominator>0 and case when ballot.strict_majority then yes_total*100>denominator*ballot.majority_percent else yes_total*100>=denominator*ballot.majority_percent end) where id=target;
 elsif op='decision_state' then
 update public.assembly_decisions set state=p->>'state',evidence=p->>'evidence' where id=target and consortium_id=cid;
 if not found or length(trim(coalesce(p->>'evidence','')))<5 then raise exception 'Decisión y evidencia requeridas';end if;
 elsif op='area' then
 insert into public.common_areas(consortium_id,name,category,description,capacity,open_hour,close_hour,max_minutes,weekdays,rules,restrictions,price_cents,deposit_cents,cancellation_hours,approval_required)
 values(cid,p->>'name',p->>'category',p->>'description',(p->>'capacity')::integer,(p->>'open_hour')::integer,(p->>'close_hour')::integer,(p->>'max_minutes')::integer,array(select jsonb_array_elements_text(p->'weekdays'))::integer[],p->>'rules',p->>'restrictions',(p->>'price_cents')::bigint,(p->>'deposit_cents')::bigint,(p->>'cancellation_hours')::integer,(p->>'approval_required')::boolean) returning id into target;
 elsif op='area_toggle' then update public.common_areas set active=not active where id=target and consortium_id=cid;if not found then raise exception 'Espacio no autorizado';end if;
 elsif op='event' then insert into public.community_calendar_events(consortium_id,title,starts_at,ends_at,description) values(cid,p->>'title',(p->>'starts_at')::timestamptz,nullif(p->>'ends_at','')::timestamptz,p->>'description') returning id into target;
 elsif op='file' then
 if p->>'path'<>cid::text||'/'||target::text or not exists(select 1 from storage.objects where bucket_id='community' and name=p->>'path') then raise exception 'Archivo no cargado';end if;
 insert into public.community_files(id,consortium_id,announcement_id,assembly_id,area_id,name,path,mime) values(target,cid,nullif(p->>'announcement_id','')::uuid,nullif(p->>'assembly_id','')::uuid,nullif(p->>'area_id','')::uuid,p->>'name',p->>'path',p->>'mime');
 else raise exception 'Operación inválida';end if;
 end if;
 insert into public.community_events(consortium_id,kind,resource_id,actor_id,details) values(cid,op,coalesce(target,cid),auth.uid(),case when op='preferences' then jsonb_build_object('consent',p->>'consent_text','internal',p->'internal','email',p->'email','push',p->'push','whatsapp',p->'whatsapp') else '{}'::jsonb end);return target;
end$$;revoke all on function private.community_command(uuid,text,jsonb) from public;grant execute on function private.community_command(uuid,text,jsonb) to authenticated;
create function public.community_command(cid uuid,op text,p jsonb) returns uuid language sql security invoker set search_path='' as $$select private.community_command(cid,op,p)$$;
revoke all on function public.community_command(uuid,text,jsonb) from public,anon;grant execute on function public.community_command(uuid,text,jsonb) to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('community','community',false,10485760,array['application/pdf','image/png','image/jpeg']);
create policy community_upload on storage.objects for insert to authenticated with check(bucket_id='community' and private.property_write(split_part(name,'/',1)::uuid));
create policy community_download on storage.objects for select to authenticated using(bucket_id='community' and exists(select 1 from public.community_files f where f.path=name));
create table private.community_file_tickets(user_id uuid not null references auth.users(id),file_id uuid not null references public.community_files(id),expires_at timestamptz not null,primary key(user_id,file_id));
alter table private.community_file_tickets enable row level security;revoke all on private.community_file_tickets from public,anon,authenticated;
create function private.community_file_can_read(fid uuid) returns boolean language sql stable security definer set search_path='' as $$select auth.uid() is not null and exists(select 1 from public.community_files f where f.id=fid and public.has_permission(f.consortium_id,'consortium.read') and ((f.announcement_id is not null and private.announcement_read(f.announcement_id)) or (f.assembly_id is not null and private.assembly_read(f.assembly_id)) or f.area_id is not null))$$;
revoke all on function private.community_file_can_read(uuid) from public;grant execute on function private.community_file_can_read(uuid) to authenticated;
create function private.community_file_ticket(path text) returns boolean language sql stable security definer set search_path='' as $$select exists(select 1 from private.community_file_tickets t join public.community_files f on f.id=t.file_id where f.path=path and t.user_id=auth.uid() and t.expires_at>now() and private.community_file_can_read(f.id))$$;
revoke all on function private.community_file_ticket(text) from public;grant execute on function private.community_file_ticket(text) to authenticated;
drop policy community_download on storage.objects;create policy community_download on storage.objects for select to authenticated using(bucket_id='community' and private.community_file_ticket(name));
grant select,update on public.community_deliveries to service_role;
alter table public.community_deliveries add column claim_id uuid;
create function private.claim_community_deliveries(target_cid uuid default null) returns setof public.community_deliveries language plpgsql security definer set search_path='' as $$begin
 update public.community_deliveries set state='UNKNOWN',last_error='Worker interrumpido: verificar proveedor antes de reintentar' where state='PROCESSING' and updated_at<now()-interval '5 minutes';
 return query with picked as(select id,state as previous_state from public.community_deliveries where (target_cid is null or consortium_id=target_cid) and next_attempt_at<=now() and ((state in('PENDING','FAILED','BLOCKED') and attempts<3) or (state='ACCEPTED' and channel='EMAIL')) order by created_at limit 20 for update skip locked)
 update public.community_deliveries d set state='PROCESSING',attempts=d.attempts+case when picked.previous_state='ACCEPTED' then 0 else 1 end,claim_id=gen_random_uuid(),updated_at=now(),next_attempt_at=now()+interval '15 minutes' from picked where d.id=picked.id returning d.*;
end$$;
revoke all on function private.claim_community_deliveries(uuid) from public,anon,authenticated;grant execute on function private.claim_community_deliveries(uuid) to service_role;
create function public.claim_community_deliveries(target_cid uuid default null) returns setof public.community_deliveries language sql security invoker set search_path='' as $$select * from private.claim_community_deliveries(target_cid)$$;
revoke all on function public.claim_community_deliveries(uuid) from public,anon,authenticated;grant execute on function public.claim_community_deliveries(uuid) to service_role;
grant select on public.community_preferences,public.announcements,public.consortium_members to service_role;
grant execute on function private.community_recipient(uuid,uuid) to service_role;
create function public.community_delivery_allowed(mid uuid,usr uuid) returns boolean language sql stable security invoker set search_path='' as $$select private.community_recipient(mid,usr)$$;
revoke all on function public.community_delivery_allowed(uuid,uuid) from public,anon,authenticated;grant execute on function public.community_delivery_allowed(uuid,uuid) to service_role;
create function private.community_availability(cid uuid) returns table(id uuid,area_id uuid,starts_at timestamptz,ends_at timestamptz,state text) language sql stable security definer set search_path='' as $$select r.id,r.area_id,r.starts_at,r.ends_at,r.state from public.reservations r where r.consortium_id=cid and r.state<>'CANCELLED' and auth.uid() is not null and public.has_permission(cid,'consortium.read')$$;
revoke all on function private.community_availability(uuid) from public;grant execute on function private.community_availability(uuid) to authenticated;
create function public.community_availability(cid uuid) returns table(id uuid,area_id uuid,starts_at timestamptz,ends_at timestamptz,state text) language sql stable security invoker set search_path='' as $$select * from private.community_availability(cid)$$;
revoke all on function public.community_availability(uuid) from public,anon;grant execute on function public.community_availability(uuid) to authenticated;
do $$begin if exists(select 1 from pg_available_extensions where name='pg_cron') then execute 'create extension if not exists pg_cron';execute $j$select cron.schedule('conserjeria-community-publish','* * * * *','select private.community_tick()')$j$;end if;end$$;


