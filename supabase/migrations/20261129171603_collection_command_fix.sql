create or replace function private.collection_command(cid uuid,op text,p jsonb) returns uuid language plpgsql security definer set search_path='' as $$
declare c public.unit_charges; i public.payment_intents; result uuid; amt bigint; paid bigint; eid uuid;
begin
 if auth.uid() is null then raise exception 'Autenticación requerida' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended(cid::text,0));
 if not exists(select 1 from public.consortiums where id=cid and archived_at is null) then raise exception 'Consorcio inválido';end if;
 if op='cancel_mandate' then
 update public.payment_mandates set state='cancelled',cancelled_at=now() where id=(p->>'id')::uuid and consortium_id=cid and user_id=auth.uid() returning id into result;
 if result is null then raise exception 'Mandato no autorizado' using errcode='42501';end if;
 elsif op='reject_proof' then
 if not private.property_write(cid) then raise exception 'Se requiere ADMIN con MFA' using errcode='42501';end if;
 update public.payment_proofs set state='rejected' where id=(p->>'id')::uuid and consortium_id=cid and state='pending' returning id into result;
 if result is null then raise exception 'Comprobante no disponible';end if;
 elsif op='mandate' then
 if not private.unit_read((p->>'unit_id')::uuid,cid) then raise exception 'Unidad no autorizada' using errcode='42501';end if;
 insert into public.payment_mandates(consortium_id,unit_id,user_id,amount_cents,limit_cents,consent)
 values(cid,(p->>'unit_id')::uuid,auth.uid(),(p->>'amount_cents')::bigint,(p->>'limit_cents')::bigint,p->>'consent') returning id into result;
 else
 select * into c from public.unit_charges where id=(p->>'charge_id')::uuid and consortium_id=cid;
 if c.id is null or not private.unit_read(c.unit_id,cid) then raise exception 'Obligación no autorizada' using errcode='42501';end if;
 amt=(p->>'amount_cents')::bigint;
 if amt is null or amt<1 or amt>100000000000 then raise exception 'Importe inválido';end if;
 select coalesce(sum(a.amount_cents),0) into paid from public.payment_allocations a join public.payments x on x.id=a.payment_id join public.payment_intents z on z.id=x.intent_id where z.charge_id=c.id;
 paid=paid+coalesce((select sum(amount_cents) from public.external_payments where charge_id=c.id),0);
 if amt>greatest(c.amount_cents-paid,0) then raise exception 'Importe superior al pendiente de esta obligación';end if;
 if op='intent' then
 if exists(select 1 from public.account_entries e where e.unit_id=c.unit_id and e.kind='PAYMENT'
 and not exists(select 1 from public.payment_allocations a where a.entry_id=e.id)
 and not exists(select 1 from public.external_payments x where x.entry_id=e.id)) then
 raise exception 'Hay pagos previos sin imputar. Administración debe conciliarlos antes de habilitar otro cobro.';end if;
 if p->>'provider' not in ('mock','mercadopago') then raise exception 'Proveedor inválido';end if;
 select * into i from public.payment_intents where charge_id=c.id and provider=p->>'provider' and state in ('creating','ready') and expires_at>now() order by created_at desc limit 1;
 if i.id is not null then
 if i.user_id<>auth.uid() then raise exception 'Hay un checkout en curso para esta obligación';end if;
 if i.amount_cents<>amt then raise exception 'El checkout vigente tiene otro importe. Esperá su vencimiento.';end if;
 return i.id;
 end if;
 insert into public.payment_intents(consortium_id,charge_id,unit_id,user_id,amount_cents,provider,collector_id,live)
 values(cid,c.id,c.unit_id,auth.uid(),amt,p->>'provider',p->>'collector_id',coalesce((p->>'live')::boolean,false)) returning id into result;
 elsif op='external' then
 if not private.property_write(cid) then raise exception 'Se requiere ADMIN con MFA' using errcode='42501';end if;
 if length(coalesce(p->>'reference',''))<3 then raise exception 'Falta referencia verificable';end if;
 result=(p->>'request_key')::uuid;
 if p->>'entry_id' is not null then
 select id into eid from public.account_entries where id=(p->>'entry_id')::uuid and consortium_id=cid and unit_id=c.unit_id and kind='PAYMENT' and amount_cents=amt;
 if eid is null or exists(select 1 from public.external_payments where entry_id=eid) or exists(select 1 from public.payment_allocations where entry_id=eid) then raise exception 'Movimiento previo no disponible';end if;
 else
 insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,reason,request_key,actor_id)
 values(cid,c.unit_id,'PAYMENT',amt,current_date,'Cobro externo verificado: '||(p->>'reference'),result,auth.uid()) returning id into eid;
 end if;
 insert into public.external_payments(id,consortium_id,charge_id,unit_id,amount_cents,reference,entry_id,actor_id)
 values(result,cid,c.id,c.unit_id,amt,p->>'reference',eid,auth.uid());
 if p->>'proof_id' is not null then update public.payment_proofs set state='accepted' where id=(p->>'proof_id')::uuid and consortium_id=cid and charge_id=c.id and amount_cents=amt;
 if not found then raise exception 'Comprobante no coincide';end if;end if;
 elsif op='proof' then
 result=(p->>'id')::uuid;
 if p->>'object_path'<>cid::text||'/'||auth.uid()::text||'/'||c.id::text||'/'||result::text then raise exception 'Ruta inválida';end if;
 if not exists(select 1 from storage.objects where bucket_id='payment-proofs' and name=p->>'object_path') then raise exception 'Archivo no cargado';end if;
 insert into public.payment_proofs(id,consortium_id,charge_id,unit_id,user_id,amount_cents,object_path,reference)
 values(result,cid,c.id,c.unit_id,auth.uid(),amt,p->>'object_path',p->>'reference');
 else raise exception 'Operación inválida';end if;
 end if;
 insert into public.finance_events(consortium_id,resource_id,action,actor_id) values(cid,result,'collection:'||op,auth.uid());
 return result;
end$$;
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
 insert into public.account_entries(consortium_id,unit_id,kind,amount_cents,effective_on,reason,request_key)
 values(cid,i.unit_id,case when delta>0 then 'PAYMENT' else 'DEBIT' end,abs(delta),current_date,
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
