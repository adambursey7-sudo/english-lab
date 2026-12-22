// Dibujos de la lista de juegos: uno por juego (160 × 80) y un icono por sección. Colores fijos, como una ilustración:
// se ven igual de día y de noche porque van dentro de su propia caja.
import type { ReactNode } from 'react';
import type { TipoJuego } from './motor';
import type { IconoSeccion } from './secciones';

const carta = (x: number, y: number, cara: boolean, giro = 0, texto = '') => (
  <g key={`${x}-${y}`} transform={`rotate(${giro} ${x + 14} ${y + 20})`}>
    <rect x={x} y={y} width="28" height="40" rx="4" fill={cara ? '#fffaf0' : '#a5402f'} stroke="#f3e6c8" strokeWidth="2" />
    {!cara && <rect x={x + 5} y={y + 5} width="18" height="30" rx="2" fill="none" stroke="#f3e6c8" strokeWidth="1" opacity=".6" />}
    {texto && <text x={x + 14} y={y + 24} fontSize="8" textAnchor="middle" fill="#2e2117" fontFamily="Georgia, serif">{texto}</text>}
  </g>
);
const pieza = (x: number, y: number, fondo: string, texto = '', ancho = 28) => (
  <g key={`${x}-${y}`}>
    <rect x={x} y={y + 2} width={ancho} height="22" rx="4" fill="#00000030" />
    <rect x={x} y={y} width={ancho} height="22" rx="4" fill={fondo} />
    {texto && <text x={x + ancho / 2} y={y + 15} fontSize="9" fontWeight="700" textAnchor="middle" fill={fondo === '#f6ecd8' ? '#3b2519' : '#fff'} fontFamily="system-ui, sans-serif">{texto}</text>}
  </g>
);
const altavoz = (color: string) => (
  <>
    <path d="M58 30h10l14-12v44L68 50H58Z" fill={color} />
    <path d="M90 28q8 12 0 24M98 20q16 20 0 40" stroke={color} strokeWidth="4" fill="none" strokeLinecap="round" />
  </>
);

