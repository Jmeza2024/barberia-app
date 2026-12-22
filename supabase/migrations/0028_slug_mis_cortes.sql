-- Nuevas páginas de TurnosYa: /mis-cortes y la imagen para compartir.
-- Ninguna barbería puede usar esas direcciones.
alter table barberias drop constraint if exists barberias_slug_libre;
alter table barberias add constraint barberias_slug_libre check (slug not in (
  'panel', 'ingresar', 'cita', 'reservar', 'tarjeta', 'admin', 'api', 'icon', 'manifest', 'qr', 'barrios',
  'mis-cortes', 'opengraph-image'
));
