-- Dumps the live public schema as one JSON document (tables, columns, constraints, views).
-- Usage: psql -d <db built from srca_init.sql> -Atq -f schema-introspect.sql > schema.json
select json_build_object(
'tables', (select json_agg(t order by t.name) from (
  select c.relname as name,
   (select json_agg(json_build_object('name',a.attname,'type',format_type(a.atttypid,a.atttypmod),'notnull',a.attnotnull,'default',pg_get_expr(d.adbin,d.adrelid),'identity',a.attidentity<>'') order by a.attnum)
    from pg_attribute a left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum where a.attrelid=c.oid and a.attnum>0 and not a.attisdropped) cols
  from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='r') t),
'views', (select json_agg(json_build_object('name',c.relname,'cols',(select json_agg(a.attname order by a.attnum) from pg_attribute a where a.attrelid=c.oid and a.attnum>0)) order by c.relname) from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relkind='v'),
'cons', (select json_agg(json_build_object('table',cl.relname,'name',co.conname,'type',co.contype,'def',pg_get_constraintdef(co.oid),
   'cols',(select json_agg(a.attname order by k.ord) from unnest(co.conkey) with ordinality k(attnum,ord) join pg_attribute a on a.attrelid=co.conrelid and a.attnum=k.attnum),
   'rtable',rc.relname,
   'rcols',(select json_agg(a.attname order by k.ord) from unnest(co.confkey) with ordinality k(attnum,ord) join pg_attribute a on a.attrelid=co.confrelid and a.attnum=k.attnum),
   'ondelete',co.confdeltype) order by cl.relname,co.conname)
   from pg_constraint co join pg_class cl on cl.oid=co.conrelid join pg_namespace n on n.oid=cl.relnamespace left join pg_class rc on rc.oid=co.confrelid where n.nspname='public'),
'uidx', (select json_agg(json_build_object('table',t.relname,'name',i.relname,'def',pg_get_indexdef(i.oid)) order by t.relname,i.relname) from pg_index x join pg_class i on i.oid=x.indexrelid join pg_class t on t.oid=x.indrelid join pg_namespace n on n.oid=t.relnamespace where n.nspname='public' and x.indisunique and not x.indisprimary and not exists (select 1 from pg_constraint co where co.conindid=x.indexrelid))
);
