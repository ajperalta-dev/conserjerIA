alter table public.assembly_electors add column power_version_id uuid;
alter table public.assembly_electors add constraint elector_power_version foreign key(consortium_id,power_version_id) references public.book_versions(consortium_id,id);
create function private.freeze_community_power() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.power_document_id is not null then
 select id into new.power_version_id from public.book_versions where document_id=new.power_document_id and consortium_id=new.consortium_id and created_at<=new.created_at order by created_at desc,id desc limit 1;
 if new.power_version_id is null then raise exception 'El poder requiere una versión privada cargada antes de acreditarlo';end if;
 end if;return new;
end$$;revoke all on function private.freeze_community_power() from public;
create trigger freeze_power before insert on public.assembly_electors for each row execute function private.freeze_community_power();
