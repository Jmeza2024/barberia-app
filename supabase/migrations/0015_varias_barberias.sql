-- =====================================================================
-- Varias barberías en un mismo sistema
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Se corre UNA sola vez. Si algo falla, no se cambia nada (begin/commit).
--
-- Qué hace:
-- 1. Crea la tabla "barberias". Cada barbería tiene su dirección corta
--    (slug, ej. "navia"), su plan (estándar o personalizado) y, si paga
--    por eso, su logo y su foto de fondo.
-- 2. Todas las tablas (barberos, servicios, citas, ventas...) ganan la
--    columna barberia_id. Todo lo que ya existe queda en Navia.
-- 3. Las reglas de seguridad ahora separan las barberías: el dueño y los
--    barberos de una barbería solo ven y cambian lo de la suya.
-- 4. La base de datos tampoco deja mezclar: una cita de una barbería no
--    puede apuntar a un barbero o a un servicio de otra.
-- 5. Tabla "administradores": quien esté ahí (tú) maneja las barberías.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Barberías
-- ---------------------------------------------------------------------

create table barberias (
  id         uuid primary key default gen_random_uuid(),
  -- La parte de la dirección: tuapp.com/navia. Minúsculas, números y guiones.
  slug       text not null unique
               check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) between 3 and 40),
  -- estandar = fondo y logo de la app; personalizado = su logo y su fondo.
  plan       text not null default 'estandar' check (plan in ('estandar', 'personalizado')),
  logo_url   text,
  fondo_url  text,
  -- Si no paga, se desactiva: su página deja de recibir reservas.
  activa     boolean not null default true,
  creada_en  timestamptz not null default now()
);

-- Navia ya tiene su logo y su foto propios.
insert into barberias (slug, plan) values ('navia', 'personalizado');

-- Quienes manejan todas las barberías (el dueño del sistema).
create table administradores (
  usuario_id  uuid primary key references auth.users (id) on delete cascade
);

-- Si la tabla negocio está vacía, se crea la fila de Navia.
insert into negocio (nombre)
  select 'Navia Barber Studio' where not exists (select 1 from negocio);

-- ---------------------------------------------------------------------
-- 2. Cada tabla sabe de qué barbería es. Lo que ya existe queda en Navia.
-- ---------------------------------------------------------------------

do $$
declare
  t       text;
  v_navia uuid := (select id from barberias where slug = 'navia');
begin
  foreach t in array array[
    'negocio', 'horario_negocio', 'estilistas', 'servicios', 'estilista_servicios',
    'horarios', 'bloqueos', 'clientes', 'citas', 'productos', 'ventas',
    'detalle_venta', 'movimientos_inventario'
  ] loop
    execute format('alter table %I add column barberia_id uuid references barberias (id) on delete cascade', t);
    execute format('update %I set barberia_id = %L', t, v_navia);
    execute format('alter table %I alter column barberia_id set not null', t);
    execute format('create index on %I (barberia_id)', t);
  end loop;
end $$;

-- negocio: antes había una sola fila (id = 1); ahora una por barbería.
alter table negocio drop column id;
alter table negocio add primary key (barberia_id);

-- horario_negocio: un horario por barbería y por día.
alter table horario_negocio drop constraint horario_negocio_pkey;
alter table horario_negocio add primary key (barberia_id, dia_semana);

-- Un mismo celular puede ser cliente de dos barberías distintas.
do $$
declare c text;
begin
  select con.conname into c
  from pg_constraint con
  where con.conrelid = 'clientes'::regclass and con.contype = 'u'
    and con.conkey = array[(select attnum from pg_attribute
                            where attrelid = 'clientes'::regclass and attname = 'telefono')];
  if c is not null then
    execute format('alter table clientes drop constraint %I', c);
  end if;
end $$;
alter table clientes add constraint clientes_barberia_telefono_key unique (barberia_id, telefono);

-- ---------------------------------------------------------------------
-- 3. Funciones de ayuda: ¿de qué barbería es quien está conectado?
-- ---------------------------------------------------------------------

create function mi_barberia_id() returns uuid
language sql stable security definer set search_path = public as $$
  select barberia_id from estilistas where usuario_id = auth.uid() and activo
$$;

