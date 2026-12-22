-- Antes, en /[barberia]/cancelar se buscaban las citas con solo el número de
-- celular, y mis_citas devolvía el código de cada cita. Con eso, cualquiera que
-- supiera el número de otra persona podía cancelarle la cita.
-- Ahora la página usa las citas que el celular del cliente recuerda, así que
-- mis_citas ya no se puede llamar desde la app.
revoke execute on function public.mis_citas(uuid, text) from public, anon, authenticated;

-- Funciones que solo usan los triggers. Nadie las debe llamar directo desde la
-- app; los triggers siguen funcionando igual sin este permiso.
revoke execute on function public.ajustar_total_venta() from public, anon, authenticated;
revoke execute on function public.aplicar_corte_gratis() from public, anon, authenticated;
revoke execute on function public.crear_venta_de_cita() from public, anon, authenticated;
revoke execute on function public.procesar_detalle_venta() from public, anon, authenticated;
