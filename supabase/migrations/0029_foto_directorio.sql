-- =====================================================================
-- El directorio también muestra la foto de portada de cada barbería
-- (la que sube el plan personalizado). Se agrega la columna foto_url.
-- Como cambia lo que devuelve la función, hay que borrarla y crearla de nuevo.
-- =====================================================================

begin;

drop function if exists barberias_publicas(text);

create function barberias_publicas(p_barrio text default null)
returns table (
  slug text, nombre text, logo_url text, foto_url text, direccion text, telefono text,
  latitud double precision, longitud double precision,
  barrio text, barrio_slug text,
  promedio numeric, calificaciones bigint,
  estado text, abre time, cierra time
)
language sql stable security definer set search_path = public as $$
  with ahora as (
    select (now() at time zone 'America/Bogota') as t
  )
  select b.slug, n.nombre, b.logo_url,
         case when b.plan = 'personalizado' then b.fondo_url end, n.direccion, n.telefono_whatsapp,
         b.latitud, b.longitud,
         z.nombre, z.slug,
         k.promedio, coalesce(k.cantidad, 0),
         case
           when h.abierto is not true then 'cerrada'
           when a.t::time < h.abre or a.t::time >= h.cierra then 'cerrada'
           when not exists (
             select 1 from estilistas e
             where e.barberia_id = b.id and e.activo
               and not exists (select 1 from bloqueos x
                               where x.estilista_id = e.id and x.inicio <= now() and x.fin > now())
           ) then 'cerrada'
           when h.descanso_inicio is not null
                and a.t::time >= h.descanso_inicio and a.t::time < h.descanso_fin then 'descanso'
           else 'abierta'
         end,
         case when h.abierto then h.abre end,
         case when h.abierto then h.cierra end
  from barberias b
  join negocio n on n.barberia_id = b.id
  join barrios z on z.id = b.barrio_id
  cross join ahora a
  left join horario_negocio h
    on h.barberia_id = b.id and h.dia_semana = extract(dow from a.t)::int
  left join lateral (
    select round(avg(c.estrellas), 1) as promedio, count(*) as cantidad
    from calificaciones c where c.barberia_id = b.id
  ) k on true
  where b.activa and (p_barrio is null or z.slug = p_barrio)
  order by k.promedio desc nulls last, n.nombre
$$;

revoke execute on function barberias_publicas(text) from public;
grant  execute on function barberias_publicas(text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