create function soy_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administradores where usuario_id = auth.uid())
$$;

-- Lo que el equipo crea desde el panel queda solo en su barbería.
do $$
declare t text;
begin
  foreach t in array array[
    'estilistas', 'servicios', 'estilista_servicios', 'horarios', 'bloqueos', 'clientes',
    'citas', 'productos', 'ventas', 'detalle_venta', 'movimientos_inventario'
  ] loop
    execute format('alter table %I alter column barberia_id set default mi_barberia_id()', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------
-- 4. Nada se mezcla entre barberías: cada relación revisa que las dos
--    filas sean de la misma barbería.
-- ---------------------------------------------------------------------

alter table estilistas add unique (barberia_id, id);
alter table servicios  add unique (barberia_id, id);
alter table clientes   add unique (barberia_id, id);
alter table citas      add unique (barberia_id, id);
alter table productos  add unique (barberia_id, id);
alter table ventas     add unique (barberia_id, id);

alter table estilista_servicios
  add foreign key (barberia_id, estilista_id) references estilistas (barberia_id, id) on delete cascade,
  add foreign key (barberia_id, servicio_id)  references servicios  (barberia_id, id) on delete cascade;
alter table horarios
  add foreign key (barberia_id, estilista_id) references estilistas (barberia_id, id) on delete cascade;
alter table bloqueos
  add foreign key (barberia_id, estilista_id) references estilistas (barberia_id, id) on delete cascade;
alter table citas
  add foreign key (barberia_id, estilista_id) references estilistas (barberia_id, id),
  add foreign key (barberia_id, servicio_id)  references servicios  (barberia_id, id),
  add foreign key (barberia_id, cliente_id)   references clientes   (barberia_id, id);
alter table ventas
  add foreign key (barberia_id, estilista_id) references estilistas (barberia_id, id),
  add foreign key (barberia_id, cliente_id)   references clientes   (barberia_id, id),
  add foreign key (barberia_id, cita_id)      references citas      (barberia_id, id);
alter table detalle_venta
  add foreign key (barberia_id, venta_id)     references ventas     (barberia_id, id) on delete cascade,
  add foreign key (barberia_id, servicio_id)  references servicios  (barberia_id, id),
  add foreign key (barberia_id, producto_id)  references productos  (barberia_id, id);
alter table movimientos_inventario
  add foreign key (barberia_id, producto_id)  references productos  (barberia_id, id) on delete cascade;

-- La lista pública de barberos ahora dice de qué barbería es cada uno.
create or replace view estilistas_publicos as
  select id, nombre, foto_url, barberia_id from estilistas where activo;
revoke all on estilistas_publicos from anon, authenticated;
grant select on estilistas_publicos to anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. Seguridad (RLS). Se borran las reglas viejas y se crean de nuevo.
--    "anon" = clientes sin cuenta (la página pública).
--    "authenticated" = el equipo conectado al panel: solo su barbería.
-- ---------------------------------------------------------------------

do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in (
      'negocio', 'horario_negocio', 'estilistas', 'servicios', 'estilista_servicios',
      'horarios', 'bloqueos', 'clientes', 'citas', 'productos', 'ventas',
      'detalle_venta', 'movimientos_inventario')
  loop
    execute format('drop policy %I on %I', p.policyname, p.tablename);
  end loop;
end $$;

alter table barberias       enable row level security;
alter table administradores enable row level security;

-- Barberías: el público ve las activas; el equipo, la suya; tú, todas.
create policy "publico ve barberias activas" on barberias for select to anon using (activa);
create policy "equipo ve su barberia" on barberias for select to authenticated
  using (id = (select mi_barberia_id()) or (select soy_admin()));
create policy "admin maneja barberias" on barberias for all to authenticated
  using ((select soy_admin())) with check ((select soy_admin()));
revoke all on barberias from anon;
grant select on barberias to anon;
-- administradores: sin reglas, nadie la lee ni la cambia desde la app.
revoke all on administradores from anon, authenticated;

-- Datos del negocio (nombre, dirección, WhatsApp...).
create policy "publico ve negocio" on negocio for select to anon using (true);
create policy "equipo ve su negocio" on negocio for select to authenticated
  using (barberia_id = (select mi_barberia_id()) or (select soy_admin()));
create policy "dueno edita su negocio" on negocio for update to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

-- Horario del negocio: se cambia solo con guardar_horario().
create policy "publico ve horario negocio" on horario_negocio for select to anon using (true);
create policy "equipo ve su horario negocio" on horario_negocio for select to authenticated
  using (barberia_id = (select mi_barberia_id()));

-- Barberos: cada uno ve su ficha; el dueño ve y edita las de su barbería.
create policy "ver estilistas" on estilistas for select to authenticated
  using (barberia_id = (select mi_barberia_id()) and (usuario_id = auth.uid() or (select soy_dueno())));
create policy "dueno edita estilistas" on estilistas for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

-- Servicios: el público ve los activos; el equipo, los de su barbería.
create policy "publico ve servicios" on servicios for select to anon using (activo);
create policy "equipo ve servicios" on servicios for select to authenticated
  using (barberia_id = (select mi_barberia_id()) and (activo or (select soy_dueno())));
create policy "dueno edita servicios" on servicios for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

-- Qué servicio hace cada barbero, y en qué horario.
create policy "publico ve relacion" on estilista_servicios for select to anon using (true);
create policy "equipo ve relacion" on estilista_servicios for select to authenticated
  using (barberia_id = (select mi_barberia_id()));
create policy "dueno edita relacion" on estilista_servicios for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

create policy "publico ve horarios" on horarios for select to anon using (true);
create policy "equipo ve horarios" on horarios for select to authenticated
  using (barberia_id = (select mi_barberia_id()));
create policy "dueno edita horarios" on horarios for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

-- Bloqueos, citas y ventas: el barbero los suyos, el dueño los de su barbería.
create policy "bloqueos propios" on bloqueos for all to authenticated
  using (barberia_id = (select mi_barberia_id())
         and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())))
  with check (barberia_id = (select mi_barberia_id())
              and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())));

