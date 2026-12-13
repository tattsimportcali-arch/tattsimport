/**
 * Elementos gráficos de los diseños (corona de grafiti, trazos de brocha y salpicado).
 * Son SVG decorativos: siempre aria-hidden, toman el color de `currentColor`.
 */

type Props = { className?: string };

/** Corona dibujada a mano, como pintada con aerosol. */
export function Corona({ className }: Props) {
  return (
    <svg viewBox="0 0 120 84" fill="none" aria-hidden className={className}>
      <g stroke="currentColor" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 64 L12 25 L38 47 L59 14 L78 45 L106 23 L103 63" />
        <path d="M14 66 C 40 61, 78 60, 106 64" />
        <path d="M41 66 V 76" strokeWidth={4} />
        <path d="M86 65 V 72" strokeWidth={4} />
      </g>
      <g fill="currentColor">
        <circle cx="11" cy="18" r="5" />
        <circle cx="59" cy="7" r="5" />
        <circle cx="107" cy="16" r="5" />
      </g>
    </svg>
  );
}

/** Subrayado de brocha que se adelgaza hacia la derecha. */
export function TrazoOro({ className }: Props) {
  return (
    <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden className={className}>
      <path
        fill="currentColor"
        d="M3 12.5 C 48 7.5, 120 4.8, 210 3.6 C 245 3.1, 276 2.4, 298 2 C 272 4.6, 236 6.6, 196 8.4 C 130 11.4, 66 13.8, 7 16.2 C 3.8 15.8, 2.4 14.2, 3 12.5 Z"
      />
    </svg>
  );
}

/** Mancha de pintura dorada (trazo ancho de brocha con bordes irregulares). */
export function ManchaOro({ className }: Props) {
  return (
    <svg viewBox="0 0 320 120" aria-hidden className={className}>
      <g fill="currentColor">
        <path d="M10 70 C 26 44, 74 30, 128 30 C 170 30, 214 20, 262 18 C 284 17, 302 20, 314 28 C 300 32, 306 36, 296 40 C 312 44, 290 52, 268 54 C 226 58, 196 62, 160 72 C 120 84, 78 96, 42 98 C 24 99, 12 92, 8 84 C 16 82, 6 78, 10 70 Z" />
        <path d="M36 104 C 70 100, 112 92, 150 84 C 120 98, 82 108, 44 112 Z" opacity={0.75} />
        <path d="M120 22 C 160 14, 210 10, 250 9 C 214 15, 170 20, 128 26 Z" opacity={0.7} />
        <circle cx="300" cy="62" r="4" />
        <circle cx="286" cy="72" r="2.5" />
        <circle cx="22" cy="58" r="3" />
        <circle cx="8" cy="104" r="2" />
      </g>
    </svg>
  );
}

/** Salpicado de aerosol: puntos de distintos tamaños (posiciones fijas, sin azar). */
const PUNTOS: Array<[number, number, number]> = [
  [12, 18, 3.2], [30, 40, 1.6], [8, 62, 2.4], [44, 22, 1.2], [22, 88, 3.8], [52, 70, 1.4], [14, 120, 2.2],
  [40, 104, 1.1], [60, 132, 2.8], [28, 150, 1.5], [70, 46, 0.9], [6, 170, 3], [48, 178, 1.3], [80, 96, 1.8],
  [18, 200, 2.6], [64, 210, 1], [36, 232, 3.4], [90, 160, 1.2], [10, 250, 1.6], [76, 240, 2.2], [100, 120, 0.8],
  [54, 262, 1.4], [26, 280, 2.4], [86, 286, 1.1], [112, 70, 1.3], [118, 200, 1.6],
];

export function Salpicado({ className }: Props) {
  return (
    <svg viewBox="0 0 130 300" preserveAspectRatio="xMinYMid slice" aria-hidden className={className}>
      <g fill="currentColor">
        {PUNTOS.map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} />
        ))}
      </g>
    </svg>
  );
}
