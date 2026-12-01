import { destrezasDe, ejerciciosDe, partesDe } from '../banco';
import type { Destreza, Ejercicio, Examen, Respuestas } from '../banco/tipos';
import { TIPOS_EVALUABLES } from '../banco/tipos';
import { perfilActivo } from './perfiles';

/** Un ejercicio corregido en este móvil: cuántas acertó de cuántas se corrigen solas (0 de 0 en Writing y Speaking). */
export interface Registro {
  id: string;
  fecha: string;
  aciertos: number;
  total: number;
  /** Lo que contestó (solo lo que se corrige solo), para poder volver a ver sus errores. Se guarda en todos los intentos; los anteriores al 1/12/2026 solo lo tienen en el último. */
  respuestas?: Respuestas;
  /** El intento al que pertenece (un examen entero son varios ejercicios con el mismo intento). */
  intento?: string;
  /** Segundos que estuvo en el ejercicio. */
  segundos?: number;
  /** Preguntas que dejó sin contestar. */
  vacias?: number;
}

const CLAVE = 'english-lab.historial';
const MAX = 1500;

/** Cada alumno tiene su historial en el móvil; sin alumno elegido se usa la clave antigua. */
function claveDe(perfilId: string | undefined): string {
  return perfilId ? `${CLAVE}:${perfilId}` : CLAVE;
}

export function leerHistorial(perfilId: string | undefined = perfilActivo()?.id): Registro[] {
  try {
    const crudo = localStorage.getItem(claveDe(perfilId));
    const lista: unknown = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(lista) ? lista.filter((r): r is Registro => typeof r === 'object' && r !== null && typeof (r as Registro).id === 'string') : [];
  } catch {
    return [];
  }
}

/** Apunta los ejercicios recién corregidos (los más recientes al final). Sin almacenamiento o en modo invitado, no se guarda. */
export function apuntarResultado(resultados: Omit<Registro, 'fecha'>[], ahora = new Date(), perfilId: string | undefined = perfilActivo()?.id): void {
  if (resultados.length === 0 || !perfilId) return;
  try {
    const fecha = ahora.toISOString();
    const nuevos = resultados.map((r) => ({ ...r, fecha }));
    // Cada intento conserva lo que contestó, para poder verlo y compararlo con los demás.
    const todos = [...leerHistorial(perfilId), ...nuevos].slice(-MAX);
    try {
      localStorage.setItem(claveDe(perfilId), JSON.stringify(todos));
    } catch {
      // Móvil lleno: se quita el detalle de la mitad más antigua (quedan sus notas) y se guarda lo nuevo.
      const mitad = Math.floor(todos.length / 2);
      localStorage.setItem(claveDe(perfilId), JSON.stringify(todos.map((r, i) => (i < mitad ? sinDetalle(r) : r))));
    }
  } catch {
    // Sin almacenamiento (modo privado): el inicio no enseñará progreso, nada más.
  }
}

/** Un registro con su nota y sin lo que contestó. */
function sinDetalle(r: Registro): Registro {
  const { respuestas: _fuera, ...resto } = r;
  return resto;
}

/** Borra todo el historial de este alumno en este móvil (lo pide desde «Mi progreso»). */
export function borrarHistorial(perfilId: string | undefined = perfilActivo()?.id): void {
  try {
    localStorage.removeItem(claveDe(perfilId));
  } catch {
    // Sin almacenamiento no hay nada que borrar.
  }
}

export function porcentaje(r: Pick<Registro, 'aciertos' | 'total'>): number {
  return r.total === 0 ? 0 : Math.round((r.aciertos / r.total) * 100);
}

/** La mejor vez que se hizo un ejercicio (por porcentaje); solo cuenta lo que se corrige solo. */
export function mejorNota(historial: Registro[], id: string): Registro | undefined {
  return historial.filter((r) => r.id === id && r.total > 0).reduce<Registro | undefined>((mejor, r) => (!mejor || porcentaje(r) > porcentaje(mejor) ? r : mejor), undefined);
}

/** La mejor nota de una parte (cualquiera de sus ejercicios). */
export function mejorDeParte(historial: Registro[], examen: Examen, destreza: Destreza, parte: number): Registro | undefined {
  const ids = ejerciciosDe(examen, destreza).filter((e) => e.parte === parte).map((e) => e.id);
  return ids.map((id) => mejorNota(historial, id)).reduce<Registro | undefined>((mejor, r) => (r && (!mejor || porcentaje(r) > porcentaje(mejor)) ? r : mejor), undefined);
}