create policy "citas propias" on citas for all to authenticated
  using (barberia_id = (select mi_barberia_id())
         and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())))
  with check (barberia_id = (select mi_barberia_id())
              and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())));

create policy "ventas propias" on ventas for all to authenticated
  using (barberia_id = (select mi_barberia_id())
         and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())))
  with check (barberia_id = (select mi_barberia_id())
              and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())));

create policy "detalle de ventas propias" on detalle_venta for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and exists (
           select 1 from ventas v where v.id = venta_id
           and (v.estilista_id = (select mi_estilista_id()) or (select soy_dueno()))))
  with check (barberia_id = (select mi_barberia_id()) and exists (
           select 1 from ventas v where v.id = venta_id
           and (v.estilista_id = (select mi_estilista_id()) or (select soy_dueno()))));

-- Clientes: todo el equipo de la barbería.
create policy "equipo ve clientes" on clientes for all to authenticated
  using (barberia_id = (select mi_barberia_id()))
  with check (barberia_id = (select mi_barberia_id()));

-- Productos: el equipo los ve; el dueño los edita y ve el inventario.
create policy "equipo ve productos" on productos for select to authenticated
  using (barberia_id = (select mi_barberia_id()));
create policy "dueno edita productos" on productos for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));
create policy "dueno ve inventario" on movimientos_inventario for all to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()))
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

-- ---------------------------------------------------------------------
-- 6. Funciones: cada una trabaja solo dentro de una barbería.
-- ---------------------------------------------------------------------

-- Al marcar una cita "atendida" se crea su venta (en la barbería de la cita).
create or replace function crear_venta_de_cita() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_venta_id uuid;
  v_precio   numeric(12, 2);
begin
  if new.estado = 'atendida' and old.estado is distinct from 'atendida'
     and not exists (select 1 from ventas where cita_id = new.id) then
    select case when new.gratis then 0 else precio end into v_precio
    from servicios where id = new.servicio_id;

    insert into ventas (barberia_id, estilista_id, cita_id, cliente_id)
    values (new.barberia_id, new.estilista_id, new.id, new.cliente_id)
    returning id into v_venta_id;

    insert into detalle_venta (barberia_id, venta_id, tipo, servicio_id, precio_unitario)
    values (new.barberia_id, v_venta_id, 'servicio', new.servicio_id, v_precio);
  end if;
  return new;
