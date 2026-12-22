// La imagen que sale al compartir el enlace de TurnosYa por WhatsApp,
// Facebook o Instagram. Se dibuja una sola vez al publicar la página.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "TurnosYa: reserva tu corte en 30 segundos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Imagen() {
  const anton = await readFile(join(process.cwd(), "src/lib/fuentes/Anton-Regular.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "70px 80px",
          background: "radial-gradient(ellipse 80% 70% at 85% 0%, rgba(198,255,61,0.28), #0b0b0f 70%)",
          color: "white",
          fontFamily: "Anton",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg viewBox="0 0 64 64" width="110" height="110">
            <rect x="4" y="12" width="56" height="40" rx="10" fill="#c6ff3d" />
            <path d="M36 18L24 34h10l-4 12 12-16H32z" fill="#0b0b0f" />
          </svg>
          <div style={{ display: "flex", fontSize: 92, letterSpacing: 2 }}>
            TURNOS<span style={{ color: "#c6ff3d" }}>YA</span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 40, fontSize: 84, lineHeight: 1, letterSpacing: 1 }}>
          <span>RESERVA TU CORTE</span>
          <span style={{ color: "#c6ff3d" }}>EN 30 SEGUNDOS</span>
        </div>
        <div style={{ marginTop: 30, fontSize: 34, color: "#a1a1aa", fontFamily: "sans-serif" }}>
          Las barberías de tu barrio · Sin llamar ni hacer fila
        </div>
      </div>
    ),
    { ...size, fonts: [{ name: "Anton", data: anton, style: "normal", weight: 400 }] },
  );
}
