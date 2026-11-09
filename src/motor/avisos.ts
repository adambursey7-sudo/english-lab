import type { Ejercicio } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';
import { credencialesActivas } from './perfiles';

/**
 * Avisos de «este ejercicio parece tener un error». El alumno pulsa la bandera junto al número y el aviso llega al
 * PC de Adam (`/api/aviso`). Si no hay servidor o sesión, se guarda en el móvil y se reintenta en el siguiente aviso.
 */
export type MotivoAviso = 'respuesta-mal' | 'pregunta-rara' | 'audio-texto' | 'otro';

export const MOTIVOS: { id: MotivoAviso; texto: string }[] = [
  { id: 'respuesta-mal', texto: 'Creo que la respuesta correcta está mal' },
  { id: 'pregunta-rara', texto: 'La pregunta u opciones tienen un error' },
  { id: 'audio-texto', texto: 'El audio o el texto no cuadran' },
  { id: 'otro', texto: 'Otra cosa' },
];

export interface Aviso {
  ejercicio: string;
  n: number;
  numero: number;
  parte: number;
  motivo: MotivoAviso;
  comentario: string;
  respuesta: string;
  fecha: string;
  enviado: boolean;
}

const CLAVE = 'english-lab:avisos:v1';
const MAX = 200;

export function leerAvisos(): Aviso[] {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(x) ? (x as Aviso[]).filter((a) => a && typeof a.ejercicio === 'string' && typeof a.n === 'number') : [];
  } catch {
    return [];
  }
}

function guardar(l: Aviso[]): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(l.slice(-MAX)));
  } catch {
    /* sin almacenamiento: el aviso solo se envía */
  }
}

export function yaAvisado(ejercicio: string, n: number): boolean {
  return leerAvisos().some((a) => a.ejercicio === ejercicio && a.n === n);
}

async function mandar(a: Aviso): Promise<boolean> {
  const c = credencialesActivas();
  if (!URL_SERVIDOR || !c) return false;
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), 8000);
  try {
    const r = await fetch(`${URL_SERVIDOR}/api/aviso`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Alumno': c.id, 'X-Pin': c.pin },
      body: JSON.stringify(a),
      signal: control.signal,
    });
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

/** Guarda el aviso y lo manda; devuelve si ha llegado ya al PC de Adam (si no, queda pendiente en el móvil). */
export async function enviarAviso(ejercicio: Ejercicio, n: number, motivo: MotivoAviso, comentario: string, respuesta: string): Promise<boolean> {
  const nuevo: Aviso = {
    ejercicio: ejercicio.id, n, numero: ejercicio.examenNumero ?? 0, parte: ejercicio.parte, motivo,
    comentario: comentario.trim().slice(0, 500), respuesta: respuesta.slice(0, 300), fecha: new Date().toISOString(), enviado: false,
  };
  const todos = [...leerAvisos().filter((a) => !(a.ejercicio === nuevo.ejercicio && a.n === n)), nuevo];
  for (const a of todos) if (!a.enviado && (await mandar(a))) a.enviado = true;
  guardar(todos);
  return nuevo.enviado;
}
