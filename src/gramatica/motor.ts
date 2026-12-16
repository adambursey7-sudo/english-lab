// Gramática: montar una partida de un tema y corregir lo escrito. Sin React, para probarlo con vitest.

import { normaliza } from '../motor/corregir';
import { mismaRespuesta } from '../motor/equivalentes';
import { barajar, type Azar } from '../vocabulario/motor';
import type { Elegir, PreguntaGramatica, Reescribir, Tema } from './temas';

export type JuegoGramatica = 'practica' | 'reescribir';

export const JUEGOS_GRAMATICA: readonly { id: JuegoGramatica; titulo: string; descripcion: string }[] = [
  { id: 'practica', titulo: 'Practice', descripcion: 'Choose the right form, and write a few. 10 questions.' },
  { id: 'reescribir', titulo: 'Rewrite it', descripcion: 'Complete the second sentence with the word given, as in the exam. 5 questions.' },
];

/** Practice: casi todo elegir y algo de escribir (Adam, 16/12: «mejor elegir antes que escribir, pero que escriban algo»). */
export const ELEGIR_POR_PRACTICA = 8;
export const ESCRIBIR_POR_PRACTICA = 2;
export const POR_REESCRIBIR = 5;

/** Lo que se juega: las de elegir con sus opciones ya barajadas. */
export type Paso = (Elegir & { barajadas: string[] }) | Reescribir;

const deTipo = <T extends PreguntaGramatica['tipo']>(tema: Tema, tipo: T) => tema.preguntas.filter((p): p is Extract<PreguntaGramatica, { tipo: T }> => p.tipo === tipo);

export function montarPartida(tema: Tema, juego: JuegoGramatica, azar: Azar = Math.random): Paso[] {
  const escribir = barajar(deTipo(tema, 'reescribir'), azar);
  if (juego === 'reescribir') return escribir.slice(0, POR_REESCRIBIR);
  const elegir = barajar(deTipo(tema, 'elegir'), azar).slice(0, ELEGIR_POR_PRACTICA).map((p) => ({ ...p, barajadas: barajar(p.opciones, azar) }));
  // Las de escribir, repartidas: no al principio (primero se coge la regla eligiendo).
  const pasos: Paso[] = [...elegir];
  escribir.slice(0, ESCRIBIR_POR_PRACTICA).forEach((p, k) => pasos.splice(Math.min(pasos.length, 4 + k * 4), 0, p));
  return pasos;
}

/** La respuesta buena de una de elegir. */
export const buena = (p: Elegir) => p.opciones[0];

/** La frase entera, con la buena en el hueco. */
export const fraseCompleta = (p: Elegir) => p.frase.replace('___', buena(p));

/** Lo escrito, sin mayúsculas, comas ni espacios de más; acepta contracciones y ortografía británica o americana. */
const limpia = (t: string) => normaliza(t).replace(/,/g, '').replace(/\s+/g, ' ').trim();

export function aciertaReescritura(p: Reescribir, escrito: string): boolean {
  const dada = limpia(escrito);
  if (!dada) return false;
  return p.correctas.some((c) => mismaRespuesta(dada, limpia(c)));
}

/** Id de la ronda para la clasificación (el servidor guarda hasta 20 letras). */
export const juegoDeRonda = (tema: Tema) => `g-${tema.id}`.slice(0, 20);
