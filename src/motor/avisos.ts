import type { Ejercicio } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';
import { credencialesActivas } from './perfiles';

/**
 * Avisos de «este ejercicio parece tener un error». El alumno pulsa la bandera junto al número y el aviso llega al
 * PC de Adam (`/api/aviso`). Si no hay servidor o sesión, se guarda en el móvil y se reintenta al abrir la app, al
 * volver la conexión y con el siguiente aviso.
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
  /** Quién lo puso (en un móvil compartido, cada aviso sale con la cuenta de su autor). Los antiguos no lo llevan. */
  alumno?: string;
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

const mismo = (a: Aviso, b: Pick<Aviso, 'ejercicio' | 'n' | 'alumno'>) => a.ejercicio === b.ejercicio && a.n === b.n && a.alumno === b.alumno;
/** Los avisos de quien tiene la sesión abierta (los antiguos, sin autor, se enseñan a todos pero no se reenvían solos). */
const esDe = (a: Aviso, alumno: string | undefined) => a.alumno === undefined || a.alumno === alumno;

/** Cómo está el aviso de esa pregunta: sin poner, puesto y llegado al PC de Adam, o puesto y esperando para salir. */
export function estadoAviso(ejercicio: string, n: number): 'nuevo' | 'llegado' | 'pendiente' {
  const alumno = credencialesActivas()?.id;
  const a = leerAvisos().find((x) => x.ejercicio === ejercicio && x.n === n && esDe(x, alumno));
  return !a ? 'nuevo' : a.enviado ? 'llegado' : 'pendiente';
}

/** Apunta que un aviso ya llegó. Vuelve a leer lo guardado: mientras se enviaba pudo entrar otro aviso. */
function marcarEnviado(a: Aviso): void {
  guardar(leerAvisos().map((x) => (mismo(x, a) && x.fecha === a.fecha ? { ...x, enviado: true } : x)));
}

/** Manda los avisos pendientes de quien tiene la sesión abierta. */
async function mandarPendientes(): Promise<void> {
  const alumno = credencialesActivas()?.id;
  if (!alumno) return;
  for (const a of leerAvisos().filter((x) => !x.enviado && x.alumno === alumno)) {
    if (!(await mandar(a))) break;
    marcarEnviado(a);
  }
}

/** Vuelve a mandar los avisos que se quedaron en el móvil. Devuelve cuántos de este alumno siguen esperando. */
export async function reintentarAvisos(): Promise<number> {
  await mandarPendientes();
  const alumno = credencialesActivas()?.id;
  return leerAvisos().filter((a) => !a.enviado && a.alumno === alumno).length;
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
  const alumno = credencialesActivas()?.id;
  const nuevo: Aviso = {
    ejercicio: ejercicio.id, n, numero: ejercicio.examenNumero ?? 0, parte: ejercicio.parte, motivo,
    comentario: comentario.trim().slice(0, 500), respuesta: respuesta.slice(0, 300), fecha: new Date().toISOString(), enviado: false, alumno,
  };
  return guardarYMandar(nuevo);
}

/** Primero se guarda (sustituye al que este alumno tuviera en esa pregunta) y después se envía lo pendiente. */
async function guardarYMandar(nuevo: Aviso): Promise<boolean> {
  guardar([...leerAvisos().filter((a) => !(a.ejercicio === nuevo.ejercicio && a.n === nuevo.n && esDe(a, nuevo.alumno))), nuevo]);
  await mandarPendientes();
  return leerAvisos().some((a) => mismo(a, nuevo) && a.fecha === nuevo.fecha && a.enviado);
}

/** Id con el que viaja el aviso de una pregunta de juego: letras, números y guiones, como el de un ejercicio (tope 80).
 *  Si no cabe, se corta y se le pone al final una huella de la clave entera: dos preguntas que empiezan igual no se pisan. */
export function idAvisoJuego(juego: string, clave: string): string {
  const limpio = clave.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const id = `juego-${juego}-${limpio}`;
  if (id.length <= 80) return id;
  let h = 0x811c9dc5;
  for (let k = 0; k < clave.length; k++) h = Math.imul(h ^ clave.charCodeAt(k), 0x01000193) >>> 0;
  return `${id.slice(0, 72).replace(/-$/, '')}-${h.toString(36)}`;
}

/** Aviso desde un juego: la pregunta entera va en el comentario, porque las opciones cambian en cada partida. */
export async function enviarAvisoJuego(id: string, v: { pregunta: string; opciones?: readonly string[]; buena: string; respuesta?: string }, motivo: MotivoAviso, comentario: string): Promise<boolean> {
  const alumno = credencialesActivas()?.id;
  // El servidor quita «/» y «?»: los trozos se separan con « · ».
  const trozos = [comentario.trim().slice(0, 180), `Pregunta: ${v.pregunta}`, v.opciones?.length ? `Opciones: ${v.opciones.join(', ')}` : '', `Da por buena: ${v.buena}`];
  const nuevo: Aviso = { ejercicio: id, n: 1, numero: 0, parte: 0, motivo, comentario: trozos.filter(Boolean).join(' · ').replace(/_{3,}|\[[^\]]+\]/g, '(hueco)').slice(0, 500), respuesta: (v.respuesta ?? '').slice(0, 300), fecha: new Date().toISOString(), enviado: false, alumno };
  return guardarYMandar(nuevo);
}

/** Una idea para el inicio («quiero ver esto»): viaja como un aviso más, con el ejercicio `idea-inicio`, y Adam la ve junto a los avisos. */
export async function enviarIdea(texto: string): Promise<boolean> {
  const alumno = credencialesActivas()?.id;
  const propias = leerAvisos().filter((a) => a.ejercicio === 'idea-inicio' && esDe(a, alumno));
  const n = (propias.reduce((m, a) => Math.max(m, a.n), 0) % 99) + 1;
  const nuevo: Aviso = { ejercicio: 'idea-inicio', n, numero: 0, parte: 0, motivo: 'otro', comentario: texto.trim().slice(0, 500), respuesta: '', fecha: new Date().toISOString(), enviado: false, alumno };
  return guardarYMandar(nuevo);
}
