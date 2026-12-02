create or replace function private.collection_access(cid uuid,kind text,resource uuid) returns void language plpgsql security definer set search_path='' as $$
declare authorized boolean;
begin
 if auth.uid() is null then raise exception 'Sin sesión' using errcode='42501';end if;
 if kind='proof' then
 select public.has_permission(cid,'finance.read') or (p.user_id=auth.uid() and private.unit_read(p.unit_id,cid)) into authorized from public.payment_proofs p where p.id=resource and p.consortium_id=cid;
 elsif kind='external' then
 select public.has_permission(cid,'finance.read') or private.unit_read(p.unit_id,cid) into authorized from public.external_payments p where p.id=resource and p.consortium_id=cid;
 elsif kind='receipt' then
 select public.has_permission(cid,'finance.read') or (i.user_id=auth.uid() and private.unit_read(i.unit_id,cid)) into authorized from public.payments p join public.payment_intents i on i.id=p.intent_id where p.id=resource and p.consortium_id=cid;
 end if;
 if authorized is distinct from true then raise exception 'Sin acceso' using errcode='42501';end if;
 if kind='proof' then
 insert into private.payment_read_tickets(user_id,proof_id,expires_at) values(auth.uid(),resource,now()+interval '60 seconds')
 on conflict(user_id,proof_id) do update set expires_at=excluded.expires_at;end if;
 insert into public.finance_events(consortium_id,resource_id,action,actor_id) values(cid,resource,'collection:read:'||kind,auth.uid());
end$$;
