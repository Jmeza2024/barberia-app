-- =====================================================================
-- Panel de administrador: crear barberías y manejarlas
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0016. Se puede correr más de una vez.
--
-- Al final de este archivo hay una línea para hacerte administrador:
-- cambia el correo por el tuyo ANTES de darle Run.
-- =====================================================================

begin;

-- Lista de barberías para el panel de administrador, con su dueño y cuánto se usan.
create or replace function listar_barberias()
returns table (
  id            uuid,
  slug          text,
  nombre        text,
  plan          text,
  activa        boolean,
  creada_en     timestamptz,
  dueno         text,
  correo_dueno  text,
  barberos      bigint,
  citas_mes     bigint
)
language sql stable security definer set search_path = public as $$
  select b.id, b.slug, n.nombre, b.plan, b.activa, b.creada_en,
         d.nombre, u.email::text,
         (select count(*) from estilistas e where e.barberia_id = b.id and e.activo),
         (select count(*) from citas c where c.barberia_id = b.id
            and c.inicio >= now() - interval '30 days' and c.estado <> 'cancelada')
  from barberias b
  left join negocio n on n.barberia_id = b.id
  left join lateral (
    select e.nombre, e.usuario_id from estilistas e
    where e.barberia_id = b.id and e.rol = 'dueno'
    order by e.creado_en limit 1
  ) d on true
  left join auth.users u on u.id = d.usuario_id
  where coalesce(soy_admin(), false)
  order by b.creada_en
$$;

-- Crea una barbería lista para usar: sus datos, su horario (lunes a sábado
-- de 8 a 8 con pausa de 12 a 1), el dueño y dos servicios de ejemplo que
-- el dueño puede cambiar. La cuenta del dueño (correo y contraseña) la crea
-- la app antes de llamar esta función.
create or replace function crear_barberia(
  p_slug           text,
  p_nombre         text,
  p_plan           text,
  p_dueno_usuario  uuid,
  p_dueno_nombre   text
) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  v_barberia uuid;
  v_dueno    uuid;
begin
  if not coalesce(soy_admin(), false) then
    raise exception 'Solo el administrador puede crear barberías';
  end if;
  if length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Escribe el nombre de la barbería';
  end if;
  if exists (select 1 from barberias where slug = p_slug) then
    raise exception 'Ya hay una barbería con la dirección %', p_slug;
  end if;

  insert into barberias (slug, plan) values (p_slug, coalesce(p_plan, 'estandar'))
  returning id into v_barberia;

  insert into negocio (barberia_id, nombre, hora_apertura, hora_cierre)
  values (v_barberia, trim(p_nombre), '08:00', '20:00');

  insert into horario_negocio (barberia_id, dia_semana, abierto, descanso_inicio, descanso_fin)
    select v_barberia, d, d between 1 and 6, '12:00', '13:00' from generate_series(0, 6) as d;

  insert into estilistas (barberia_id, usuario_id, nombre, rol, porcentaje_comision)
  values (v_barberia, p_dueno_usuario, trim(p_dueno_nombre), 'dueno', 0)
  returning id into v_dueno;

  insert into servicios (barberia_id, nombre, categoria, precio, duracion_min) values
    (v_barberia, 'Corte',            'Cortes', 20000, 45),
    (v_barberia, 'Arreglo de barba', 'Barba',  12000, 20);

  insert into estilista_servicios (barberia_id, estilista_id, servicio_id)
    select v_barberia, v_dueno, s.id from servicios s where s.barberia_id = v_barberia;

  insert into horarios (barberia_id, estilista_id, dia_semana, hora_inicio, hora_fin)
    select v_barberia, v_dueno, h.dia_semana, t.inicio, t.fin
    from horario_negocio h
    cross join lateral (
      select h.abre as inicio, coalesce(h.descanso_inicio, h.cierra) as fin
      union all
      select h.descanso_fin, h.cierra where h.descanso_fin is not null
    ) as t
    where h.barberia_id = v_barberia and h.abierto;

  return v_barberia;
end;
$$;

revoke execute on function listar_barberias()                          from public, anon;
revoke execute on function crear_barberia(text, text, text, uuid, text) from public, anon;
grant  execute on function listar_barberias()                          to authenticated;
grant  execute on function crear_barberia(text, text, text, uuid, text) to authenticated;

-- Hazte administrador: cambia el correo por el tuyo (el de tu cuenta en
-- Authentication > Users). Si todavía no tienes cuenta, créala allí primero.
insert into administradores (usuario_id)
  select id from auth.users where email = 'TU_CORREO@gmail.com'
on conflict do nothing;

notify pgrst, 'reload schema';

commit;