end;
$$;

-- Cada línea suma al total; si es producto, baja el inventario.
create or replace function procesar_detalle_venta() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update ventas set total = total + new.cantidad * new.precio_unitario
  where id = new.venta_id;

  if new.tipo = 'producto' then
    update productos set existencias = existencias - new.cantidad
    where id = new.producto_id;

    insert into movimientos_inventario (barberia_id, producto_id, cantidad, motivo)
    values (new.barberia_id, new.producto_id, -new.cantidad, 'venta');
  end if;
  return new;
end;
$$;

-- Horas libres para reservar. La barbería sale del servicio elegido.
create or replace function horas_disponibles(
  p_servicio   uuid,
  p_fecha      date,
  p_estilista  uuid default null
) returns table (estilista_id uuid, inicio timestamptz)
language sql stable security definer set search_path = public as $$
  with
  srv as (
    select s.barberia_id, make_interval(mins => s.duracion_min) as duracion,
           n.minutos_anticipacion, n.dias_para_reservar
    from servicios s
    join barberias b on b.id = s.barberia_id and b.activa
    join negocio n   on n.barberia_id = s.barberia_id
    where s.id = p_servicio and s.activo
  ),
  candidatos as (
    select h.estilista_id, gs as inicio, srv.duracion
    from horarios h
    join srv                    on srv.barberia_id = h.barberia_id
    join estilistas e           on e.id = h.estilista_id and e.activo
    join estilista_servicios es on es.estilista_id = h.estilista_id
                               and es.servicio_id = p_servicio
    cross join lateral generate_series(
      ((p_fecha + h.hora_inicio) at time zone 'America/Bogota'),
      ((p_fecha + h.hora_fin)    at time zone 'America/Bogota') - srv.duracion,
      srv.duracion
    ) as gs
    where h.dia_semana = extract(dow from p_fecha)
      and (p_estilista is null or h.estilista_id = p_estilista)
  )
  select c.estilista_id, c.inicio
  from candidatos c, srv
  where c.inicio >= now() + make_interval(mins => srv.minutos_anticipacion)
    and p_fecha <= (now() at time zone 'America/Bogota')::date + srv.dias_para_reservar
    and not exists (
      select 1 from citas ci
      where ci.estilista_id = c.estilista_id
        and ci.estado in ('confirmada', 'atendida')
        and tstzrange(ci.inicio, ci.fin) && tstzrange(c.inicio, c.inicio + c.duracion)
    )
    and not exists (
      select 1 from bloqueos b
      where b.estilista_id = c.estilista_id
        and tstzrange(b.inicio, b.fin) && tstzrange(c.inicio, c.inicio + c.duracion)
    )
  order by c.inicio, c.estilista_id
$$;

-- Todas las horas del día, con las reservadas marcadas.
create or replace function horas_del_dia(
  p_servicio   uuid,
  p_fecha      date,
  p_estilista  uuid default null
) returns table (inicio timestamptz, reservada boolean)
language sql stable security definer set search_path = public as $$
  with
  srv as (
    select s.barberia_id, make_interval(mins => s.duracion_min) as duracion,
           n.minutos_anticipacion, n.dias_para_reservar
    from servicios s
    join barberias b on b.id = s.barberia_id and b.activa
    join negocio n   on n.barberia_id = s.barberia_id
    where s.id = p_servicio and s.activo
  ),
  candidatos as (
    select h.estilista_id, gs as inicio, srv.duracion
    from horarios h
    join srv                    on srv.barberia_id = h.barberia_id
    join estilistas e           on e.id = h.estilista_id and e.activo
    join estilista_servicios es on es.estilista_id = h.estilista_id
                               and es.servicio_id = p_servicio
    cross join lateral generate_series(
      ((p_fecha + h.hora_inicio) at time zone 'America/Bogota'),
      ((p_fecha + h.hora_fin)    at time zone 'America/Bogota') - srv.duracion,
      srv.duracion
    ) as gs
    where h.dia_semana = extract(dow from p_fecha)
      and (p_estilista is null or h.estilista_id = p_estilista)
  ),
  marcadas as (
    select
      c.inicio,
      exists (
        select 1 from citas ci
        where ci.estilista_id = c.estilista_id
          and ci.estado in ('confirmada', 'atendida')
          and tstzrange(ci.inicio, ci.fin) && tstzrange(c.inicio, c.inicio + c.duracion)
      ) as con_cita,
      exists (
        select 1 from bloqueos b
        where b.estilista_id = c.estilista_id
          and tstzrange(b.inicio, b.fin) && tstzrange(c.inicio, c.inicio + c.duracion)
      ) as bloqueada
    from candidatos c, srv
    where c.inicio >= now() + make_interval(mins => srv.minutos_anticipacion)
      and p_fecha <= (now() at time zone 'America/Bogota')::date + srv.dias_para_reservar
  )
  select m.inicio, bool_and(m.con_cita or m.bloqueada) as reservada
  from marcadas m
  group by m.inicio
  having bool_or(not m.bloqueada)
  order by m.inicio
