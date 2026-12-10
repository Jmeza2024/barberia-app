-- =====================================================================
-- Logo y fondo de cada barbería (plan personalizado)
-- Cómo usarlo: Supabase > SQL Editor > New query > pegar todo > Run.
-- Va después de 0017. Se puede correr más de una vez.
--
-- Crea una carpeta "marcas" en Supabase Storage donde se guardan las
-- imágenes. Cualquiera puede verlas (salen en la página pública), pero
-- solo el administrador puede subirlas, cambiarlas o borrarlas.
-- =====================================================================

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('marcas', 'marcas', true, 4194304, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "admin ve marcas"     on storage.objects;
drop policy if exists "admin sube marcas"   on storage.objects;
drop policy if exists "admin cambia marcas" on storage.objects;
drop policy if exists "admin borra marcas"  on storage.objects;

create policy "admin ve marcas" on storage.objects for select to authenticated
  using (bucket_id = 'marcas' and (select public.soy_admin()));
create policy "admin sube marcas" on storage.objects for insert to authenticated
  with check (bucket_id = 'marcas' and (select public.soy_admin()));
create policy "admin cambia marcas" on storage.objects for update to authenticated
  using (bucket_id = 'marcas' and (select public.soy_admin()))
  with check (bucket_id = 'marcas' and (select public.soy_admin()));
create policy "admin borra marcas" on storage.objects for delete to authenticated
  using (bucket_id = 'marcas' and (select public.soy_admin()));

commit;
