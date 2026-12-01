import type { Destreza, Ejercicio, Examen, Respuestas } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';
import { credencialesActivas, perfilActivo } from './perfiles';

/**
 * Cada intento entero (lo que contestó en cada pregunta, la nota, el tiempo y lo que dejó sin contestar) se manda al
 * PC de Adam (`/api/intento`), que lo guarda y le avisa con un correo corto. Si no hay conexión o el PC está apagado,
 * el intento espera en una cola en el móvil y sube solo cuando se pueda: no se pierde ninguno. El servidor reconoce
 * los repetidos por su `id`, así que reenviar no duplica nada.
 */
export interface ParteIntento {
  ejercicio: string;
  examen: Examen;
  destreza: Destreza;
  numero: number;
  parte: number;
  nombreParte: string;
  aciertos: number;
  total: number;
  /** Preguntas que dejó sin contestar. */
  vacias: number;
  segundos: number;
  /** Todo lo que contestó, también los textos del Writing (recortados). */
  respuestas: Respuestas;
}

export interface Intento {
  id: string;
  fecha: string;
  segundos: number;
  partes: ParteIntento[];
}

const CLAVE = 'english-lab.cola-intentos';
const MAX_COLA = 300;
const MAX_TEXTO = 6000;
const ESPERA_MS = 10_000;

