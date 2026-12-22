// La imagen que sale al compartir el enlace de una barbería por WhatsApp:
// su nombre en grande y "Reserva tu cita aquí".
import { ImageResponse } from "next/og";
import { buscarBarberia } from "@/lib/barberia";

export const alt = "Reserva tu cita";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Imagen({ params }: { params: Promise<{ barberia: string }> }) {
  const { supabase, barberia } = await buscarBarberia((await params).barberia);
  let nombre = "Barbería";
  if (barberia) {
    const { data } = await supabase.from("negocio").select("nombre").eq("barberia_id", barberia.id).maybeSingle();
    nombre = data?.nombre ?? nombre;
  }
  const logo = barberia?.logo_url && barberia.plan === "personalizado" ? barberia.logo_url : null;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(ellipse 80% 70% at 50% 0%, #3a3b42, #111114 75%)",
          color: "white",
          textAlign: "center",
          padding: 60,
        }}
      >
        {logo ? (
          <img src={logo} alt="" width={220} height={220} style={{ objectFit: "contain", borderRadius: 999 }} />
        ) : (
          <svg viewBox="0 0 24 24" width="150" height="150" fill="none" stroke="#c6ff3d" strokeWidth="1.6" strokeLinecap="round">
            <circle cx="6" cy="6" r="3" />
            <circle cx="6" cy="18" r="3" />
            <path d="M20 4L8.12 15.88M14.47 14.48L20 20M8.12 8.12L12 12" />
          </svg>
        )}
        <div style={{ marginTop: 30, fontSize: nombre.length > 22 ? 64 : 84, fontWeight: 800, letterSpacing: 2, textTransform: "uppercase" }}>
          {nombre}
        </div>
        <div style={{ marginTop: 18, fontSize: 38, color: "#d4d4d8" }}>Reserva tu cita aquí en segundos</div>
        <div style={{ marginTop: 40, fontSize: 26, color: "#c6ff3d" }}>con TurnosYa</div>
      </div>
    ),
    size,
  );
}
