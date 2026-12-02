-- Expose only the amount already applied to an authorized unit obligation, regardless of who paid.
create function private.collection_charge_balances(cid uuid) returns table(charge_id uuid,paid_cents numeric) language sql stable security definer set search_path='' as $$
 select c.id,
 coalesce((select sum(a.amount_cents) from public.payment_allocations a join public.payments p on p.id=a.payment_id join public.payment_intents i on i.id=p.intent_id where i.charge_id=c.id),0)
 +coalesce((select sum(e.amount_cents) from public.external_payments e where e.charge_id=c.id),0)
 from public.unit_charges c where c.consortium_id=cid and auth.uid() is not null and private.unit_read(c.unit_id,cid)
$$;
revoke all on function private.collection_charge_balances(uuid) from public;
grant execute on function private.collection_charge_balances(uuid) to authenticated;
create function public.collection_charge_balances(cid uuid) returns table(charge_id uuid,paid_cents numeric) language sql stable security invoker set search_path='' as $$select * from private.collection_charge_balances(cid)$$;
revoke all on function public.collection_charge_balances(uuid) from public,anon;
grant execute on function public.collection_charge_balances(uuid) to authenticated;
