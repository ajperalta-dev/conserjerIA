create table public.copilot_turns(
 id uuid primary key default gen_random_uuid(),consortium_id uuid not null,user_id uuid not null,conversation_id uuid not null,
 audience_role public.app_role not null,question text not null check(length(question) between 1 and 2000),answer jsonb,
 document_ids uuid[] not null default '{}',state text not null default 'PROCESSING' check(state in('PROCESSING','COMPLETED','FAILED','CANCELLED')),
 usage jsonb,created_at timestamptz not null default now(),foreign key(consortium_id,user_id) references public.consortium_members(consortium_id,user_id));
create index copilot_history on public.copilot_turns(consortium_id,user_id,conversation_id,created_at);
alter table public.copilot_turns enable row level security;
revoke all on public.copilot_turns from public,anon,authenticated;
grant select,insert,update on public.copilot_turns to authenticated;
create policy copilot_read on public.copilot_turns for select to authenticated using(user_id=auth.uid() and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=auth.uid() and m.role=audience_role) and not exists(select 1 from unnest(document_ids) doc_id where not exists(select 1 from public.book_documents d where d.id=doc_id and d.consortium_id=copilot_turns.consortium_id)));
create policy copilot_insert on public.copilot_turns for insert to authenticated with check(user_id=auth.uid() and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=auth.uid() and m.role=audience_role));
create policy copilot_update on public.copilot_turns for update to authenticated using(user_id=auth.uid() and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=auth.uid() and m.role=audience_role)) with check(user_id=auth.uid() and exists(select 1 from public.consortium_members m where m.consortium_id=copilot_turns.consortium_id and m.user_id=auth.uid() and m.role=audience_role));
