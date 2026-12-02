create or replace function private.collection_verified(cid uuid,p jsonb) returns text language plpgsql security definer set search_path='' as $$
declare i public.payment_intents; x public.payments; net bigint; delta bigint; eid uuid; outcome text; v_status text; at_time timestamptz;
begin
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 select * into i from public.payment_intents where id=(p->>'reference')::uuid and consortium_id=cid;
 if i.id is null or i.provider<>'mercadopago' or i.collector_id<>p->>'collectorId' or i.live<>(p->>'live')::boolean
 or p->>'currency'<>'ARS' or i.amount_cents<>(p->>'cents')::bigint then raise exception 'Pago no coincide con la obligación';end if;
 v_status=p->>'status';at_time=(p->>'updatedAt')::timestamptz;
 if v_status not in ('pending','approved','rejected','cancelled','refunded','charged_back') or at_time is null then raise exception 'Estado inválido';end if;
 if (p->>'refundedCents')::bigint not between 0 and i.amount_cents then raise exception 'Devolución inválida';end if;
 net=case when v_status='approved' then i.amount_cents-(p->>'refundedCents')::bigint else 0 end;
 if p->>'id' is null or length(p->>'id')>100 then raise exception 'Pago inválido';end if;
 if exists(select 1 from public.payment_events where consortium_id=cid and event_key=p->>'event_key') then return 'duplicate';end if;
 select * into x from public.payments where consortium_id=cid and provider_id=p->>'id';
 if x.id is not null and x.intent_id<>i.id then raise exception 'Pago de otra obligación';end if;
 if x.id is not null and at_time<=x.provider_updated_at then outcome='stale';
 elsif exists(select 1 from public.payments where intent_id=i.id and id is distinct from x.id and applied_cents>0) then outcome='review_duplicate';
 elsif x.applied_cents>0 and v_status in ('pending','rejected','cancelled') then outcome='review_regression';
 elsif net>coalesce(x.applied_cents,0) and net-coalesce(x.applied_cents,0) > greatest(0,
 (select amount_cents from public.unit_charges where id=i.charge_id)
 -coalesce((select sum(a.amount_cents) from public.payment_allocations a join public.payments z on z.id=a.payment_id join public.payment_intents j on j.id=z.intent_id where j.charge_id=i.charge_id),0)
 -coalesce((select sum(e.amount_cents) from public.external_payments e where e.charge_id=i.charge_id),0)) then outcome='review_overpayment';
 else
 if x.id is null then
 insert into public.payments(consortium_id,intent_id,provider_id,status,amount_cents,provider_updated_at)
 values(cid,i.id,p->>'id',v_status,i.amount_cents,at_time) returning * into x;
 end if;
 delta=net-x.applied_cents;
 -- Sandbox events never modify a real unit ledger.
 if not i.live then outcome='sandbox';
 else
 if delta<>0 then
 insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,due_on,reason,request_key)
 values(cid,i.unit_id,case when delta>0 then 'PAYMENT' else 'DEBIT' end,abs(delta),current_date,case when delta<0 then (select due_on from public.unit_charges where id=i.charge_id) else null end,
 'Mercado Pago '||v_status||' · '||(p->>'id'),gen_random_uuid()) returning id into eid;
 insert into public.payment_allocations(consortium_id,payment_id,entry_id,amount_cents) values(cid,x.id,eid,delta);
 end if;
 outcome='applied';
 end if;
 update public.payments set status=v_status,applied_cents=case when i.live then net else 0 end,provider_updated_at=at_time where id=x.id;
 if net>0 then update public.payment_intents set state='completed' where id=i.id;end if;
 end if;
 insert into public.payment_events(consortium_id,intent_id,provider_id,event_key,status,outcome)
 values(cid,i.id,p->>'id',p->>'event_key',v_status,outcome);
 insert into public.finance_events(consortium_id,resource_id,action) values(cid,i.id,'provider:'||v_status||':'||outcome);
 return outcome;
end$$;
