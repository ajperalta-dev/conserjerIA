create index if not exists organization_subscriptions_plan_status_idx
 on public.organization_subscriptions(plan,status);
create index if not exists organization_billing_events_subscription_time_idx
 on public.organization_billing_events(subscription_id,occurred_at desc);
create index if not exists saas_invoices_subscription_time_idx
 on public.saas_invoices(subscription_id,created_at desc);
create index if not exists organization_onboarding_updated_by_idx
 on public.organization_onboarding(updated_by) where updated_by is not null;
create index if not exists saas_plan_audits_actor_time_idx
 on public.saas_plan_audits(actor_id,occurred_at desc);
create index if not exists saas_plan_audits_plan_time_idx
 on public.saas_plan_audits(plan,occurred_at desc);
create index if not exists platform_access_events_actor_time_idx
 on public.platform_access_events(actor_id,occurred_at desc);