export interface ResumenDestreza {
  /** Partes distintas que hay en el banco. */
  partes: number;
  /** Partes de las que se ha hecho al menos un ejercicio (también las que no se corrigen solas). */
  hechas: number;
  /** Media de las mejores notas de las partes que se corrigen solas, o null si no hay ninguna. */
  media: number | null;
}

export function resumenDestreza(historial: Registro[], examen: Examen, destreza: Destreza): ResumenDestreza {
  const ejercicios = ejerciciosDe(examen, destreza);
  const partes = [...new Set(ejercicios.map((e) => e.parte))];
  const hechosIds = new Set(historial.map((r) => r.id));
  const hechas = partes.filter((p) => ejercicios.some((e) => e.parte === p && hechosIds.has(e.id)));
  const notas = partes.map((p) => mejorDeParte(historial, examen, destreza, p)).filter((r): r is Registro => r !== undefined).map(porcentaje);
  return { partes: partes.length, hechas: hechas.length, media: notas.length === 0 ? null : Math.round(notas.reduce((a, b) => a + b, 0) / notas.length) };
}

/** Días seguidos con algo hecho, contando hasta hoy (o hasta ayer, si hoy todavía no ha practicado). */
export function rachaDias(historial: Registro[], ahora = new Date()): number {
  const dias = new Set(historial.map((r) => diaLocal(new Date(r.fecha))));
  const dia = new Date(ahora);
  if (!dias.has(diaLocal(dia))) dia.setDate(dia.getDate() - 1);
  let racha = 0;
  while (dias.has(diaLocal(dia))) {
    racha++;
    dia.setDate(dia.getDate() - 1);
  }
  return racha;
}

