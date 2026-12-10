-- =====================================================================
-- Fecha en que empezó cada barbería (desde cuándo se le cobra)
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0019. Se puede correr más de una vez.
-- =====================================================================

begin;

alter table barberias add column if not exists cobro_desde date
  default (now() at time zone 'America/Bogota')::date;
-- Las que ya existen: el día en que se crearon.
update barberias set cobro_desde = (creada_en at time zone 'America/Bogota')::date
  where cobro_desde is null;

notify pgrst, 'reload schema';

commit;
