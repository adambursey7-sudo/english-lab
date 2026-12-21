// El avance del alumno sin el total de palabras: lo de hoy, la subida semanal al Teide y el registro «My words».
// Todo sale de lo que guarda el móvil (tarjetas y días jugados, en motor.ts). Sin React: se prueba en registro.test.ts.

import type { Examen } from '../banco/tipos';
import type { Perfil } from '../motor/perfiles';
import { NOMBRE_TIPO, type Ficha, type Lista, type TipoPalabra } from './datos';
import { APRENDIDA, dia, POR_RONDA_DIA, sumarDias, type Dias, type Preferencia, type Tarjeta, type Tarjetas } from './motor';

// ---- Semanas ----

/** El lunes de la semana de ese día (las semanas empiezan en lunes, como la clasificación). */
export function lunes(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  const semana = (new Date(a, m - 1, d).getDay() + 6) % 7; // lunes = 0
  return sumarDias(iso, -semana);
}

// ---- Hoy ----

/** Aciertos de hoy, hasta diez: la barra de «Today: 6 of 10» se llena con una ronda bien hecha. */
export const deHoy = (dias: Dias, hoy = dia()) => Math.min(POR_RONDA_DIA, dias[hoy]?.bien ?? 0);

// ---- El Teide ----

/** Metros que sube cada acierto de vocabulario (de cualquier lista y cualquier juego). */
export const METROS_ACIERTO = 25;
export const CIMA_TEIDE = 3715;

/** Lugares del camino desde la costa del Puerto de la Cruz, con su altitud aproximada en metros. */
export const PARADAS: { nombre: string; metros: number }[] = [
  { nombre: 'Puerto de la Cruz', metros: 0 },
  { nombre: 'La Orotava', metros: 390 },
  { nombre: 'Aguamansa', metros: 1050 },
  { nombre: 'El Portillo', metros: 2050 },
  { nombre: 'Montaña Blanca', metros: 2750 },
  { nombre: 'Altavista refuge', metros: 3270 },
  { nombre: 'La Rambleta', metros: 3555 },
  { nombre: 'Teide summit', metros: CIMA_TEIDE },
];

export interface Teide {
  metros: number;
  /** La última parada alcanzada y la siguiente (undefined en la cima). */
  parada: (typeof PARADAS)[number];
  siguiente?: (typeof PARADAS)[number];
  /** Aciertos que faltan para la cima esta semana. */
  faltan: number;
  /** Semanas en las que llegó a la cima, contando esta. */
  cimas: number;
}

const aciertosPorSemana = (dias: Dias): Map<string, number> => {
  const m = new Map<string, number>();
  for (const [d, v] of Object.entries(dias)) m.set(lunes(d), (m.get(lunes(d)) ?? 0) + v.bien);
  return m;
};

/** Dónde va esta semana: cada lunes se empieza otra vez desde la costa. */
export function teide(dias: Dias, hoy = dia()): Teide {
  const semanas = aciertosPorSemana(dias);
  const metros = Math.min(CIMA_TEIDE, (semanas.get(lunes(hoy)) ?? 0) * METROS_ACIERTO);
  const i = PARADAS.findLastIndex((p) => p.metros <= metros);
  return {
    metros,
    parada: PARADAS[i],
    siguiente: PARADAS[i + 1],
    faltan: Math.ceil((CIMA_TEIDE - metros) / METROS_ACIERTO),
    cimas: [...semanas.values()].filter((n) => n * METROS_ACIERTO >= CIMA_TEIDE).length,
  };
}

// ---- «All»: primero lo de clase y lo de su nivel ----

/** Listas de la NGSL (y la académica) que van con cada examen. */
export const NIVELES_EXAMEN: Record<Examen, string[]> = {
  b1: ['ngsl-a2', 'ngsl-b1', 'conectores'], b1can: ['ngsl-a2', 'ngsl-b1', 'conectores'],
  b2: ['ngsl-b1', 'ngsl-b2', 'conectores'], b2can: ['ngsl-b1', 'ngsl-b2', 'conectores'],
  pau: ['ngsl-b2', 'ngsl-b1', 'conectores'],
  c1: ['ngsl-b2', 'nawl', 'conectores'],
};

