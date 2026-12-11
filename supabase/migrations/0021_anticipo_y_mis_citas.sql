-- =====================================================================
-- Anticipo al reservar (con foto del comprobante) y "Mis citas"
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0020. Se puede correr más de una vez.
--
-- Cada barbería decide en su panel si pide anticipo, cuánto y a qué
-- cuenta (Nequi, Daviplata...). Si lo pide:
-- 1. Al reservar, el cliente elige pagar el anticipo o el corte completo.
-- 2. La cita queda "esperando pago" y tiene 30 minutos para subir la foto
--    del comprobante. Si no la sube, la cita se cancela sola y la hora
--    queda libre (Supabase lo revisa cada 5 minutos).
-- 3. El barbero ve la foto en el panel y la aprueba o la rechaza. Si la
--    rechaza, el cliente tiene otros 30 minutos para subir otra.
-- Las citas que crea el equipo desde el panel no piden anticipo.
--
-- Además, en "¿Quieres cancelar una cita?" el cliente escribe su celular y
-- ve sus próximas citas, para cancelarlas aunque haya perdido el enlace.
-- =====================================================================

begin;

-- Lo que configura cada barbería.
alter table negocio add column if not exists anticipo_activo boolean not null default false;
alter table negocio add column if not exists anticipo_valor integer not null default 5000;
alter table negocio drop constraint if exists negocio_anticipo_valor_check;
alter table negocio add constraint negocio_anticipo_valor_check check (anticipo_valor between 1000 and 1000000);
alter table negocio add column if not exists anticipo_cuenta text;
alter table negocio drop constraint if exists negocio_anticipo_cuenta_check;
alter table negocio add constraint negocio_anticipo_cuenta_check check (length(anticipo_cuenta) <= 200);

-- El pago de cada cita.
--   anticipo: lo que tiene que pagar (el anticipo o el corte completo).
--   anticipo_estado: pendiente (falta la foto), por_revisar (ya la subió),
--                    aprobado o rechazado. Vacío = esa cita no pide pago.
alter table citas add column if not exists anticipo integer check (anticipo > 0);
alter table citas add column if not exists anticipo_estado text;
alter table citas drop constraint if exists citas_anticipo_estado_check;
alter table citas add constraint citas_anticipo_estado_check
  check (anticipo_estado in ('pendiente', 'por_revisar', 'aprobado', 'rechazado'));
alter table citas add column if not exists anticipo_vence timestamptz;
alter table citas add column if not exists comprobante text;
create index if not exists citas_anticipo_pendiente_idx on citas (anticipo_vence)
  where anticipo_estado in ('pendiente', 'rechazado');

-- Reservar: igual que antes, más "pago completo". Si la barbería pide
-- anticipo, la cita queda esperando el comprobante.
drop function if exists reservar_cita(uuid, timestamptz, text, text, uuid, text);
drop function if exists reservar_cita(uuid, timestamptz, text, text, uuid, text, boolean);
create function reservar_cita(
  p_servicio       uuid,
  p_inicio         timestamptz,
  p_nombre         text,
  p_telefono       text,
  p_estilista      uuid default null,
  p_nota           text default null,
  p_pago_completo  boolean default false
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
grant execute on function reservar_cita(uuid, timestamptz, text, text, uuid, text, boolean) to anon, authenticated;

-- "Mi cita" ahora trae también el pago.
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
  barberia            text,
  anticipo            int,
  anticipo_estado     text,
  anticipo_vence      timestamptz,
  anticipo_cuenta     text
)
language sql stable security definer set search_path = public as $$
  select s.nombre, s.precio, e.nombre, cl.nombre, c.inicio, c.fin, c.estado, c.gratis,
         t.sellos, t.meta, t.gratis_disponibles, b.slug,
         c.anticipo, c.anticipo_estado, c.anticipo_vence, n.anticipo_cuenta
  from citas c
  join servicios  s  on s.id  = c.servicio_id
  join estilistas e  on e.id  = c.estilista_id
  join clientes   cl on cl.id = c.cliente_id
  join barberias  b  on b.id  = c.barberia_id
  left join negocio n on n.barberia_id = c.barberia_id
  cross join lateral datos_tarjeta(c.cliente_id) t
  where c.codigo_cancelacion = p_codigo
$$;
grant execute on function ver_cita(text) to anon, authenticated;

