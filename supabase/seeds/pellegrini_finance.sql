-- Reference data supplied by the user. Remains DRAFT and UNCONFIRMED.
do $$ declare cid uuid:='9bca0802-8020-4000-8000-000000000002';cat uuid;bid uuid;item record;
begin
 if not exists(select 1 from public.consortiums where id=cid) then return;end if;
 if exists(select 1 from public.budgets where consortium_id=cid and name='Presupuesto de referencia diciembre 2026 – febrero 2027') then return;end if;
 insert into public.expense_categories(consortium_id,name) values(cid,'Gastos de referencia') on conflict(consortium_id,name) do update set name=excluded.name returning id into cat;
 insert into public.budgets(consortium_id,name,starts_on,months,basis)
 values(cid,'Presupuesto de referencia diciembre 2026 – febrero 2027','2026-12-01',3,'UNCONFIRMED') returning id into bid;
 for item in select * from(values('Cooperativa eléctrica',12000000),('Limpieza',13000000),('Monotributo noviembre',1981300),('Seguro integral',3339300),('Mantenimiento',4000000),('Honorarios administración',27000000)) x(concept,amount) loop
 insert into public.budget_items(consortium_id,budget_id,category_id,concept,amount_cents,periodicity,expense_date,scope,component,responsibility,rule)
 values(cid,bid,cat,item.concept,item.amount,'MONTHLY','2026-12-01','COMMON','EXPENSE','Pendiente de revisión contractual y reglamentaria por administración.', '{"method":"COEFFICIENT","weights":{},"excluded":[],"reason":""}');
 end loop;
end $$;
