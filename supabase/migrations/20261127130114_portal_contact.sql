alter table public.consortium_details add column administration_email text check(administration_email is null or administration_email like '%_@_%._%'), add column administration_phone text;
grant update(administration_email,administration_phone) on public.consortium_details to authenticated;
