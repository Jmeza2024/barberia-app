-- =====================================================================
-- Mensualidad de cada barbería
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0018. Se puede correr más de una vez.
--
-- Cada barbería tiene su precio al mes y la fecha hasta la que tiene pagado.
-- Desde 3 días antes, el dueño ve un aviso en su panel. Cuando te paga,
-- tocas "Marcar pagado" en /admin y la fecha se corre un mes.
-- Si no paga, al día siguiente de la fecha la barbería se suspende sola
-- (Supabase lo revisa todas las noches a las 12:05 a. m.). Al marcarla
-- pagada vuelve a quedar activa.
-- =====================================================================

begin;

alter table barberias add column if not exists precio_mensual integer not null default 0
  check (precio_mensual >= 0);
-- Las que ya existen quedan pagadas hasta dentro de un mes; se puede cambiar en /admin.
alter table barberias add column if not exists pagado_hasta date
  default ((now() at time zone 'America/Bogota')::date + interval '1 month')::date;
update barberias set pagado_hasta = ((now() at time zone 'America/Bogota')::date + interval '1 month')::date
  where pagado_hasta is null;

-- Historial de pagos (solo lo ve el administrador).
create table if not exists pagos (
  id            uuid primary key default gen_random_uuid(),
  barberia_id   uuid not null references barberias (id) on delete cascade,
  monto         integer not null check (monto >= 0),
  pagado_hasta  date not null,
  pagado_en     timestamptz not null default now()
);
create index if not exists pagos_barberia_idx on pagos (barberia_id, pagado_en desc);

alter table pagos enable row level security;
drop policy if exists "admin maneja pagos" on pagos;
create policy "admin maneja pagos" on pagos for all to authenticated
  using ((select soy_admin())) with check ((select soy_admin()));
revoke all on pagos from anon;
grant select, insert, update, delete on pagos to authenticated;

-- Registra un pago: corre la fecha un mes desde la que tenía (así no se
-- pierde el ciclo si paga unos días tarde) y lo guarda en el historial.
create or replace function registrar_pago(p_barberia uuid)
returns date
language plpgsql volatile security definer set search_path = public as $$
declare
  v_hasta date;
  v_monto integer;
begin
  if not coalesce(soy_admin(), false) then
    raise exception 'Solo el administrador puede registrar pagos';
  end if;

  update barberias
     set pagado_hasta = (coalesce(pagado_hasta, (now() at time zone 'America/Bogota')::date) + interval '1 month')::date
   where id = p_barberia
  returning pagado_hasta, precio_mensual into v_hasta, v_monto;

  if v_hasta is null then
    raise exception 'No existe esa barbería';
  end if;

  -- Si ya quedó al día, se vuelve a activar (por si estaba suspendida por no pagar).
  if v_hasta >= (now() at time zone 'America/Bogota')::date then
    update barberias set activa = true where id = p_barberia;
  end if;

  insert into pagos (barberia_id, monto, pagado_hasta) values (p_barberia, v_monto, v_hasta);
  return v_hasta;
end;
$$;

revoke execute on function registrar_pago(uuid) from public, anon;
grant  execute on function registrar_pago(uuid) to authenticated;

-- Suspende las barberías que ya pasaron su fecha de pago.
create or replace function suspender_vencidas()
returns integer
language sql volatile security definer set search_path = public as $$
  with s as (
    update barberias set activa = false
     where activa and pagado_hasta < (now() at time zone 'America/Bogota')::date
    returning 1
  )
  select count(*)::integer from s
$$;
revoke execute on function suspender_vencidas() from public, anon, authenticated;

-- Todas las noches a las 12:05 a. m. de Colombia (5:05 en hora UTC).
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('suspender-barberias-vencidas', '5 5 * * *', 'select public.suspender_vencidas()');

notify pgrst, 'reload schema';

commit;
