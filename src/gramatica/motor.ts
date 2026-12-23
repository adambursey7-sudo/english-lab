// Gramática: montar una partida de un tema y corregir lo escrito. Sin React, para probarlo con vitest.

import { normaliza } from '../motor/corregir';
import { mismaRespuesta } from '../motor/equivalentes';
import { barajar, type Azar } from '../vocabulario/motor';
import type { Elegir, Parrafo, PreguntaGramatica, Reescribir, Tema } from './temas';

export type JuegoGramatica = 'practica' | 'reescribir' | 'parrafo';

export const JUEGOS_GRAMATICA: readonly { id: JuegoGramatica; titulo: string; descripcion: string }[] = [
  { id: 'practica', titulo: 'Practice', descripcion: 'Choose the right form, and write a few. 10 questions.' },
  { id: 'reescribir', titulo: 'Rewrite it', descripcion: 'Complete the second sentence with the word given, as in the exam. 5 questions.' },
  { id: 'parrafo', titulo: 'Fill the paragraph', descripcion: 'A short text with five gaps, like the ones you write. Choose the right linking word.' },
];

/** «Fill the paragraph» solo sale en los temas que tienen textos. */
export const juegosDe = (tema: Tema) => JUEGOS_GRAMATICA.filter((j) => j.id !== 'parrafo' || tema.parrafos?.length);

/** Practice: casi todo elegir y algo de escribir (Adam, 16/12: «mejor elegir antes que escribir, pero que escriban algo»). */
export const ELEGIR_POR_PRACTICA = 8;
export const ESCRIBIR_POR_PRACTICA = 2;
export const POR_REESCRIBIR = 5;

/** Lo que se juega: las de elegir con sus opciones ya barajadas. */
export type Paso = (Elegir & { barajadas: string[]; titulo?: string }) | Reescribir;

const deTipo = <T extends PreguntaGramatica['tipo']>(tema: Tema, tipo: T) => tema.preguntas.filter((p): p is Extract<PreguntaGramatica, { tipo: T }> => p.tipo === tipo);

export function montarPartida(tema: Tema, juego: JuegoGramatica, azar: Azar = Math.random): Paso[] {
  if (juego === 'parrafo') return pasosDeParrafo(barajar(tema.parrafos ?? [], azar)[0], azar);
  const escribir = barajar(deTipo(tema, 'reescribir'), azar);
  if (juego === 'reescribir') return escribir.slice(0, POR_REESCRIBIR);
  const elegir = barajar(deTipo(tema, 'elegir'), azar).slice(0, ELEGIR_POR_PRACTICA).map((p) => ({ ...p, barajadas: barajar(p.opciones, azar) }));
  // Las de escribir, repartidas: no al principio (primero se coge la regla eligiendo).
  const pasos: Paso[] = [...elegir];
  escribir.slice(0, ESCRIBIR_POR_PRACTICA).forEach((p, k) => pasos.splice(Math.min(pasos.length, 4 + k * 4), 0, p));
  return pasos;
}

/** Un paso por hueco, siempre con el texto entero delante: los de antes ya resueltos y los que faltan, como «(3)». */
export function pasosDeParrafo(p: Parrafo | undefined, azar: Azar = Math.random): Paso[] {
  if (!p) return [];
  const trozos = p.texto.split('___');
  return p.huecos.map((h, k) => ({
    tipo: 'elegir', titulo: p.titulo, opciones: h.opciones, regla: h.regla, barajadas: barajar(h.opciones, azar),
    frase: trozos.map((t, i) => t + (i >= p.huecos.length ? '' : i < k ? p.huecos[i].opciones[0] : i === k ? '___' : `(${i + 1})`)).join(''),
  }));
}

/** La respuesta buena de una de elegir. */
export const buena = (p: Elegir) => p.opciones[0];

/** De un párrafo, solo la frase del hueco; las demás preguntas ya son una frase. */
export function fraseSuelta(p: Elegir & { titulo?: string }): string {
  if (!p.titulo) return p.frase;
  return p.frase.split(/(?<=[.!?])\s+/).find((f) => f.includes('___')) ?? p.frase;
}

/** La frase entera, con la buena en el hueco. */
export const fraseCompleta = (p: Elegir & { titulo?: string }) => fraseSuelta(p).replace('___', buena(p)).replace(/\(\d\)/g, '…');

/** Lo escrito, sin mayúsculas, comas ni espacios de más; acepta contracciones y ortografía británica o americana. */
const limpia = (t: string) => normaliza(t).replace(/,/g, '').replace(/\s+/g, ' ').trim();

export function aciertaReescritura(p: Reescribir, escrito: string): boolean {
  const dada = limpia(escrito);
  if (!dada) return false;
  // Si el alumno copia también el principio o el final que ya se ven, se le quitan antes de comparar.
  const inicio = limpia(p.inicio), fin = limpia(p.fin);
  let sola = dada;
  if (inicio && sola.startsWith(`${inicio} `)) sola = sola.slice(inicio.length + 1);
  if (fin && sola.endsWith(` ${fin}`)) sola = sola.slice(0, -fin.length - 1);
  return [dada, sola].some((d) => p.correctas.some((c) => mismaRespuesta(d, limpia(c))));
}

/** Id de la ronda para la clasificación (el servidor guarda hasta 20 letras). */
export const juegoDeRonda = (tema: Tema) => `g-${tema.id}`.slice(0, 20);
