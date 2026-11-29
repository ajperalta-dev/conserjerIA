alter table public.budget_items add constraint budget_component_sign check(
 (component in('DISCOUNT','CREDIT_NOTE') and amount_cents<0) or
 (component in('EXPENSE','RESERVE','PARTICULAR') and amount_cents>0) or component='ADJUSTMENT');
alter table public.expenses add constraint expense_component_sign check(
 (component in('DISCOUNT','CREDIT_NOTE') and amount_cents<0) or
 (component in('EXPENSE','RESERVE','PARTICULAR') and amount_cents>0) or component='ADJUSTMENT');
alter table public.expenses add constraint expense_concept_length check(length(trim(concept)) between 1 and 160),
 add constraint expense_responsibility_length check(length(trim(responsibility)) between 1 and 2000),
 add constraint expense_component_values check(component in('EXPENSE','RESERVE','PARTICULAR','DISCOUNT','ADJUSTMENT','CREDIT_NOTE'));
