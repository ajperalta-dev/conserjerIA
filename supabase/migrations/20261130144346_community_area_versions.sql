create unique index common_area_name_unique on public.common_areas(consortium_id,lower(trim(name)));
create or replace function private.community_tick(target_cid uuid default null) returns void language plpgsql security definer set search_path='' as $$
declare a public.announcements;m record;pref public.community_preferences;ch text;allowed boolean;
begin
 for a in select * from public.announcements where state='SCHEDULED' and publish_at<=now() and (target_cid is null or consortium_id=target_cid) for update skip locked loop
 for m in select user_id from public.consortium_members where consortium_id=a.consortium_id loop
 if private.community_recipient(a.id,m.user_id) then
 select * into pref from public.community_preferences where consortium_id=a.consortium_id and user_id=m.user_id;
 insert into public.announcement_receipts(consortium_id,announcement_id,user_id,notify) values(a.consortium_id,a.id,m.user_id,coalesce(pref.internal,true) and 'INTERNAL'=any(a.channels)) on conflict do nothing;
 foreach ch in array a.channels loop
 allowed=case ch when 'INTERNAL' then coalesce(pref.internal,true) when 'EMAIL' then coalesce(pref.email,false) when 'PUSH' then coalesce(pref.push,false) when 'WHATSAPP' then coalesce(pref.whatsapp,false) else false end;
 insert into public.community_deliveries(consortium_id,announcement_id,user_id,channel,state)
 values(a.consortium_id,a.id,m.user_id,ch,case when not allowed then 'SKIPPED' when ch='INTERNAL' then 'DELIVERED' else 'PENDING' end) on conflict do nothing;
 end loop;end if;end loop;
 update public.announcements set state='PUBLISHED' where id=a.id;
 end loop;
end$$;
create or replace function private.community_command(cid uuid,op text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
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
 if target is not null and not exists(select 1 from public.common_areas where id=target and consortium_id=cid) then raise insufficient_privilege;end if;
 target=coalesce(target,gen_random_uuid());
 insert into public.common_areas(id,consortium_id,name,category,description,capacity,open_hour,close_hour,max_minutes,weekdays,rules,restrictions,price_cents,deposit_cents,cancellation_hours,approval_required)
 values(target,cid,p->>'name',p->>'category',p->>'description',(p->>'capacity')::integer,(p->>'open_hour')::integer,(p->>'close_hour')::integer,(p->>'max_minutes')::integer,array(select jsonb_array_elements_text(p->'weekdays'))::integer[],p->>'rules',p->>'restrictions',(p->>'price_cents')::bigint,(p->>'deposit_cents')::bigint,(p->>'cancellation_hours')::integer,(p->>'approval_required')::boolean)
 on conflict(id) do update set name=excluded.name,category=excluded.category,description=excluded.description,capacity=excluded.capacity,open_hour=excluded.open_hour,close_hour=excluded.close_hour,max_minutes=excluded.max_minutes,weekdays=excluded.weekdays,rules=excluded.rules,restrictions=excluded.restrictions,price_cents=excluded.price_cents,deposit_cents=excluded.deposit_cents,cancellation_hours=excluded.cancellation_hours,approval_required=excluded.approval_required;
 elsif op='area_toggle' then update public.common_areas set active=not active where id=target and consortium_id=cid;if not found then raise exception 'Espacio no autorizado';end if;
 elsif op='event' then insert into public.community_calendar_events(consortium_id,title,starts_at,ends_at,description) values(cid,p->>'title',(p->>'starts_at')::timestamptz,nullif(p->>'ends_at','')::timestamptz,p->>'description') returning id into target;
 elsif op='file' then
 if p->>'path'<>cid::text||'/'||target::text or not exists(select 1 from storage.objects where bucket_id='community' and name=p->>'path') then raise exception 'Archivo no cargado';end if;
 insert into public.community_files(id,consortium_id,announcement_id,assembly_id,area_id,name,path,mime) values(target,cid,nullif(p->>'announcement_id','')::uuid,nullif(p->>'assembly_id','')::uuid,nullif(p->>'area_id','')::uuid,p->>'name',p->>'path',p->>'mime');
 else raise exception 'Operación inválida';end if;
 end if;
 insert into public.community_events(consortium_id,kind,resource_id,actor_id,details) values(cid,op,coalesce(target,cid),auth.uid(),case when op='preferences' then jsonb_build_object('consent',p->>'consent_text','internal',p->'internal','email',p->'email','push',p->'push','whatsapp',p->'whatsapp') else '{}'::jsonb end);return target;
end$$;
