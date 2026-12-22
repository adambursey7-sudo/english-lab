import type { Destreza, Examen, Respuestas } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';

/**
 * Parte de profesor: los intentos de todos los alumnos, que guarda el servidor del PC de Adam. Hace falta la clave del
 * servidor (la del archivo clave-adam.txt), además de entrar con el perfil de profesor y su PIN. La clave no viaja en
 * ningún enlace. Por defecto se guarda solo mientras la pestaña sigue abierta; si el profesor marca «Recordar en este
 * dispositivo», se queda guardada (la app vive en una dirección que comparte con otras páginas de la misma cuenta de
 * GitHub, así que solo conviene en un dispositivo suyo).
 */
export interface ParteResumen {
  ejercicio: string;
  examen: Examen;
  destreza: Destreza;
  numero: number;
  parte: number;
  nombreParte: string;
  aciertos: number;
  total: number;
  vacias: number;
}

export interface IntentoResumen {
  id: string;
  alumno: string;
  nombre: string;
  fecha: string;
  segundos: number;
  visto: boolean;
  partes: ParteResumen[];
}

export interface IntentoEntero extends Omit<IntentoResumen, 'partes'> {
  partes: (ParteResumen & { respuestas: Respuestas })[];
}

export type Fallo = 'sin-servidor' | 'clave-mala' | 'no-existe';

const CLAVE = 'english-lab.clave-profe';
const ESPERA_MS = 10_000;

export function leerClaveProfe(): string {
  try {
    return sessionStorage.getItem(CLAVE) ?? localStorage.getItem(CLAVE) ?? '';
  } catch {
    return '';
  }
}

/** ¿Está guardada para siempre en este dispositivo? */
export function claveRecordada(): boolean {
  try {
    return localStorage.getItem(CLAVE) !== null;
  } catch {
    return false;
  }
}

/** Guarda la clave (vacía = olvidarla). `recordar` = también cuando se cierre la pestaña. */
export function guardarClaveProfe(clave: string, recordar = false): void {
  try {
    sessionStorage.removeItem(CLAVE);
    localStorage.removeItem(CLAVE);
    if (!clave) return;
    (recordar ? localStorage : sessionStorage).setItem(CLAVE, clave);
  } catch {
    // Sin almacenamiento habrá que escribirla cada vez.
  }
}

async function pedir<T>(ruta: string, clave: string, metodo: 'GET' | 'POST' = 'GET', cuerpo?: unknown): Promise<T | Fallo> {
  if (!URL_SERVIDOR) return 'sin-servidor';
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    const r = await fetch(`${URL_SERVIDOR}${ruta}`, { method: metodo, headers: { Authorization: `Bearer ${clave}`, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined, signal: control.signal });
    if (r.status === 401) return 'clave-mala';
    if (r.status === 404) return 'no-existe';
    if (!r.ok) return 'sin-servidor';
    return (await r.json()) as T;
  } catch {
    return 'sin-servidor';
  } finally {
    clearTimeout(t);
  }
}

/** Los intentos de todos, del más nuevo al más viejo (sin las respuestas). */
export function pedirIntentos(clave: string): Promise<IntentoResumen[] | Fallo> {
  return pedir<IntentoResumen[]>('/api/admin/intentos', clave);
}

/** Un intento entero, con lo que contestó. De paso lo marca como visto. */
export function pedirIntento(clave: string, alumno: string, id: string): Promise<IntentoEntero | Fallo> {
  return pedir<IntentoEntero>(`/api/admin/intento/${encodeURIComponent(alumno)}/${encodeURIComponent(id)}`, clave, 'POST');
}

/** Un aviso de «esto parece mal», de un examen o de un juego (los de juego traen la pregunta entera en el comentario). */
export interface AvisoRecibido { id: string; alumno: string; fecha: string; ejercicio: string; n: number; numero: number; parte: number; motivo: string; comentario: string; respuesta: string }

export const pedirAvisos = (clave: string) => pedir<AvisoRecibido[]>('/api/admin/avisos', clave);
/** Lo quita de la lista. */
export const avisoRevisado = (clave: string, id: string) => pedir<{ ok: boolean }>('/api/admin/aviso-resuelto', clave, 'POST', { id });

/** Un alumno que ha elegido nombre (`nombre`) o al que el profesor se lo quitó y ya no puede elegir (`vetado`). */
export interface NombreElegido { alumno: string; real: string; nombre: string | null; vetado: boolean; fecha: string }

export const pedirNombres = (clave: string) => pedir<NombreElegido[]>('/api/admin/nombres', clave);
/** «quitar»: vuelve a su nombre de verdad y no puede elegir otro; «permitir»: puede elegir otra vez. */
export const decidirNombre = (clave: string, alumno: string, accion: 'quitar' | 'permitir') => pedir<{ ok: boolean }>('/api/admin/nombre', clave, 'POST', { alumno, accion });

/** La nota sumada de un intento (lo que se corrige solo). */
export function notaDe(i: { partes: { aciertos: number; total: number }[] }): { aciertos: number; total: number } {
  return { aciertos: i.partes.reduce((s, p) => s + p.aciertos, 0), total: i.partes.reduce((s, p) => s + p.total, 0) };
}

/** «31 min» o «menos de un minuto»; vacío si no se sabe. */
export function textoDuracion(segundos: number): string {
  if (!segundos || segundos <= 0) return '';
  return segundos < 60 ? 'menos de un minuto' : `${Math.round(segundos / 60)} min`;
}