/** Para la ronda de «All»: 0 si sale en una lista de clase, 1 si es del nivel de alguno de sus exámenes, 2 si no. */
export function preferencia(perfil: Pick<Perfil, 'examen' | 'examenes'>, listas: Lista[]): Preferencia {
  const clase = new Set(listas.filter((l) => l.fila === 'curso' && !l.aparte).map((l) => l.id));
  const nivel = new Set((perfil.examenes ?? [perfil.examen]).flatMap((e) => NIVELES_EXAMEN[e] ?? []));
  return (p) => (p.listas.some((id) => clase.has(id)) ? 0 : p.listas.some((id) => nivel.has(id)) ? 1 : 2);
}

// ---- «My words» ----

export const TITULO_TIPO: Record<TipoPalabra, string> = {
  n: 'Nouns', v: 'Verbs', adj: 'Adjectives', adv: 'Adverbs', exp: 'Expressions', pv: 'Phrasal verbs', prep: 'Word + preposition',
};

/** Aciertos sobre respuestas dadas, para un tipo o una lista. */
export interface Acierto { id: string; titulo: string; palabras: number; aciertos: number; respuestas: number; porcentaje: number }

export interface Registro {
  /** Las que tocan hoy, primero las que menos sabe. */
  paraHoy: Ficha[];
  /** Las que más le cuestan: más fallos, y a igualdad, menos aciertos. */
  dificiles: { p: Ficha; fallos: number }[];
  /** Vistas al menos dos veces y nunca falladas. */
  aLaPrimera: Ficha[];
  porTipo: Acierto[];
  porLista: Acierto[];
  /** Aprendidas por semana (lunes), de la más reciente a la más antigua; solo semanas con alguna. */
  porSemana: { lunes: string; palabras: Ficha[] }[];
  /** Aprendidas antes de diciembre de 2026, cuando el móvil aún no apuntaba el día. */
  aprendidasSinDia: number;
  vistas: number;
  aprendidas: number;
}

export const MAX_DIFICILES = 8;

function aciertos(id: string, titulo: string, suyas: { p: Ficha; t: Tarjeta }[]): Acierto {
  const a = suyas.reduce((s, x) => s + x.t.aciertos, 0);
  const r = suyas.reduce((s, x) => s + x.t.aciertos + x.t.fallos, 0);
  return { id, titulo, palabras: suyas.length, aciertos: a, respuestas: r, porcentaje: r === 0 ? 0 : Math.round((a / r) * 100) };
}

export function registro(palabras: Ficha[], listas: Lista[], t: Tarjetas, hoy = dia()): Registro {
  const vistas = palabras.filter((p) => t[p.id]).map((p) => ({ p, t: t[p.id] }));
  const aprendidas = vistas.filter((x) => x.t.caja >= APRENDIDA);
  const semanas = new Map<string, Ficha[]>();
  for (const x of aprendidas) if (x.t.aprendida) semanas.set(lunes(x.t.aprendida), [...(semanas.get(lunes(x.t.aprendida)) ?? []), x.p]);
  const conRespuestas = (a: Acierto) => a.respuestas > 0;
  const mejorPrimero = (a: Acierto, b: Acierto) => b.porcentaje - a.porcentaje || b.respuestas - a.respuestas;
  return {
    paraHoy: vistas.filter((x) => x.t.caja < APRENDIDA && x.t.proxima <= hoy).sort((a, b) => a.t.caja - b.t.caja || b.t.fallos - a.t.fallos).map((x) => x.p),
    dificiles: vistas.filter((x) => x.t.fallos > 0).sort((a, b) => b.t.fallos - a.t.fallos || a.t.aciertos - b.t.aciertos).slice(0, MAX_DIFICILES).map((x) => ({ p: x.p, fallos: x.t.fallos })),
    aLaPrimera: vistas.filter((x) => x.t.fallos === 0 && x.t.aciertos >= 2).sort((a, b) => b.t.aciertos - a.t.aciertos).map((x) => x.p),
    porTipo: (Object.keys(NOMBRE_TIPO) as TipoPalabra[]).map((tipo) => aciertos(tipo, TITULO_TIPO[tipo], vistas.filter((x) => x.p.tipo === tipo))).filter(conRespuestas).sort(mejorPrimero),
    porLista: listas.map((l) => aciertos(l.id, l.corto, vistas.filter((x) => x.p.listas.includes(l.id)))).filter(conRespuestas).sort(mejorPrimero),
    porSemana: [...semanas].sort(([a], [b]) => b.localeCompare(a)).map(([l, ps]) => ({ lunes: l, palabras: ps })),
    aprendidasSinDia: aprendidas.filter((x) => !x.t.aprendida).length,
    vistas: vistas.length,
    aprendidas: aprendidas.length,
  };
}
