alter table public.assembly_electors alter column weight type numeric;
alter table public.assembly_electors add constraint exact_vote_weight check(min_scale(weight)<=6);
alter table public.assemblies alter column quorum_percent type numeric,alter column majority_percent type numeric;
alter table public.assemblies add constraint exact_quorum check(min_scale(quorum_percent)<=6),add constraint exact_majority check(min_scale(majority_percent)<=6);
