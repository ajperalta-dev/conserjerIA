alter table public.announcements add constraint individual_recipient_required check(kind<>'INDIVIDUAL' or recipient_id is not null);
