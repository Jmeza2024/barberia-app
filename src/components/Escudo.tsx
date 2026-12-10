// El logo de las barberías del plan estándar: un escudo dorado con tijeras.
// Se dibuja con líneas (SVG), así se ve nítido en cualquier tamaño.
export default function Escudo({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" aria-hidden className={className}>
      <path
        d="M100 14 168 38v58c0 46-32 78-68 92-36-14-68-46-68-92V38z"
        fill="#2a2b30"
        stroke="#c9a45c"
        strokeWidth="4"
      />
      <path
        d="M100 26 158 46v50c0 40-27 68-58 80-31-12-58-40-58-80V46z"
        fill="none"
        stroke="#c9a45c"
        strokeWidth="1"
        opacity=".6"
      />
      <g transform="translate(58 50) scale(2.6)" fill="none" stroke="#c9a45c" strokeWidth="1.8" strokeLinecap="round">
        <circle cx="8" cy="24" r="4" />
        <circle cx="24" cy="24" r="4" />
        <path d="M10.8 21.2 25 4M21.2 21.2 7 4" />
        <circle cx="16" cy="14.6" r=".9" fill="#c9a45c" />
      </g>
    </svg>
  );
}
