-- Keep public catalog reads single-policy while allowing platform operators
-- to inspect disabled plans. Platform audit tables are read-only to operators.
drop policy if exists saas_plan_operator_read on public.saas_plans;
drop policy if exists saas_plan_catalog_read on public.saas_plans;
create policy saas_plan_catalog_read on public.saas_plans for select to authenticated using(
 active or exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid()))
);

grant select on public.saas_plan_audits,public.platform_access_events to authenticated;
create policy saas_plan_audit_operator_read on public.saas_plan_audits for select to authenticated using(
 exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid()))
);
create policy platform_access_operator_read on public.platform_access_events for select to authenticated using(
 exists(select 1 from private.platform_admins p where p.user_id=(select auth.uid()))
);
