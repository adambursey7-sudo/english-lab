// «Exam style»: partidas con la forma de cada parte del examen, y su corrección. Sin React, para probarlo con vitest.
import { normaliza } from '../motor/corregir';
import { mismaRespuesta } from '../motor/equivalentes';
import type { Perfil } from '../motor/perfiles';
import { barajar, type Azar } from '../vocabulario/motor';
import { ABIERTO, CLAVES, CLOZE, CONVERSACIONES, LIMITE, PAU, type Examen, type Texto, type TextoPau } from './textos';

export type JuegoEstilo = 'cloze' | 'abierto' | 'clave' | 'formacion' | 'texto' | 'conversacion';
export const NOMBRE_EXAMEN: Record<Examen, string> = { b1: 'B1', b2: 'B2', c1: 'C1', pau: 'PAU' };

interface Comun { titulo: string; frase: string; correctas: string[]; regla: string }
export type Paso =
  | (Comun & { tipo: 'elegir'; opciones: string[] })
  | (Comun & { tipo: 'escribir'; clave?: string; arriba?: string; limite?: readonly [number, number]; frases?: readonly string[] })
  | { tipo: 'verdad'; titulo: string; frase: string; frases: readonly string[]; verdadera: boolean; pruebas: readonly number[]; regla: string };

export interface Juego { id: JuegoEstilo; titulo: string; descripcion: string }
const cloze = (n: number): Juego => ({ id: 'cloze', titulo: 'Multiple-choice cloze', descripcion: `A short text with ${n} gaps. Four options for each: only one fits.` });
const abierto = (n: number): Juego => ({ id: 'abierto', titulo: 'Open cloze', descripcion: `${n} gaps and no options: write one word in each.` });
const clave = ([min, max]: readonly [number, number]): Juego => ({ id: 'clave', titulo: 'Key word transformation', descripcion: `Say the same with the word given, in ${min} to ${max} words. 6 questions.` });
const formacion: Juego = { id: 'formacion', titulo: 'Word formation', descripcion: 'DECIDE → decision: step by step, or the whole text.' };

export const JUEGOS_EXAMEN: Record<Examen, readonly Juego[]> = {
  b1: [cloze(6), abierto(6)],
  b2: [cloze(8), abierto(8), formacion, clave(LIMITE.b2)],
  c1: [cloze(8), abierto(8), formacion, clave(LIMITE.c1)],
  pau: [
    { id: 'texto', titulo: 'True or false, with evidence', descripcion: 'Decide, then tap the sentence that proves it. Then find three words in the text.' },
    { id: 'conversacion', titulo: 'Complete the conversation', descripcion: 'Five gaps: pick what you would say.' },
  ],
};

/** Los exámenes del alumno primero, sin repetir; luego los demás. */
export function ordenExamenes(perfil: Pick<Perfil, 'examen' | 'examenes'>): Examen[] {
  const suyos = (perfil.examenes ?? [perfil.examen]).map((e) => e.replace('can', '') as Examen);
  return [...new Set<Examen>([...suyos, 'b1', 'b2', 'c1', 'pau'])];
}

