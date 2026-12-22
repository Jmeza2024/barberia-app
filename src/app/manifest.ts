// El "manifest" le dice al celular cómo mostrar la app cuando alguien la
// agrega a la pantalla de inicio: nombre, ícono y colores. Así se abre
// como una app, sin la barra del navegador.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TurnosYa",
    short_name: "TurnosYa",
    description: "Reserva tu turno en la barbería de tu barrio",
    start_url: "/",
    display: "standalone",
    background_color: "#0b0b0f",
    theme_color: "#0b0b0f",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
