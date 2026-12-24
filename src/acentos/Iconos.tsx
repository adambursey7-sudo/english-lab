// Lo famoso de cada sitio, dibujado para el globo y las fichas de «Accents» (dibujos propios, 48×48).
import type { ReactNode } from 'react';
import type { SitioId } from './datos';

const DIBUJO: Record<SitioId, ReactNode> = {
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
};

export function Icono({ sitio }: { sitio: SitioId }) {
  return <svg className="ace-icono" viewBox="0 0 48 48" aria-hidden="true">{DIBUJO[sitio]}</svg>;
}
