insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('building-book','building-book',false,10485760,array['application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']);

create table public.book_references(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null references public.consortiums(id),
 kind text not null check(kind in ('proveedor','activo')), name text not null check(length(trim(name)) between 1 and 160),
 details text, unique(consortium_id,id), unique(consortium_id,kind,name)
);
create table public.book_documents(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null references public.consortiums(id),
 title text not null check(length(trim(title)) between 1 and 160),
 category text not null check(category in ('arquitectura','mensura','electricidad','sanitarias','gas','catastro','escrituras','reglamento','actas','contratos','polizas','certificados','facturas','comprobantes','habilitaciones','manuales','presupuestos')),
 folder text not null default '', tags text[] not null default '{}', expires_on date, unit_id uuid, reference_id uuid,
 created_at timestamptz not null default now(), unique(consortium_id,id),
 foreign key(consortium_id,unit_id) references public.units(consortium_id,id),
 foreign key(consortium_id,reference_id) references public.book_references(consortium_id,id)
);
create index on public.book_documents(consortium_id,unit_id);
create index on public.book_documents(consortium_id,reference_id);
create table public.book_permissions(
 document_id uuid not null, consortium_id uuid not null,
 user_id uuid not null, primary key(document_id,user_id),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id),
 foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id)
);
create index on public.book_permissions(consortium_id,user_id);
create table public.book_versions(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null, document_id uuid not null,
 path text not null unique, file_name text not null, mime text not null check(mime in ('application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')),
 size_bytes integer not null check(size_bytes between 1 and 10485760),
 created_at timestamptz not null default now(), unique(consortium_id,id),
 check(path=consortium_id::text||'/'||document_id::text||'/'||id::text),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create index on public.book_versions(consortium_id,document_id,created_at);
create table public.book_markers(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null, version_id uuid not null,
 page integer not null check(page between 1 and 10000),
 x numeric(8,7) not null check(x between 0 and 1), y numeric(8,7) not null check(y between 0 and 1),
 label text not null check(length(trim(label)) between 1 and 120),
 floor_label text, kind text not null check(kind in ('departamento','cochera','medidor','valvula','tablero','extintor','gas','acceso','equipamiento')),
 unit_id uuid, reference_id uuid, check(unit_id is not null or reference_id is not null),
 foreign key(consortium_id,version_id) references public.book_versions(consortium_id,id),
 foreign key(consortium_id,unit_id) references public.units(consortium_id,id),
 foreign key(consortium_id,reference_id) references public.book_references(consortium_id,id)
);
create index on public.book_markers(consortium_id,version_id,page);
create index on public.book_markers(consortium_id,unit_id);
create index on public.book_markers(consortium_id,reference_id);

create table public.book_events(
 id uuid primary key default gen_random_uuid(), consortium_id uuid not null, document_id uuid not null,
 actor_id uuid references auth.users(id), action text not null, created_at timestamptz not null default now(),
 foreign key(consortium_id,document_id) references public.book_documents(consortium_id,id)
);
create index on public.book_events(consortium_id,document_id,created_at);
create index on public.book_events(actor_id);
create table private.book_tickets(
 user_id uuid references auth.users(id) on delete cascade, path text not null references public.book_versions(path),
 valid_until timestamptz not null, primary key(user_id,path)
);
alter table private.book_tickets enable row level security;
grant select on private.book_tickets to authenticated;
create policy own_ticket on private.book_tickets for select to authenticated using(user_id=(select auth.uid()) and valid_until>now());

-- Grants and unit restrictions are applied together for residents.
create policy own_book_grant on public.book_permissions for select to authenticated using(
 user_id=(select auth.uid()) or public.has_permission(consortium_id,'documents.read'));
create policy document_read on public.book_documents for select to authenticated using(
 public.has_permission(consortium_id,'documents.read') or (
 public.has_permission(consortium_id,'consortium.read')
 and (unit_id is null or private.unit_read(unit_id,consortium_id))
 and exists(select 1 from public.book_permissions p where p.document_id=id and p.user_id=(select auth.uid()))
 ));
create policy version_read on public.book_versions for select to authenticated using(
 exists(select 1 from public.book_documents d where d.id=document_id));
create policy marker_read on public.book_markers for select to authenticated using(
 exists(select 1 from public.book_versions v where v.id=version_id)
 and (unit_id is null or private.unit_read(unit_id,consortium_id)));
create policy reference_read on public.book_references for select to authenticated using(
 public.has_permission(consortium_id,'documents.read') or
 (kind='activo' and exists(select 1 from public.book_markers m where m.reference_id=book_references.id)));
create policy event_read on public.book_events for select to authenticated using(
 public.has_permission(consortium_id,'documents.read'));
do $$ declare t text;
begin
 foreach t in array array['book_documents','book_versions','book_permissions','book_markers','book_events','book_references'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on public.%I from public, anon, authenticated',t);
  execute format('grant select on public.%I to authenticated',t);
  if t <> 'book_events' then
   execute format('grant insert on public.%I to authenticated',t);
   execute format('create policy book_add on public.%I for insert to authenticated with check(private.property_write(consortium_id))',t);
  end if;
 end loop;
end $$;
grant update(title,category,folder,tags,expires_on,unit_id,reference_id) on public.book_documents to authenticated;
create policy book_edit on public.book_documents for update to authenticated using(private.property_write(consortium_id)) with check(private.property_write(consortium_id));
grant delete on public.book_permissions,public.book_markers to authenticated;
create policy book_revoke on public.book_permissions for delete to authenticated using(private.property_write(consortium_id));
create policy marker_remove on public.book_markers for delete to authenticated using(private.property_write(consortium_id));

create function private.book_audit() returns trigger language plpgsql security definer set search_path='' as $$
declare row_data jsonb := case when TG_OP='DELETE' then to_jsonb(old) else to_jsonb(new) end;
declare doc uuid;
begin
 if TG_TABLE_NAME='book_documents' then doc:=(row_data->>'id')::uuid;
 elsif TG_TABLE_NAME='book_markers' then
  select document_id into doc from public.book_versions where id=(row_data->>'version_id')::uuid;
 else doc:=(row_data->>'document_id')::uuid;
 end if;
 insert into public.book_events(consortium_id,document_id,actor_id,action)
 values((row_data->>'consortium_id')::uuid,doc,auth.uid(),TG_TABLE_NAME||'.'||TG_OP);
 return null;
end $$;
revoke all on function private.book_audit() from public;
do $$ declare t text; begin
 foreach t in array array['book_documents','book_versions','book_permissions','book_markers'] loop
  execute format('create trigger book_history after insert or update or delete on public.%I for each row execute function private.book_audit()',t);
 end loop;
end $$;

-- The public wrapper resolves access under RLS before the narrow audit write.
create function private.issue_book_ticket(target uuid, purpose text) returns void
language plpgsql security definer set search_path='' as $$
declare version public.book_versions;
declare doc public.book_documents;
begin
 if auth.uid() is null or purpose not in ('vista','descarga') then raise insufficient_privilege; end if;
 select * into version from public.book_versions where id=target;
 select * into doc from public.book_documents where id=version.document_id;
 if doc.id is null or not (
  exists(select 1 from public.consortium_members m join public.role_permissions p on p.role=m.role
   where m.consortium_id=doc.consortium_id and m.user_id=auth.uid() and p.permission='documents.read')
  or exists(select 1 from private.platform_admins where user_id=auth.uid())
  or (exists(select 1 from public.book_permissions p where p.document_id=doc.id and p.user_id=auth.uid())
      and (doc.unit_id is null or exists(
       select 1 from public.residents r
       where r.consortium_id=doc.consortium_id and r.user_id=auth.uid() and r.archived_at is null
       and (exists(select 1 from public.unit_ownerships u where u.unit_id=doc.unit_id and u.resident_id=r.id and daterange(u.starts_on,u.ends_on) @> (now() at time zone 'America/Argentina/Mendoza')::date)
        or exists(select 1 from public.occupancies u where u.unit_id=doc.unit_id and u.resident_id=r.id and daterange(u.starts_on,u.ends_on) @> (now() at time zone 'America/Argentina/Mendoza')::date)))))
 ) then raise insufficient_privilege; end if;
 insert into private.book_tickets values(auth.uid(),version.path,now()+interval '15 seconds')
 on conflict(user_id,path) do update set valid_until=excluded.valid_until;
 insert into public.book_events(consortium_id,document_id,actor_id,action)
 values(doc.consortium_id,doc.id,auth.uid(),purpose);
end $$;
revoke all on function private.issue_book_ticket(uuid,text) from public;
grant execute on function private.issue_book_ticket(uuid,text) to authenticated;
create function public.book_access(target uuid,purpose text) returns void
language sql security invoker set search_path='' as $$ select private.issue_book_ticket(target,purpose); $$;
revoke all on function public.book_access(uuid,text) from public,anon;
grant execute on function public.book_access(uuid,text) to authenticated;

create policy book_upload on storage.objects for insert to authenticated with check(
 bucket_id='building-book' and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[0-9a-f-]{36}$'
 and private.property_write(case when pg_input_is_valid(split_part(name,'/',1),'uuid') then split_part(name,'/',1)::uuid end));
create policy book_object_read on storage.objects for select to authenticated using(
 bucket_id='building-book' and (
 exists(select 1 from private.book_tickets t join public.book_versions v on v.path=t.path where t.path=name and t.user_id=(select auth.uid()))
 or (private.property_write(case when pg_input_is_valid(split_part(name,'/',1),'uuid') then split_part(name,'/',1)::uuid end)
     and not exists(select 1 from public.book_versions v where v.path=name))
 ));
create policy book_cleanup on storage.objects for delete to authenticated using(
 bucket_id='building-book' and private.property_write(case when pg_input_is_valid(split_part(name,'/',1),'uuid') then split_part(name,'/',1)::uuid end)
 and not exists(select 1 from public.book_versions v where v.path=name));
