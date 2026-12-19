-- =====================================================================
-- Calificaciones: el cliente califica de 1 a 5 estrellas el servicio.
--
-- Solo se puede calificar una cita que el barbero marcó como "Atendida",
-- una sola vez y desde el enlace de esa cita (que solo tiene el cliente).
-- Así no entran reseñas falsas.
-- El dueño puede ocultar el comentario de una reseña ofensiva, pero sus
-- estrellas siguen contando en el promedio (así no se pueden esconder las
-- malas calificaciones).
-- =====================================================================
begin;

create table calificaciones (
  id            uuid primary key default gen_random_uuid(),
  barberia_id   uuid not null references barberias (id) on delete cascade,
  cita_id       uuid not null unique references citas (id) on delete cascade,
  estilista_id  uuid not null references estilistas (id),
  estrellas     int not null check (estrellas between 1 and 5),
  comentario    text check (char_length(comentario) <= 300),
  creado_en     timestamptz not null default now(),
  oculta        boolean not null default false
);
create index calificaciones_barberia on calificaciones (barberia_id, creado_en desc);

alter table calificaciones enable row level security;

-- El equipo ve las de su barbería: el barbero las suyas, el dueño todas.
create policy "ver calificaciones" on calificaciones for select to authenticated
  using (barberia_id = (select mi_barberia_id())
         and (estilista_id = (select mi_estilista_id()) or (select soy_dueno())));
grant select on calificaciones to authenticated;

-- ¿Esta cita ya se calificó? (Para la página pública de la cita.)
create function calificacion_de_cita(p_codigo text)
returns table (puede_calificar boolean, estrellas int)
language sql stable security definer set search_path = public as $$
  select c.estado = 'atendida' and k.id is null
           and c.inicio > now() - interval '30 days',
         k.estrellas
  from citas c
  left join calificaciones k on k.cita_id = c.id
  where c.codigo_cancelacion = p_codigo
$$;

-- El cliente califica su cita.
create function calificar_cita(p_codigo text, p_estrellas int, p_comentario text default null)
returns void
language plpgsql volatile security definer set search_path = public as $$
declare
  v_cita citas;
begin
  if p_estrellas is null or p_estrellas not between 1 and 5 then
    raise exception 'Elige de 1 a 5 estrellas';
  end if;
  if length(coalesce(p_comentario, '')) > 300 then
    raise exception 'El comentario es muy largo (máximo 300 letras)';
  end if;

  select * into v_cita from citas where codigo_cancelacion = p_codigo;
  if v_cita.id is null then
    raise exception 'No encontramos esta cita';
  end if;
  if v_cita.estado <> 'atendida' then
    raise exception 'Podrás calificar cuando el barbero termine tu servicio';
  end if;
  if v_cita.inicio < now() - interval '30 days' then
    raise exception 'Ya pasó el tiempo para calificar esta cita';
  end if;

  insert into calificaciones (barberia_id, cita_id, estilista_id, estrellas, comentario)
  values (v_cita.barberia_id, v_cita.id, v_cita.estilista_id, p_estrellas,
          nullif(trim(p_comentario), ''));
exception
  when unique_violation then
    raise exception 'Ya calificaste esta cita. ¡Gracias!';
end;
$$;

-- Promedio de la barbería y de cada barbero, para la página pública.
-- estilista_id null = el total de la barbería.
create function resumen_calificaciones(p_barberia uuid)
returns table (estilista_id uuid, promedio numeric, cantidad bigint)
language sql stable security definer set search_path = public as $$
  select k.estilista_id, round(avg(k.estrellas), 1), count(*)
  from calificaciones k
  where k.barberia_id = p_barberia
  group by grouping sets ((k.estilista_id), ())
$$;

-- Las últimas reseñas con comentario, con solo el primer nombre del cliente.
create function ultimas_resenas(p_barberia uuid, p_cuantas int default 5)
returns table (estrellas int, comentario text, cliente text, barbero text, creado_en timestamptz)
language sql stable security definer set search_path = public as $$
  select k.estrellas, k.comentario, split_part(trim(cl.nombre), ' ', 1), e.nombre, k.creado_en
  from calificaciones k
  join citas c       on c.id = k.cita_id
  join clientes cl   on cl.id = c.cliente_id
  join estilistas e  on e.id = k.estilista_id
  where k.barberia_id = p_barberia and not k.oculta and k.comentario is not null
  order by k.creado_en desc
  limit least(greatest(p_cuantas, 1), 20)
$$;

-- El dueño oculta (o vuelve a mostrar) el comentario de una reseña.
create function ocultar_calificacion(p_id uuid, p_oculta boolean) returns void
language plpgsql volatile security definer set search_path = public as $$
begin
  if not coalesce(soy_dueno(), false) then
    raise exception 'Solo el dueño puede ocultar reseñas';
  end if;
  update calificaciones set oculta = p_oculta
  where id = p_id and barberia_id = mi_barberia_id();
  if not found then
    raise exception 'Esa reseña no existe';
  end if;
end;
$$;

revoke execute on function calificacion_de_cita(text)             from public;
revoke execute on function calificar_cita(text, int, text)         from public;
revoke execute on function resumen_calificaciones(uuid)            from public;
revoke execute on function ultimas_resenas(uuid, int)              from public;
revoke execute on function ocultar_calificacion(uuid, boolean)     from public, anon;
grant  execute on function calificacion_de_cita(text)             to anon, authenticated;
grant  execute on function calificar_cita(text, int, text)         to anon, authenticated;
grant  execute on function resumen_calificaciones(uuid)            to anon, authenticated;
grant  execute on function ultimas_resenas(uuid, int)              to anon, authenticated;
grant  execute on function ocultar_calificacion(uuid, boolean)     to authenticated;

notify pgrst, 'reload schema';
commit;
