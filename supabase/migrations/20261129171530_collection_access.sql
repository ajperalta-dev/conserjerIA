create table private.payment_read_tickets(user_id uuid not null references auth.users(id),proof_id uuid not null references public.payment_proofs(id),expires_at timestamptz not null,primary key(user_id,proof_id));
alter table private.payment_read_tickets enable row level security;
revoke all on private.payment_read_tickets from public,anon,authenticated;
create function private.collection_access(cid uuid,kind text,resource uuid) returns void language plpgsql security definer set search_path='' as $$
declare authorized boolean;
begin
 if auth.uid() is null then raise exception 'Sin sesión' using errcode='42501';end if;
 if kind='proof' then
 select public.has_permission(cid,'finance.read') or (p.user_id=auth.uid() and private.unit_read(p.unit_id,cid)) into authorized from public.payment_proofs p where p.id=resource and p.consortium_id=cid;
 elsif kind='receipt' then
 select public.has_permission(cid,'finance.read') or (i.user_id=auth.uid() and private.unit_read(i.unit_id,cid)) into authorized from public.payments p join public.payment_intents i on i.id=p.intent_id where p.id=resource and p.consortium_id=cid;
 end if;
 if authorized is distinct from true then raise exception 'Sin acceso' using errcode='42501';end if;
 if kind='proof' then
 insert into private.payment_read_tickets(user_id,proof_id,expires_at) values(auth.uid(),resource,now()+interval '60 seconds')
 on conflict(user_id,proof_id) do update set expires_at=excluded.expires_at;end if;
 insert into public.finance_events(consortium_id,resource_id,action,actor_id) values(cid,resource,'collection:read:'||kind,auth.uid());
end$$;
revoke all on function private.collection_access(uuid,text,uuid) from public;
grant execute on function private.collection_access(uuid,text,uuid) to authenticated;
create function public.collection_access(cid uuid,kind text,resource uuid) returns void language sql security invoker set search_path='' as $$select private.collection_access(cid,kind,resource)$$;
revoke all on function public.collection_access(uuid,text,uuid) from public,anon;
grant execute on function public.collection_access(uuid,text,uuid) to authenticated;
create index payments_intent_idx on public.payments(intent_id);
create index payment_allocations_payment_idx on public.payment_allocations(payment_id);
create index payment_proofs_charge_idx on public.payment_proofs(charge_id);
create index payment_mandates_unit_idx on public.payment_mandates(unit_id);
create index external_payments_charge_idx on public.external_payments(charge_id);


create function private.payment_file_read(path text) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from private.payment_read_tickets t join public.payment_proofs p on p.id=t.proof_id
where t.user_id=auth.uid() and t.expires_at>now() and p.object_path=path and (public.has_permission(p.consortium_id,'finance.read') or (p.user_id=auth.uid() and private.unit_read(p.unit_id,p.consortium_id))))
$$;
revoke all on function private.payment_file_read(text) from public;
grant execute on function private.payment_file_read(text) to authenticated;
drop policy proof_download on storage.objects;
create policy proof_download on storage.objects for select to authenticated using(bucket_id='payment-proofs' and private.payment_file_read(name));
