create table public.saas_plans (
  id text primary key check (id in ('STARTER','PROFESSIONAL','ENTERPRISE')),
  display_name text not null,
  description text not null,
  pricing_mode text not null check (pricing_mode in ('SUBSCRIPTION','CONSORTIUM','UNIT')),
  price_cents bigint check (price_cents is null or price_cents >= 0),
  currency text not null default 'ARS' check (currency='ARS'),
  trial_days integer not null default 14 check (trial_days between 0 and 90),
  features text[] not null,
  limits jsonb not null default '{}'::jsonb check (jsonb_typeof(limits)='object'),
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

insert into public.saas_plans(id,display_name,description,pricing_mode,features,limits) values
('STARTER','Starter','Administración esencial de un consorcio.','CONSORTIUM',array[
 'consortium.manage','units.manage','residents.manage','expenses.manage','documents.manage','collections.basic'
],'{"max_consortiums":1}'::jsonb),
('PROFESSIONAL','Professional','Herramientas avanzadas para administraciones.','CONSORTIUM',array[
 'consortium.manage','units.manage','residents.manage','expenses.manage','documents.manage','collections.basic',
 'collections.recurring','automation.manage','accounting.manage','reconciliation.manage','suppliers.manage',
 'maintenance.manage','reports.advanced'
],'{"max_consortiums":null}'::jsonb),
('ENTERPRISE','Enterprise','Controles e integraciones para operación empresarial.','SUBSCRIPTION',array[
 'consortium.manage','units.manage','residents.manage','expenses.manage','documents.manage','collections.basic',
 'collections.recurring','automation.manage','accounting.manage','reconciliation.manage','suppliers.manage',
 'maintenance.manage','reports.advanced','roles.custom','integrations.api','ai.manage','branding.custom',
 'audit.advanced','settings.enterprise'
],'{"max_consortiums":null}'::jsonb)
on conflict(id) do nothing;

create table public.organization_subscriptions (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null unique references public.organizations(id),
  plan text not null references public.saas_plans(id),
  status text not null check (status in ('TRIALING','ACTIVE','PAST_DUE','CANCELED','LEGACY')),
  pricing_mode text not null check (pricing_mode in ('SUBSCRIPTION','CONSORTIUM','UNIT')),
  price_cents bigint check (price_cents is null or price_cents >= 0),
  currency text not null default 'ARS' check (currency='ARS'),
  trial_started_at timestamptz,
  trial_ends_at timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  pending_plan text references public.saas_plans(id),
  pending_requested_at timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  provider text,
  provider_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((pending_plan is null)=(pending_requested_at is null)),
  check ((trial_started_at is null)=(trial_ends_at is null)),
  check (current_period_end is null or current_period_start is null or current_period_end>current_period_start),
  unique(provider,provider_subscription_id)
);
create index organization_subscriptions_status_idx on public.organization_subscriptions(status,plan);

create table public.organization_billing_events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  subscription_id uuid not null references public.organization_subscriptions(id),
  kind text not null check (kind in ('TRIAL_STARTED','PLAN_CHANGE_REQUESTED','PLAN_CHANGED','CANCEL_REQUESTED','CANCELED','ACTIVATED','PAST_DUE','INVOICE_CREATED','INVOICE_PAID','INVOICE_FAILED')),
  from_plan text references public.saas_plans(id),
  to_plan text references public.saas_plans(id),
  amount_cents bigint check (amount_cents is null or amount_cents>=0),
  currency text not null default 'ARS' check (currency='ARS'),
  provider_reference text,
  actor_id uuid references auth.users(id),
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details)='object'),
  occurred_at timestamptz not null default now()
);
create index organization_billing_events_history_idx on public.organization_billing_events(organization_id,occurred_at desc);