const DIBUJOS: Record<TipoJuego, ReactNode> = {
  tarjetas: (
    <>
      <rect width="160" height="80" fill="#dfe8cf" />
      <rect x="44" y="16" width="60" height="44" rx="6" fill="#fff" stroke="#c9bfa8" transform="rotate(-8 74 38)" />
      <rect x="56" y="18" width="62" height="44" rx="6" fill="#fffaf0" stroke="#3f6b2f" strokeWidth="2" />
      <text x="87" y="45" fontSize="13" textAnchor="middle" fill="#2e2117" fontFamily="Georgia, serif">step</text>
      <path d="M126 30q10 10 0 20" stroke="#3f6b2f" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M121 47l5 3 3-6" stroke="#3f6b2f" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  emparejar: (
    <>
      <rect width="160" height="80" fill="#e4ecd6" />
      {[14, 44].map((y, k) => <g key={y}>{pieza(18, y, '#fffaf0', k ? 'open' : 'next', 46)}{pieza(96, y, '#fffaf0', k ? 'abrir' : 'siguiente', 46)}</g>)}
      <path d="M66 25C80 25 82 55 94 55" stroke="#3f6b2f" strokeWidth="3" fill="none" />
      <path d="M66 55C80 55 82 25 94 25" stroke="#3f6b2f" strokeWidth="3" fill="none" strokeDasharray="4 3" />
    </>
  ),
  parejas: (
    <>
      <rect width="160" height="80" fill="#2f5a2b" />
      {carta(16, 18, false, -4)}{carta(50, 14, true, 0, 'step')}{carta(84, 20, false, 3)}{carta(118, 14, true, -2, 'paso')}
    </>
  ),
  escuchar: (
    <>
      <rect width="160" height="80" fill="#d3e4f0" />
      {altavoz('#2a6390')}
      <rect x="112" y="18" width="34" height="14" rx="7" fill="#fff" /><rect x="112" y="38" width="34" height="14" rx="7" fill="#2a6390" />
      <rect x="112" y="58" width="34" height="14" rx="7" fill="#fff" />
    </>
  ),
  dictado: (
    <>
      <rect width="160" height="80" fill="#d3e4f0" />
      <g transform="translate(-30 0)">{altavoz('#2a6390')}</g>
      <rect x="86" y="44" width="62" height="20" rx="4" fill="#fff" stroke="#2a6390" strokeWidth="2" />
      <text x="92" y="58" fontSize="11" fill="#2e2117" fontFamily="Georgia, serif">walk|</text>
      <path d="M130 14l12 12-20 20-8 2 2-8Z" fill="#f3d27c" stroke="#2e2117" strokeWidth="1.5" />
    </>
  ),
  contrarreloj: (
    <>
      <rect width="160" height="80" fill="#f3d2b5" />
      <rect y="58" width="160" height="22" fill="#6b6f75" />
      <path d="M0 69h160" stroke="#fff" strokeWidth="2" strokeDasharray="8 6" />
      <circle cx="80" cy="34" r="22" fill="#fff" stroke="#b24d1a" strokeWidth="5" />
      <path d="M80 34V20M80 34l10 6" stroke="#2e2117" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="73" y="6" width="14" height="6" rx="2" fill="#b24d1a" />
      <rect x="146" y="58" width="6" height="22" fill="#fff" /><rect x="146" y="58" width="6" height="5" fill="#222" /><rect x="146" y="68" width="6" height="5" fill="#222" />
    </>
  ),
  lluvia: (
    <>
      <rect width="160" height="80" fill="#9fb8c9" />
      <ellipse cx="48" cy="14" rx="32" ry="11" fill="#eef2f4" /><ellipse cx="112" cy="12" rx="28" ry="10" fill="#e3e9ec" />
      {[22, 56, 92, 124].map((x, k) => <g key={x}><path d={`M${x + 15} ${26 + (k % 2) * 14}v4`} stroke="#fff" strokeWidth="2" /><rect x={x} y={32 + (k % 2) * 14} width="32" height="12" rx="6" fill="#fff" /></g>)}
      <rect y="72" width="160" height="8" fill="#4e7a3a" />
    </>
  ),
  escalada: (
    <>
      <rect width="160" height="80" fill="#d6e6ee" />
      <circle cx="28" cy="20" r="9" fill="#f3d27c" />
      <path d="M0 80 38 46 64 62 100 16 142 70 160 60V80Z" fill="#4a7a3c" />
      <path d="M91 28 100 16 109 30Z" fill="#fff" />
      <path d="M100 16V4l10 4-10 4" fill="#c4452d" />
      <path d="M18 74 48 64 70 52 90 36" stroke="#e8f0d8" strokeWidth="2" strokeDasharray="4 3" fill="none" />
    </>
  ),
  verdad: (
    <>
      <rect width="160" height="80" fill="#2f5a2b" />
      <rect x="54" y="10" width="52" height="62" rx="6" fill="#fffaf0" stroke="#f3d27c" strokeWidth="2" transform="rotate(6 80 41)" />
      <text x="80" y="38" fontSize="10" textAnchor="middle" fill="#2e2117" fontFamily="Georgia, serif" transform="rotate(6 80 41)">step</text>
      <text x="80" y="52" fontSize="9" textAnchor="middle" fill="#2e2117" transform="rotate(6 80 41)">= paso</text>
      <circle cx="26" cy="40" r="14" fill="#a5402f" /><path d="M20 34l12 12M32 34 20 46" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <circle cx="134" cy="40" r="14" fill="#f3d27c" /><path d="M127 40l5 5 9-10" stroke="#2e2117" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  adivina: (
    <>
      <rect width="160" height="80" fill="#ecdfe9" />
      {['#4e7a2e', '#e9b949', '#7d766b', '#4e7a2e', '#4e7a2e'].map((c, k) => <rect key={k} x={20 + k * 25} y="14" width="21" height="22" rx="3" fill={c} />)}
      {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={20 + k * 25} y="42" width="21" height="22" rx="3" fill="#fffaf0" stroke="#c9b8c4" strokeWidth="1.5" />)}
      <text x="30.5" y="29" fontSize="12" fontWeight="700" textAnchor="middle" fill="#fff">S</text>
    </>
  ),
  grupos: (
    <>
      <rect width="160" height="80" fill="#c99a5b" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((k) => pieza(10 + (k % 4) * 36, 12 + Math.floor(k / 4) * 30, k < 4 ? '#6b3760' : k === 5 || k === 6 ? '#f3d27c' : '#f6ecd8', '', 32))}
    </>
  ),
  completar: (
    <>
      <rect width="160" height="80" fill="#c99a5b" />
      <rect x="10" y="12" width="140" height="24" rx="5" fill="#f6ecd8" />
      <text x="18" y="28" fontSize="10" fill="#3b2519" fontFamily="Georgia, serif">I</text>
      <rect x="28" y="19" width="36" height="12" rx="3" fill="none" stroke="#6b3760" strokeWidth="2" strokeDasharray="3 2" />
      <text x="70" y="28" fontSize="10" fill="#3b2519" fontFamily="Georgia, serif">to school.</text>
      {pieza(14, 46, '#f6ecd8', 'hope', 30)}{pieza(48, 46, '#6b3760', 'walk', 30)}{pieza(82, 46, '#f6ecd8', 'must', 30)}{pieza(116, 46, '#f6ecd8', 'haul', 30)}
    </>
  ),
  preposicion: (
    <>
      <rect width="160" height="80" fill="#efe2c2" />
      <text x="16" y="34" fontSize="15" fill="#3b2519" fontFamily="Georgia, serif">depend</text>
      {pieza(82, 18, '#85600c', 'on', 30)}
      {pieza(16, 48, '#f6ecd8', 'in', 30)}{pieza(52, 48, '#f6ecd8', 'at', 30)}{pieza(88, 48, '#f6ecd8', 'of', 30)}{pieza(124, 48, '#f6ecd8', 'to', 26)}
    </>
  ),
  phrasal: (
    <>
      <rect width="160" height="80" fill="#efe2c2" />
      {pieza(16, 28, '#85600c', 'call', 40)}
      <text x="64" y="44" fontSize="16" fontWeight="700" fill="#3b2519">+</text>
      {pieza(80, 28, '#f3d27c', 'off', 34)}
      <rect x="80" y="54" width="34" height="8" rx="3" fill="#00000022" />
      <path d="M122 39h10" stroke="#3b2519" strokeWidth="3" strokeLinecap="round" /><path d="M128 34l5 5-5 5" stroke="#3b2519" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="146" cy="39" r="7" fill="#4e7a2e" />
    </>
  ),
  familias: (
    <>
      <rect width="160" height="80" fill="#efe2c2" />
      <rect x="76" y="36" width="8" height="38" fill="#7a5230" />
      <circle cx="80" cy="30" r="24" fill="#4a7a3c" />
      <path d="M80 50 56 66M80 54l26 14" stroke="#7a5230" strokeWidth="4" />
      {pieza(10, 8, '#f6ecd8', 'forgive', 44)}{pieza(108, 10, '#85600c', 'forgiving', 46)}{pieza(102, 52, '#f6ecd8', 'forgiveness', 54)}
    </>
  ),
  formas: (
    <>
      <rect width="160" height="80" fill="#f3d2b5" />
      <rect y="58" width="160" height="22" fill="#6b6f75" />
      {pieza(8, 26, '#fffaf0', 'go', 36)}{pieza(62, 26, '#85600c', 'went', 36)}{pieza(116, 26, '#85600c', 'gone', 36)}
      <path d="M46 37h12M100 37h12" stroke="#3b2519" strokeWidth="3" strokeLinecap="round" />
      <path d="M0 69h160" stroke="#fff" strokeWidth="2" strokeDasharray="8 6" />
    </>
  ),
};

export function DibujoJuego({ id }: { id: TipoJuego }) {
  return <svg className="voc-dibujo" viewBox="0 0 160 80" aria-hidden="true" preserveAspectRatio="xMidYMid slice">{DIBUJOS[id]}</svg>;
}

const ICONOS: Record<IconoSeccion, ReactNode> = {
  aprender: <><rect x="4" y="6" width="11" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /><rect x="9" y="3" width="11" height="14" rx="2" fill="currentColor" opacity=".45" /></>,
  oir: <path d="M6 15a6 6 0 1 1 10-4c0 3-3 3-3 6a3 3 0 0 1-5 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />,
  reloj: <><circle cx="12" cy="13" r="8" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 13V8M12 13l4 2M10 3h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></>,
  puzle: <path d="M5 5h6v2a2 2 0 1 0 3 0V5h5v6h-2a2 2 0 1 0 0 3h2v5H5z" fill="currentColor" fillOpacity=".35" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />,
  grama: <path d="M5 19 12 4l7 15M8 13h8" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />,
};

export function Icono({ icono }: { icono: IconoSeccion }) {
  return <svg className="voc-icono" viewBox="0 0 24 24" aria-hidden="true">{ICONOS[icono]}</svg>;
}
