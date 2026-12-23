// Motor de los juegos de vocabulario: qué palabras tocan en cada ronda, qué opciones se ofrecen, cómo se corrige y el
// progreso de cada alumno (guardado en su móvil). Sin React: todo se prueba en motor.test.ts.

import { mismaOrtografia } from '../motor/equivalentes';
import type { Perfil } from '../motor/perfiles';
import { FAMILIAS, type Clase, type Familia } from '../formacion/familias';
import { conector, FUNCIONES, type Funcion } from './conectores';
import { sinParentesis, vecinas, VOCABULARIO, type Ficha, type TipoPalabra } from './datos';

export type TipoJuego = 'tarjetas' | 'emparejar' | 'dictado' | 'escuchar' | 'completar' | 'parejas' | 'contrarreloj' | 'escalada' | 'verdad' | 'adivina' | 'grupos' | 'lluvia' | 'preposicion' | 'phrasal' | 'familias' | 'formas';

export interface InfoJuego { id: TipoJuego; titulo: string; descripcion: string; icono: string; porRonda: number }

export const JUEGOS: InfoJuego[] = [
  { id: 'tarjetas', titulo: 'Flashcards', descripcion: 'Hear the word, think of its meaning, then flip the card.', icono: '🃏', porRonda: 10 },
  { id: 'emparejar', titulo: 'Match up', descripcion: 'Match each word with its meaning.', icono: '🔗', porRonda: 6 },
  { id: 'dictado', titulo: 'Listen and write', descripcion: 'Hear a word and spell it correctly.', icono: '✍️', porRonda: 8 },
  { id: 'escuchar', titulo: 'Listen and choose', descripcion: 'Hear a word and pick the right one.', icono: '👂', porRonda: 10 },
  { id: 'completar', titulo: 'Complete the sentence', descripcion: 'Choose the missing word in the sentence.', icono: '🧩', porRonda: 8 },
  { id: 'parejas', titulo: 'Memory', descripcion: 'Turn over the cards and find each word and its translation.', icono: '🧠', porRonda: 6 },
  { id: 'contrarreloj', titulo: 'Beat the clock', descripcion: 'One minute: how many can you get right?', icono: '⏱️', porRonda: 40 },
  { id: 'escalada', titulo: 'The climb', descripcion: 'Every right answer takes you up the mountain. Get one wrong and you slip down, but never below your last camp.', icono: '⛰️', porRonda: 14 },
  { id: 'verdad', titulo: 'True or false?', descripcion: 'A word and a meaning: do they match? Answer fast and keep your streak going.', icono: '✅', porRonda: 20 },
  { id: 'adivina', titulo: 'Guess the word', descripcion: 'Find the English word from its meaning. Six tries: the colours tell you which letters are right.', icono: '🔤', porRonda: 3 },
  { id: 'grupos', titulo: 'Four groups', descripcion: 'Sixteen words: sort them into four groups of four. Four mistakes and you are out.', icono: '🧩', porRonda: 16 },
  { id: 'lluvia', titulo: 'Word rain', descripcion: 'Meanings fall from the sky: type the English word before they hit the ground. Three misses and it is over.', icono: '🌧️', porRonda: 16 },
  { id: 'preposicion', titulo: 'Which preposition?', descripcion: 'depend ___ → on', icono: '📍', porRonda: 10 },
  { id: 'phrasal', titulo: 'Build the phrasal verb', descripcion: 'call + off = cancel', icono: '🧱', porRonda: 8 },
  { id: 'familias', titulo: 'Word families', descripcion: 'forgive, forgiveness, unforgiving: pick the one that fits.', icono: '🌳', porRonda: 8 },
  { id: 'formas', titulo: 'Three forms', descripcion: 'go → went → gone: write the past and the past participle.', icono: '🔁', porRonda: 10 },
];

/** Todos los que tienen cuenta, en cualquier examen. El invitado no: no se le guarda el progreso. */
export function veVocabulario(perfil: Perfil | undefined): boolean {
  return perfil !== undefined;
}

// ---- Textos ----

/** Primer significado, el que sale en los juegos. */
export const primera = (p: Pick<Ficha, 'es'>) => p.es.split(/[,;]/)[0].trim();

/** Para comparar lo que se escribe: sin mayúsculas, apóstrofo curvo = recto, guion = espacio, -ize = -ise. */
export function normaliza(s: string): string {
  let n = normalizadas.get(s);
  if (n === undefined) {
    n = normalizar(s);
    // Lo que escribe el alumno también pasa por aquí: con tope, para que no crezca sin fin.
    if (normalizadas.size < 30_000) normalizadas.set(s, n);
  }
  return n;
}
const normalizadas = new Map<string, string>();

