drop policy if exists ai_operation_read on public.ai_operations;
create policy ai_operation_read on public.ai_operations for select to authenticated using(
 exists(select 1 from public.consortium_members m where m.consortium_id=ai_operations.consortium_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
drop policy if exists ai_policy_read on public.ai_policies;
create policy ai_policy_read on public.ai_policies for select to authenticated using(
 exists(select 1 from public.consortium_members m where m.consortium_id=ai_policies.consortium_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
drop policy if exists automation_rules_read on public.automation_rules;
create policy automation_rules_read on public.automation_rules for select to authenticated using(
 exists(select 1 from public.consortium_members m where m.consortium_id=automation_rules.consortium_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
drop policy if exists automation_runs_read on public.automation_runs;
create policy automation_runs_read on public.automation_runs for select to authenticated using(
 exists(select 1 from public.consortium_members m where m.consortium_id=automation_runs.consortium_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
drop policy if exists copilot_read on public.copilot_turns;
create policy copilot_read on public.copilot_turns for select to authenticated using(
 user_id=(select auth.uid())
 and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=(select auth.uid()) and m.role=audience_role)
 and not exists(select 1 from unnest(document_ids) doc_id where not exists(select 1 from public.book_documents d where d.id=doc_id and d.consortium_id=copilot_turns.consortium_id))
);
drop policy if exists copilot_insert on public.copilot_turns;
create policy copilot_insert on public.copilot_turns for insert to authenticated with check(
 user_id=(select auth.uid()) and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=(select auth.uid()) and m.role=audience_role)
);
drop policy if exists copilot_update on public.copilot_turns;
create policy copilot_update on public.copilot_turns for update to authenticated
 using(user_id=(select auth.uid()) and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=(select auth.uid()) and m.role=audience_role))
 with check(user_id=(select auth.uid()) and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=(select auth.uid()) and m.role=audience_role));
drop policy if exists ai_admin_read on public.document_extractions;
create policy ai_admin_read on public.document_extractions for select to authenticated using(
 exists(select 1 from public.consortium_members m where m.consortium_id=document_extractions.consortium_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
do $$begin
 if to_regclass('public.indexing_jobs') is not null then
  execute 'drop policy if exists job_read on public.indexing_jobs';
  execute 'create policy job_read on public.indexing_jobs for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=indexing_jobs.consortium_id and m.user_id=(select auth.uid()) and m.role=''ADMIN''))';
 end if;
end$$;

create or replace function private.platform_metrics() returns jsonb
language plpgsql volatile security definer set search_path=''
as $$
declare result jsonb;
begin
 if auth.uid() is null or not exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid())) then
  raise insufficient_privilege;
 end if;
 insert into public.platform_access_events(actor_id,action) values(auth.uid(),'AGGREGATE_OVERVIEW_READ');
 with paid as (
  select s.*,case s.pricing_mode
    when 'SUBSCRIPTION' then 1::numeric
    when 'CONSORTIUM' then (select count(*) from public.consortiums c where c.organization_id=s.organization_id and c.archived_at is null)::numeric
    when 'UNIT' then (select count(*) from public.units u join public.consortiums c on c.id=u.consortium_id where c.organization_id=s.organization_id)::numeric
    else null::numeric end as quantity
  from public.organization_subscriptions s where s.status='ACTIVE'
 ), revenue as (
  select case when count(*)=0 or bool_or(price_cents is null or quantity is null) then null
   else floor(sum(price_cents*quantity/case billing_interval when 'ANNUAL' then 12 else 1 end))::bigint end as mrr_cents from paid
 )
 select jsonb_build_object(
  'organizations',(select count(*) from public.organizations where archived_at is null),
  'consortiums',(select count(*) from public.consortiums where archived_at is null),
  'units',(select count(*) from public.units),
  'users',(select count(*) from public.profiles),
  'subscriptions_active',(select count(*) from public.organization_subscriptions where status='ACTIVE'),
  'subscriptions_trialing',(select count(*) from public.organization_subscriptions where status='TRIALING' and trial_ends_at>now()),
  'subscriptions_past_due',(select count(*) from public.organization_subscriptions where status='PAST_DUE'),
  'subscriptions_trial_expired',(select count(*) from public.organization_subscriptions where status='TRIALING' and trial_ends_at<=now()),
  'subscription_plan_changes_pending',(select count(*) from public.organization_subscriptions where pending_plan is not null),
  'subscriptions_canceled_30d',(select count(*) from public.organization_billing_events where kind='CANCELED' and occurred_at>=now()-interval '30 days'),
  'mrr_cents',(select mrr_cents from revenue),
  'arr_cents',case when (select mrr_cents from revenue) is null then null else (select mrr_cents from revenue)*12 end,
  'saas_invoices',(select count(*) from public.saas_invoices),
  'saas_plan_changes_30d',(select count(*) from public.saas_plan_audits where occurred_at>=now()-interval '30 days'),
  'storage_objects',(select count(*) from storage.objects),
  'ai_operations_30d',(select count(*) from public.ai_operations where created_at>=now()-interval '30 days'),
  'ai_failed_30d',(select count(*) from public.ai_operations where created_at>=now()-interval '30 days' and state in('FAILED','UNKNOWN')),
  'ai_capacity_reserved_micro_usd_30d',(select coalesce(sum(reserved_micro_usd),0) from public.ai_operations where created_at>=now()-interval '30 days'),
  'community_delivery_failed',(select count(*) from public.community_deliveries where state in('FAILED','BLOCKED','UNKNOWN'))
 ) into result;
 return result;
end $$;
revoke all on function private.platform_metrics() from public,anon,authenticated;
grant execute on function private.platform_metrics() to authenticated;
create or replace function public.platform_metrics() returns jsonb
language sql volatile security invoker set search_path=''
as $$select private.platform_metrics()$$;
revoke all on function public.platform_metrics() from public,anon;
grant execute on function public.platform_metrics() to authenticated;

alter table public.saas_plans add column billing_interval text not null default 'MONTHLY' check(billing_interval in('MONTHLY','ANNUAL'));
alter table public.organization_subscriptions add column billing_interval text not null default 'MONTHLY' check(billing_interval in('MONTHLY','ANNUAL'));
grant update(pricing_mode,price_cents,billing_interval,trial_days,features,limits,active,updated_at) on public.saas_plans to authenticated;
create policy saas_plan_operator_read on public.saas_plans for select to authenticated using(
 exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid()))
);
create policy saas_plan_operator_update on public.saas_plans for update to authenticated
 using(exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid())))
 with check(exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid())));

