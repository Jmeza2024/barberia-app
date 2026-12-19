-- =====================================================================
-- Barrios: un directorio público (/barrios) donde la gente elige su barrio
-- y ve las barberías que hay ahí, en un mapa y en una lista, con sus
-- estrellas y si están abiertas en este momento.
--
-- Los barrios los crea el administrador en /admin/barrios. A cada barbería
-- se le pone su barrio y su ubicación (las coordenadas de Google Maps)
-- desde /admin.
-- =====================================================================

begin;

create table barrios (
  id         uuid primary key default gen_random_uuid(),
  nombre     text not null check (char_length(trim(nombre)) between 2 and 60),
  ciudad     text not null check (char_length(trim(ciudad)) between 2 and 60),
  slug       text not null unique check (slug ~ '^[a-z0-9-]{2,80}$'),
  creado_en  timestamptz not null default now()
);

alter table barrios enable row level security;
create policy "todos ven los barrios" on barrios for select using (true);
create policy "el administrador maneja los barrios" on barrios for all to authenticated
  using ((select soy_admin())) with check ((select soy_admin()));
grant select on barrios to anon, authenticated;
grant insert, update, delete on barrios to authenticated;

-- El barrio y el punto en el mapa de cada barbería.
alter table barberias add column if not exists barrio_id uuid references barrios (id) on delete set null;
alter table barberias add column if not exists latitud  double precision check (latitud between -90 and 90);
alter table barberias add column if not exists longitud double precision check (longitud between -180 and 180);
alter table barberias drop constraint if exists barberias_ubicacion_completa;
alter table barberias add constraint barberias_ubicacion_completa check ((latitud is null) = (longitud is null));
create index if not exists barberias_barrio on barberias (barrio_id);

-- /barrios queda reservado (no puede ser la dirección de una barbería).
alter table barberias drop constraint if exists barberias_slug_libre;
alter table barberias add constraint barberias_slug_libre check (slug not in (
  'panel', 'ingresar', 'cita', 'reservar', 'tarjeta', 'admin', 'api', 'icon', 'manifest', 'qr', 'barrios'
));

-- Los barrios con cuántas barberías activas tiene cada uno.
create function barrios_con_barberias()
returns table (slug text, nombre text, ciudad text, barberias bigint)
language sql stable security definer set search_path = public as $$
  select z.slug, z.nombre, z.ciudad, count(b.id)
  from barrios z
  left join barberias b on b.barrio_id = z.id and b.activa
  group by z.id
  order by z.ciudad, z.nombre
$$;

-- Las barberías activas de un barrio: dónde están, sus estrellas y si están
-- abiertas ahora (según su horario de hoy y los días cerrados).
-- estado: 'abierta', 'descanso' o 'cerrada'.
create function barberias_del_barrio(p_slug text)
returns table (
  slug text, nombre text, direccion text, telefono text,
  latitud double precision, longitud double precision,
  promedio numeric, calificaciones bigint,
  estado text, abre time, cierra time
)
language sql stable security definer set search_path = public as $$
  with ahora as (
    select (now() at time zone 'America/Bogota') as t
  )
  select b.slug, n.nombre, n.direccion, n.telefono_whatsapp,
         b.latitud, b.longitud,
         k.promedio, coalesce(k.cantidad, 0),
         case
           when h.abierto is not true then 'cerrada'
           when a.t::time < h.abre or a.t::time >= h.cierra then 'cerrada'
           -- Cerrada si todos los barberos activos tienen el momento bloqueado.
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
  from barrios z
  join barberias b on b.barrio_id = z.id and b.activa
  join negocio n on n.barberia_id = b.id
  cross join ahora a
  left join horario_negocio h
    on h.barberia_id = b.id and h.dia_semana = extract(dow from a.t)::int
  left join lateral (
    select round(avg(c.estrellas), 1) as promedio, count(*) as cantidad
    from calificaciones c where c.barberia_id = b.id
  ) k on true
  where z.slug = p_slug
  order by k.promedio desc nulls last, n.nombre
$$;

revoke execute on function barrios_con_barberias() from public;
revoke execute on function barberias_del_barrio(text) from public;
grant  execute on function barrios_con_barberias() to anon, authenticated;
grant  execute on function barberias_del_barrio(text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
