-- =====================================================================
-- La tarjeta de cortes solo suma con los servicios que el dueño marque
-- (los cortes de verdad). Una barba, unas cejas o un lavado no suman sello
-- y tampoco pueden salir gratis.
-- El sello se pone cuando el barbero marca la cita como "Atendida".
-- =====================================================================

begin;

alter table servicios add column if not exists cuenta_sello boolean not null default true;

-- Para empezar: suman los de la categoría "Cortes" de 30 minutos o más.
-- Cada dueño lo puede cambiar en Panel > Servicios.
update servicios set cuenta_sello = (categoria ilike '%corte%' and duracion_min >= 30);

create or replace function datos_tarjeta(p_cliente uuid)
returns table (sellos int, meta int, gratis_disponibles int, cortes_pagados int)
language sql stable security definer set search_path = public as $$
  with n as (
    select ne.cortes_para_premio as meta
    from clientes cl join negocio ne on ne.barberia_id = cl.barberia_id
    where cl.id = p_cliente
  ), c as (
    select
      count(*) filter (where ci.estado = 'atendida' and not ci.gratis and s.cuenta_sello)::int as pagados,
      count(*) filter (where ci.gratis and ci.estado in ('confirmada', 'atendida'))::int as usados
    from citas ci join servicios s on s.id = ci.servicio_id
    where ci.cliente_id = p_cliente
  )
  select (c.pagados % n.meta)::int,
         n.meta,
         greatest(c.pagados / n.meta - c.usados, 0)::int,
         c.pagados
  from c, n
$$;

-- El corte gratis solo se aplica si lo que reserva es un servicio que cuenta.
create or replace function aplicar_corte_gratis() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select cuenta_sello from servicios where id = new.servicio_id)
     and (select gratis_disponibles from datos_tarjeta(new.cliente_id)) > 0 then
    new.gratis := true;
  end if;
  return new;
end;
$$;

revoke execute on function datos_tarjeta(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';

commit;
