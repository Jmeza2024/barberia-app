-- =====================================================================
-- Cierre de caja
--
-- El dueño cierra las ventas cuando quiera (cada día, semana o quincena).
-- Al cerrar se guarda lo que vendió cada barbero y su comisión con el %
-- de ese momento, se descuentan los vales (plata adelantada al barbero)
-- y se restan los gastos para ver la ganancia real.
--
-- Lo que queda en un cierre ya no se puede cambiar ni borrar, para que
-- las cuentas no se muevan después de pagarle a los barberos.
-- =====================================================================
begin;

-- ---------------------------------------------------------------------
-- 1. Tablas
-- ---------------------------------------------------------------------
create table cierres (
  id           uuid primary key default gen_random_uuid(),
  barberia_id  uuid not null default mi_barberia_id() references barberias (id) on delete cascade,
  desde        timestamptz,              -- null: desde el principio
  hasta        timestamptz not null,
  creado_en    timestamptz not null default now(),
  cortes       int not null default 0,
  servicios    numeric(12, 2) not null default 0,
  productos    numeric(12, 2) not null default 0,
  total        numeric(12, 2) not null default 0,
  comisiones   numeric(12, 2) not null default 0,
  vales        numeric(12, 2) not null default 0,
  gastos       numeric(12, 2) not null default 0,
  ganancia     numeric(12, 2) not null default 0  -- total − comisiones − gastos
);
create index cierres_barberia on cierres (barberia_id, hasta desc);

-- Lo que le toca a cada barbero en un cierre, con el % congelado.
create table cierre_barberos (
  id            uuid primary key default gen_random_uuid(),
  barberia_id   uuid not null references barberias (id) on delete cascade,
  cierre_id     uuid not null references cierres (id) on delete cascade,
  estilista_id  uuid not null references estilistas (id),
  nombre        text not null,
  porcentaje    numeric(5, 2) not null,
  cortes        int not null default 0,
  servicios     numeric(12, 2) not null default 0,
  productos     numeric(12, 2) not null default 0,
  total         numeric(12, 2) not null default 0,
  comision      numeric(12, 2) not null default 0,
  vales         numeric(12, 2) not null default 0,
  a_pagar       numeric(12, 2) not null default 0,  -- comisión − vales
  pagado_en     timestamptz,
  unique (cierre_id, estilista_id)
);
create index cierre_barberos_cierre on cierre_barberos (cierre_id);

-- Plata que se le adelanta a un barbero. Se descuenta en el próximo cierre.
create table vales (
  id            uuid primary key default gen_random_uuid(),
  barberia_id   uuid not null default mi_barberia_id() references barberias (id) on delete cascade,
  estilista_id  uuid not null references estilistas (id),
  monto         numeric(12, 2) not null check (monto > 0),
  nota          text check (char_length(nota) <= 120),
  creado_en     timestamptz not null default now(),
  cierre_id     uuid references cierres (id)
);
create index vales_pendientes on vales (barberia_id) where cierre_id is null;

-- Gastos del negocio: arriendo, luz, productos, etc.
create table gastos (
  id           uuid primary key default gen_random_uuid(),
  barberia_id  uuid not null default mi_barberia_id() references barberias (id) on delete cascade,
  concepto     text not null check (char_length(concepto) between 1 and 80),
  monto        numeric(12, 2) not null check (monto > 0),
  creado_en    timestamptz not null default now(),
  cierre_id    uuid references cierres (id)
);
create index gastos_pendientes on gastos (barberia_id) where cierre_id is null;

alter table ventas add column cierre_id uuid references cierres (id);
create index ventas_sin_cierre on ventas (barberia_id, fecha_hora) where cierre_id is null;

-- ---------------------------------------------------------------------
-- 2. Quién ve qué
-- ---------------------------------------------------------------------
alter table cierres         enable row level security;
alter table cierre_barberos enable row level security;
alter table vales           enable row level security;
alter table gastos          enable row level security;

-- Los cierres y gastos son del dueño. Se crean solo con cerrar_ventas().
create policy "dueno ve cierres" on cierres for select to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

-- Cada barbero ve su propia liquidación; el dueño ve todas.
create policy "ver liquidaciones" on cierre_barberos for select to authenticated
  using (barberia_id = (select mi_barberia_id())
         and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())));

-- Vales: el dueño los anota y borra; el barbero ve los suyos.
create policy "ver vales" on vales for select to authenticated
  using (barberia_id = (select mi_barberia_id())
         and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())));
create policy "dueno anota vales" on vales for insert to authenticated
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()) and cierre_id is null
              and exists (select 1 from estilistas e
                          where e.id = estilista_id and e.barberia_id = (select mi_barberia_id())));