$$;

-- Guarda una cita en la barbería del servicio elegido.
create or replace function reservar_cita(
  p_servicio   uuid,
  p_inicio     timestamptz,
  p_nombre     text,
  p_telefono   text,
  p_estilista  uuid default null,
  p_nota       text default null
) returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  v_telefono  text := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
  v_barberia  uuid;
  v_estilista uuid;
  v_duracion  int;
  v_cliente   uuid;
  v_codigo    text;
begin
  if length(trim(coalesce(p_nombre, ''))) < 2 then
    raise exception 'Escribe tu nombre';
  end if;
  if length(trim(p_nombre)) > 60 then
    raise exception 'El nombre es muy largo';
  end if;
  if length(v_telefono) < 7 or length(v_telefono) > 15 then
    raise exception 'Escribe un teléfono válido';
  end if;
  if length(coalesce(p_nota, '')) > 300 then
    raise exception 'La nota es muy larga (máximo 300 letras)';
  end if;

  select s.barberia_id, s.duracion_min into v_barberia, v_duracion
  from servicios s join barberias b on b.id = s.barberia_id and b.activa
  where s.id = p_servicio and s.activo;
  if v_barberia is null then
    raise exception 'Ese servicio no está disponible';
  end if;

  -- Máximo 3 citas pendientes por teléfono en esta barbería.
  if (select count(*) from citas c join clientes cl on cl.id = c.cliente_id
      where c.barberia_id = v_barberia
        and right(cl.telefono, 10) = right(v_telefono, 10)
        and c.estado = 'confirmada' and c.inicio > now()) >= 3 then
    raise exception 'Ya tienes 3 citas pendientes. Para otra, llama o escribe a la barbería';
  end if;

  -- Volvemos a revisar que la hora siga libre (otro cliente pudo tomarla).
  select h.estilista_id into v_estilista
  from horas_disponibles(p_servicio, (p_inicio at time zone 'America/Bogota')::date, p_estilista) h
  where h.inicio = p_inicio
  limit 1;

  if v_estilista is null then
    raise exception 'Esa hora ya no está disponible, elige otra';
  end if;

  -- Si el teléfono ya existe en esta barbería, es el mismo cliente.
  insert into clientes (barberia_id, nombre, telefono)
  values (v_barberia, trim(p_nombre), v_telefono)
  on conflict (barberia_id, telefono) do update set nombre = excluded.nombre
  returning id into v_cliente;

  insert into citas (barberia_id, cliente_id, estilista_id, servicio_id, inicio, fin, nota)
  values (v_barberia, v_cliente, v_estilista, p_servicio, p_inicio,
          p_inicio + make_interval(mins => v_duracion), nullif(trim(p_nota), ''))
  returning codigo_cancelacion into v_codigo;

  return v_codigo;
exception
  when exclusion_violation then
    raise exception 'Esa hora ya no está disponible, elige otra';
end;
$$;