function diaLocal(d: Date): string {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

/** Ejercicios hechos en los últimos siete días. */
export function hechosEstaSemana(historial: Registro[], ahora = new Date()): number {
  const desde = ahora.getTime() - 7 * 24 * 3600 * 1000;
  return historial.filter((r) => Date.parse(r.fecha) >= desde).length;
}

/** Cómo va una parte que se corrige sola: floja (< 50 %), regular (50–69 %), bien (≥ 70 %) o sin hacer. */
export type EstadoParte = 'floja' | 'regular' | 'bien' | 'sin-hacer';

export interface ParteParaMejorar {
  examen: Examen;
  destreza: Destreza;
  parte: number;
  nombreParte: string;
  estado: EstadoParte;
  /** La mejor vez, si la hay. */
  mejor?: Registro;
  /** Veces que se ha hecho. */
  veces: number;
}

export function estadoDe(p: number | undefined): EstadoParte {
  if (p === undefined) return 'sin-hacer';
  if (p >= 70) return 'bien';
  if (p >= 50) return 'regular';
  return 'floja';
}

/**
 * Dónde hay que mejorar en un examen: las partes que se corrigen solas, de peor a mejor (primero las flojas, luego las
 * regulares, luego las que faltan por hacer y al final las que ya van bien). Writing y Speaking no entran: esas las
 * puntúa Adam y salen en «Notas de Adam».
 */
export function paraMejorar(historial: Registro[], examen: Examen): ParteParaMejorar[] {
  const orden: Record<EstadoParte, number> = { floja: 0, regular: 1, 'sin-hacer': 2, bien: 3 };
  const lista: ParteParaMejorar[] = [];
  for (const destreza of destrezasDe(examen)) {
    const ejercicios = ejerciciosDe(examen, destreza);
    for (const p of partesDe(examen, destreza)) {
      const deLaParte = ejercicios.filter((e) => e.parte === p.parte);
      if (!deLaParte.some((e) => e.items.some((i) => i.tipo !== 'redaccion' && i.tipo !== 'hablar'))) continue;
      const ids = new Set(deLaParte.map((e) => e.id));
      const mejor = mejorDeParte(historial, examen, destreza, p.parte);
      lista.push({
        examen,
        destreza,
        parte: p.parte,
        nombreParte: p.nombreParte,
        estado: estadoDe(mejor ? porcentaje(mejor) : undefined),
        mejor,
        veces: historial.filter((r) => ids.has(r.id)).length,
      });
    }
  }
  return lista.sort((a, b) => orden[a.estado] - orden[b.estado] || porcentaje(a.mejor ?? { aciertos: 0, total: 0 }) - porcentaje(b.mejor ?? { aciertos: 0, total: 0 }) || a.destreza.localeCompare(b.destreza) || a.parte - b.parte);
}

/** Las respuestas que merece la pena guardar para revisar: solo los items que se corrigen solos. */
export function respuestasCorregibles(ejercicio: Ejercicio, respuestas: Respuestas): Respuestas {
  const sal: Respuestas = {};
  for (const i of ejercicio.items) if (TIPOS_EVALUABLES.has(i.tipo) && respuestas[i.n] !== undefined) sal[i.n] = respuestas[i.n];
  return sal;
}

// ---- Cuántas veces se ha hecho cada ejercicio y el recordatorio de errores (el color va en marcas.ts) ----

/** Todos los intentos de un ejercicio, del primero al último. */
export function intentosDe(historial: Registro[], id: string): Registro[] {
  return historial.filter((r) => r.id === id);
}

/** Errores de un intento (solo cuenta lo que se corrige solo); null si no se corrige solo. */
export function erroresDe(r: Pick<Registro, 'aciertos' | 'total'>): number | null {
  return r.total === 0 ? null : r.total - r.aciertos;
}

export function ordinal(vez: number): string {
  return vez === 1 ? 'primera' : vez === 2 ? 'segunda' : vez === 3 ? 'tercera' : `${vez}.ª`;
}

/** «4 → 2 → 0 errores» (o «4 errores»): lo que fue pasando en cada intento; los que no se corrigen solos no cuentan. */
export function recordatorio(intentos: Registro[]): string {
  const errores = intentos.map(erroresDe).filter((x): x is number => x !== null);
  if (errores.length === 0) return '';
  return `${errores.join(' → ')} ${errores.length === 1 && errores[0] === 1 ? 'error' : 'errores'}`;
}

/** Un ejercicio con todo lo que se sabe de sus intentos, para la lista «Mis ejercicios». */
export interface FichaEjercicio {
  ejercicio: Ejercicio;
  intentos: Registro[];
  recordatorio: string;
  /** Último intento con respuestas guardadas (se puede revisar). */
  revisable?: Registro;
  /** Los intentos que se pueden volver a ver (tienen guardado lo que contestó), con qué vez fue cada uno. */
  revisables: { vez: number; registro: Registro }[];
}

/** Solo se puede volver a ver un intento que se corrigió solo y del que se guardó lo contestado (un Writing o un Speaking, no). */
function esRevisable(r: Registro): boolean {
  return r.total > 0 && Object.keys(r.respuestas ?? {}).length > 0;
}

/** Los ejercicios que se han hecho, el último hecho primero. */
export function fichasDeEjercicios(historial: Registro[], buscar: (id: string) => Ejercicio | undefined): FichaEjercicio[] {
  const porId = new Map<string, Registro[]>();
  for (const r of historial) porId.set(r.id, [...(porId.get(r.id) ?? []), r]);
  const fichas: FichaEjercicio[] = [];
  for (const [id, intentos] of porId) {
    const ejercicio = buscar(id);
    if (!ejercicio) continue;
    const ultimo = intentos[intentos.length - 1];
    fichas.push({ ejercicio, intentos, recordatorio: recordatorio(intentos), revisable: esRevisable(ultimo) ? ultimo : undefined, revisables: intentos.map((registro, i) => ({ vez: i + 1, registro })).filter((x) => esRevisable(x.registro)) });
  }
  return fichas.sort((a, b) => b.intentos[b.intentos.length - 1].fecha.localeCompare(a.intentos[a.intentos.length - 1].fecha));
}

/** El primer examen numerado que el alumno todavía no ha hecho entero (todas sus partes con algún intento); si los ha hecho todos, el primero. */
export function siguienteNumero(historial: Registro[], examen: Examen, destreza: Destreza, numeros: number[]): number | undefined {
  const hecho = (n: number) => {
    const ids = ejerciciosDe(examen, destreza).filter((e) => e.examenNumero === n).map((e) => e.id);
    return ids.length > 0 && ids.every((id) => intentosDe(historial, id).length > 0);
  };
  return numeros.find((n) => !hecho(n)) ?? numeros[0];
}
