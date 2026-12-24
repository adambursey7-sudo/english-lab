// Lo famoso de cada sitio (en las ciudades hace de logo; los países llevan su bandera, Emblema.tsx), dibujado para el globo y las fichas de «Accents» (dibujos propios, 48×48).
import type { ReactNode } from 'react';
import type { SitioId } from './datos';
import type { PaisId } from './paises';

const DIBUJO: Record<SitioId | PaisId, ReactNode> = {
  // La Estatua de la Libertad.
  ny: <>
    <path d="M15 47h18l-2-6H17z" fill="#b08968" />
    <path d="M18 41c0-8 1-13 3-17h7c3 4 4 9 4 17z" fill="#3fa58c" />
    <path d="M22 26c-1 5-1 10-1 15M27 26c1 5 1 10 1 15" stroke="#23705e" strokeWidth="1.3" fill="none" />
    <path d="M28 26l6-13" stroke="#3fa58c" strokeWidth="4" strokeLinecap="round" />
    <path d="M31.500 11h7l-1.500 3h-4z" fill="#c98a1b" />
    <path d="M35 1.500c3.500 4 3 6 3 6.500a3 3 0 0 1-6 0c0-2 2-3 3-6.500z" fill="#ffb300" />
    <rect x="15" y="27" width="6" height="8" rx="1" fill="#2c8570" transform="rotate(-10 18 31)" />
    <circle cx="24" cy="19.500" r="4.300" fill="#5cc4aa" />
    <path d="M18.500 17.500l-3-3.500 4.500 1-1-5 3.500 4L24 8.500l1.500 5.500 3.500-4-1 5 3-1-1.500 3.500z" fill="#2c8570" />
  </>,
  // El toro de bronce del Bull Ring.
  bir: <>
    <path d="M10 13C4 12 2 7 4 3c1 5 6 6 11 7zM38 13c6-1 8-6 6-10-1 5-6 6-11 7z" fill="#f3e3c3" stroke="#a88b5c" strokeWidth="1" />
    <path d="M11 18l-7 1c1 4 5 6 9 5zM37 18l7 1c-1 4-5 6-9 5z" fill="#8a4a1d" />
    <path d="M12 10c6-4 18-4 24 0 2 8-1 15-4 21-1 8-4 12-8 12s-7-4-8-12c-3-6-6-13-4-21z" fill="#b4692e" />
    <path d="M18 8c3 6 9 6 12 0-2-3-10-3-12 0z" fill="#7a3f17" />
    <ellipse cx="24" cy="36" rx="8" ry="6.500" fill="#e0a877" />
    <circle cx="18" cy="22" r="2.200" fill="#2b1608" /><circle cx="30" cy="22" r="2.200" fill="#2b1608" />
    <circle cx="21" cy="35" r="1.500" fill="#5a2d10" /><circle cx="27" cy="35" r="1.500" fill="#5a2d10" />
    <path d="M20.500 38.500c0 6 7 6 7 0" stroke="#ffc83d" strokeWidth="2" fill="none" />
  </>,
  // La abeja obrera.
  man: <>
    <ellipse cx="14" cy="17" rx="11" ry="7" fill="#cfeaf7" stroke="#6b9db5" strokeWidth="1.200" transform="rotate(28 14 17)" />
    <ellipse cx="34" cy="17" rx="11" ry="7" fill="#cfeaf7" stroke="#6b9db5" strokeWidth="1.200" transform="rotate(-28 34 17)" />
    <path d="M20 8c-1-4-4-5-6-5M28 8c1-4 4-5 6-5" stroke="#2a2118" strokeWidth="1.800" fill="none" strokeLinecap="round" />
    <circle cx="24" cy="11" r="5.500" fill="#2a2118" />
    <path d="M24 15c7 0 10 6 10 13 0 8-5 15-10 18-5-3-10-10-10-18 0-7 3-13 10-13z" fill="#ffc31f" />
    <path d="M15 21h18l1 5H14zM14.300 31h19.400l-2 5H16.300zM19 41h10l-5 5z" fill="#2a2118" />
    <circle cx="22" cy="10" r="1.100" fill="#fff" /><circle cx="26" cy="10" r="1.100" fill="#fff" />
  </>,
  // El trébol.
  dub: <>
    <path d="M24 26c1 8 3 14 8 19" stroke="#1b7a35" strokeWidth="3.600" fill="none" strokeLinecap="round" />
    <g fill="#2fae4e" stroke="#1b7a35" strokeWidth="1.200">
      <path d="M24 25C16 19 13 13 16 8c2-4 7-4 8 0 1-4 6-4 8 0 3 5 0 11-8 17z" />
      <path d="M24 25C16 19 13 13 16 8c2-4 7-4 8 0 1-4 6-4 8 0 3 5 0 11-8 17z" transform="rotate(-112 24 25)" />
      <path d="M24 25C16 19 13 13 16 8c2-4 7-4 8 0 1-4 6-4 8 0 3 5 0 11-8 17z" transform="rotate(112 24 25)" />
    </g>
    <path d="M24 24V12M23 25l-11 4M25 25l11 4" stroke="#8fe0a0" strokeWidth="1.500" strokeLinecap="round" />
  </>,
  // La Ópera de Sídney.
  aus: <>
    <path d="M1 40h46l-3 6H4z" fill="#2a86c8" />
    <path d="M4 35h40l2 5H2z" fill="#c98f62" />
    <g fill="#fffdf6" stroke="#b9a88a" strokeWidth="1.200" strokeLinejoin="round">
      <path d="M31 35c0-8 5-14 12-16 1 7-1 12-3 16z" />
      <path d="M20 35C20 22 26 12 36 8c1 11-2 20-6 27z" />
      <path d="M11 35c0-9 4-16 12-20 1 8 0 14-3 20z" />
      <path d="M4 35c0-6 3-10 8-13 1 5 0 9-1 13z" />
    </g>
    <path d="M24 35c1-10 5-19 12-27M14 35c1-8 4-14 9-20" stroke="#d9ccb2" strokeWidth="1" fill="none" />
  </>,
  // El castillo en la roca.
  edi: <>
    <path d="M1 47c3-7 7-9 9-15l6-3 9 1 8-2 6 4c2 6 6 8 8 15z" fill="#6f7f58" />
    <path d="M12 47l4-12M24 47l1-11M36 47l-3-12" stroke="#4d5a3b" strokeWidth="1.500" />
    <path d="M9 32V18h3v3h3v-3h3v3h3v11zM29 32V16h3v3h3v-3h3v3h2v13z" fill="#a89a8c" />
    <path d="M18 32V11h3v3h2v-3h3v3h2v-3h3v21z" fill="#c4b6a6" />
    <path d="M22 32v-6a2.500 2.500 0 0 1 5 0v6z" fill="#4a3d33" />
    <path d="M12 25h2v3h-2zM34 23h2v3h-2zM23.500 18h2v3h-2z" fill="#4a3d33" />
    <path d="M24.500 11V2" stroke="#4a3d33" strokeWidth="1.300" />
    <path d="M25 2h11v7H25z" fill="#1f6fd1" /><path d="M25 2l11 7M36 2l-11 7" stroke="#fff" strokeWidth="1.500" />
  </>,
  // El Titanic.
  bel: <>
    <g fill="#f0a63a"><path d="M10 11h5v14h-5zM18 11h5v14h-5zM26 11h5v14h-5zM34 11h5v14h-5z" /></g>
    <path d="M10 11h5v4h-5zM18 11h5v4h-5zM26 11h5v4h-5zM34 11h5v4h-5z" fill="#20242c" />
    <path d="M7 23h35v7H7z" fill="#fff" stroke="#b8c0c8" strokeWidth="1" />
    <path d="M1 29h46c-2 5-3 8-5 12H7C4 37 2 33 1 29z" fill="#20242c" />
    <path d="M5 37h39l-2 4H7z" fill="#b3282d" />
    <g fill="#ffd25e"><circle cx="11" cy="33" r="1.100" /><circle cx="17" cy="33" r="1.100" /><circle cx="23" cy="33" r="1.100" /><circle cx="29" cy="33" r="1.100" /><circle cx="35" cy="33" r="1.100" /></g>
    <path d="M0 42c4-3 8-3 12 0s8 3 12 0 8-3 12 0 8 3 12 0v5H0z" fill="#2a86c8" />
  </>,
  // El puente del Tyne.
  new: <>
    <path d="M0 38h48v9H0z" fill="#2a86c8" />
    <path d="M4 42h9M20 44h9M34 41h9" stroke="#9fd6f5" strokeWidth="1.500" strokeLinecap="round" />
    <path d="M2 21h7v18H2zM39 21h7v18h-7z" fill="#c9ad86" stroke="#97805e" strokeWidth="1" />
    <path d="M12 14v14M18 9v19M24 8v20M30 9v19M36 14v14" stroke="#2f8f63" strokeWidth="1.300" />
    <path d="M5 34C10 1 38 1 43 34" stroke="#2f8f63" strokeWidth="3.400" fill="none" />
    <path d="M0 27h48v3.500H0z" fill="#1f6b49" />
  </>,
  // El narciso de Gales.
  car: <>
    <path d="M24 26c1 8 0 14-1 21" stroke="#3b8f3a" strokeWidth="3.200" fill="none" strokeLinecap="round" />
    <path d="M23 46c-8-2-12-9-12-16 7 3 11 9 12 16zM24 46c7-2 11-7 12-13-7 2-11 7-12 13z" fill="#4dab4b" />
    <g fill="#ffd829" stroke="#d99e00" strokeWidth="1">
      {[0, 60, 120, 180, 240, 300].map((g) => <path key={g} d="M24 18c-5-4-5-11 0-16 5 5 5 12 0 16z" transform={`rotate(${g} 24 18)`} />)}
    </g>
    <circle cx="24" cy="18" r="6.500" fill="#ff9a1f" stroke="#c96a00" strokeWidth="1.200" />
    <circle cx="24" cy="18" r="3" fill="#b85400" />
  </>,
  // La hoja de arce.
  can: <>
    <path d="M24 32v14" stroke="#9c1c1c" strokeWidth="2.600" strokeLinecap="round" />
    <path d="M24 2l4.500 8 5-2.500-2 11 5.500-5 1.500 4 6.500-1-2.500 7 3 2.500-10.500 8 1.500 4L24 36l-12.500 2 1.500-4L2.500 26l3-2.500-2.500-7 6.500 1 1.500-4 5.500 5-2-11 5 2.500z" fill="#e0312f" stroke="#9c1c1c" strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M24 12v22M24 30l10-8M24 30l-10-8" stroke="#ffb3a8" strokeWidth="1.200" fill="none" strokeLinecap="round" />
  </>,
  // El Taj Mahal.
  ind: <>
    <path d="M2 41h44v5H2z" fill="#d9a25f" />
    <g fill="#fffaf0" stroke="#b08d5b" strokeWidth="1.100" strokeLinejoin="round">
      <path d="M4 41V14h3v27zM41 41V14h3v27zM3.500 14c0-3 1-4 2-5 1 1 2 2 2 5zM40.500 14c0-3 1-4 2-5 1 1 2 2 2 5z" />
      <path d="M11 41V25h26v16z" />
      <path d="M17 22c-5-7 3-10 7-16 4 6 12 9 7 16z" />
      <path d="M12 25c-1-4 1-5 2.500-7 1.500 2 3.500 3 2.500 7zM31 25c-1-4 1-5 2.500-7 1.500 2 3.500 3 2.500 7z" />
    </g>
    <path d="M17 25v-3h14v3z" fill="#e6d2ae" />
    <path d="M20 41v-7c0-3 2-4 4-6 2 2 4 3 4 6v7zM13 39v-4c0-1.500 1-2 2-3 1 1 2 1.500 2 3v4zM31 39v-4c0-1.500 1-2 2-3 1 1 2 1.500 2 3v4z" fill="#8a6a9c" />
    <path d="M24 6V2" stroke="#c98a1b" strokeWidth="1.600" strokeLinecap="round" />
  </>,
  // La protea.
  zaf: <>
    <path d="M24 34v13" stroke="#4b7a35" strokeWidth="3.400" strokeLinecap="round" />
    <path d="M23 45C13 45 8 40 5 33c8 0 15 4 18 12zM25 45c10 0 15-5 18-12-8 0-15 4-18 12z" fill="#5f9a45" />
    <g fill="#e8618c" stroke="#a82e5c" strokeWidth="1" strokeLinejoin="round">
      {[-62, 62, -40, 40, -20, 20].map((g) => <path key={g} d="M24 36c-6-9-5-20 0-29 5 9 6 20 0 29z" transform={`rotate(${g} 24 36)`} />)}
    </g>
    <path d="M24 36c-9-5-10-15-6-22l3 4 3-6 3 6 3-4c4 7 3 17-6 22z" fill="#ffe3ec" stroke="#d98aa6" strokeWidth="1" strokeLinejoin="round" />
    <path d="M24 34V18M20 32l-2-11M28 32l2-11" stroke="#d98aa6" strokeWidth="1.200" />
  </>,
  // El kiwi.
  nzl: <>
    <path d="M18 36l-3 9M26 36l2 9M11 45h6M25 45h6" stroke="#b9853f" strokeWidth="2.200" fill="none" strokeLinecap="round" />
    <path d="M33 17c5 3 9 9 13 18" stroke="#e0b873" strokeWidth="2.400" fill="none" strokeLinecap="round" />
    <path d="M3 27C2 17 11 10 20 12c3 0 5-4 10-4 6 0 8 6 6 10-2 3-5 3-6 7-1 8-8 13-15 12C8 37 3 33 3 27z" fill="#8a5a33" />
    <path d="M9 21c-2 4-2 8 0 11M15 17c-3 5-3 11-1 16M21 18c-2 5-3 10-2 15M26 19c-1 3-2 6-2 9" stroke="#5e3a1d" strokeWidth="1.500" fill="none" strokeLinecap="round" />
    <circle cx="31" cy="13.500" r="1.700" fill="#1b1008" />
  </>,
  // Palmera y sol de Jamaica.
  jam: <>
    <circle cx="35" cy="14" r="8" fill="#ffc62e" />
    <path d="M0 40c8-5 40-5 48 0v7H0z" fill="#f1d28f" />
    <path d="M17 40c0-9 1-16 5-24" stroke="#8a5a2b" strokeWidth="3.600" fill="none" strokeLinecap="round" />
    <g fill="#2f9e44" stroke="#1d6b2d" strokeWidth=".9" strokeLinejoin="round">
      <path d="M22 16C15 9 7 11 3 18c7-2 13-2 19-2zM22 16c-3-9-10-12-17-9 7 1 12 4 17 9zM22 16c2-9 8-12 15-10-7 2-11 5-15 10zM22 16c8-4 15-1 18 7-6-4-11-6-18-7zM22 16c-6 3-9 8-8 15 2-6 4-11 8-15zM22 16c5 3 7 8 6 14-1-5-3-10-6-14z" />
    </g>
    <circle cx="21" cy="18" r="2" fill="#6b3f1a" /><circle cx="24.500" cy="18.500" r="2" fill="#6b3f1a" />
  </>,
  // El tambor que habla de Nigeria.
  nga: <>
    <path d="M10 9l9 15-9 15h28l-9-15 9-15z" fill="#c4742f" stroke="#7a3f12" strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M14 10l7 14-7 14M20 10l3 14-3 14M28 10l-3 14 3 14M34 10l-7 14 7 14" stroke="#ffe0a3" strokeWidth="1.300" fill="none" />
    <ellipse cx="24" cy="9" rx="15" ry="5" fill="#fff1d6" stroke="#7a3f12" strokeWidth="1.500" />
    <path d="M9 39c0 6.500 30 6.500 30 0" fill="#e9c58f" stroke="#7a3f12" strokeWidth="1.500" />
    <path d="M18 22h12v4H18z" fill="#1f8a4c" />
  </>,
  // El escudo masái.
  ken: <>
    <path d="M9 45L38 4M39 45L10 4" stroke="#8a6a45" strokeWidth="2.200" strokeLinecap="round" />
    <path d="M38 4l5-3-1 7zM10 4L5 1l1 7z" fill="#cfd6dc" stroke="#7d8890" strokeWidth=".8" />
    <path d="M24 4c10 6 13 13 13 20s-3 14-13 20C14 38 11 31 11 24S14 10 24 4z" fill="#c62828" stroke="#5c1010" strokeWidth="1.400" />
    <path d="M12 17c5 3 5 11 0 14-1.500-4-1.500-10 0-14zM36 17c-5 3-5 11 0 14 1.500-4 1.500-10 0-14z" fill="#1f1f1f" />
    <path d="M24 8c3 5 4 10 4 16s-1 11-4 16c-3-5-4-10-4-16s1-11 4-16z" fill="#fff" />
    <ellipse cx="24" cy="24" rx="2.400" ry="6" fill="#c62828" />
  </>,
  // Las tres torres de Marina Bay.
  sgp: <>
    <path d="M0 40h48v7H0z" fill="#2a86c8" />
    <g fill="#d9e6ef" stroke="#6f8797" strokeWidth="1"><path d="M7 40l2-26h6l1 26zM19.500 40l1-26h6l1.500 26zM32 40l1-26h6l2 26z" /></g>
    <path d="M10 20h5M9.500 26h6M9 32h6.500M21.500 20h5M21 26h6M21 32h6.500M34 20h5M33.500 26h6M33.500 32h6.500" stroke="#7fa6bf" strokeWidth="1.200" />
    <path d="M2 9c12 3 32 3 45-2-2 5-5 8-9 8H9c-4 0-6-3-7-6z" fill="#b5475f" stroke="#7a2438" strokeWidth="1" strokeLinejoin="round" />
    <path d="M10 9c1-3 3-3 4 0M20 10c1-3 3-3 4 0M31 9c1-3 3-3 4 0" stroke="#2f9e44" strokeWidth="2" fill="none" strokeLinecap="round" />
    <path d="M4 44h8M20 43h9M36 44h8" stroke="#a9dbf7" strokeWidth="1.400" strokeLinecap="round" />
  </>,
  // El jeepney.
  phl: <>
    <path d="M4 13h30l3 9h7c2 0 3 2 3 4v10H2V17c0-2 0-4 2-4z" fill="#e53935" stroke="#7f1d1d" strokeWidth="1.200" strokeLinejoin="round" />
    <path d="M3 9h32v4H3z" fill="#ffc62e" stroke="#a87a00" strokeWidth="1" />
    <path d="M6 16h7v7H6zM15 16h7v7h-7zM24 16h8l2 7H24z" fill="#bfe6fb" stroke="#35607a" strokeWidth="1" />
    <path d="M2 27h45v4H2z" fill="#1e88e5" /><path d="M2 31h45v2H2z" fill="#ffe14d" />
    <circle cx="44" cy="25" r="2" fill="#fff3b0" />
    <circle cx="12" cy="37" r="6" fill="#22262b" /><circle cx="37" cy="37" r="6" fill="#22262b" />
    <circle cx="12" cy="37" r="2.400" fill="#cfd6dc" /><circle cx="37" cy="37" r="2.400" fill="#cfd6dc" />
  </>,
};

export function Icono({ sitio }: { sitio: SitioId | PaisId }) {
  return <svg className="ace-icono" viewBox="0 0 48 48" aria-hidden="true">{DIBUJO[sitio]}</svg>;
}