-- Horas libres para el equipo: solo con barberos de su propia barbería.
create or replace function horas_libres_equipo(
  p_servicio      uuid,
  p_fecha         date,
  p_estilista     uuid,
  p_excluir_cita  uuid default null
) returns table (inicio timestamptz)
language sql stable security definer set search_path = public as $$
  with
  srv as (
    select make_interval(mins => duracion_min) as duracion
    from servicios
    where id = p_servicio and barberia_id = mi_barberia_id()
  ),
  candidatos as (
    select gs as inicio, srv.duracion
    from horarios h
    cross join srv
    cross join lateral generate_series(
      ((p_fecha + h.hora_inicio) at time zone 'America/Bogota'),
      ((p_fecha + h.hora_fin)    at time zone 'America/Bogota') - srv.duracion,
      srv.duracion
    ) as gs
    where h.estilista_id = p_estilista
      and h.barberia_id = mi_barberia_id()
      and h.dia_semana = extract(dow from p_fecha)
  )
  select c.inicio
  from candidatos c
  where c.inicio > now()
    and not exists (
      select 1 from citas ci
      where ci.estilista_id = p_estilista
        and ci.id is distinct from p_excluir_cita
        and ci.estado in ('confirmada', 'atendida')
        and tstzrange(ci.inicio, ci.fin) && tstzrange(c.inicio, c.inicio + c.duracion)
    )
    and not exists (
      select 1 from bloqueos b
      where b.estilista_id = p_estilista
        and tstzrange(b.inicio, b.fin) && tstzrange(c.inicio, c.inicio + c.duracion)
    )
  order by c.inicio
$$;

-- Anular una venta: solo de la propia barbería.
create or replace function anular_venta(p_venta uuid) returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_venta  ventas;
  v_linea  detalle_venta;
  v_puede  boolean;
begin
  select * into v_venta from ventas where id = p_venta and barberia_id = mi_barberia_id();
  if v_venta.id is null then
    raise exception 'Esa venta no existe';
  end if;

  v_puede := coalesce(soy_dueno(), false) or coalesce(
    v_venta.estilista_id = mi_estilista_id()
    and (v_venta.fecha_hora at time zone 'America/Bogota')::date
        = (now() at time zone 'America/Bogota')::date,
    false);

  if not v_puede then
    raise exception 'Solo el dueño puede anular esta venta';
  end if;

  for v_linea in select * from detalle_venta where venta_id = p_venta and tipo = 'producto' loop
    update productos set existencias = existencias + v_linea.cantidad where id = v_linea.producto_id;
    insert into movimientos_inventario (barberia_id, producto_id, cantidad, motivo)
    values (v_venta.barberia_id, v_linea.producto_id, v_linea.cantidad, 'venta anulada');
  end loop;

  delete from ventas where id = p_venta;

  if v_venta.cita_id is not null then
    update citas set estado = 'confirmada' where id = v_venta.cita_id;
  end if;
end;
$$;

-- La tarjeta de cortes. datos_tarjeta es interna (la usan otras funciones);
-- tarjeta_de es la que llama el panel, y solo con clientes de su barbería.
create function datos_tarjeta(p_cliente uuid)
returns table (sellos int, meta int, gratis_disponibles int, cortes_pagados int)
language sql stable security definer set search_path = public as $$
  with n as (
    select ne.cortes_para_premio as meta
    from clientes cl join negocio ne on ne.barberia_id = cl.barberia_id
    where cl.id = p_cliente
  ), c as (
    select
      count(*) filter (where estado = 'atendida' and not gratis)::int as pagados,
      count(*) filter (where gratis and estado in ('confirmada', 'atendida'))::int as usados
    from citas where cliente_id = p_cliente
  )
  select (c.pagados % n.meta)::int,
         n.meta,
         greatest(c.pagados / n.meta - c.usados, 0)::int,
         c.pagados
  from c, n
$$;

create or replace function tarjeta_de(p_cliente uuid)
returns table (sellos int, meta int, gratis_disponibles int, cortes_pagados int)
language sql stable security definer set search_path = public as $$
  select t.* from datos_tarjeta(p_cliente) t
  where exists (select 1 from clientes where id = p_cliente and barberia_id = mi_barberia_id())
$$;

create or replace function aplicar_corte_gratis() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select gratis_disponibles from datos_tarjeta(new.cliente_id)) > 0 then
    new.gratis := true;
  end if;
  return new;
end;
$$;