create policy "dueno borra vales" on vales for delete to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

create policy "dueno ve gastos" on gastos for select to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));
create policy "dueno anota gastos" on gastos for insert to authenticated
  with check (barberia_id = (select mi_barberia_id()) and (select soy_dueno()) and cierre_id is null);
create policy "dueno borra gastos" on gastos for delete to authenticated
  using (barberia_id = (select mi_barberia_id()) and (select soy_dueno()));

grant select on cierres, cierre_barberos to authenticated;
grant select, insert, delete on vales, gastos to authenticated;

-- ---------------------------------------------------------------------
-- 3. Lo que ya se cerró no se toca
-- ---------------------------------------------------------------------
create function bloquear_si_cerrado() returns trigger
language plpgsql set search_path = public as $$
begin
  -- Borrar la barbería entera (en cascada) sí se permite.
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;
  end if;
  if old.cierre_id is not null then
    raise exception 'Esto ya está en un cierre de caja y no se puede cambiar';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger ventas_cerradas before update or delete on ventas
  for each row execute function bloquear_si_cerrado();
create trigger vales_cerrados before update or delete on vales
  for each row execute function bloquear_si_cerrado();
create trigger gastos_cerrados before update or delete on gastos
  for each row execute function bloquear_si_cerrado();

create function bloquear_detalle_cerrado() returns trigger
language plpgsql set search_path = public as $$
begin
  if tg_op = 'DELETE' and pg_trigger_depth() > 1 then
    return old;
  end if;
  if exists (select 1 from ventas
             where id in (case when tg_op = 'DELETE' then null else new.venta_id end,
                          case when tg_op = 'INSERT' then null else old.venta_id end)
               and cierre_id is not null) then
    raise exception 'Esta venta ya está en un cierre de caja y no se puede cambiar';
  end if;
  return coalesce(new, old);
end;
$$;

create trigger detalle_venta_cerrado before insert or update or delete on detalle_venta
  for each row execute function bloquear_detalle_cerrado();

-- ---------------------------------------------------------------------
-- 4. Lo que falta por cerrar
-- ---------------------------------------------------------------------
-- Desde cuándo cuenta el próximo cierre: el final del último cierre.
-- Si nunca se ha cerrado, la fecha que elija el dueño (p_desde).
create function inicio_pendiente(p_desde date default null) returns timestamptz
language sql stable set search_path = public as $$
  select coalesce(
    (select max(hasta) from cierres where barberia_id = mi_barberia_id()),
    p_desde::timestamp at time zone 'America/Bogota'
  )
$$;

-- Una fila por barbero con lo vendido entre dos momentos y sus vales sin cerrar.
-- p_inicio null: desde el principio.
create function pendiente_entre(p_inicio timestamptz, p_fin timestamptz)
returns table (
  estilista_id         uuid,
  nombre               text,
  porcentaje_comision  numeric,
  cortes               bigint,
  servicios            numeric,
  productos            numeric,
  total                numeric,
  vales                numeric
)
language sql stable set search_path = public as $$
  with
  lineas as (
    select v.estilista_id, d.tipo, d.cantidad, d.cantidad * d.precio_unitario as valor
    from ventas v
    join detalle_venta d on d.venta_id = v.id
    where v.barberia_id = mi_barberia_id()
      and v.cierre_id is null
      and v.fecha_hora < p_fin
      and (p_inicio is null or v.fecha_hora >= p_inicio)
  ),
  sumas as (
    select estilista_id,
           coalesce(sum(cantidad) filter (where tipo = 'servicio'), 0) as cortes,
           coalesce(sum(valor)    filter (where tipo = 'servicio'), 0) as servicios,
           coalesce(sum(valor)    filter (where tipo = 'producto'), 0) as productos
    from lineas
    group by estilista_id
  ),
  adelantos as (
    select estilista_id, sum(monto) as vales
    from vales
    where barberia_id = mi_barberia_id() and cierre_id is null
    group by estilista_id
  )
  select e.id, e.nombre, e.porcentaje_comision,
         coalesce(s.cortes, 0), coalesce(s.servicios, 0), coalesce(s.productos, 0),
         coalesce(s.servicios, 0) + coalesce(s.productos, 0),
         coalesce(a.vales, 0)
  from estilistas e
  left join sumas s on s.estilista_id = e.id
  left join adelantos a on a.estilista_id = e.id
  where e.barberia_id = mi_barberia_id()
    and (e.activo or s.estilista_id is not null or a.estilista_id is not null)
  order by 7 desc, e.nombre
$$;