function normalizar(s: string): string {
  return s.toLowerCase()
    .replace(/[‘’ʼ`´]/g, "'")
    .replace(/[-‐-―]/g, ' ')
    .replace(/[.,;:!?()"“”/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(apolog|special)iz/g, '$1is')
    .replace(/\brumors\b/g, 'rumours');
}

/** ¿Está bien escrita? Vale con o sin lo que va entre paréntesis, y en ortografía británica o americana (favourite = favorite). */
export function aciertaEscrita(p: Ficha, dada: string): boolean {
  const buenas = [p.dice, sinParentesis(p.id), p.id.replace(/\((n|v)\)/g, ''), ...p.vale];
  const d = normaliza(dada);
  return d !== '' && buenas.some((b) => mismaOrtografia(d, normaliza(b)));
}

const CORCHETES = /\[([^\]]+)\]/g;
export const HUECO = '_____';
export const fraseEntera = (p: Ficha) => p.frase.replace(CORCHETES, '$1');
/** Con «a/an» delante del hueco: «She is a _____ player» ya descartaba todo lo que empieza por vocal. */
export const fraseConHueco = (p: Ficha) => p.frase.replace(CORCHETES, HUECO).replace(/\b([Aa])n? (?=_____)/g, (_, a: string) => (a === 'A' ? 'A/An ' : 'a/an '));

// ---- Verbos irregulares ----

/** «burnt/burned» → ['burnt', 'burned']. */
export const variantes = (forma: string) => forma.split('/').map((s) => s.trim()).filter(Boolean);
/** Lo que se ve de las formas: «went», «burnt / burned». */
export const verForma = (forma: string) => variantes(forma).join(' / ');

/** ¿Están bien el pasado y el participio? Vale cualquiera de las variantes de cada uno. */
export function aciertaFormas(p: Ficha, pasado: string, participio: string): { pasado: boolean; participio: boolean } {
  const bien = (forma: string, dada: string) => dada.trim() !== '' && variantes(forma).some((v) => normaliza(v) === normaliza(dada));
  return { pasado: bien(p.formas?.[0] ?? '', pasado), participio: bien(p.formas?.[1] ?? '', participio) };
}

/** Lo que tapa la frase de un verbo irregular: «went» en «We [went] to the beach». */
export const tapada = (p: Ficha) => [...p.frase.matchAll(CORCHETES)].map((m) => m[1]).join(' ');

/** «run» → running, «make» → making, «lie» → lying. Solo para los verbos irregulares de la lista. */
export function conIng(v: string): string {
  if (/ie$/.test(v)) return `${v.slice(0, -2)}ying`;
  if (v.length > 2 && /[^eoy]e$/.test(v)) return `${v.slice(0, -1)}ing`;
  const corto = /^[^aeiou]*(qu)?[aeiou][bdgmnpt]$/.test(v);
  return corto || /^(begin|forget|forbid|upset|reset|input|babysit|outrun|rerun|unzip)$/.test(v) ? `${v}${v.at(-1)}ing` : `${v}ing`;
}

/** «Complete the sentence» con un verbo irregular: sus formas, una inventada con -ed (goed) y, si faltan, la de -ing. */
export function opcionesFormas(p: Ficha, azar: Azar = Math.random): string[] {
  const buena = tapada(p);
  const [pasado, participio] = p.formas!;
  const base = p.dice;
  const regular = base.endsWith('e') && base.length > 2 ? `${base}d` : `${base}ed`;
  // «waked» también sale en algunos diccionarios: no se ofrece como forma inventada (igual que en verbos.ts).
  const todas = [buena, base, ...variantes(pasado), ...variantes(participio), ...(regular === 'waked' ? [] : [regular])];
  // Sin dos iguales y sin otra que también valdría en ese hueco (las dos variantes de un participio).
  const valen = new Set([buena, ...[pasado, participio].filter((f) => variantes(f).includes(buena)).flatMap(variantes)]);
  const malas = [...new Set(todas.filter((o) => !valen.has(o)))];
  if (malas.length < 3) malas.push(conIng(base));
  if (malas.length < 3) malas.push(`${base}s`);
  // «forecast»: las tres formas y «forecasted» valen; queda el nombre, que en ese hueco nunca cabe.
  if (malas.length < 3) malas.push(`${base}er`);
  return barajar([buena, ...barajar(malas, azar).slice(0, 3)], azar);
}

/** La frase con solo la preposición tapada (la última palabra del último corchete). */
export function fraseSinPreposicion(p: Ficha): string {
  const ultimo = p.frase.lastIndexOf('[');
  const fin = p.frase.indexOf(']', ultimo);
  const dentro = p.frase.slice(ultimo + 1, fin).split(' ');
  dentro.pop();
  return (p.frase.slice(0, ultimo) + [...dentro, HUECO].join(' ') + p.frase.slice(fin + 1)).replace(CORCHETES, '$1');
}

// ---- Palabras que se confunden ----

// Guardados: elegir opciones compara una palabra con las 7.500 de las listas.
const sabidos = new WeakMap<Ficha, string[]>();
const significados = (p: Ficha) => {
  let s = sabidos.get(p);
  if (!s) sabidos.set(p, s = p.es.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;]/).map((x) => x.replace(/\s+/g, ' ').trim().replace(/^(\S+[aeiíáé]r)se\b/, '$1')).filter(Boolean));
  return s;
};
/** Lo que dice la definición, trozo a trozo: «almost» en «nearly» ya es otra palabra de las listas. */
const definidas = new WeakMap<Ficha, string[]>();
const definicion = (p: Ficha) => {
  let d = definidas.get(p);
  if (!d) definidas.set(p, d = normaliza(p.def.replace(/^(in)?formal: /, '').replace(/[,;]| or /g, '|').replace(/\|/g, ' ¦ ')).split('¦').map((x) => x.trim().replace(/^to /, '')));
  return d;
};
/** Los grupos «=» en los que está cada palabra. */
const indices = new WeakMap<string[][], Map<string, string[][]>>();
const gruposDe = (id: string, grupos: string[][]): string[][] => {
  let m = indices.get(grupos);
  if (!m) {
    indices.set(grupos, m = new Map());
    for (const g of grupos) for (const x of g) m.set(x, [...(m.get(x) ?? []), g]);
  }
  return m.get(id) ?? [];
};

/** ¿Podrían valer las dos como respuesta? Mismo texto, algún significado igual o en un grupo «=» de las listas. */
export function seConfunden(a: Ficha, b: Ficha, grupos: string[][] = VOCABULARIO.confusos): boolean {
  if (a.id === b.id || normaliza(a.dice) === normaliza(b.dice)) return true;
  const de = significados(a);
  if (significados(b).some((s) => de.includes(s))) return true;
  if (definicion(a).includes(normaliza(b.dice)) || definicion(b).includes(normaliza(a.dice))) return true;
  // Lo apuntado en `x:` (give out ~ pass out) vale para todos los juegos, no solo para montar el phrasal verb.
  if (a.noOfrecer.includes(b.dice) || b.noOfrecer.includes(a.dice)) return true;
  return gruposDe(a.id, grupos).some((g) => g.includes(b.id));
}

// ---- Azar ----

export type Azar = () => number;
export function barajar<T>(lista: readonly T[], azar: Azar = Math.random): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---- Opciones ----

/** Tres palabras falsas que no se confunden con la buena ni entre sí; mejor del mismo tipo (y, al oír, parecidas). */
export function distractores(p: Ficha, todas: Ficha[] = vecinas(p), azar: Azar = Math.random, parecidas = false): Ficha[] {
  // Entre conectores, primero los que llevan lo mismo detrás: así decide el significado y no «lo que suena».
  const detras = conector(p.id)?.detras;
  const puntos = (q: Ficha) => {
    let s = azar() * 2;
    if (detras ? conector(q.id)?.detras === detras : q.tipo === p.tipo) s += 2;
    if (parecidas) {
      if (q.dice[0] === p.dice[0]) s += 2;
      if (q.dice.slice(-3) === p.dice.slice(-3)) s += 1;
      if (q.dice.split(' ').length === p.dice.split(' ').length) s += 1;
    }
    return s;
  };
  // De más a menos puntos, pero sin ordenar la lista entera: casi siempre bastan las tres o cuatro primeras.
  const nota = todas.map(puntos);
  const fuera: Ficha[] = [];
  while (fuera.length < 3) {
    let k = -1;
    for (let i = 0; i < nota.length; i++) if (nota[i] >= 0 && (k < 0 || nota[i] > nota[k])) k = i;
    if (k < 0) break;
    nota[k] = -1;
    const q = todas[k];
    if (seConfunden(p, q) || fuera.some((f) => normaliza(f.dice) === normaliza(q.dice) || primera(f) === primera(q))) continue;
    fuera.push(q);
  }
  return fuera;
}

// Sin «over»: cabe como falsa en casi todas (agree over, complain over, think over, talk over). Revisión total, 22/12.
const PREPOSICIONES = ['on', 'of', 'to', 'for', 'with', 'at', 'in', 'from', 'about', 'by', 'into'];

/** Preposiciones que valen para la ficha: «beneficial for / to» → for, to. */
export function preposicionesDe(p: Ficha): string[] {
  const trozos = sinParentesis(p.id).split(' / ');
  return trozos.map((t) => t.split(' ').pop() ?? '');
}

/** Opciones de «¿Qué preposición va?»: una buena y tres que no valen en esa frase. */
export function opcionesPreposicion(p: Ficha, azar: Azar = Math.random): { buena: string; opciones: string[] } {
  const valen = preposicionesDe(p);
  const buena = valen[0];
  const base = sinParentesis(p.id).split(' ')[0];
  // agree on / with / to: si la misma palabra va con otra preposición en las listas, esa no se ofrece.
  const hermanas = VOCABULARIO.palabras.filter((q) => q.tipo === 'prep' && sinParentesis(q.id).split(' ')[0] === base).flatMap(preposicionesDe);
  const malas = PREPOSICIONES.filter((x) => !valen.includes(x) && !hermanas.includes(x) && !p.noOfrecer.includes(x));
  return { buena, opciones: barajar([buena, ...barajar(malas, azar).slice(0, 3)], azar) };
}

/** «call off» → call + off; «count someone in» → count + in; «come up with» → come + up with. */
export function piezasPhrasal(p: Ficha): { verbo: string; particula: string } {
  const [verbo, ...resto] = p.dice.split(' ').filter((x) => x !== 'someone');
  return { verbo, particula: resto.join(' ') };
}

/** Cuatro verbos y cuatro partículas con los que solo se puede montar un phrasal verb que signifique eso. */
export function opcionesPhrasal(p: Ficha, azar: Azar = Math.random): { verbos: string[]; particulas: string[] } {
  const buena = piezasPhrasal(p);
  const pvs = VOCABULARIO.palabras.filter((q) => q.tipo === 'pv');
  const otros = new Set(p.noOfrecer);
  for (const q of pvs) {
    const z = piezasPhrasal(q);
    if (seConfunden(p, q)) otros.add(`${z.verbo} ${z.particula}`);
  }
  otros.delete(`${buena.verbo} ${buena.particula}`);
  const verbos = [buena.verbo];
  const particulas = [buena.particula];
  // Primero, partículas que sí van con ese verbo (call on / call off): es lo que hay que distinguir.
  const suyas = pvs.filter((q) => piezasPhrasal(q).verbo === buena.verbo);
  for (const q of [...barajar(suyas, azar).slice(0, 2), ...barajar(pvs, azar)]) {
    const z = piezasPhrasal(q);
    if (particulas.length < 4 && !particulas.includes(z.particula) && verbos.every((v) => !otros.has(`${v} ${z.particula}`))) particulas.push(z.particula);
    if (verbos.length < 4 && !verbos.includes(z.verbo) && particulas.every((x) => !otros.has(`${z.verbo} ${x}`))) verbos.push(z.verbo);
  }
  return { verbos: barajar(verbos, azar), particulas: barajar(particulas, azar) };
}

/** Formas de su familia para elegir (sin dos que valgan a la vez: despair / desperation). Menos de dos = no se puede jugar. */
export function opcionesFamilia(p: Ficha, azar: Azar = Math.random, familias: Ficha[][] = VOCABULARIO.familias): string[] {
  const suya = familias.find((g) => g.includes(p)) ?? [];
  const tabla = tablaDe(p, suya);
  const clases = CLASES_TIPO[p.tipo] ?? [];
  // Las de la lista que se confunden con ella (despair / desperation) y las de la tabla de su misma clase, fuera: valdrían.
  const lista = suya.map((q) => q.dice);
  const valdrian = new Set(suya.filter((q) => q.tipo === p.tipo && seConfunden(p, q)).map((q) => q.dice));
  const mismas = new Set(tabla?.formas.filter((x) => x.clase === clases[0]).map((x) => x.dice));
  const reales = [...new Set([...lista, ...(tabla?.formas.map((x) => x.dice).filter((d) => !mismas.has(d)) ?? [])])].filter((d) => d !== p.dice && !valdrian.has(d));
  const falsas = barajar(FALSAS_PREPOSICION[p.id] ?? tabla?.falsas ?? [], azar);
  const orden = barajar(reales, azar);
  const malas = [...orden.slice(0, 2), ...falsas.slice(0, 1), ...orden.slice(2), ...falsas.slice(1)].slice(0, 3);
  return malas.length === 0 ? [] : barajar([p.dice, ...malas], azar);
}

/** Las palabras de la tabla de familias que cabrían en la frase por su clase; la primera es la que se quita. */
const CLASES_TIPO: Partial<Record<TipoPalabra, Clase[]>> = { n: ['n', 'per'], v: ['v'], adj: ['adj', 'neg'], adv: ['adv'] };
/** Las que llevan preposición no están en la tabla: sus errores típicos, aquí. */
const FALSAS_PREPOSICION: Record<string, string[]> = {
  'interest in': ['interesting in', 'interestment in'], 'interested in': ['interesting in', 'interestment in'],
  'benefit from': ['beneficial from', 'benefitment from'], 'beneficial for / to': ['benefit for', 'benefitful for'],
  'react to': ['reactment to', 'reactive at'], 'reaction to': ['reactment to', 'reacting at'],
  'relate to': ['relatement to', 'relationship to'], 'relationship with': ['relatement with', 'relationness with'],
  'succeed in': ['success in', 'succeedful in'], 'successful at': ['success at', 'succeedful at'],
  'apologise for': ['apologisement for', 'apology to'], 'apologise to': ['apologisement to', 'apology for'],
  'congratulate on': ['congratulament on', 'congratulance on'],
};
const tablas = new Map<Ficha, Familia | undefined>();
/** Su familia en la tabla: si la palabra está en una lista «~» vale por cualquiera de ellas; si no, por ella misma y su clase. */
function tablaDe(p: Ficha, suya: Ficha[]): Familia | undefined {
  if (!tablas.has(p)) {
    const clases = CLASES_TIPO[p.tipo] ?? [];
    const propia = FAMILIAS.find((f) => f.formas.some((x) => x.dice === p.dice && clases.includes(x.clase)));
    tablas.set(p, propia ?? (suya.length > 0 ? FAMILIAS.find((f) => suya.some((q) => f.formas.some((x) => x.dice === q.dice))) : undefined));
  }
  return tablas.get(p);
}
const conFamilia = new Map<Ficha, boolean>();
/** ¿Se puede jugar? Hacen falta cuatro opciones y que la frase lleve la palabra tal cual (no «decisions»). */
function sirveFamilia(p: Ficha): boolean {
  let v = conFamilia.get(p);
  if (v === undefined) {
    const enLista = VOCABULARIO.familias.some((g) => g.includes(p));
    v = (enLista || (!p.formas && normaliza(tapada(p)) === normaliza(p.dice))) && opcionesFamilia(p).length === 4;
    conFamilia.set(p, v);
  }
  return v;
}

/** ¿Puede salir esta palabra en ese juego? */
export function sirve(juego: TipoJuego, p: Ficha): boolean {
  if (juego === 'preposicion') return p.tipo === 'prep';
  if (juego === 'phrasal') return p.tipo === 'pv';
  if (juego === 'familias') return sirveFamilia(p);
  if (juego === 'formas') return p.formas !== undefined;
  if (juego === 'adivina') return LETRAS_ADIVINA.test(p.dice);
  return true;
}

// ---- Progreso (repaso espaciado, por alumno, en el móvil) ----

/** Días hasta que vuelve, según cuántas veces seguidas la ha sabido. */
export const INTERVALOS = [1, 3, 7, 14, 30];
export const APRENDIDA = INTERVALOS.length;

/**
 * Lo que el móvil sabe de cada palabra. `desde` (día en que la vio por primera vez) y `aprendida` (día en que llegó a la
 * última caja) se añadieron en diciembre de 2026 para «My words»: las tarjetas de antes no los tienen.
 */
export interface Tarjeta { caja: number; proxima: string; ultima: string; fallos: number; aciertos: number; desde?: string; aprendida?: string }
export type Tarjetas = Record<string, Tarjeta>;

export function dia(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function sumarDias(iso: string, n: number): string {
  const [a, m, d] = iso.split('-').map(Number);
  return dia(new Date(a, m - 1, d + n));
}

export function responder(t: Tarjeta | undefined, bien: boolean, hoy: string): Tarjeta {
  // Lo que ya se sabía de la palabra se conserva siempre (también campos que pueda añadir otra versión).
  const antes = { ...t, desde: t ? t.desde : hoy };
  if (!bien) return { ...antes, caja: 0, proxima: sumarDias(hoy, INTERVALOS[0]), ultima: hoy, fallos: (t?.fallos ?? 0) + 1, aciertos: t?.aciertos ?? 0 };
  const aciertos = (t?.aciertos ?? 0) + 1;
  if (!t) return { ...antes, caja: 1, proxima: sumarDias(hoy, INTERVALOS[1]), ultima: hoy, fallos: 0, aciertos };
  // Acertarla otra vez antes de que toque no la da por aprendida: si no, cinco rondas el mismo día bastarían.
  if (t.caja >= APRENDIDA || t.proxima > hoy) return { ...t, ultima: hoy, aciertos };
  const caja = t.caja + 1;
  // Si la falló y la vuelve a aprender, cuenta en la semana de ahora.
  const aprendida = caja >= APRENDIDA ? hoy : t.aprendida;
  return { ...t, caja, proxima: sumarDias(hoy, INTERVALOS[Math.min(caja, APRENDIDA - 1)]), ultima: hoy, fallos: t.fallos, aciertos, aprendida };
}

const clave = (perfilId: string) => `english-lab.vocabulario:${perfilId}`;

export function leerTarjetas(perfilId: string): Tarjetas {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(clave(perfilId)) ?? '{}');
    if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
    return Object.fromEntries(Object.entries(x as Tarjetas).filter(([, t]) => t && typeof t.caja === 'number' && typeof t.proxima === 'string' && typeof t.ultima === 'string'));
  } catch {
    return {};
  }
}

export function apuntar(perfilId: string, id: string, bien: boolean, hoy = dia()): void {
  const t = leerTarjetas(perfilId);
  t[id] = responder(t[id], bien, hoy);
  const d = leerDias(perfilId);
  d[hoy] = contarDia(d[hoy], bien);
  try {
    localStorage.setItem(clave(perfilId), JSON.stringify(t));
    localStorage.setItem(claveDias(perfilId), JSON.stringify(podarDias(d, hoy)));
  } catch {
    // Sin almacenamiento se juega igual, pero no se recuerda.
  }
}

// ---- Días jugados (para «hoy X de 10» y el Teide de la semana) ----

/** Respuestas de vocabulario de un día, de cualquier lista y cualquier juego. */
export interface Dia { bien: number; total: number }
export type Dias = Record<string, Dia>;
/** Clave aparte (diciembre de 2026): la de las tarjetas no se toca. */
const claveDias = (perfilId: string) => `english-lab.vocabulario-dias:${perfilId}`;
/** Días que se guardan: un curso entero y algo más, para el registro de cimas. */
export const DIAS_GUARDADOS = 400;

export const contarDia = (d: Dia | undefined, bien: boolean): Dia => ({ bien: (d?.bien ?? 0) + (bien ? 1 : 0), total: (d?.total ?? 0) + 1 });

export function podarDias(d: Dias, hoy: string): Dias {
  const corte = sumarDias(hoy, -DIAS_GUARDADOS);
  return Object.fromEntries(Object.entries(d).filter(([k]) => k > corte));
}

export function leerDias(perfilId: string): Dias {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(claveDias(perfilId)) ?? '{}');
    if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
    return Object.fromEntries(Object.entries(x as Dias).filter(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && v && Number.isFinite(v.bien) && Number.isFinite(v.total)));
  } catch {
    return {};
  }
}

export function progreso(palabras: Ficha[], t: Tarjetas, hoy = dia()): { vistas: number; aprendidas: number; paraHoy: number; total: number } {
  const suyas = palabras.map((p) => t[p.id]).filter((x): x is Tarjeta => x !== undefined);
  return {
    total: palabras.length,
    vistas: suyas.length,
    aprendidas: suyas.filter((x) => x.caja >= APRENDIDA).length,
    paraHoy: suyas.filter((x) => x.caja < APRENDIDA && x.proxima <= hoy).length,
  };
}

/** Qué palabras nuevas salen antes en «All»: 0 = de clase, 1 = del nivel de su examen, 2 = las demás. */
export type Preferencia = (p: Ficha) => 0 | 1 | 2;

/** Las de clase y las de su nivel, una y una mientras queden de las dos; luego las demás. Dentro de cada grupo, el orden que traían. */
export function alternar(nuevas: Ficha[], primero: Preferencia): Ficha[] {
  const de = (n: 0 | 1 | 2) => nuevas.filter((p) => primero(p) === n);
  const [clase, nivel, resto] = [de(0), de(1), de(2)];
  const mezcla: Ficha[] = [];
  for (let i = 0; i < Math.max(clase.length, nivel.length); i++) {
    if (i < clase.length) mezcla.push(clase[i]);
    if (i < nivel.length) mezcla.push(nivel[i]);
  }
  return [...mezcla, ...resto];
}

/**
 * Palabras de una ronda. La mitad de los sitios son para palabras nuevas aunque haya repasos pendientes (si no, con
 * muchos repasos nunca saldrían todas); el resto, repasos que tocan hoy y, si sobra sitio, las que hace más que no salen.
 * En los juegos de unir no entran dos que se confundan: la que se queda fuera sigue siendo nueva para la próxima.
 */
export function palabrasDeRonda(juego: TipoJuego, palabras: Ficha[], t: Tarjetas, hoy = dia(), azar: Azar = Math.random, primero?: Preferencia): Ficha[] {
  const cuantas = JUEGOS.find((j) => j.id === juego)!.porRonda;
  const unir = juego === 'emparejar' || juego === 'parejas';
  const utiles = barajar(palabras.filter((p) => sirve(juego, p)), azar);
  const nuevas = primero ? alternar(utiles.filter((p) => !t[p.id]), primero) : utiles.filter((p) => !t[p.id]);
  const vistas = utiles.filter((p) => t[p.id]);
  const tocan = vistas.filter((p) => t[p.id].caja < APRENDIDA && t[p.id].proxima <= hoy).sort((a, b) => t[a.id].caja - t[b.id].caja || t[b.id].fallos - t[a.id].fallos);
  const resto = vistas.filter((p) => !tocan.includes(p)).sort((a, b) => t[a.id].ultima.localeCompare(t[b.id].ultima));
  const ronda: Ficha[] = [];
  const meter = (de: Ficha[], tope: number) => {
    for (const p of de) {
      if (ronda.length >= tope) return;
      if (!ronda.includes(p) && !(unir && ronda.some((q) => seConfunden(p, q)))) ronda.push(p);
    }
  };
  meter(nuevas, Math.ceil(cuantas / 2));
  meter(tocan, cuantas);
  meter(nuevas, cuantas);
  meter(resto, cuantas);
  return barajar(ronda, azar);
}

// ---- Ronda del día ----

export const POR_RONDA_DIA = 10;
/** Juegos de una sola pregunta: los únicos que se pueden mezclar en la ronda del día. */
export type JuegoSuelto = Exclude<TipoJuego, 'emparejar' | 'parejas' | 'contrarreloj' | 'escalada' | 'verdad' | 'adivina' | 'grupos' | 'lluvia'>;
export interface Paso { p: Ficha; juego: JuegoSuelto }

/**
 * La ronda del día: diez palabras con el reparto de siempre (nuevas y repasos) y un juego para cada una según lo que
 * sea y lo que sepa de ella. Siempre hay al menos dos para escribir, al final, y mejor de las que ya ha visto.
 */
export function rondaDelDia(palabras: Ficha[], t: Tarjetas, hoy = dia(), azar: Azar = Math.random, primero?: Preferencia): Paso[] {
  const elegidas = palabrasDeRonda('tarjetas', palabras, t, hoy, azar, primero).slice(0, POR_RONDA_DIA);
  const escribir = [...elegidas].sort((a, b) => (t[b.id]?.caja ?? -1) - (t[a.id]?.caja ?? -1)).slice(0, 2);
  const pasos = elegidas.filter((p) => !escribir.includes(p)).map((p, i): Paso => {
    if (sirve('preposicion', p)) return { p, juego: 'preposicion' };
    if (sirve('phrasal', p) && i % 3 !== 2) return { p, juego: 'phrasal' };
    if (sirve('familias', p) && i % 2 === 0) return { p, juego: 'familias' };
    if (sirve('formas', p) && i % 3 !== 2) return { p, juego: 'formas' };
    if ((t[p.id]?.caja ?? 0) >= 2) return { p, juego: 'dictado' };
    return { p, juego: i % 2 === 0 ? 'completar' : 'escuchar' };
  });
  return [...pasos, ...escribir.map((p): Paso => ({ p, juego: 'dictado' }))];
}

// ---- La escalada ----

/** Pasos hasta la cima; cada uno son 100 metros. */
export const CIMA = 10;
/** Alturas que, una vez alcanzadas, ya no se pierden. */
export const CAMPAMENTOS = [4, 7];
/** Dónde está el alumno y qué palabras quedan: la primera de la cola es la que se pregunta. */
export interface Escalada { altura: number; campamento: number; cola: Ficha[] }

export const empezarEscalada = (palabras: Ficha[]): Escalada => ({ altura: 0, campamento: 0, cola: palabras });

/**
 * Contesta la primera de la cola. Acierto: un paso arriba y la palabra al final. Fallo: un paso abajo, sin pasar del
 * último campamento, y la palabra vuelve tres preguntas después, cuando aún se acuerda de cuál era.
 */
export function pasoEscalada(e: Escalada, bien: boolean): Escalada {
  const [p, ...resto] = e.cola;
  if (bien) {
    const altura = Math.min(CIMA, e.altura + 1);
    return { altura, campamento: CAMPAMENTOS.includes(altura) ? altura : e.campamento, cola: [...resto, p] };
  }
  resto.splice(3, 0, p);
  return { altura: Math.max(e.campamento, e.altura - 1), campamento: e.campamento, cola: resto };
}

// ---- True or false ----

/** Una carta: la palabra con su significado o, la mitad de las veces, con el de otra que no se confunde con ella. */
export function cartaVerdad(p: Ficha, azar: Azar = Math.random, todas: Ficha[] = vecinas(p)): { es: string; verdad: boolean } {
  const otra = azar() < 0.5 ? distractores(p, todas, azar)[0] : undefined;
  return otra ? { es: primera(otra), verdad: false } : { es: primera(p), verdad: true };
}

// ---- Guess the word ----

/** Palabras sueltas de 4 a 9 letras, sin espacios ni guiones: las únicas que caben en las casillas. */
export const LETRAS_ADIVINA = /^[a-z]{4,9}$/;
export const INTENTOS_ADIVINA = 6;
export type Color = 'bien' | 'otra' | 'no';

/** Colores de un intento como en Wordle: primero las que están en su sitio y luego, sin repetir letras de más, las que están en otro. */
export function colorear(objetivo: string, intento: string): Color[] {
  const colores: Color[] = [...intento].map((c, i) => (c === objetivo[i] ? 'bien' : 'no'));
  const quedan = [...objetivo].filter((c, i) => intento[i] !== c);
  [...intento].forEach((c, i) => {
    if (colores[i] === 'bien') return;
    const k = quedan.indexOf(c);
    if (k >= 0) { colores[i] = 'otra'; quedan.splice(k, 1); }
  });
  return colores;
}

// ---- Four groups ----

export interface Grupo { titulo: string; palabras: Ficha[] }
/** «finales»: se ve la palabra sin su preposición (depend, afraid) y se agrupa por la que le va (on, of). «tipos»: nombres, verbos… «usos»: conectores por lo que hacen. */
export interface Tablero { tipo: 'finales' | 'tipos' | 'usos'; grupos: Grupo[] }
export const POR_GRUPO = 4;
export const FALLOS_GRUPOS = 4;

/** Preposiciones con las que acaban las palabras con preposición: «depend on», «afraid of». */
const FINALES = ['on', 'in', 'of', 'to', 'for', 'with', 'at', 'from', 'about', 'into', 'by', 'over'];
const TIPOS_TABLERO: { tipo: TipoPalabra; titulo: string; varias: boolean }[] = [
  { tipo: 'n', titulo: 'Nouns', varias: false }, { tipo: 'v', titulo: 'Verbs', varias: false },
  { tipo: 'adj', titulo: 'Adjectives', varias: false }, { tipo: 'exp', titulo: 'Expressions', varias: true },
  { tipo: 'pv', titulo: 'Phrasal verbs', varias: true }, { tipo: 'adv', titulo: 'Adverbs', varias: false },
];

const trozos = (p: Pick<Ficha, 'dice'>) => p.dice.toLowerCase().split(/\s+/).filter(Boolean);
/** Lo que se ve en el tablero de finales: todo menos la última palabra. «count someone in» → «count someone». */
export const cabeza = (p: Pick<Ficha, 'dice'>) => trozos(p).slice(0, -1).join(' ');
const fin = (p: Pick<Ficha, 'dice'>) => trozos(p).at(-1) ?? '';
/** Lo que se enseña en cada casilla del tablero. */
export const enTablero = (t: Tablero, p: Ficha) => (t.tipo === 'finales' ? cabeza(p) : p.dice);

/** Cuatro de las que valen, sin dos que se vean igual en el tablero ni ya usadas en otro grupo. */
function cuatroDe(suyas: Ficha[], usadas: Set<string>, vista: (p: Ficha) => string): Ficha[] | null {
  const cuatro: Ficha[] = [];
  for (const p of suyas) {
    const v = vista(p);
    if (cuatro.length < POR_GRUPO && !usadas.has(v)) { cuatro.push(p); usadas.add(v); }
  }
  return cuatro.length === POR_GRUPO ? cuatro : null;
}

/**
 * Finales: cada palabra solo puede ir con uno de los cuatro finales del tablero. Fuera las que llevan dentro otro final
 * del tablero («come up with» si también está «up») y las que en las listas también van con otro (si están «on» y «in»,
 * «interest» no sale: hay «interest in» e «interested in», pero también podría haber «interest on»).
 */
function tableroFinales(palabras: Ficha[], todas: Ficha[], azar: Azar): Grupo[] | null {
  // Solo palabras con preposición (afraid of, benefit from): los phrasal verbs van con demasiadas partículas en inglés
  // de verdad (wear off, wear out) aunque en las listas salga una sola, y habría varias respuestas.
  const valen = palabras.filter((p) => p.tipo === 'prep' && trozos(p).length > 1 && !p.dice.includes('/') && FINALES.includes(fin(p)));
  const dan = FINALES.filter((x) => new Set(valen.filter((p) => fin(p) === x).map(cabeza)).size >= POR_GRUPO);
  if (dan.length < 4) return null;
  const finalesDe = new Map<string, Set<string>>();
  for (const q of todas) if (trozos(q).length > 1) finalesDe.set(cabeza(q), (finalesDe.get(cabeza(q)) ?? new Set()).add(fin(q)));
  for (let intento = 0; intento < 100; intento++) {
    const elegidos = barajar(dan, azar).slice(0, 4);
    const usadas = new Set<string>();
    const grupos: Grupo[] = [];
    for (const x of elegidos) {
      const suyas = valen.filter((p) => fin(p) === x && trozos(p).slice(0, -1).every((t) => !elegidos.includes(t)) && [...finalesDe.get(cabeza(p))!].every((y) => y === x || !elegidos.includes(y)));
      const cuatro = cuatroDe(barajar(suyas, azar), usadas, cabeza);
      if (!cuatro) break;
      grupos.push({ titulo: `+ ${x}`, palabras: cuatro });
    }
    if (grupos.length === 4) return grupos;
  }
  return null;
}

/**
 * Tipos: cuatro de nombres, verbos y adjetivos de una sola palabra, expresiones y phrasal verbs, sin las que salen con dos
 * tipos en las listas («envy»).
 */
function tableroTipos(palabras: Ficha[], todas: Ficha[], azar: Azar): Grupo[] | null {
  const tipos = new Map<string, Set<TipoPalabra>>();
  for (const q of todas) tipos.set(normaliza(q.dice), (tipos.get(normaliza(q.dice)) ?? new Set()).add(q.tipo));
  const usadas = new Set<string>();
  const grupos: Grupo[] = [];
  for (const r of barajar(TIPOS_TABLERO, azar)) {
    const suyas = palabras.filter((p) => p.tipo === r.tipo && (trozos(p).length > 1) === r.varias && tipos.get(normaliza(p.dice))!.size === 1);
    const cuatro = grupos.length < 4 ? cuatroDe(barajar(suyas, azar), new Set(usadas), (p) => normaliza(p.dice)) : null;
    if (!cuatro) continue;
    for (const p of cuatro) usadas.add(normaliza(p.dice));
    grupos.push({ titulo: r.titulo, palabras: cuatro });
  }
  return grupos.length === 4 ? grupos : null;
}

/** Los que hacen dos cosas (since: causa y tiempo; finally: orden, tiempo y cierre): cabrían en dos grupos. */
const DOS_USOS = new Set(['since', 'while', 'in case', 'otherwise', 'even if', 'whether', 'then', 'finally', 'lastly', 'above all', 'on the one hand', 'according to', 'as for', 'regarding', 'with regard to', 'indeed', 'namely', 'unfortunately', 'fortunately', 'apart from', 'instead', 'instead of', 'rather than', 'unlike', 'similarly', 'likewise', 'not only', 'until', 'though', 'in the end', 'eventually',
  // Revisión total (22/12): también se leen como «Add an idea» o «Contrast».
  'in fact', 'as a matter of fact', 'actually']);

/** Funciones que no salen en el mismo tablero: orden y tiempo (first of all / at first); opinión y resumen
 * (on the whole / in my opinion, in conclusion: revisión total del 22/12). */
const NUNCA_JUNTAS: [Funcion, Funcion][] = [['time', 'order'], ['clarify', 'sum']];

/** Conectores: cuatro funciones distintas que no se confundan. */
function tableroUsos(palabras: Ficha[], azar: Azar): Grupo[] | null {
  const deUso = (f: Funcion) => palabras.filter((p) => !DOS_USOS.has(p.id) && conector(p.id)?.hace === f);
  const usos: Funcion[] = [];
  for (const f of barajar(Object.keys(FUNCIONES) as Funcion[], azar)) {
    if (usos.length < 4 && deUso(f).length >= POR_GRUPO && !NUNCA_JUNTAS.some(([a, b]) => (f === a && usos.includes(b)) || (f === b && usos.includes(a)))) usos.push(f);
  }
  return usos.length === 4 ? usos.map((f) => ({ titulo: FUNCIONES[f], palabras: barajar(deUso(f), azar).slice(0, POR_GRUPO) })) : null;
}

/** Un tablero de cuatro grupos de cuatro con palabras de la lista elegida, de una clase o de la otra. Si no da, null. */
export function montarGrupos(palabras: Ficha[], azar: Azar = Math.random, todas: Ficha[] = VOCABULARIO.palabras): Tablero | null {
  if (palabras.length > 0 && palabras.every((p) => conector(p.id))) {
    const grupos = tableroUsos(palabras, azar);
    return grupos && { tipo: 'usos', grupos };
  }
  for (const tipo of barajar(['finales', 'tipos'] as const, azar)) {
    const grupos = tipo === 'finales' ? tableroFinales(palabras, todas, azar) : tableroTipos(palabras, todas, azar);
    if (grupos) return { tipo, grupos };
  }
  return null;
}

/** Cuántas de las elegidas hay en el grupo donde más coinciden (3 = «One away…»). */
export function cercania(grupos: Grupo[], elegidas: Ficha[]): number {
  return Math.max(...grupos.map((g) => elegidas.filter((p) => g.palabras.includes(p)).length));
}

// ---- Word rain ----

export const VIDAS_LLUVIA = 3;

/** Cuánto tarda en caer la gota número `n` (ms) y cuánto falta para la siguiente: cada vez más deprisa, con un tope. */
export function ritmoLluvia(n: number): { cae: number; cada: number } {
  return { cae: Math.max(6500, 12000 - n * 400), cada: Math.max(1900, 3600 - n * 120) };
}

/** ¿Se puede soltar esta palabra con esas en el aire? No si se confunde con alguna: saldría la misma traducción dos veces. */
export const caeSola = (p: Ficha, enElAire: Ficha[]) => enElAire.every((q) => !seConfunden(p, q));

/**
 * La gota que acierta lo escrito, si hay alguna (la más baja primero, que es la que más prisa corre). `final`: se ha
 * pulsado Enter, así que ya no está a medias de nada: «break» vale para «romper» aunque exista «break up».
 */
export function gotaAcertada<T extends { p: Ficha; y: number }>(gotas: T[], escrito: string, final = false): T | undefined {
  const orden = [...gotas].sort((a, b) => b.y - a.y);
  // Se ve «sin embargo»: vale la palabra de la ficha y cualquier otra de las listas que se traduzca igual.
  const propia = orden.find((g) => aciertaEscrita(g.p, escrito));
  if (propia) return propia;
  // El sinónimo solo vale si no está a medias de otra respuesta: «as well» no se lleva la gota de «also» si se va a escribir «as well as».
  const n = normaliza(escrito);
  const aMedias = !final && orden.some((g) => [g.p, ...traducidasComo(primera(g.p))].some((q) => [q.dice, sinParentesis(q.id), ...q.vale].some((b) => { const m = normaliza(b); return m.length > n.length && m.startsWith(n); })));
  return aMedias ? undefined : orden.find((g) => traducidasComo(primera(g.p)).some((q) => aciertaEscrita(q, escrito)));
}

// ---- Traducciones que se ven iguales ----

/** La traducción tal como se ve en los juegos, para compararla: «resolver», «resolver (un problema)». */
export const traduccionVista = (p: Pick<Ficha, 'es'>) => primera(p).toLowerCase().replace(/\s+/g, ' ');

let porVista: Map<string, Ficha[]> | null = null;
/** Otras palabras (que se escriben distinto) con la misma traducción a la vista: resolve para solve. */
export function mismaTraduccion(p: Ficha, todas: Ficha[] = VOCABULARIO.palabras): Ficha[] {
  let m = todas === VOCABULARIO.palabras ? porVista : null;
  if (!m) {
    m = new Map();
    for (const q of todas) m.set(traduccionVista(q), [...(m.get(traduccionVista(q)) ?? []), q]);
    if (todas === VOCABULARIO.palabras) porVista = m;
  }
  return (m.get(traduccionVista(p)) ?? []).filter((q) => normaliza(q.dice) !== normaliza(p.dice));
}

/**
 * «Guess the word» pide UNA palabra a partir de la traducción: si otra se traduce igual (resolver = solve y resolve), no
 * hay forma de saber cuál. Entonces se da la definición en inglés como pista, con la palabra tapada.
 */
export function pistaAdivina(p: Ficha, todas: Ficha[] = VOCABULARIO.palabras): string | null {
  if (mismaTraduccion(p, todas).length === 0) return null;
  const raiz = p.dice.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return p.def.replace(/^(in)?formal: /, '').replace(new RegExp(`\\b${raiz}\\w*`, 'gi'), '___');
}

let porTraduccion: Map<string, Ficha[]> | null = null;
function traducidasComo(es: string): Ficha[] {
  if (!porTraduccion) {
    porTraduccion = new Map();
    for (const q of VOCABULARIO.palabras) for (const s of new Set(significados(q))) porTraduccion.set(s, [...(porTraduccion.get(s) ?? []), q]);
  }
  return porTraduccion.get(significados({ es } as Ficha)[0]) ?? [];
}
