-- =====================================================================
-- Cada barbería con su propia dirección (tuapp.com/navia)
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0015_varias_barberias.sql. Se puede correr más de una vez.
--
-- 1. "Mi cita" ahora dice de qué barbería es la cita, para que el botón
--    "Volver al inicio" lleve a la página de esa barbería.
-- 2. Hay direcciones que ya usa la app (panel, ingresar, cita...): ninguna
--    barbería puede llamarse así.
-- =====================================================================

begin;

drop function if exists ver_cita(text);
create function ver_cita(p_codigo text)
returns table (
  servicio            text,
  precio              numeric,
  estilista           text,
  cliente             text,
  inicio              timestamptz,
  fin                 timestamptz,
  estado              text,
  gratis              boolean,
  sellos              int,
  meta                int,
  gratis_disponibles  int,
  barberia            text
)
language sql stable security definer set search_path = public as $$
  select s.nombre, s.precio, e.nombre, cl.nombre, c.inicio, c.fin, c.estado, c.gratis,
         t.sellos, t.meta, t.gratis_disponibles, b.slug
  from citas c
  join servicios  s  on s.id  = c.servicio_id
  join estilistas e  on e.id  = c.estilista_id
  join clientes   cl on cl.id = c.cliente_id
  join barberias  b  on b.id  = c.barberia_id
  cross join lateral datos_tarjeta(c.cliente_id) t
  where c.codigo_cancelacion = p_codigo
$$;
grant execute on function ver_cita(text) to anon, authenticated;

alter table barberias drop constraint if exists barberias_slug_libre;
alter table barberias add constraint barberias_slug_libre check (slug not in (
  'panel', 'ingresar', 'cita', 'reservar', 'tarjeta', 'admin', 'api', 'icon', 'manifest', 'qr'
));

notify pgrst, 'reload schema';

commit;
