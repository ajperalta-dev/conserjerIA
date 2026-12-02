create table public.ai_policies(
 consortium_id uuid primary key references public.consortiums(id),enabled boolean not null default false,
 plan text not null default 'STARTER' check(plan in('STARTER','PROFESSIONAL','ENTERPRISE')),
 features text[] not null default '{}',monthly_requests integer not null default 100 check(monthly_requests between 1 and 100000),
 per_user_minute integer not null default 5 check(per_user_minute between 1 and 60),concurrency integer not null default 2 check(concurrency between 1 and 10),
 budget_micro_usd bigint not null default 0 check(budget_micro_usd>=0),reservation_micro_usd bigint not null default 100000 check(reservation_micro_usd>0));
create table public.ai_operations(
 id uuid primary key default gen_random_uuid(),organization_id uuid not null references public.organizations(id),consortium_id uuid not null references public.consortiums(id),user_id uuid not null references auth.users(id),
 feature text not null check(feature in('document','copilot','embeddings')),provider text not null default 'openai',model text not null,
 reserved_micro_usd bigint not null,state text not null default 'PROCESSING' check(state in('PROCESSING','SUCCEEDED','FAILED','UNKNOWN')),
 usage jsonb,latency_ms integer,error_code text,created_at timestamptz not null default now(),finished_at timestamptz);
create index ai_operations_quota on public.ai_operations(consortium_id,created_at);
create index ai_operations_user on public.ai_operations(user_id,created_at);
alter table public.ai_policies enable row level security;alter table public.ai_operations enable row level security;
revoke all on public.ai_policies,public.ai_operations from public,anon,authenticated;
grant select on public.ai_policies,public.ai_operations to authenticated;
create policy ai_policy_read on public.ai_policies for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=ai_policies.consortium_id and m.user_id=auth.uid() and m.role='ADMIN'));
create policy ai_operation_read on public.ai_operations for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=ai_operations.consortium_id and m.user_id=auth.uid() and m.role='ADMIN'));
create function public.ai_reserve(cid uuid,usr uuid,feature_name text,model_name text) returns uuid language plpgsql security definer set search_path='' as $$
declare p public.ai_policies;oid uuid;target uuid;n bigint;used bigint;
begin
 select organization_id into strict oid from public.consortiums where id=cid and archived_at is null;
 if not exists(select 1 from public.consortium_members where consortium_id=cid and user_id=usr) then raise exception 'Permission denied';end if;
 perform pg_advisory_xact_lock(hashtextextended('ai-quota:'||cid,0));
 select * into strict p from public.ai_policies where consortium_id=cid;
 if not p.enabled or not feature_name=any(p.features) then raise exception 'AI feature disabled';end if;
 update public.ai_operations set state='UNKNOWN',error_code='LEASE_EXPIRED' where consortium_id=cid and state='PROCESSING' and created_at<now()-interval '2 minutes';
 select count(*),coalesce(sum(reserved_micro_usd),0) into n,used from public.ai_operations where consortium_id=cid and created_at>=date_trunc('month',now() at time zone 'America/Argentina/Mendoza') at time zone 'America/Argentina/Mendoza';
 if n>=p.monthly_requests or used+p.reservation_micro_usd>p.budget_micro_usd then raise exception 'AI monthly quota exceeded';end if;
 if (select count(*) from public.ai_operations where consortium_id=cid and state='PROCESSING')>=p.concurrency then raise exception 'AI concurrency exceeded';end if;
 if (select count(*) from public.ai_operations where consortium_id=cid and user_id=usr and created_at>now()-interval '1 minute')>=p.per_user_minute then raise exception 'AI rate limit exceeded';end if;
 insert into public.ai_operations(organization_id,consortium_id,user_id,feature,model,reserved_micro_usd) values(oid,cid,usr,feature_name,model_name,p.reservation_micro_usd) returning id into target;return target;
end$$;
create function public.ai_finish(target uuid,ok boolean,metrics jsonb,elapsed integer,code text) returns void language sql security definer set search_path='' as $$
 update public.ai_operations set state=case when ok then 'SUCCEEDED' else 'FAILED' end,usage=jsonb_build_object('input_tokens',metrics->'input_tokens','output_tokens',metrics->'output_tokens','cached_tokens',metrics#>'{input_tokens_details,cached_tokens}','total_tokens',metrics->'total_tokens'),latency_ms=elapsed,error_code=left(code,30),finished_at=now() where id=target and state='PROCESSING'
$$;
revoke all on function public.ai_reserve(uuid,uuid,text,text),public.ai_finish(uuid,boolean,jsonb,integer,text) from public,anon,authenticated;
grant execute on function public.ai_reserve(uuid,uuid,text,text),public.ai_finish(uuid,boolean,jsonb,integer,text) to service_role;