-- Lo que falta por cerrar hasta ahora mismo.
create function pendiente_por_barbero(p_desde date default null)
returns table (
  estilista_id         uuid,
  nombre               text,
  porcentaje_comision  numeric,
  cortes               bigint,
  servicios            numeric,
  productos            numeric,
  total                numeric,
  vales                numeric
)
language sql stable set search_path = public as $$
  select * from pendiente_entre(inicio_pendiente(p_desde), now())
$$;

-- ---------------------------------------------------------------------
-- 5. Cerrar las ventas
-- ---------------------------------------------------------------------
create function cerrar_ventas(p_desde date default null) returns uuid
language plpgsql volatile security definer set search_path = public as $$
declare
  v_barberia uuid := mi_barberia_id();
  v_inicio   timestamptz;
  v_fin      timestamptz := now();
  v_cierre   uuid;
  v_gastos   numeric(12, 2);
begin
  if v_barberia is null or not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede cerrar las ventas';
  end if;

  -- Si el dueño toca dos veces, el segundo espera al primero.
  perform pg_advisory_xact_lock(hashtext('cierre-' || v_barberia::text));

  v_inicio := inicio_pendiente(p_desde);

  select coalesce(sum(monto), 0) into v_gastos
  from gastos where barberia_id = v_barberia and cierre_id is null;

  insert into cierres (barberia_id, desde, hasta, gastos)
  values (v_barberia, v_inicio, v_fin, v_gastos)
  returning id into v_cierre;

  insert into cierre_barberos (barberia_id, cierre_id, estilista_id, nombre, porcentaje,
                               cortes, servicios, productos, total, comision, vales, a_pagar)
  select v_barberia, v_cierre, p.estilista_id, p.nombre, p.porcentaje_comision,
         p.cortes, p.servicios, p.productos, p.total,
         round(p.servicios * p.porcentaje_comision / 100),
         p.vales,
         round(p.servicios * p.porcentaje_comision / 100) - p.vales
  from pendiente_entre(v_inicio, v_fin) p
  where p.total > 0 or p.vales > 0;

  if not found and v_gastos = 0 then
    raise exception 'No hay ventas, vales ni gastos para cerrar';
  end if;

  update ventas set cierre_id = v_cierre
  where barberia_id = v_barberia and cierre_id is null
    and fecha_hora < v_fin
    and (v_inicio is null or fecha_hora >= v_inicio);
  update vales  set cierre_id = v_cierre where barberia_id = v_barberia and cierre_id is null;
  update gastos set cierre_id = v_cierre where barberia_id = v_barberia and cierre_id is null;

  update cierres c set
    cortes     = s.cortes,
    servicios  = s.servicios,
    productos  = s.productos,
    total      = s.total,
    comisiones = s.comisiones,
    vales      = s.vales,
    ganancia   = s.total - s.comisiones - c.gastos
  from (
    select coalesce(sum(cortes), 0) as cortes, coalesce(sum(servicios), 0) as servicios,
           coalesce(sum(productos), 0) as productos, coalesce(sum(total), 0) as total,
           coalesce(sum(comision), 0) as comisiones, coalesce(sum(vales), 0) as vales
    from cierre_barberos where cierre_id = v_cierre
  ) s
  where c.id = v_cierre;

  return v_cierre;
end;
$$;

-- Marcar (o desmarcar) que ya se le pagó a un barbero.
create function marcar_pagado(p_liquidacion uuid, p_pagado boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede marcar pagos';
  end if;
  update cierre_barberos
  set pagado_en = case when p_pagado then now() else null end
  where id = p_liquidacion and barberia_id = mi_barberia_id();
  if not found then
    raise exception 'Esa liquidación no existe';
  end if;
end;
$$;

revoke execute on function bloquear_si_cerrado()            from public, anon, authenticated;
revoke execute on function bloquear_detalle_cerrado()       from public, anon, authenticated;
revoke execute on function pendiente_entre(timestamptz, timestamptz) from public, anon;
grant  execute on function pendiente_entre(timestamptz, timestamptz) to authenticated;
revoke execute on function inicio_pendiente(date)           from public, anon;
revoke execute on function pendiente_por_barbero(date)      from public, anon;
revoke execute on function cerrar_ventas(date)              from public, anon;
revoke execute on function marcar_pagado(uuid, boolean)     from public, anon;
grant  execute on function inicio_pendiente(date)           to authenticated;
grant  execute on function pendiente_por_barbero(date)      to authenticated;
grant  execute on function cerrar_ventas(date)              to authenticated;
grant  execute on function marcar_pagado(uuid, boolean)     to authenticated;

notify pgrst, 'reload schema';
commit;