const HUECO = /\{([^}#]+?)\s*#([^}]+)\}/g;
const mayuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Un paso por hueco con el texto delante: los anteriores resueltos y los siguientes, como «(3)». */
export function pasosDeTexto({ titulo, texto }: Texto, tipo: 'elegir' | 'escribir', azar: Azar = Math.random): Paso[] {
  const sep = tipo === 'elegir' ? '/' : '|';
  const huecos = [...texto.matchAll(HUECO)].map((h) => ({ partes: h[1].split(sep).map((s) => s.trim()), regla: h[2].trim() }));
  return huecos.map((h, k) => {
    let i = -1;
    const frase = texto.replace(HUECO, () => { i++; return i < k ? huecos[i].partes[0] : i === k ? '___' : `(${i + 1})`; });
    const comun = { titulo, frase, regla: h.regla };
    return tipo === 'elegir' ? { ...comun, tipo, correctas: [h.partes[0]], opciones: barajar(h.partes, azar) } : { ...comun, tipo, correctas: h.partes };
  });
}

export function pasosDeClave(examen: 'b2' | 'c1'): Paso[] {
  const [min, max] = LIMITE[examen];
  return CLAVES[examen].trim().split('\n').map((l) => {
    const [arriba, clave, frase, correctas, regla] = l.split('|').map((s) => s.trim());
    return { tipo: 'escribir', titulo: `Use the word given. Write between ${min} and ${max} words.`, arriba, clave, frase, correctas: correctas.split('~').map((s) => s.trim()), regla, limite: LIMITE[examen] };
  });
}

export function pasosDePau(t: TextoPau, azar: Azar = Math.random): Paso[] {
  const { titulo, frases } = t;
  // Siempre la verdadera y dos falsas: que no se acierte diciendo «false» a todo sin mirar.
  const si = t.verdades.filter((v) => v[1]);
  const no = t.verdades.filter((v) => !v[1]);
  return [
    ...barajar([...si, ...barajar(no, azar).slice(0, 2)], azar).map(([frase, verdadera, pruebas]): Paso => ({ tipo: 'verdad', titulo, frase, frases, verdadera, pruebas, regla: `${verdadera ? 'TRUE' : 'FALSE'}: “${frases[pruebas[0]]}”` })),
    ...barajar(t.palabras, azar).slice(0, 3).map(([def, palabras]): Paso => {
      const correctas = palabras.split('~').map((s) => s.trim());
      return { tipo: 'escribir', titulo, frases, frase: `Find a word or expression in the text that means “${def}”: ___`, correctas, regla: `“${frases.find((f) => f.toLowerCase().includes(correctas[0]))}”` };
    }),
  ];
}

export function montar(examen: Examen, juego: Exclude<JuegoEstilo, 'formacion'>, azar: Azar = Math.random): Paso[] {
  if (juego === 'texto') return pasosDePau(barajar(PAU, azar)[0], azar);
  if (juego === 'conversacion') return pasosDeTexto(barajar(CONVERSACIONES, azar)[0], 'elegir', azar);
  const nivel = examen === 'pau' ? 'b1' : examen;
  if (juego === 'clave') return barajar(pasosDeClave(nivel === 'c1' ? 'c1' : 'b2'), azar).slice(0, 6);
  return pasosDeTexto(barajar(juego === 'cloze' ? CLOZE[nivel] : ABIERTO[nivel], azar)[0], juego === 'cloze' ? 'elegir' : 'escribir', azar);
}

const limpia = (s: string) => normaliza(s).replace(/[,.]/g, '').replace(/\s+/g, ' ').trim();
export const cuantas = (s: string) => limpia(s).split(' ').filter(Boolean).length;

/** En «verdad», lo dado es «true:3» o «false:0»: hay que acertar las dos cosas, como en la PAU. */
export function acierta(p: Paso, dada: string): boolean {
  if (p.tipo === 'verdad') {
    const [v, n] = dada.split(':');
    return (v === 'true') === p.verdadera && p.pruebas.includes(Number(n));
  }
  const d = limpia(dada);
  return d !== '' && p.correctas.some((c) => mismaRespuesta(d, limpia(c)));
}

/** La buena, con mayúscula si el hueco abre frase. */
export function buena(p: Paso): string {
  if (p.tipo === 'verdad') return p.verdadera ? 'TRUE' : 'FALSE';
  return p.tipo === 'escribir' && !p.clave && !p.frases && /(^|[.!?“]\s?)___/.test(p.frase) ? mayuscula(p.correctas[0]) : p.correctas[0];
}

/** De un texto, la frase (o la réplica) del hueco, sin los demás. */
export function fraseSuelta(p: Paso): string {
  if (p.tipo === 'verdad' || p.frase.length < 160) return p.frase;
  const trozo = p.frase.split(p.frase.includes('\n') ? /\n/ : /(?<=[.!?”])\s+/).find((f) => f.includes('___')) ?? p.frase;
  return trozo.replace(/\(\d\)/g, '…');
}
