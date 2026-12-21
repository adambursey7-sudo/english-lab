// «Word formation»: montar una partida y corregir. Sin React, para probarlo con vitest.
import { mismaRespuesta } from '../motor/equivalentes';
import { normaliza } from '../motor/corregir';
import { barajar, type Azar } from '../vocabulario/motor';
import { FAMILIAS, NOMBRE_CLASE, type Clase, type Familia } from './familias';
import { FRASES, TEXTOS } from './frases';

/** elegir: cuatro opciones. pista: se escribe sabiendo qué clase de palabra es. sola: como en el examen. */
export type Ayuda = 'elegir' | 'pista' | 'sola';
export interface Item { familia: Familia; base: string; frase: string; correctas: string[]; clase: Clase; plural: boolean; titulo?: string }
export interface Paso { item: Item; ayuda: Ayuda; opciones: string[] }
export type JuegoFormacion = 'practica' | 'solas' | 'texto';

export const JUEGOS_FORMACION: readonly { id: JuegoFormacion; titulo: string; descripcion: string }[] = [
  { id: 'practica', titulo: 'Step by step', descripcion: 'First choose, then write with a clue, then on your own. 10 questions.' },
  { id: 'solas', titulo: 'No help', descripcion: 'Read the sentence, change the word and write it. 8 questions.' },
  { id: 'texto', titulo: 'The exam text', descripcion: 'A short text with eight gaps, as in the exam.' },
];

export const plural = (s: string) => (/[^aeiou]y$/.test(s) ? `${s.slice(0, -1)}ies` : /(s|x|ch|sh)$/.test(s) ? `${s}es` : `${s}s`);
const porRaiz = new Map(FAMILIAS.map((f) => [f.raiz, f]));

function item(raiz: string, base: string, frase: string, respuesta: string, titulo?: string): Item {
  const familia = porRaiz.get(raiz);
  if (!familia) throw new Error(`Word formation: no hay familia «${raiz}»`);
  const correctas = respuesta.split('/').map((s) => s.trim());
  const dada = correctas[0].toLowerCase();
  const tal = familia.formas.find((x) => x.dice === dada);
  const forma = tal ?? familia.formas.find((x) => plural(x.dice) === dada);
  if (!forma) throw new Error(`Word formation: «${dada}» no está en la familia «${raiz}»`);
  return { familia, base, frase, correctas, clase: forma.clase, plural: !tal, titulo };
}

export const ITEMS: readonly Item[] = FAMILIAS.length === 0 ? [] : FRASES.trim().split('\n').map((l) => {
  const [raiz, base, frase, respuesta] = l.split('|').map((s) => s.trim());
  return item(raiz, base, frase, respuesta);
});

const HUECO = /\{([^:}]+):([^:}]+):([^}]+)\}/g;
/** Un paso por hueco, con el texto entero delante: los de antes ya resueltos y los que faltan, como «(3) SAFE». */
export function itemsDeTexto({ titulo, texto }: (typeof TEXTOS)[number]): Item[] {
  const huecos = [...texto.matchAll(HUECO)];
  return huecos.map((h, k) => {
    let i = -1;
    const frase = texto.replace(HUECO, (_, __, base: string, r: string) => { i++; return i < k ? r : i === k ? '___' : `(${i + 1}) ${base}`; });
    return item(h[1], h[2], frase, h[3], titulo);
  });
}

/** La forma con la mayúscula que pida el hueco. */
const comoVa = (s: string, frase: string) => (/(^|[.!?]\s)___/.test(frase) ? s.charAt(0).toUpperCase() + s.slice(1) : s);
export const buena = (x: Item) => comoVa(x.correctas[0], x.frase);

/** La buena, dos de verdad de su familia y una falsa (o las que hagan falta hasta cuatro). Si pide plural, el singular va siempre. */
export function opciones(x: Item, azar: Azar = Math.random): string[] {
  const valen = x.correctas.map((c) => c.toLowerCase());
  const reales = [...new Set(x.familia.formas.map((f) => f.dice))].filter((d) => !valen.includes(d));
  const singular = x.plural ? reales.filter((d) => valen.includes(plural(d))) : [];
  const orden = [...singular, ...barajar(reales.filter((d) => !singular.includes(d)), azar)];
  const falsas = barajar(x.familia.falsas, azar);
  const malas = [...orden.slice(0, 2), ...falsas.slice(0, 1), ...orden.slice(2), ...falsas.slice(1)].slice(0, 3);
  return barajar([valen[0], ...malas], azar).map((o) => comoVa(o, x.frase));
}

export function montar(juego: JuegoFormacion, azar: Azar = Math.random): Paso[] {
  if (juego === 'texto') return itemsDeTexto(barajar(TEXTOS, azar)[0]).map((x) => ({ item: x, ayuda: 'sola', opciones: [] }));
  // Nunca dos de la misma familia en una partida: una daría la otra.
  const vistas = new Set<string>();
  const items = barajar(ITEMS, azar).filter((x) => !vistas.has(x.familia.raiz) && vistas.add(x.familia.raiz));
  if (juego === 'solas') return items.slice(0, 8).map((x) => ({ item: x, ayuda: 'sola', opciones: [] }));
  return items.slice(0, 10).map((x, i) => (i < 5 ? { item: x, ayuda: 'elegir', opciones: opciones(x, azar) } : { item: x, ayuda: i < 8 ? 'pista' : 'sola', opciones: [] }));
}

export const acierta = (x: Item, escrito: string) => {
  const dada = normaliza(escrito).trim();
  return dada !== '' && x.correctas.some((c) => mismaRespuesta(dada, normaliza(c)));
};

/** «You need a noun, in the plural.» */
export const pista = (x: Item) => `You need ${NOMBRE_CLASE[x.clase]}${x.plural ? ', in the plural' : ''}.`;

const CORTA: Record<Clase, string> = { v: 'verb', n: 'noun', per: 'person', adj: 'adj.', neg: 'negative', adv: 'adverb' };
/** La familia entera, para la explicación: «accept (verb) · acceptance (noun) · acceptable (adj.)». */
export const familiaEntera = (x: Item) => x.familia.formas.map((f) => `${f.dice} (${CORTA[f.clase]})`).join(' · ');

/** De un texto, solo la frase del hueco, sin los demás huecos. */
export const fraseSuelta = (x: Item) => (x.titulo ? x.frase.split(/(?<=[.!?])\s+/).find((f) => f.includes('___')) ?? x.frase : x.frase).replace(/\(\d\) [A-Z]+/g, '…');
