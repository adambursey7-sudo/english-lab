// Las novedades del inicio: tarjetas que llevan a una sección. Las más nuevas primero; se editan aquí.
import type { Seccion } from '../componentes/BarraInferior';

export interface Novedad { id: string; icono: string; titulo: string; texto: string; destino: Seccion; tono: 'naranja' | 'verde' | 'azul' | 'lila' }

export const NOVEDADES: readonly Novedad[] = [
  { id: 'formacion', icono: '🧱', titulo: 'Word formation', texto: 'DECIDE → decision. Step by step, until you do it like in the exam.', destino: 'nuevo', tono: 'verde' },
  { id: 'conectores', icono: '🔗', titulo: 'Linking words', texto: 'Although, despite, however… and how to use them in your writing.', destino: 'nuevo', tono: 'azul' },
  { id: 'verbos', icono: '🎵', titulo: 'Irregular verbs like a song', texto: '11 rhyming families. Say them out loud and they stay.', destino: 'nuevo', tono: 'naranja' },
  { id: 'ngsl', icono: '📚', titulo: '3,900 new words', texto: 'The NGSL and academic lists, with audio, in My words.', destino: 'palabras', tono: 'lila' },
  { id: 'clas', icono: '🏆', titulo: 'The weekly ranking', texto: 'Points for every exercise, game and grammar round.', destino: 'juegos', tono: 'verde' },
];