create or replace function ver_cita(p_codigo text)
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
  gratis_disponibles  int
)
language sql stable security definer set search_path = public as $$
  select s.nombre, s.precio, e.nombre, cl.nombre, c.inicio, c.fin, c.estado, c.gratis,
         t.sellos, t.meta, t.gratis_disponibles
  from citas c
  join servicios  s  on s.id  = c.servicio_id
  join estilistas e  on e.id  = c.estilista_id
  join clientes   cl on cl.id = c.cliente_id
  cross join lateral datos_tarjeta(c.cliente_id) t
  where c.codigo_cancelacion = p_codigo
$$;

-- "Mi tarjeta" y los productos de la página de inicio: ahora se pide la barbería.
drop function ver_tarjeta(text);
create function ver_tarjeta(p_barberia uuid, p_telefono text)
returns table (nombre text, sellos int, meta int, gratis_disponibles int, gratis_reservado boolean)
language sql stable security definer set search_path = public as $$
  select split_part(cl.nombre, ' ', 1), t.sellos, t.meta, t.gratis_disponibles,
         exists (select 1 from citas c where c.cliente_id = cl.id and c.gratis
                 and c.estado = 'confirmada')
  from clientes cl
  cross join lateral datos_tarjeta(cl.id) t
  where cl.barberia_id = p_barberia
    and length(regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g')) >= 7
    and right(cl.telefono, 10) = right(regexp_replace(p_telefono, '\D', '', 'g'), 10)
  limit 1
$$;

drop function productos_a_la_venta();
create function productos_a_la_venta(p_barberia uuid)
returns table (id uuid, nombre text, precio numeric, agotado boolean)
language sql stable security definer set search_path = public as $$
  select p.id, p.nombre, p.precio_venta, p.existencias <= 0
  from productos p
  where p.activo and p.barberia_id = p_barberia
  order by p.nombre
$$;

-- Horario: el dueño solo cambia el de su barbería.
create or replace function aplicar_horario_a(p_estilista uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_barberia uuid := mi_barberia_id();
begin
  if not coalesce(soy_dueno(), false)
     or not exists (select 1 from estilistas where id = p_estilista and barberia_id = v_barberia) then
    raise exception 'Solo el dueño puede cambiar el horario';
  end if;
  delete from horarios where estilista_id = p_estilista;
  insert into horarios (barberia_id, estilista_id, dia_semana, hora_inicio, hora_fin)
    select v_barberia, p_estilista, h.dia_semana, t.inicio, t.fin
    from horario_negocio h
    cross join lateral (
      select h.abre as inicio, coalesce(h.descanso_inicio, h.cierra) as fin
      union all
      select h.descanso_fin, h.cierra where h.descanso_fin is not null
    ) as t
    where h.abierto and h.barberia_id = v_barberia;
end;
$$;

create or replace function guardar_horario(p_dias jsonb)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_dia      jsonb;
  v_barbero  uuid;
  v_barberia uuid := mi_barberia_id();
begin
  if not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede cambiar el horario';
  end if;

  for v_dia in select * from jsonb_array_elements(p_dias) loop
    update horario_negocio set
      abierto         = (v_dia->>'abierto')::boolean,
      abre            = (v_dia->>'abre')::time,
      cierra          = (v_dia->>'cierra')::time,
      descanso_inicio = nullif(v_dia->>'descanso_inicio', '')::time,
      descanso_fin    = nullif(v_dia->>'descanso_fin', '')::time
    where barberia_id = v_barberia and dia_semana = (v_dia->>'dia')::int;
  end loop;

  if not exists (select 1 from horario_negocio where barberia_id = v_barberia and abierto) then
    raise exception 'Deja al menos un día abierto';
  end if;

  for v_barbero in select id from estilistas where activo and barberia_id = v_barberia loop
    perform aplicar_horario_a(v_barbero);
  end loop;

  update negocio set
    hora_apertura = (select min(abre)   from horario_negocio where barberia_id = v_barberia and abierto),
    hora_cierre   = (select max(cierra) from horario_negocio where barberia_id = v_barberia and abierto)
  where barberia_id = v_barberia;
end;
$$;

-- Cerrar y abrir días: solo con barberos de la propia barbería.
create or replace function cerrar_dia(
  p_fecha     date,
  p_estilista uuid default null,
  p_motivo    text default null,
  p_cancelar  boolean default true
) returns table (cita_id uuid, cliente text, telefono text, servicio text, barbero text, inicio timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_desde    timestamptz := p_fecha::timestamp at time zone 'America/Bogota';
  v_hasta    timestamptz := (p_fecha + 1)::timestamp at time zone 'America/Bogota';
  v_motivo   text := nullif(left(trim(coalesce(p_motivo, '')), 100), '');
  v_barberia uuid := mi_barberia_id();
begin
  if v_barberia is null then
    raise exception 'Inicia sesión para cerrar un día';
  end if;
  if p_estilista is null and not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede cerrar toda la barbería';
  end if;
  if p_estilista is not null
     and not coalesce(soy_dueno(), false)
     and p_estilista is distinct from mi_estilista_id() then
    raise exception 'Solo puedes cerrar tus propios días';
  end if;
  if p_estilista is not null
     and not exists (select 1 from estilistas where id = p_estilista and barberia_id = v_barberia) then
    raise exception 'Ese barbero no existe';
  end if;
  if p_fecha < (now() at time zone 'America/Bogota')::date then
    raise exception 'Ese día ya pasó';
  end if;

  insert into bloqueos (barberia_id, estilista_id, inicio, fin, motivo)
    select v_barberia, e.id, v_desde, v_hasta, coalesce(v_motivo, 'Día cerrado')
    from estilistas e
    where e.activo and e.barberia_id = v_barberia
      and (p_estilista is null or e.id = p_estilista)
      and not exists (
        select 1 from bloqueos b
        where b.estilista_id = e.id and b.inicio <= v_desde and b.fin >= v_hasta
      );

  if p_cancelar then
    return query
      with canceladas as (
        update citas c set estado = 'cancelada'
        where c.barberia_id = v_barberia
          and c.estado = 'confirmada'
          and c.inicio >= v_desde and c.inicio < v_hasta
          and (p_estilista is null or c.estilista_id = p_estilista)
        returning c.id, c.cliente_id, c.servicio_id, c.estilista_id, c.inicio
      )
      select ca.id, cl.nombre, cl.telefono, s.nombre, e.nombre, ca.inicio
      from canceladas ca
      join clientes cl   on cl.id = ca.cliente_id
      join servicios s   on s.id = ca.servicio_id
      join estilistas e  on e.id = ca.estilista_id
      order by ca.inicio;
  end if;
end;
$$;

create or replace function abrir_dia(p_fecha date, p_estilista uuid default null)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_desde    timestamptz := p_fecha::timestamp at time zone 'America/Bogota';
  v_hasta    timestamptz := (p_fecha + 1)::timestamp at time zone 'America/Bogota';
  v_barberia uuid := mi_barberia_id();
begin
  if v_barberia is null then
    raise exception 'Inicia sesión para abrir un día';
  end if;
  if p_estilista is null and not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede abrir toda la barbería';
  end if;
  if p_estilista is not null
     and not coalesce(soy_dueno(), false)
     and p_estilista is distinct from mi_estilista_id() then
    raise exception 'Solo puedes abrir tus propios días';
  end if;

  delete from bloqueos b
  where b.barberia_id = v_barberia
    and b.inicio = v_desde and b.fin = v_hasta
    and (p_estilista is null or b.estilista_id = p_estilista);
end;
$$;

-- ---------------------------------------------------------------------
-- 7. Permisos de las funciones
-- ---------------------------------------------------------------------

revoke execute on function mi_barberia_id()                from public, anon;
revoke execute on function soy_admin()                     from public, anon;
revoke execute on function datos_tarjeta(uuid)             from public, anon, authenticated;
revoke execute on function tarjeta_de(uuid)                from public, anon;
revoke execute on function ver_tarjeta(uuid, text)         from public;
revoke execute on function productos_a_la_venta(uuid)      from public;
grant  execute on function mi_barberia_id()                to authenticated;
grant  execute on function soy_admin()                     to authenticated;
grant  execute on function tarjeta_de(uuid)                to authenticated;
grant  execute on function ver_tarjeta(uuid, text)         to anon, authenticated;
grant  execute on function productos_a_la_venta(uuid)      to anon, authenticated;

-- Que la app vea los cambios de una vez.
notify pgrst, 'reload schema';

commit;
