create extension if not exists vector with schema extensions;
create table public.knowledge_sources(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,document_id uuid not null,version_id uuid not null,
 enabled boolean not null default true,classification text not null check(classification in('PRIVATE','RESTRICTED')),
 model text not null,dimensions integer not null default 1536 check(dimensions=1536),chunk_size integer not null check(chunk_size between 500 and 3000),overlap integer not null check(overlap between 0 and 300),
 state text not null default 'PENDING' check(state in('PENDING','PROCESSING','INDEXED','FAILED','STALE')),created_by uuid not null references auth.users(id),updated_at timestamptz not null default now(),
 unique(consortium_id,document_id),unique(consortium_id,id),foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id),foreign key(consortium_id,version_id) references public.book_versions(consortium_id,id));
create table public.document_chunks(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,source_id uuid not null,version_id uuid not null,page integer,section text,position integer not null,
 content text not null check(length(content) between 1 and 6000),hash text not null,model text not null,embedding extensions.vector(1536) not null,
 search tsvector generated always as(to_tsvector('spanish',content)) stored,
 foreign key(consortium_id,source_id) references public.knowledge_sources(consortium_id,id) on delete cascade,
 foreign key(consortium_id,version_id) references public.book_versions(consortium_id,id),unique(source_id,position));
create index chunks_source on public.document_chunks(consortium_id,source_id);
create index chunks_text on public.document_chunks using gin(search);
create table public.indexing_jobs(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,source_id uuid not null,state text not null default 'PENDING' check(state in('PENDING','PROCESSING','INDEXED','FAILED','STALE')),
 token uuid,attempts integer not null default 0,lease_until timestamptz,error text,usage jsonb,created_at timestamptz not null default now(),finished_at timestamptz,
 foreign key(consortium_id,source_id) references public.knowledge_sources(consortium_id,id) on delete cascade);
create unique index indexing_one_active on public.indexing_jobs(source_id) where state in('PENDING','PROCESSING');
alter table public.knowledge_sources enable row level security;
alter table public.document_chunks enable row level security;
alter table public.indexing_jobs enable row level security;
revoke all on public.knowledge_sources,public.document_chunks,public.indexing_jobs from public,anon,authenticated;
grant select on public.knowledge_sources,public.document_chunks,public.indexing_jobs to authenticated;
grant all on public.knowledge_sources,public.document_chunks,public.indexing_jobs to service_role;
create policy source_read on public.knowledge_sources for select to authenticated using(exists(select 1 from public.book_documents d where d.id=document_id and d.consortium_id=knowledge_sources.consortium_id));
create policy chunk_read on public.document_chunks for select to authenticated using(exists(select 1 from public.knowledge_sources s join public.book_documents d on d.id=s.document_id where s.id=source_id and s.consortium_id=document_chunks.consortium_id and s.enabled and s.state='INDEXED' and s.version_id=document_chunks.version_id and not exists(select 1 from public.book_versions v where v.document_id=d.id and (v.created_at,v.id)>(select bv.created_at,bv.id from public.book_versions bv where bv.id=s.version_id))));
create policy job_read on public.indexing_jobs for select to authenticated using(exists(select 1 from public.consortium_members m where m.consortium_id=indexing_jobs.consortium_id and m.user_id=auth.uid() and m.role='ADMIN'));
create function public.knowledge_enqueue(cid uuid,vid uuid,model_name text,size integer default 1800,overlap_size integer default 150,sensitivity text default 'PRIVATE',active boolean default true) returns uuid language plpgsql security definer set search_path='' as $$
declare v public.book_versions;sid uuid;
begin
 if not coalesce(private.property_write(cid),false) then raise exception 'Permission denied' using errcode='42501';end if;
 select * into strict v from public.book_versions where id=vid and consortium_id=cid;
 if model_name='' or length(model_name)>100 or exists(select 1 from public.book_versions where document_id=v.document_id and (created_at,id)>(v.created_at,v.id)) then raise exception 'Invalid version/model';end if;
 perform pg_advisory_xact_lock(hashtextextended('knowledge:'||v.document_id,0));
 if not active then
  update public.knowledge_sources set enabled=false,state='STALE',updated_at=now() where consortium_id=cid and document_id=v.document_id returning id into sid;
  update public.indexing_jobs set state='STALE',token=null where source_id=sid and state in('PENDING','PROCESSING');
  insert into public.book_events(consortium_id,document_id,actor_id,action) values(cid,v.document_id,auth.uid(),'knowledge.withdraw');return sid;
 end if;
 if exists(select 1 from public.indexing_jobs j join public.knowledge_sources s on s.id=j.source_id where s.document_id=v.document_id and j.state in('PENDING','PROCESSING')) then raise exception 'Job already active';end if;
 insert into public.knowledge_sources(consortium_id,document_id,version_id,classification,model,chunk_size,overlap,created_by,enabled) values(cid,v.document_id,vid,sensitivity,model_name,size,overlap_size,auth.uid(),active)
 on conflict(consortium_id,document_id) do update set version_id=excluded.version_id,classification=excluded.classification,model=excluded.model,chunk_size=excluded.chunk_size,overlap=excluded.overlap,created_by=excluded.created_by,enabled=excluded.enabled,state='PENDING',updated_at=now() returning id into sid;
 if active then insert into public.indexing_jobs(consortium_id,source_id) values(cid,sid);end if;
 insert into public.book_events(consortium_id,document_id,actor_id,action) values(cid,v.document_id,auth.uid(),'knowledge.select');return sid;
end$$;
revoke all on function public.knowledge_enqueue(uuid,uuid,text,integer,integer,text,boolean) from public,anon;
grant execute on function public.knowledge_enqueue(uuid,uuid,text,integer,integer,text,boolean) to authenticated;
create function public.knowledge_search(cid uuid,q text,model_name text,query_vector text default null,minimum real default 0.2,top_k integer default 5,document_filter uuid default null) returns table(chunk_id uuid,document_id uuid,version_id uuid,title text,page integer,section text,content text,score double precision) language sql stable security invoker set search_path='' as $$
 with allowed as materialized(select c.*,s.document_id,d.title from public.document_chunks c join public.knowledge_sources s on s.id=c.source_id join public.book_documents d on d.id=s.document_id where c.consortium_id=cid and c.model=model_name and (document_filter is null or d.id=document_filter)),
 ranked as(select a.*,case when query_vector is null then ts_rank_cd(a.search,websearch_to_tsquery('spanish',left(q,500)))::double precision else 1-(a.embedding operator(extensions.<=>) query_vector::extensions.vector(1536)) end as relevance from allowed a)
 select id,ranked.document_id,ranked.version_id,ranked.title,ranked.page,ranked.section,ranked.content,relevance from ranked where relevance>=greatest(0,minimum) and (query_vector is not null or search@@websearch_to_tsquery('spanish',left(q,500))) order by relevance desc,id limit least(greatest(top_k,1),10)
$$;
revoke all on function public.knowledge_search(uuid,text,text,text,real,integer,uuid) from public,anon;grant execute on function public.knowledge_search(uuid,text,text,text,real,integer,uuid) to authenticated;
create function private.knowledge_stale() returns trigger language plpgsql security definer set search_path='' as $$begin update public.knowledge_sources set state='STALE',updated_at=now() where document_id=new.document_id and version_id<>new.id;return new;end$$;
revoke all on function private.knowledge_stale() from public;
create trigger knowledge_new_version after insert on public.book_versions for each row execute function private.knowledge_stale();
