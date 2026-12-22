// Cómo se ordenan y se ven los juegos: secciones por lo que se practica (cada una con su color e icono) y, dentro del
// juego, una de tres formas (cartas, tablero o carrera). Solo cambia el aspecto: los ids y el orden de JUEGOS siguen igual.
import type { TipoJuego } from './motor';

export type Forma = 'cartas' | 'tablero' | 'carrera';
export type IconoSeccion = 'aprender' | 'oir' | 'reloj' | 'puzle' | 'grama';

export interface Seccion { id: string; titulo: string; color: string; icono: IconoSeccion; juegos: TipoJuego[] }

/** Colores oscuros a propósito: llevan letra blanca encima, de día y de noche. */
export const SECCIONES: Seccion[] = [
  { id: 'aprender', titulo: 'Learn new words', color: '#3f6b2f', icono: 'aprender', juegos: ['tarjetas', 'emparejar', 'parejas'] },
  { id: 'oir', titulo: 'Listen', color: '#2a6390', icono: 'oir', juegos: ['escuchar', 'dictado'] },
  { id: 'reloj', titulo: 'Against the clock', color: '#b24d1a', icono: 'reloj', juegos: ['contrarreloj', 'lluvia', 'escalada', 'verdad'] },
  { id: 'puzle', titulo: 'Puzzles', color: '#6b3760', icono: 'puzle', juegos: ['adivina', 'grupos', 'completar'] },
  { id: 'grama', titulo: 'Words and grammar', color: '#85600c', icono: 'grama', juegos: ['preposicion', 'phrasal', 'familias', 'formas'] },
];

export const FORMA: Record<TipoJuego, Forma> = {
  tarjetas: 'cartas', emparejar: 'cartas', parejas: 'cartas', verdad: 'cartas',
  grupos: 'tablero', adivina: 'tablero', completar: 'tablero', phrasal: 'tablero', familias: 'tablero', preposicion: 'tablero',
  contrarreloj: 'carrera', escalada: 'carrera', lluvia: 'carrera', escuchar: 'carrera', formas: 'carrera', dictado: 'carrera',
};

export const seccionDe = (j: TipoJuego): Seccion => SECCIONES.find((s) => s.juegos.includes(j))!;
