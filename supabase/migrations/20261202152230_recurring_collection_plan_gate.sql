create or replace function private.require_recurring_collection_plan() returns trigger
language plpgsql security invoker set search_path=''
as $$
begin
 if auth.uid() is null and current_user in('postgres','service_role','supabase_admin') then return new; end if;
 if not private.subscription_feature(new.consortium_id,'collections.recurring') then
  raise exception 'La solicitud de cobranza recurrente requiere un plan compatible' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function private.require_recurring_collection_plan() from public,anon,authenticated;
create trigger recurring_collection_plan_gate before insert on public.payment_mandates
for each row execute function private.require_recurring_collection_plan();
