-- =====================================================================
-- Fecha en que empezó cada barbería (desde cuándo se le cobra) y
-- reporte de lo que has ganado con cada una: la venta del sistema, el
-- logo y fondo, las mensualidades y cualquier otro cobro.
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0019. Se puede correr más de una vez.
-- =====================================================================

begin;

alter table barberias add column if not exists cobro_desde date;
-- Las que ya existen: el día en que se crearon.
update barberias set cobro_desde = (creada_en at time zone 'America/Bogota')::date
  where cobro_desde is null;
-- Las nuevas: el día en que se crean.
alter table barberias alter column cobro_desde set default (now() at time zone 'America/Bogota')::date;

-- Cada cobro dice qué fue. Los pagos que ya había son mensualidades.
alter table pagos add column if not exists concepto text not null default 'mensualidad';
alter table pagos drop constraint if exists pagos_concepto_check;
alter table pagos add constraint pagos_concepto_check
  check (concepto in ('mensualidad', 'instalacion', 'personalizacion', 'otro'));
alter table pagos add column if not exists nota text;
-- Solo las mensualidades corren la fecha de pago; los demás cobros no la llevan.
alter table pagos alter column pagado_hasta drop not null;

notify pgrst, 'reload schema';

commit;