create table public.saas_plan_audits(
 id uuid primary key default gen_random_uuid(),
 plan text not null references public.saas_plans(id),
 actor_id uuid not null references auth.users(id),
 before_state jsonb not null,
 after_state jsonb not null,
 occurred_at timestamptz not null default now()
);
alter table public.saas_plan_audits enable row level security;
revoke all on public.saas_plan_audits from public,anon,authenticated;
grant select,insert on public.saas_plan_audits to service_role;
create or replace function private.audit_saas_plan() returns trigger
language plpgsql security definer set search_path=''
as $$
begin
 insert into public.saas_plan_audits(plan,actor_id,before_state,after_state)
 values(new.id,auth.uid(),to_jsonb(old),to_jsonb(new));
 return new;
end $$;
revoke all on function private.audit_saas_plan() from public,anon,authenticated;
create trigger audit_saas_plan_change after update on public.saas_plans for each row execute function private.audit_saas_plan();

create or replace function private.audit_onboarding_progress() returns trigger
language plpgsql security definer set search_path=''
as $$
begin
 insert into public.audit_logs(actor_id,organization_id,action,resource_id)
 values(auth.uid(),new.organization_id,'onboarding.progress.updated',new.organization_id);
 return new;
end $$;
revoke all on function private.audit_onboarding_progress() from public,anon,authenticated;
create trigger audit_onboarding_progress after insert or update on public.organization_onboarding for each row execute function private.audit_onboarding_progress();

create or replace function private.create_property_consortium(org uuid, label text) returns uuid
language plpgsql security definer set search_path='' as $$
declare target uuid; plan_limit integer; active_count integer; sub public.organization_subscriptions;
begin
 if auth.uid() is null or ((select auth.jwt())->>'aal') is distinct from 'aal2'
  or not exists(select 1 from public.organization_members m join public.organizations o on o.id=m.organization_id
   where m.organization_id=org and m.user_id=(select auth.uid()) and m.role='ADMIN' and o.archived_at is null)
 then raise insufficient_privilege; end if;
 select * into sub from public.organization_subscriptions s where s.organization_id=org;
 if sub.id is not null then
  if sub.status='TRIALING' and sub.trial_ends_at<=now() then raise exception 'La prueba gratuita venció; revisá la suscripción'; end if;
  if sub.status not in('TRIALING','ACTIVE','PAST_DUE','LEGACY') then raise exception 'La suscripción no permite crear consorcios'; end if;
  if sub.status<>'LEGACY' then
   select nullif(p.limits->>'max_consortiums','null')::integer into plan_limit from public.saas_plans p where p.id=sub.plan;
   select count(*) into active_count from public.consortiums c where c.organization_id=org and c.archived_at is null;
   if plan_limit is not null and active_count>=plan_limit then raise exception 'El plan permite hasta % consorcio(s). Solicitá un cambio de plan',plan_limit; end if;
  end if;
 end if;
 insert into public.consortiums(organization_id,name) values(org,trim(label)) returning id into target;
 insert into public.consortium_members(organization_id,consortium_id,user_id,role) values(org,target,(select auth.uid()),'ADMIN');
 return target;
