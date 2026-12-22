-- Cuentas claras: cuánto entró en efectivo, por transferencia y con tarjeta,
-- los gastos, los "no vino" y los cortes gratis en los reportes, y el
-- efectivo que debe haber en la caja al cerrar.

-- 1. Cuánto entró por cada forma de pago entre dos momentos.
--    Si la cita tenía anticipo aprobado, esa parte entró por transferencia
--    y solo el resto se cuenta con la forma de pago de la venta.
create or replace function public.pagos_entre(p_inicio timestamptz, p_fin timestamptz, p_pendiente boolean)
returns table (efectivo numeric, transferencia numeric, tarjeta numeric)
language sql stable
set search_path = public
as $$
  with v as (
    select v.forma_pago, v.total,
           case when c.anticipo_estado = 'aprobado' then least(coalesce(c.anticipo, 0), v.total) else 0 end as anticipo
    from ventas v
    left join citas c on c.id = v.cita_id
    where v.barberia_id = mi_barberia_id()
      and (p_inicio is null or v.fecha_hora >= p_inicio)
      and v.fecha_hora < p_fin
      and (not p_pendiente or v.cierre_id is null)
  )
  select coalesce(sum(total - anticipo) filter (where forma_pago = 'efectivo'), 0),
         coalesce(sum(anticipo), 0) + coalesce(sum(total - anticipo) filter (where forma_pago = 'transferencia'), 0),
         coalesce(sum(total - anticipo) filter (where forma_pago = 'tarjeta'), 0)
  from v
$$;

-- Lo mismo, para lo que falta por cerrar.
create or replace function public.pagos_pendientes(p_desde date default null)
returns table (efectivo numeric, transferencia numeric, tarjeta numeric)
language sql stable
set search_path = public
as $$
  select * from pagos_entre(inicio_pendiente(p_desde), now(), true)
$$;

-- 2. Lo que completa el reporte de unas fechas.
create or replace function public.reporte_extra(p_desde date, p_hasta date)
returns table (
  efectivo numeric, transferencia numeric, tarjeta numeric,
  gastos numeric, vales numeric,
  no_vino bigint, canceladas bigint, gratis bigint, anticipos_quedados numeric
)
language sql stable
set search_path = public
as $$
  with rango as (
    select (p_desde::timestamp at time zone 'America/Bogota') as ini,
           ((p_hasta + 1)::timestamp at time zone 'America/Bogota') as fin
  )
  select p.efectivo, p.transferencia, p.tarjeta,
    (select coalesce(sum(g.monto), 0) from gastos g, rango r
      where g.barberia_id = mi_barberia_id() and g.creado_en >= r.ini and g.creado_en < r.fin),
    (select coalesce(sum(a.monto), 0) from vales a, rango r
      where a.barberia_id = mi_barberia_id() and a.creado_en >= r.ini and a.creado_en < r.fin),
    (select count(*) from citas c, rango r
      where c.barberia_id = mi_barberia_id() and c.estado = 'no_vino' and c.inicio >= r.ini and c.inicio < r.fin),
    (select count(*) from citas c, rango r
      where c.barberia_id = mi_barberia_id() and c.estado = 'cancelada' and c.inicio >= r.ini and c.inicio < r.fin),
    (select count(*) from citas c, rango r
      where c.barberia_id = mi_barberia_id() and c.estado = 'atendida' and c.gratis and c.inicio >= r.ini and c.inicio < r.fin),
    -- Anticipos aprobados de citas a las que no vino o que canceló: esa plata se quedó en la barbería.
    (select coalesce(sum(c.anticipo), 0) from citas c, rango r
      where c.barberia_id = mi_barberia_id() and c.anticipo_estado = 'aprobado'
        and c.estado in ('no_vino', 'cancelada') and c.inicio >= r.ini and c.inicio < r.fin)
  from rango r, lateral pagos_entre(r.ini, r.fin, false) p
$$;

-- 3. El cierre guarda cuánto entró por cada forma de pago y, si el dueño lo
--    escribe, cuánto efectivo contó en la caja.
alter table public.cierres
  add column if not exists efectivo numeric(12, 2) not null default 0,
  add column if not exists transferencia numeric(12, 2) not null default 0,
  add column if not exists tarjeta numeric(12, 2) not null default 0,
  add column if not exists efectivo_contado numeric(12, 2);

drop function if exists public.cerrar_ventas(date);

create or replace function public.cerrar_ventas(p_desde date default null, p_contado numeric default null)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_barberia uuid := mi_barberia_id();
  v_inicio   timestamptz;
  v_fin      timestamptz := now();
  v_cierre   uuid;
  v_gastos   numeric(12, 2);
  v_pagos    record;
begin
  if v_barberia is null or not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede cerrar las ventas';
  end if;
  if p_contado is not null and (p_contado < 0 or p_contado > 1000000000) then
    raise exception 'El efectivo contado no es válido';
  end if;

  perform pg_advisory_xact_lock(hashtext('cierre-' || v_barberia::text));

  v_inicio := inicio_pendiente(p_desde);

  select coalesce(sum(monto), 0) into v_gastos
  from gastos where barberia_id = v_barberia and cierre_id is null;

  select * into v_pagos from pagos_entre(v_inicio, v_fin, true);

  insert into cierres (barberia_id, desde, hasta, gastos, efectivo, transferencia, tarjeta, efectivo_contado)
  values (v_barberia, v_inicio, v_fin, v_gastos, v_pagos.efectivo, v_pagos.transferencia, v_pagos.tarjeta, p_contado)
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

revoke execute on function public.cerrar_ventas(date, numeric) from public, anon;
grant execute on function public.cerrar_ventas(date, numeric) to authenticated;
revoke execute on function public.pagos_entre(timestamptz, timestamptz, boolean) from public, anon;
revoke execute on function public.pagos_pendientes(date) from public, anon;
revoke execute on function public.reporte_extra(date, date) from public, anon;
grant execute on function public.pagos_entre(timestamptz, timestamptz, boolean) to authenticated;
grant execute on function public.pagos_pendientes(date) to authenticated;
grant execute on function public.reporte_extra(date, date) to authenticated;
