// Lo que se comparte con la clase: cada ronda de vocabulario sube al PC de Adam (solo cuántas acertó, no qué palabras)
// y de ahí baja la clasificación de la semana. Sin conexión, las rondas esperan en el móvil, como los intentos.

import type { Examen } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';
import { estaSubiendo, subirPendientes, trasSubir } from '../motor/intentos';
import { credencialesActivas } from '../motor/perfiles';

export interface Ronda { id: string; fecha: string; juego: string; aciertos: number; total: number }

const MAX_COLA = 200;
const ESPERA_MS = 8000;
const claveCola = (id: string) => `english-lab.cola-vocabulario:${id}`;
const claveAbierta = (id: string) => `english-lab.ronda-abierta:${id}`;
const claveTabla = (id: string) => `english-lab.clasificacion:${id}`;

export function leerColaRondas(perfilId: string): Ronda[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(claveCola(perfilId)) ?? '[]');
    return Array.isArray(x) ? x.filter((r): r is Ronda => typeof r === 'object' && r !== null && typeof (r as Ronda).id === 'string') : [];
  } catch {
    return [];
  }
}

function guardarCola(perfilId: string, cola: Ronda[]): void {
  try {
    localStorage.setItem(claveCola(perfilId), JSON.stringify(cola.slice(-MAX_COLA)));
  } catch {
    // Sin sitio: esta ronda no contará en la clasificación, pero el progreso del alumno ya está guardado aparte.
  }
}

async function pedir(ruta: string, c: { id: string; pin: string }, cuerpo: unknown, enviar: typeof fetch): Promise<Response> {
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    return await enviar(`${URL_SERVIDOR}${ruta}`, {
      method: cuerpo === undefined ? 'GET' : 'POST',
      headers: { 'X-Alumno': c.id, 'X-Pin': c.pin, ...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
      signal: control.signal,
    });
  } finally {
    clearTimeout(t);
  }
}

/** La ronda que está jugando, al día con cada respuesta: si cierra la app a medias, sus puntos no se pierden. */
export function guardarAbierta(perfilId: string, r: Ronda): void {
  if (!URL_SERVIDOR) return;
  try {
    localStorage.setItem(claveAbierta(perfilId), JSON.stringify(r));
  } catch {
    // Sin sitio: contará igualmente si llega a terminarla.
  }
}

/** Da por terminada la ronda abierta (al acabar, al salir o, si cerró la app, la próxima vez que ve el inicio). */
export function cerrarAbierta(perfilId: string): void {
  try {
    const r = JSON.parse(localStorage.getItem(claveAbierta(perfilId)) ?? 'null') as Ronda | null;
    localStorage.removeItem(claveAbierta(perfilId));
    if (r && typeof r.id === 'string' && r.total > 0) guardarCola(perfilId, [...leerColaRondas(perfilId).filter((x) => x.id !== r.id), r]);
  } catch {
    // Sin almacenamiento o ilegible: no hay ronda que recuperar.
  }
}

let enMarcha: Promise<void> | null = null;

/** Sube las rondas que esperan. Si ya hay una subida en marcha, se espera a esa y se mira otra vez. */
export async function subirRondas(enviar: typeof fetch = fetch): Promise<void> {
  if (enMarcha) await enMarcha;
  enMarcha ??= vaciar(enviar).finally(() => { enMarcha = null; });
  return enMarcha;
}

async function vaciar(enviar: typeof fetch): Promise<void> {
  const c = credencialesActivas();
  if (!URL_SERVIDOR || !c) return;
  for (const r of leerColaRondas(c.id)) {
    let que: ReturnType<typeof trasSubir> = 'parar';
    try {
      que = trasSubir((await pedir('/api/vocabulario', c, r, enviar)).status);
    } catch {
      // Sin red: se queda esperando.
    }
    if (que === 'parar') return;
    if (que === 'saltar') continue;
    guardarCola(c.id, leerColaRondas(c.id).filter((x) => x.id !== r.id));
  }
}

// ---- Clasificación ----

// Las reglas y los cálculos están en servidor/clasificacion.mjs; aquí solo se comprueba lo que llega.

export interface Puesto { nombre: string; puntos: number; yo: boolean }
export interface Medallas { oro: number; plata: number; bronce: number }
/** Una fila de la semana: puntos (con el bono de constancia), días con práctica, % de aciertos y cambio desde ayer. */
export interface FilaSemana extends Puesto { dias: number; acierto: number; cambio: number | 'nuevo' | null; medallas: Medallas }
export interface FilaMejora { nombre: string; yo: boolean; mejora: number; ahora: number; antes: number }
export interface FilaTrimestre extends Puesto { podios: number }
export interface FilaPasada extends Puesto { puesto: number }
export type Categoria = 'reading' | 'listening' | 'vocab' | 'grammar';
export const CATEGORIAS: Categoria[] = ['reading', 'listening', 'vocab', 'grammar'];
export interface TablaExamen { semana: FilaSemana[]; porDestreza: Record<Categoria, Puesto[]>; mejora: FilaMejora[]; trimestre: FilaTrimestre[]; pasada: FilaPasada[] }
export interface Insignia { id: string; nombre: string; hecha: boolean; llevo: number; meta: number }
/** `todo` es la tabla general (todos los exámenes juntos). */
export type ClaveTabla = Examen | 'todo';
export interface Clasificacion {
  desde: string;
  hasta: string;
  hoy: string;
  trimestre: { nombre: string; desde: string };
  tablas: Partial<Record<ClaveTabla, TablaExamen>>;
  yo: { semanas: { desde: string; puntos: number }[]; racha: number; mejorRacha: number; insignias: Insignia[] };
}

const esObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const lista = (x: unknown, fila: (p: Record<string, unknown>) => boolean) => Array.isArray(x) && x.every((p) => esObj(p) && fila(p));
const puesto = (p: Record<string, unknown>) => typeof p.nombre === 'string' && num(p.puntos) && typeof p.yo === 'boolean';
const filaSemana = (p: Record<string, unknown>) => puesto(p) && num(p.dias) && num(p.acierto) && (p.cambio === null || p.cambio === 'nuevo' || num(p.cambio)) && esObj(p.medallas) && num(p.medallas.oro) && num(p.medallas.plata) && num(p.medallas.bronce);
const tablaBien = (t: unknown) => esObj(t) && lista(t.semana, filaSemana) && esObj(t.porDestreza) && CATEGORIAS.every((c) => lista((t.porDestreza as Record<string, unknown>)[c], puesto))
  && lista(t.mejora, (p) => typeof p.nombre === 'string' && typeof p.yo === 'boolean' && num(p.mejora) && num(p.ahora) && num(p.antes))
  && lista(t.trimestre, (p) => puesto(p) && num(p.podios)) && lista(t.pasada, (p) => puesto(p) && num(p.puesto));

/** Lo que llega del servidor o del móvil, comprobado: si no tiene la forma esperada, no hay clasificación. */
export function validarClasificacion(x: unknown): Clasificacion | null {
  if (!esObj(x) || x.version !== 2) return null;
  const { desde, hasta, hoy, trimestre, tablas, yo } = x;
  if (typeof desde !== 'string' || typeof hasta !== 'string' || typeof hoy !== 'string') return null;
  if (!esObj(trimestre) || typeof trimestre.nombre !== 'string' || typeof trimestre.desde !== 'string') return null;
  if (!esObj(tablas) || !Object.values(tablas).every(tablaBien)) return null;
  if (!esObj(yo) || !num(yo.racha) || !num(yo.mejorRacha) || !lista(yo.semanas, (s) => typeof s.desde === 'string' && num(s.puntos))) return null;
  if (!lista(yo.insignias, (i) => typeof i.id === 'string' && typeof i.nombre === 'string' && typeof i.hecha === 'boolean' && num(i.llevo) && num(i.meta))) return null;
  return x as unknown as Clasificacion;
}

/** El lunes de la semana de `d`, en la hora del móvil: «2026-12-14». */
export function lunesDe(d = new Date()): string {
  const l = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return `${l.getFullYear()}-${String(l.getMonth() + 1).padStart(2, '0')}-${String(l.getDate()).padStart(2, '0')}`;
}

/** La última que se bajó, si es de esta semana (la del lunes pasado ya no vale). */
export function clasificacionGuardada(perfilId: string, ahora = new Date()): Clasificacion | null {
  try {
    const c = validarClasificacion(JSON.parse(localStorage.getItem(claveTabla(perfilId)) ?? 'null'));
    return c && c.desde === lunesDe(ahora) ? c : null;
  } catch {
    return null;
  }
}

/** Los exámenes que esperaban en el móvil también dan puntos: se suben antes de pedir la tabla. */
async function subirExamenes(enviar: typeof fetch): Promise<void> {
  await subirPendientes(enviar);
  // Si ya los estaba subiendo la app, se espera a que acabe (con un tope: la tabla no puede tardar para siempre).
  for (let i = 0; i < 40 && estaSubiendo(); i++) await new Promise((r) => setTimeout(r, 200));
}

/** Sube lo pendiente y baja la clasificación. null = no se ha podido. Solo desde el inicio, sin ninguna ronda en juego. */
export async function pedirClasificacion(enviar: typeof fetch = fetch): Promise<Clasificacion | null> {
  const c = credencialesActivas();
  if (!URL_SERVIDOR || !c) return null;
  try {
    cerrarAbierta(c.id);
    await Promise.all([subirRondas(enviar), subirExamenes(enviar)]);
    const r = await pedir('/api/clasificacion', c, undefined, enviar);
    const tabla = r.ok ? validarClasificacion(await r.json()) : null;
    if (tabla) try { localStorage.setItem(claveTabla(c.id), JSON.stringify(tabla)); } catch { /* sin sitio: se verá solo ahora */ }
    return tabla;
  } catch {
    return null;
  }
}

/** Puestos con los empates en el mismo número: 1, 2, 2, 4. */
export function conPuesto<T extends Puesto>(lista: T[]): (T & { puesto: number })[] {
  return lista.map((p) => ({ ...p, puesto: 1 + lista.filter((q) => q.puntos > p.puntos).length }));
}
