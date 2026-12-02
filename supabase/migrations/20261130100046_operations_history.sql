alter table public.operation_events add column before_data jsonb,add column after_data jsonb;
create function private.operations_audit_snapshot() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.operation_events(consortium_id,resource_id,action,actor_id,before_data,after_data)
 values(new.consortium_id,case when tg_table_name='maintenance_comments' then (to_jsonb(new)->>'ticket_id')::uuid else new.id end,tg_table_name||'.'||tg_op,auth.uid(),case when tg_op='UPDATE' then to_jsonb(old) else null end,to_jsonb(new));
 return new;
end$$;
revoke all on function private.operations_audit_snapshot() from public;
do $$declare t text;begin foreach t in array array['assets','maintenance_tickets','maintenance_comments','maintenance_plans','maintenance_runs','maintenance_work_details','operation_files'] loop
execute format('create trigger operations_history after insert or update on public.%I for each row execute function private.operations_audit_snapshot()',t);
end loop;end$$;
