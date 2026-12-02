create table public.document_extractions(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,version_id uuid not null,
 file_hash text not null check(file_hash~'^[a-f0-9]{64}$'),schema_key text not null,kind text not null,
 state text not null default 'PROCESSING' check(state in('PROCESSING','REVIEW','APPROVED','REJECTED','FAILED')),
 result jsonb,approved_data jsonb,checks jsonb,usage jsonb,error text,created_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(),finished_at timestamptz,
 unique(consortium_id,file_hash,schema_key),foreign key(consortium_id,version_id) references public.book_versions(consortium_id,id));
create index document_ai_version on public.document_extractions(consortium_id,version_id);
alter table public.document_extractions enable row level security;
revoke all on public.document_extractions from public,anon,authenticated;
grant select on public.document_extractions to authenticated;
create policy ai_admin_read on public.document_extractions for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=document_extractions.consortium_id and m.user_id=auth.uid() and m.role='ADMIN'));
create function public.document_ai_command(cid uuid,op text,p jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare v public.book_versions;r public.document_extractions;target uuid;
begin
 if not coalesce(private.property_write(cid),false) then raise exception 'Permission denied' using errcode='42501';end if;
 if op='claim' then
  select * into strict v from public.book_versions where id=(p->>'version_id')::uuid and consortium_id=cid;
  insert into public.document_extractions(consortium_id,version_id,file_hash,schema_key,kind,created_by) values(cid,v.id,p->>'file_hash',p->>'schema_key',p->>'kind',auth.uid()) on conflict do nothing returning * into r;
  if r.id is null then select * into strict r from public.document_extractions where consortium_id=cid and file_hash=p->>'file_hash' and schema_key=p->>'schema_key';return jsonb_build_object('id',r.id,'claimed',false);end if;
  target=r.id;
 else
  select * into strict r from public.document_extractions where id=(p->>'id')::uuid and consortium_id=cid for update;
  select * into strict v from public.book_versions where id=r.version_id and consortium_id=cid;
  target=r.id;
  if op='finish' and r.state='PROCESSING' and r.created_by=auth.uid() then
   update public.document_extractions set state='REVIEW',result=p->'result',checks=p->'checks',usage=p->'usage',finished_at=now() where id=target;
  elsif op='fail' and r.state='PROCESSING' and r.created_by=auth.uid() then
   update public.document_extractions set state='FAILED',error='Procesamiento fallido; revisar y reprocesar explícitamente.',usage=p->'usage',finished_at=now() where id=target;
  elsif op in('approve','reject') and r.state='REVIEW' then
   update public.document_extractions set state=case when op='approve' then 'APPROVED' else 'REJECTED' end,approved_data=case when op='approve' then p->'data' end where id=target;
  else raise exception 'Invalid transition';end if;
 end if;
 insert into public.book_events(consortium_id,document_id,actor_id,action) values(cid,v.document_id,auth.uid(),'document_ai.'||op);
 return jsonb_build_object('id',target,'claimed',true);
end$$;
revoke all on function public.document_ai_command(uuid,text,jsonb) from public,anon;
grant execute on function public.document_ai_command(uuid,text,jsonb) to authenticated;
