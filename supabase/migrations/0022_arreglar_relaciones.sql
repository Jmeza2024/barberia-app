-- =====================================================================
-- Arregla la agenda, las ventas y los recordatorios que salían vacíos
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0021. Se puede correr más de una vez.
--
-- En 0015 se agregaron relaciones dobles (barbería + cita, barbería +
-- cliente...) para que nada se mezcle entre barberías, pero quedaron
-- también las sencillas de antes. Con dos relaciones entre las mismas
-- tablas, Supabase no sabe cuál usar al pedir "la cita con su cliente" y
-- responde con error, así que la agenda salía sin citas.
-- Se borran las sencillas: las dobles revisan lo mismo y además que sean
-- de la misma barbería, con las mismas reglas al borrar.
-- =====================================================================

begin;

alter table estilista_servicios    drop constraint if exists estilista_servicios_estilista_id_fkey;
alter table estilista_servicios    drop constraint if exists estilista_servicios_servicio_id_fkey;
alter table horarios               drop constraint if exists horarios_estilista_id_fkey;
alter table bloqueos               drop constraint if exists bloqueos_estilista_id_fkey;
alter table citas                  drop constraint if exists citas_estilista_id_fkey;
alter table citas                  drop constraint if exists citas_servicio_id_fkey;
alter table citas                  drop constraint if exists citas_cliente_id_fkey;
alter table ventas                 drop constraint if exists ventas_estilista_id_fkey;
alter table ventas                 drop constraint if exists ventas_cliente_id_fkey;
alter table ventas                 drop constraint if exists ventas_cita_id_fkey;
alter table detalle_venta          drop constraint if exists detalle_venta_servicio_id_fkey;
alter table detalle_venta          drop constraint if exists detalle_venta_producto_id_fkey;
alter table detalle_venta          drop constraint if exists detalle_venta_venta_id_fkey;
alter table movimientos_inventario drop constraint if exists movimientos_inventario_producto_id_fkey;

notify pgrst, 'reload schema';

commit;
