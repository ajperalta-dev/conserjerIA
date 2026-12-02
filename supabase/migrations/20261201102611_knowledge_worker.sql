create function public.knowledge_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare j public.indexing_jobs;s public.knowledge_sources;
begin
 update public.indexing_jobs set state='FAILED',error='Timeout: reprocesar explícitamente',token=null where state='PROCESSING' and lease_until<now();
 select * into j from public.indexing_jobs where state='PENDING' order by created_at limit 1 for update skip locked;
 if j.id is null then return null;end if;
 select * into strict s from public.knowledge_sources where id=j.source_id for update;
 if not s.enabled or s.state='STALE' or not exists(select 1 from public.consortium_members where consortium_id=s.consortium_id and user_id=s.created_by and role='ADMIN') then update public.indexing_jobs set state='STALE' where id=j.id;return null;end if;
 update public.indexing_jobs set state='PROCESSING',token=gen_random_uuid(),attempts=attempts+1,lease_until=now()+interval '2 minutes' where id=j.id returning * into j;
 update public.knowledge_sources set state='PROCESSING' where id=s.id;
 return jsonb_build_object('job',to_jsonb(j),'source',to_jsonb(s));
end$$;
create function public.knowledge_finish(jid uuid,claim uuid,parts jsonb,consumption jsonb,failed boolean default false) returns void language plpgsql security definer set search_path='' as $$
declare j public.indexing_jobs;s public.knowledge_sources;x jsonb;
begin
 select * into strict j from public.indexing_jobs where id=jid and token=claim and state='PROCESSING' and lease_until>now() for update;
 select * into strict s from public.knowledge_sources where id=j.source_id for update;
 if not s.enabled or s.state='STALE' then raise exception 'Source withdrawn';end if;
 if failed then update public.indexing_jobs set state='FAILED',error='Falló extracción o embeddings; revisar configuración o documento',usage=consumption,finished_at=now() where id=jid;update public.knowledge_sources set state='FAILED' where id=s.id;return;end if;
 if jsonb_array_length(parts) not between 1 and 100 then raise exception 'Invalid chunk count';end if;
 delete from public.document_chunks where source_id=s.id;
 for x in select value from jsonb_array_elements(parts) loop
  insert into public.document_chunks(consortium_id,source_id,version_id,page,section,position,content,hash,model,embedding) values(s.consortium_id,s.id,s.version_id,(x->>'page')::integer,x->>'section',(x->>'position')::integer,x->>'content',x->>'hash',s.model,(x->>'embedding')::extensions.vector(1536));
 end loop;
 update public.indexing_jobs set state='INDEXED',usage=consumption,finished_at=now() where id=jid;
 update public.knowledge_sources set state='INDEXED',updated_at=now() where id=s.id;
 insert into public.book_events(consortium_id,document_id,actor_id,action) values(s.consortium_id,s.document_id,s.created_by,'knowledge.indexed');
end$$;
revoke all on function public.knowledge_claim() from public,anon,authenticated;
revoke all on function public.knowledge_finish(uuid,uuid,jsonb,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.knowledge_claim() to service_role;
grant execute on function public.knowledge_finish(uuid,uuid,jsonb,jsonb,boolean) to service_role;
