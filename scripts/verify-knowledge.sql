-- Execute in Supabase SQL/PostgreSQL with pgvector. Every fixture is rolled back.
begin;
do $$
declare cid uuid;admin_id uuid;owner_id uuid;doc uuid:=gen_random_uuid();ver uuid:=gen_random_uuid();sid uuid:=gen_random_uuid();n integer;started timestamptz:=clock_timestamp();
begin
 select m.consortium_id,m.user_id into strict cid,admin_id from public.consortium_members m where role='ADMIN' and exists(select 1 from public.consortium_members o where o.consortium_id=m.consortium_id and o.role='OWNER') limit 1;
 select user_id into strict owner_id from public.consortium_members where consortium_id=cid and role='OWNER' limit 1;
 insert into public.book_documents(id,consortium_id,title,category) values(doc,cid,'Fixture RAG reglamento ficticio','reglamento');
 insert into public.book_versions(id,consortium_id,document_id,path,file_name,mime,size_bytes) values(ver,cid,doc,cid||'/'||doc||'/'||ver,'fixture.pdf','application/pdf',10);
 insert into public.knowledge_sources(id,consortium_id,document_id,version_id,classification,model,chunk_size,overlap,state,created_by) values(sid,cid,doc,ver,'RESTRICTED','fixture-model',1800,150,'INDEXED',admin_id);
 insert into public.document_chunks(consortium_id,source_id,version_id,page,section,position,content,hash,model,embedding) values(cid,sid,ver,1,'Horarios',0,'La piscina del edificio abre a las nueve de la mañana.','fixture','fixture-model',array_fill(0.01::real,array[1536])::extensions.vector);
 perform set_config('request.jwt.claim.sub',owner_id::text,true);perform set_config('request.jwt.claims','{"aal":"aal1"}',true);execute 'set local role authenticated';
 select count(*) into n from public.knowledge_search(cid,'piscina','fixture-model',null,0.001);if n<>0 then raise exception 'Leaked ungranted document';end if;
 execute 'reset role';insert into public.book_permissions(document_id,consortium_id,user_id) values(doc,cid,owner_id);
 execute 'set local role authenticated';select count(*) into n from public.knowledge_search(cid,'piscina','fixture-model',null,0.001);if n<>1 then raise exception 'Authorized retrieval failed';end if;
 select count(*) into n from public.knowledge_search(cid,'piscina','fixture-model',array_fill(0.01::real,array[1536])::extensions.vector::text,0.5);if n<>1 then raise exception 'Semantic retrieval failed';end if;
 select count(*) into n from public.knowledge_search(cid,'piscina','other-model',null,0.001);if n<>0 then raise exception 'Model isolation failed';end if;
 select count(*) into n from public.knowledge_search(gen_random_uuid(),'piscina','fixture-model',null,0.001);if n<>0 then raise exception 'Cross tenant leak';end if;
 select count(*) into n from public.knowledge_search(cid,'nave espacial','fixture-model',null,0.001);if n<>0 then raise exception 'Unrelated query returned evidence';end if;
 execute 'reset role';delete from public.book_permissions where document_id=doc;
 execute 'set local role authenticated';select count(*) into n from public.document_chunks where source_id=sid;if n<>0 then raise exception 'Revocation failed';end if;
 execute 'reset role';insert into public.book_permissions(document_id,consortium_id,user_id) values(doc,cid,owner_id);
 insert into public.book_versions(id,consortium_id,document_id,path,file_name,mime,size_bytes,created_at) select v,cid,doc,cid||'/'||doc||'/'||v,'fixture-v2.pdf','application/pdf',10,now()+interval '1 second' from (select gen_random_uuid() v) s;
 execute 'set local role authenticated';select count(*) into n from public.knowledge_search(cid,'piscina','fixture-model',null,0.001);if n<>0 then raise exception 'Stale content leaked';end if;
 execute 'reset role';raise notice '8 knowledge security checks passed; elapsed ms %',extract(milliseconds from clock_timestamp()-started);
end$$;
rollback;
