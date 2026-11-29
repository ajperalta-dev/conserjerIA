insert into public.book_documents(consortium_id,title,category,folder,tags)
select c.id,p.title,p.category,p.folder,array['Pellegrini 802']
from public.consortiums c cross join (values
 ('Plano original de mensura','mensura','Planos'),
 ('Presupuesto de referencia','presupuestos','Presupuestos')
) p(title,category,folder)
where c.id='9bca0802-8020-4000-8000-000000000002'
and not exists(select 1 from public.book_documents d where d.consortium_id=c.id and d.title=p.title);