/** Un identificador al azar (letras y cifras), para que el servidor reconozca un intento reenviado. */
export function nuevoId(): string {
  const bytes = new Uint8Array(12);
  try {
    crypto.getRandomValues(bytes);
  } catch {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Preguntas sin contestar de un ejercicio (en «elige 1 de 3», las que faltan hasta las que había que hacer). */
export function vaciasDe(ejercicio: Ejercicio, respuestas: Respuestas): number {
  const contestadas = ejercicio.items.filter((i) => (respuestas[i.n] ?? '').trim() !== '').length;
  return Math.max(0, (ejercicio.elegir ?? ejercicio.items.length) - contestadas);
}

/** El intento entero a partir de lo corregido. `tiempos` = segundos que estuvo en cada ejercicio. */
export function montarIntento(
  corregidos: { ejercicio: Ejercicio; aciertos: number; total: number }[],
  respuestas: Record<string, Respuestas>,
  tiempos: Record<string, number> = {},
  ahora = new Date(),
  id = nuevoId(),
): Intento {
  const partes = corregidos.map((c): ParteIntento => {
    const suyas = respuestas[c.ejercicio.id] ?? {};
    const guardadas: Respuestas = {};
    for (const i of c.ejercicio.items) {
      const v = suyas[i.n];
      if (v !== undefined && v.trim() !== '') guardadas[i.n] = v.slice(0, MAX_TEXTO);
    }
    return {
      ejercicio: c.ejercicio.id,
      examen: c.ejercicio.examen,
      destreza: c.ejercicio.destreza,
      numero: c.ejercicio.examenNumero ?? 0,
      parte: c.ejercicio.parte,
      nombreParte: c.ejercicio.nombreParte,
      aciertos: c.aciertos,
      total: c.total,
      vacias: vaciasDe(c.ejercicio, suyas),
      segundos: Math.max(0, Math.round(tiempos[c.ejercicio.id] ?? 0)),
      respuestas: guardadas,
    };
  });
  return { id, fecha: ahora.toISOString(), segundos: partes.reduce((s, p) => s + p.segundos, 0), partes };
}

const claveDe = (perfilId: string) => `${CLAVE}:${perfilId}`;

export function leerCola(perfilId: string | undefined = perfilActivo()?.id): Intento[] {
  if (!perfilId) return [];
  try {
    const lista: unknown = JSON.parse(localStorage.getItem(claveDe(perfilId)) ?? '[]');
    return Array.isArray(lista) ? lista.filter((x): x is Intento => typeof x === 'object' && x !== null && typeof (x as Intento).id === 'string' && Array.isArray((x as Intento).partes)) : [];
  } catch {
    return [];
  }
}

function guardarCola(perfilId: string, cola: Intento[]): void {
  try {
    localStorage.setItem(claveDe(perfilId), JSON.stringify(cola.slice(-MAX_COLA)));
  } catch {
    // Sin sitio en el móvil: el intento sigue en «Mi progreso»; solo deja de esperar para subir.
  }
}

/** Deja el intento esperando para subir. Sin servidor (versión de venta) o sin cuenta no se guarda nada. */
export function encolarIntento(intento: Intento, perfilId: string | undefined = perfilActivo()?.id): void {
  if (!URL_SERVIDOR || !perfilId) return;
  guardarCola(perfilId, [...leerCola(perfilId).filter((i) => i.id !== intento.id), intento]);
}

/**
 * Qué hacer con un intento según lo que contestó el servidor: ya está allí; no lo va a querer nunca; parar y probar
 * más tarde (sin conexión, PC apagado, PIN rechazado o demasiados envíos: les pasa a todos); o dejar este para luego
 * y seguir con los demás (el servidor falló con este en concreto).
 */
export function trasSubir(estado: number): 'hecho' | 'descartar' | 'parar' | 'saltar' {
  if (estado >= 200 && estado < 300) return 'hecho';
  if (estado === 400 || estado === 413) return 'descartar';
  if (estado === 0 || estado === 401 || estado === 403 || estado === 429 || estado === 502 || estado === 503 || estado === 504) return 'parar';
  return 'saltar';
}

let subiendo = false;
let otraVuelta = false;

/** Hay una subida en marcha (para esperar a que acabe antes de mirar la cola). */
export const estaSubiendo = (): boolean => subiendo;

/** Intentos que el servidor no ha querido (salen de la cola sin haber llegado): la pantalla no debe decir «llegado». */
const descartados = new Set<string>();
export const fueDescartado = (id: string): boolean => descartados.has(id);

/** Sube lo que esté esperando, del más viejo al más nuevo. Devuelve cuántos quedan en la cola. */
export async function subirPendientes(enviar: typeof fetch = fetch): Promise<number> {
  const c = credencialesActivas();
  if (!URL_SERVIDOR || !c) return 0;
  // Si ya hay una subida en marcha, esta no se pierde: al acabar, la otra da otra vuelta por si entró algo nuevo.
  if (subiendo) {
    otraVuelta = true;
    return leerCola(c.id).length;
  }
  subiendo = true;
  try {
    do {
      otraVuelta = false;
      await darVuelta(c, enviar);
    } while (otraVuelta);
  } finally {
    subiendo = false;
  }
  return leerCola(c.id).length;
}

/** Una pasada por la cola, del más viejo al más nuevo. */
async function darVuelta(c: { id: string; pin: string }, enviar: typeof fetch): Promise<void> {
  {
    for (const intento of leerCola(c.id)) {
      const control = new AbortController();
      const t = setTimeout(() => control.abort(), ESPERA_MS);
      let que: ReturnType<typeof trasSubir> = 'parar';
      try {
        const r = await enviar(`${URL_SERVIDOR}/api/intento`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Alumno': c.id, 'X-Pin': c.pin },
          body: JSON.stringify(intento),
          signal: control.signal,
        });
        que = trasSubir(r.status);
      } catch {
        que = 'parar';
      } finally {
        clearTimeout(t);
      }
      // Sin conexión o con el PC apagado no se sigue: se probará otra vez al abrir la app o al volver la red.
      if (que === 'parar') break;
      // El servidor ha fallado con este intento: se queda en la cola y se sigue con los demás.
      if (que === 'saltar') continue;
      if (que === 'descartar') descartados.add(intento.id);
      guardarCola(c.id, leerCola(c.id).filter((i) => i.id !== intento.id));
    }
  }
}