end $$;

create or replace function private.subscription_feature(target_consortium uuid,requested_feature text) returns boolean
language plpgsql stable security definer set search_path=''
as $$
declare org uuid; subscription public.organization_subscriptions; features text[]; plan_limit integer; consortium_count integer;
begin
 if auth.uid() is null or length(requested_feature)>80 then return false; end if;
 if not exists(select 1 from public.consortium_members m where m.consortium_id=target_consortium and m.user_id=(select auth.uid()))
    and not exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid())) then return false; end if;
 select c.organization_id into org from public.consortiums c where c.id=target_consortium and c.archived_at is null;
 if org is null then return false; end if;
 select * into subscription from public.organization_subscriptions s where s.organization_id=org;
 if subscription.id is null or subscription.status='LEGACY' then return true; end if;
 if subscription.status='TRIALING' and subscription.trial_ends_at<=now() then return false; end if;
 if subscription.status='CANCELED' and (subscription.current_period_end is null or subscription.current_period_end<=now()) then return false; end if;
 if subscription.status not in ('TRIALING','ACTIVE','PAST_DUE','CANCELED') then return false; end if;
 select p.features,nullif(p.limits->>'max_consortiums','null')::integer into features,plan_limit from public.saas_plans p where p.id=subscription.plan and p.active;
 if plan_limit is not null then
  select count(*) into consortium_count from public.consortiums c where c.organization_id=org and c.archived_at is null;
  if requested_feature='consortium.manage' and consortium_count>plan_limit then return false; end if;
 end if;
 return coalesce(requested_feature=any(features),false);
end $$;

create or replace function private.enforce_saas_feature() returns trigger
language plpgsql security invoker set search_path=''
as $$
declare feature_name text; cid uuid; payload jsonb;
begin
 if auth.uid() is null then
  if current_user in ('postgres','service_role','supabase_admin') then
   if TG_OP='DELETE' then return old; else return new; end if;
  end if;
  raise insufficient_privilege;
 end if;
 feature_name:=case
  when TG_TABLE_NAME in('automation_rules','automation_runs') then 'automation.manage'
  when TG_TABLE_NAME in('chart_of_accounts','accounting_periods','journal_entries','journal_lines','accounting_events') then 'accounting.manage'
  when TG_TABLE_NAME in('supplier_categories','suppliers','supplier_bank_versions','supplier_contracts','service_accounts','payable_settings','supplier_bills','bill_approvals','supplier_payments','payable_movements','supplier_bill_exports','supplier_requests','supplier_quotes','work_orders','supplier_reviews','payable_events') then 'suppliers.manage'
  when TG_TABLE_NAME in('assets','maintenance_tickets','maintenance_comments','maintenance_plans','maintenance_runs','maintenance_work_details','operation_files','operation_notifications','operation_events') then 'maintenance.manage'
  when TG_TABLE_NAME in('document_extractions','knowledge_sources','document_chunks','indexing_jobs','copilot_turns','ai_policies','ai_operations') then 'ai.manage'
  else null end;
 if feature_name is null then if TG_OP='DELETE' then return old; else return new; end if; end if;
 payload:=case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end;
 cid:=nullif(payload->>'consortium_id','')::uuid;
 if cid is null or not private.subscription_feature(cid,feature_name) then
  raise exception 'La operación requiere un plan con la función % habilitada',feature_name using errcode='42501';
 end if;
 if TG_OP='DELETE' then return old; else return new; end if;
end $$;
revoke all on function private.enforce_saas_feature() from public,anon,authenticated;
do $$declare t text;begin
 foreach t in array array['automation_rules','automation_runs','chart_of_accounts','accounting_periods','journal_entries','journal_lines','accounting_events',
 'supplier_categories','suppliers','supplier_bank_versions','supplier_contracts','service_accounts','payable_settings','supplier_bills','bill_approvals','supplier_payments','payable_movements','supplier_bill_exports','supplier_requests','supplier_quotes','work_orders','supplier_reviews','payable_events',
 'assets','maintenance_tickets','maintenance_comments','maintenance_plans','maintenance_runs','maintenance_work_details','operation_files','operation_notifications','operation_events',
 'document_extractions','knowledge_sources','document_chunks','indexing_jobs','copilot_turns','ai_policies','ai_operations'] loop
  if to_regclass('public.'||t) is not null then
   execute format('create trigger saas_feature_guard before insert or update or delete on public.%I for each row execute function private.enforce_saas_feature()',t);
  end if;
 end loop;
end$$;