-- ¿Se puede subir un comprobante a esta cita? (para la regla de Storage)
create or replace function cita_espera_comprobante(p_codigo text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from citas
    where codigo_cancelacion = p_codigo
      and estado = 'confirmada'
      and anticipo_estado in ('pendiente', 'rechazado')
      and anticipo_vence > now()
  )
$$;
grant execute on function cita_espera_comprobante(text) to anon, authenticated;

-- ¿Este comprobante es de una cita que yo puedo ver? (para el panel)
create or replace function comprobante_es_mio(p_codigo text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from citas
    where codigo_cancelacion = p_codigo
      and barberia_id = mi_barberia_id()
      and (estilista_id = mi_estilista_id() or soy_dueno())
  )
$$;
grant execute on function comprobante_es_mio(text) to authenticated;

-- El cliente avisa que ya subió la foto: la cita pasa a "por revisar".
create or replace function enviar_comprobante(p_codigo text, p_archivo text) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if split_part(coalesce(p_archivo, ''), '/', 1) <> p_codigo then
    raise exception 'Archivo no válido';
  end if;
  if not exists (select 1 from storage.objects where bucket_id = 'comprobantes' and name = p_archivo) then
    raise exception 'No encontramos la foto. Vuelve a subirla';
  end if;
  update citas set anticipo_estado = 'por_revisar', comprobante = p_archivo
  where codigo_cancelacion = p_codigo
    and estado = 'confirmada'
    and anticipo_estado in ('pendiente', 'rechazado')
    and anticipo_vence > now();
  if not found then
    raise exception 'Se acabó el tiempo para enviar el comprobante. Reserva de nuevo';
  end if;
end;
$$;
grant execute on function enviar_comprobante(text, text) to anon, authenticated;

-- El barbero aprueba o rechaza el comprobante.
create or replace function revisar_comprobante(p_cita uuid, p_aprobado boolean) returns void
language plpgsql volatile security invoker set search_path = public as $$
begin
  update citas set
    anticipo_estado = case when p_aprobado then 'aprobado' else 'rechazado' end,
    anticipo_vence = case when p_aprobado then anticipo_vence else now() + interval '30 minutes' end
  where id = p_cita and anticipo_estado = 'por_revisar';
  if not found then
    raise exception 'Este comprobante ya fue revisado';
  end if;
end;
$$;
grant execute on function revisar_comprobante(uuid, boolean) to authenticated;

-- Cancela las citas que no enviaron el comprobante a tiempo.
create or replace function liberar_citas_sin_pago() returns void
language sql volatile security definer set search_path = public as $$
  update citas set estado = 'cancelada',
                   motivo_cancelacion = 'No envió el comprobante del anticipo a tiempo'
  where estado = 'confirmada'
    and anticipo_estado in ('pendiente', 'rechazado')
    and anticipo_vence < now()
$$;
revoke execute on function liberar_citas_sin_pago() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('liberar-citas-sin-pago', '*/5 * * * *', 'select public.liberar_citas_sin_pago()');

-- La carpeta de comprobantes: privada. El cliente solo puede subir a su
-- propia cita mientras esté esperando el pago; el equipo ve los de sus citas.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('comprobantes', 'comprobantes', false, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cliente sube comprobante" on storage.objects;
drop policy if exists "equipo ve comprobantes"   on storage.objects;

create policy "cliente sube comprobante" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'comprobantes'
              and public.cita_espera_comprobante((storage.foldername(name))[1]));
create policy "equipo ve comprobantes" on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes'
         and public.comprobante_es_mio((storage.foldername(name))[1]));

-- Las próximas citas de un cliente, buscadas por su celular.
create or replace function mis_citas(p_barberia uuid, p_telefono text)
returns table (codigo text, servicio text, estilista text, inicio timestamptz)
language sql stable security definer set search_path = public as $$
  select c.codigo_cancelacion, s.nombre, e.nombre, c.inicio
  from citas c
  join clientes   cl on cl.id = c.cliente_id
  join servicios  s  on s.id  = c.servicio_id
  join estilistas e  on e.id  = c.estilista_id
  where c.barberia_id = p_barberia
    and c.estado = 'confirmada'
    and c.inicio > now()
    and length(regexp_replace(coalesce(p_telefono, ''), '\D', '', 'g')) >= 7
    and right(cl.telefono, 10) = right(regexp_replace(p_telefono, '\D', '', 'g'), 10)
  order by c.inicio
  limit 5
$$;
grant execute on function mis_citas(uuid, text) to anon, authenticated;

notify pgrst, 'reload schema';

commit;