create table public.saas_invoices (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  subscription_id uuid not null references public.organization_subscriptions(id),
  period_start date not null,
  period_end date not null check (period_end>=period_start),
  amount_cents bigint not null check (amount_cents>=0),
  currency text not null default 'ARS' check (currency='ARS'),
  status text not null check (status in ('PENDING','PAID','FAILED','VOID')),
  provider_reference text unique,
  issued_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index saas_invoices_org_history_idx on public.saas_invoices(organization_id,created_at desc);

create table public.organization_onboarding (
  organization_id uuid primary key references public.organizations(id),
  current_step smallint not null default 1 check (current_step between 1 and 12),
  skipped_steps smallint[] not null default '{}' check (array_position(skipped_steps,0) is null),
  updated_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.platform_access_events (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references auth.users(id),
  action text not null check (action in ('AGGREGATE_OVERVIEW_READ')),
  occurred_at timestamptz not null default now()
);

do $$declare t text;begin
 foreach t in array array['saas_plans','organization_subscriptions','organization_billing_events','saas_invoices','organization_onboarding','platform_access_events'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public,anon,authenticated',t);
 end loop;
 grant select on public.saas_plans,public.organization_subscriptions,public.organization_billing_events,public.saas_invoices,public.organization_onboarding to authenticated;
 grant update(pending_plan,pending_requested_at,cancel_at_period_end,updated_at) on public.organization_subscriptions to authenticated;
 grant insert(organization_id,current_step,skipped_steps,updated_by,updated_at) on public.organization_onboarding to authenticated;
 grant update(current_step,skipped_steps,updated_by,updated_at) on public.organization_onboarding to authenticated;
 grant select,insert on public.platform_access_events to service_role;
end$$;

create policy saas_plan_catalog_read on public.saas_plans for select to authenticated using (active);
create policy org_subscription_admin_read on public.organization_subscriptions for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=organization_subscriptions.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
create policy org_subscription_admin_request on public.organization_subscriptions for update to authenticated
 using(exists(select 1 from public.organization_members m where m.organization_id=organization_subscriptions.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN'))
 with check(exists(select 1 from public.organization_members m where m.organization_id=organization_subscriptions.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN'));
create policy org_billing_event_admin_read on public.organization_billing_events for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=organization_billing_events.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
create policy saas_invoice_admin_read on public.saas_invoices for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=saas_invoices.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
create policy onboarding_admin_read on public.organization_onboarding for select to authenticated using (
 exists(select 1 from public.organization_members m where m.organization_id=organization_onboarding.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
create policy onboarding_admin_insert on public.organization_onboarding for insert to authenticated with check (
 updated_by=(select auth.uid()) and exists(select 1 from public.organization_members m where m.organization_id=organization_onboarding.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN')
);
create policy onboarding_admin_update on public.organization_onboarding for update to authenticated
 using(exists(select 1 from public.organization_members m where m.organization_id=organization_onboarding.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN'))
 with check(updated_by=(select auth.uid()) and exists(select 1 from public.organization_members m where m.organization_id=organization_onboarding.organization_id and m.user_id=(select auth.uid()) and m.role='ADMIN'));

create or replace function private.initialize_organization_onboarding() returns trigger
language plpgsql security definer set search_path=''
as $$
declare trial_days integer;
begin
 select p.trial_days into trial_days from public.saas_plans p where p.id='STARTER' and p.active;
 if trial_days is null then raise exception 'Plan inicial SaaS no configurado'; end if;
 insert into public.organization_subscriptions(organization_id,plan,status,pricing_mode,trial_started_at,trial_ends_at)
 values(new.id,'STARTER','TRIALING',(select pricing_mode from public.saas_plans where id='STARTER'),now(),now()+make_interval(days=>trial_days));
 insert into public.organization_onboarding(organization_id) values(new.id);
 insert into public.organization_billing_events(organization_id,subscription_id,kind,to_plan,details)
 select new.id,s.id,'TRIAL_STARTED','STARTER',jsonb_build_object('trial_days',trial_days) from public.organization_subscriptions s where s.organization_id=new.id;
 return new;
end $$;
revoke all on function private.initialize_organization_onboarding() from public,anon,authenticated;
create trigger initialize_organization_saas after insert on public.organizations for each row execute function private.initialize_organization_onboarding();

create or replace function private.audit_organization_subscription() returns trigger
language plpgsql security definer set search_path=''
as $$
begin
 if new.pending_plan is distinct from old.pending_plan and new.pending_plan is not null then
  insert into public.organization_billing_events(organization_id,subscription_id,kind,from_plan,to_plan,actor_id)
  values(new.organization_id,new.id,'PLAN_CHANGE_REQUESTED',old.plan,new.pending_plan,auth.uid());
 end if;
 if new.cancel_at_period_end is distinct from old.cancel_at_period_end then
  insert into public.organization_billing_events(organization_id,subscription_id,kind,from_plan,to_plan,actor_id,details)
  values(new.organization_id,new.id,'CANCEL_REQUESTED',old.plan,old.plan,auth.uid(),jsonb_build_object('cancel_at_period_end',new.cancel_at_period_end));
 end if;
 if new.plan is distinct from old.plan then
  if new.plan='STARTER' and (select count(*) from public.consortiums c where c.organization_id=new.organization_id and c.archived_at is null)>1 then
   raise exception 'Archivá los consorcios adicionales antes de aplicar Starter';
  end if;
  insert into public.organization_billing_events(organization_id,subscription_id,kind,from_plan,to_plan,actor_id)
  values(new.organization_id,new.id,'PLAN_CHANGED',old.plan,new.plan,auth.uid());
 end if;
 if new.status is distinct from old.status then
  insert into public.organization_billing_events(organization_id,subscription_id,kind,from_plan,to_plan,actor_id)
  values(new.organization_id,new.id,case new.status when 'ACTIVE' then 'ACTIVATED' when 'PAST_DUE' then 'PAST_DUE' when 'CANCELED' then 'CANCELED' else 'PLAN_CHANGED' end,old.plan,new.plan,auth.uid());
 end if;
 new.updated_at=now();
 return new;
end $$;
revoke all on function private.audit_organization_subscription() from public,anon,authenticated;
create trigger audit_organization_subscription before update on public.organization_subscriptions for each row execute function private.audit_organization_subscription();

create or replace function private.subscription_feature(target_consortium uuid,requested_feature text) returns boolean
language plpgsql stable security definer set search_path=''
as $$
declare org uuid; subscription public.organization_subscriptions; features text[];
begin
 if auth.uid() is null or length(requested_feature)>80 then return false; end if;
 if not exists(select 1 from public.consortium_members m where m.consortium_id=target_consortium and m.user_id=(select auth.uid()))
    and not exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid())) then return false; end if;
 select c.organization_id into org from public.consortiums c where c.id=target_consortium and c.archived_at is null;
 if org is null then return false; end if;
 select * into subscription from public.organization_subscriptions s where s.organization_id=org;
 if subscription.id is null then return true; end if; -- Existing organizations without a configured subscription retain legacy access.
 if subscription.status='LEGACY' then return true; end if;
 if subscription.status='TRIALING' and subscription.trial_ends_at<=now() then return false; end if;
 if subscription.status='CANCELED' and (subscription.current_period_end is null or subscription.current_period_end<=now()) then return false; end if;
 if subscription.status not in ('TRIALING','ACTIVE','PAST_DUE','CANCELED') then return false; end if;
 select p.features into features from public.saas_plans p where p.id=subscription.plan and p.active;
 return coalesce(requested_feature=any(features),false);
end $$;
revoke all on function private.subscription_feature(uuid,text) from public,anon;
grant execute on function private.subscription_feature(uuid,text) to authenticated;

create or replace function public.saas_can_use(requested_consortium uuid,requested_feature text) returns boolean
language sql stable security invoker set search_path=''
as $$select private.subscription_feature(requested_consortium,requested_feature)$$;
revoke all on function public.saas_can_use(uuid,text) from public,anon;
grant execute on function public.saas_can_use(uuid,text) to authenticated;

create or replace function public.is_platform_admin() returns boolean
language sql stable security invoker set search_path=''
as $$select exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid()))$$;
revoke all on function public.is_platform_admin() from public,anon;
grant execute on function public.is_platform_admin() to authenticated;
