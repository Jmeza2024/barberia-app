-- =====================================================================
-- Ley 1581 (Habeas Data): al reservar, el cliente acepta la política de
-- tratamiento de datos de la barbería. Guardamos cuándo lo aceptó.
--
-- reservar_cita gana un argumento al final (p_acepta_datos) con valor por
-- defecto, así la versión de la página que ya está publicada sigue
-- funcionando mientras se publica la nueva.
-- =====================================================================
begin;

alter table clientes add column if not exists autorizo_datos_en timestamptz;

drop function if exists reservar_cita(uuid, timestamptz, text, text, uuid, text, boolean);
drop function if exists reservar_cita(uuid, timestamptz, text, text, uuid, text, boolean, boolean);
create function reservar_cita(
  p_servicio       uuid,
  p_inicio         timestamptz,
  p_nombre         text,
  p_telefono       text,
  p_estilista      uuid default null,
  p_nota           text default null,
  p_pago_completo  boolean default false,
  p_acepta_datos   boolean default false
) returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  v_telefono  text := regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g');
  v_barberia  uuid;
  v_estilista uuid;
  v_duracion  int;
  v_precio    numeric;
  v_cliente   uuid;
  v_codigo    text;
  v_negocio   negocio%rowtype;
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

  select s.barberia_id, s.duracion_min, s.precio into v_barberia, v_duracion, v_precio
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

  -- Ley 1581: guardamos cuándo aceptó la política de datos (la primera vez).
  if p_acepta_datos then
    update clientes set autorizo_datos_en = coalesce(autorizo_datos_en, now()) where id = v_cliente;
  end if;

  insert into citas (barberia_id, cliente_id, estilista_id, servicio_id, inicio, fin, nota)
  values (v_barberia, v_cliente, v_estilista, p_servicio, p_inicio,
          p_inicio + make_interval(mins => v_duracion), nullif(trim(p_nota), ''))
  returning codigo_cancelacion into v_codigo;

  -- Anticipo: solo si la barbería lo pide y el corte no es gratis.
  select * into v_negocio from negocio where barberia_id = v_barberia;
  if v_negocio.anticipo_activo and v_precio > 0 then
    update citas set
      anticipo = case when p_pago_completo then v_precio::int
                      else least(v_negocio.anticipo_valor, v_precio::int) end,
      anticipo_estado = 'pendiente',
      anticipo_vence = now() + interval '30 minutes'
    where codigo_cancelacion = v_codigo and not gratis;
  end if;

  return v_codigo;
exception
  when exclusion_violation then
    raise exception 'Esa hora ya no está disponible, elige otra';
end;
$$;
grant execute on function reservar_cita(uuid, timestamptz, text, text, uuid, text, boolean, boolean) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
