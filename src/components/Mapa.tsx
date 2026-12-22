"use client";
// Un mapa de OpenStreetMap (gratis, sin llave) con un punto por barbería.
// Se carga solo en el celular del cliente, porque Leaflet necesita el navegador.
import { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

export type Punto = {
  lat: number;
  lng: number;
  titulo: string;
  detalle?: string;
  enlace?: string;
  // Verde: abierta. Ámbar: en descanso. Gris: cerrada.
  color?: "verde" | "ambar" | "gris";
};

const COLORES = { verde: "#c6ff3d", ambar: "#fbbf24", gris: "#a1a1aa" };

// Escapa el texto para meterlo en el globito del mapa.
function texto(valor: string) {
  return valor.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

export default function Mapa({ puntos, alto = 280 }: { puntos: Punto[]; alto?: number }) {
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!caja.current || puntos.length === 0) return;
    let mapa: import("leaflet").Map | undefined;
    let cancelado = false;

    import("leaflet").then((L) => {
      if (cancelado || !caja.current) return;
      mapa = L.map(caja.current, { scrollWheelZoom: false });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(mapa);

      for (const p of puntos) {
        const marca = L.circleMarker([p.lat, p.lng], {
          radius: 10,
          color: "#111",
          weight: 2,
          fillColor: COLORES[p.color ?? "verde"],
          fillOpacity: 1,
        }).addTo(mapa);
        const enlace = p.enlace && p.enlace.startsWith("/") ? `<br><a href="${texto(p.enlace)}">Ver barbería</a>` : "";
        marca.bindPopup(`<b>${texto(p.titulo)}</b>${p.detalle ? `<br>${texto(p.detalle)}` : ""}${enlace}`);
      }

      if (puntos.length === 1) mapa.setView([puntos[0].lat, puntos[0].lng], 16);
      else mapa.fitBounds(L.latLngBounds(puntos.map((p) => [p.lat, p.lng] as [number, number])), { padding: [30, 30] });
    });

    return () => {
      cancelado = true;
      mapa?.remove();
    };
  }, [puntos]);

  if (puntos.length === 0) return null;
  return <div ref={caja} style={{ height: alto }} className="z-0 w-full overflow-hidden rounded-2xl border border-white/10" />;
}
