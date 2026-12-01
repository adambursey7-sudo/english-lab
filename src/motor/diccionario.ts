import { URL_SERVIDOR } from '../config';
import { credencialesActivas, perfilActivo } from './perfiles';

/**
 * Diccionario en contexto: el alumno toca una palabra del ejercicio y el PC de Adam (servidor/diccionario.mjs, con su
 * cuenta de Claude) le explica qué significa en esa frase, sin salir de la app. Si el PC está apagado, la palabra se
 * guarda en «Mis palabras» y se busca más tarde. Solo con cuenta (hace falta el PIN para hablar con el servidor).
 */
export interface FichaPalabra {
  palabra: string;
  categoria: string;
  traduccion: string;
  enContexto: string;
  definicion: string;
  ejemplo: string;
  ojo: string;
}

/**
 * Una palabra guardada: con ficha si ya se buscó, sin ella si se está esperando al PC. `nota` = la explicación del
 * examen cuando se guardó desde un fallo de la corrección (no hace falta el diccionario). `sabida` = el alumno ha dicho
 * que ya se la sabe; `repasada` = la última vez que salió en el repaso.
 */
export interface PalabraGuardada {
  palabra: string;
  contexto: string;
  fecha: string;
  ficha?: FichaPalabra;
  nota?: string;
  sabida?: boolean;
  repasada?: string;
}

export type ResultadoBusqueda =
  | { estado: 'ok'; ficha: FichaPalabra; desdeMovil: boolean }
  | { estado: 'sin-servidor' | 'sin-sesion' | 'ocupado' | 'error'; mensaje: string };

const ESPERA_MS = 45_000;
const MAX_GUARDADAS = 300;

/** Lo que el servidor acepta como palabra: una a tres palabras con letras, cifras, apóstrofo o guion. */
export function limpiarPalabra(texto: string): string {
  const p = texto.normalize('NFC').replace(/[^\p{L}\p{N}'’ -]/gu, ' ').replace(/\s+/g, ' ').trim();
  if (!/\p{L}/u.test(p) || p.split(' ').length > 3 || p.length > 50) return '';
  return p;
}

/** La frase de un párrafo donde está la palabra (si no se encuentra, el principio del párrafo), sin pasar de 400 letras. */
export function fraseDe(parrafo: string, palabra: string): string {
  const limpio = parrafo.replace(/\s+/g, ' ').trim();
  const frases = limpio.split(/(?<=[.!?…])\s+(?=[A-Z“"‘'(¿¡0-9])/);
  const buscada = palabra.toLowerCase();
  const propia = frases.find((f) => f.toLowerCase().includes(buscada)) ?? limpio;
  return propia.length <= 400 ? propia : propia.slice(0, 399).trimEnd() + '…';
}

const CLAVE = 'english-lab.palabras';
const claveDe = () => `${CLAVE}:${perfilActivo()?.id ?? ''}`;
const mismaPalabra = (a: PalabraGuardada, palabra: string, contexto: string) => a.palabra.toLowerCase() === palabra.toLowerCase() && a.contexto === contexto;

export function leerPalabras(): PalabraGuardada[] {
  try {
    const lista: unknown = JSON.parse(localStorage.getItem(claveDe()) ?? '[]');
    return Array.isArray(lista) ? lista.filter((p): p is PalabraGuardada => typeof p === 'object' && p !== null && typeof (p as PalabraGuardada).palabra === 'string') : [];
  } catch {
    return [];
  }
}

function escribirPalabras(lista: PalabraGuardada[]): void {
  try {
    localStorage.setItem(claveDe(), JSON.stringify(lista.slice(-MAX_GUARDADAS)));
  } catch {
    // Sin almacenamiento: la palabra se ve en el pop-up, pero no queda guardada.
  }
}

/** Guarda (o actualiza) una palabra en «Mis palabras». Lo que ya tenía (la nota del examen, la ficha) se conserva. */
export function guardarPalabra(p: Omit<PalabraGuardada, 'fecha'>): void {
  const todas = leerPalabras();
  const previa = todas.find((x) => mismaPalabra(x, p.palabra, p.contexto));
  const resto = todas.filter((x) => x !== previa);
  escribirPalabras([...resto, { ...previa, ...p, fecha: new Date().toISOString() }]);
}

/** ¿Está ya guardada esta palabra con esta frase? */
export function estaGuardada(palabra: string, contexto: string): boolean {
  return leerPalabras().some((x) => mismaPalabra(x, palabra, contexto));
}

/** El alumno dice si ya se la sabe (desde la lista o desde el repaso). No cambia su sitio en la lista. */
export function apuntarRepaso(palabra: string, contexto: string, sabida: boolean, ahora = new Date()): void {
  escribirPalabras(leerPalabras().map((x) => (mismaPalabra(x, palabra, contexto) ? { ...x, sabida, repasada: ahora.toISOString() } : x)));
}

/** Las que entran en el repaso: las que tienen significado y aún no se sabe, primero las que hace más que no repasa. */
export function paraRepasar(lista: PalabraGuardada[]): PalabraGuardada[] {
  return lista.filter((x) => !x.sabida && (x.ficha || x.nota)).sort((a, b) => (a.repasada ?? '').localeCompare(b.repasada ?? ''));
}

/** La frase del texto de un examen con el hueco `n` relleno con la respuesta buena (los demás huecos, en blanco). */
export function fraseConSolucion(texto: string, n: number, solucion: string): string {
  const relleno = texto.replace(/\{\{(\d+)\}\}/g, (_, k: string) => (Number(k) === n ? solucion : '____'));
  return fraseDe(relleno, solucion);
}

export function borrarPalabra(palabra: string, contexto: string): void {
  escribirPalabras(leerPalabras().filter((x) => !mismaPalabra(x, palabra, contexto)));
}

/** ¿Se puede usar el diccionario? Hace falta servidor y una sesión con PIN. */
export function hayDiccionario(): boolean {
  return URL_SERVIDOR !== '' && credencialesActivas() !== undefined;
}

/** Busca la palabra: primero en lo ya guardado en el móvil; si no, en el servidor del PC de Adam. */
export async function buscarPalabra(palabra: string, contexto: string): Promise<ResultadoBusqueda> {
  const limpia = limpiarPalabra(palabra);
  if (!limpia) return { estado: 'error', mensaje: 'Escribe una palabra, o una expresión de hasta tres palabras.' };
  const guardada = leerPalabras().find((x) => mismaPalabra(x, limpia, contexto) && x.ficha);
  if (guardada?.ficha) return { estado: 'ok', ficha: guardada.ficha, desdeMovil: true };
  const c = credencialesActivas();
  if (!URL_SERVIDOR || !c) return { estado: 'sin-sesion', mensaje: 'Entra con tu cuenta para usar el diccionario.' };
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    const r = await fetch(`${URL_SERVIDOR}/api/diccionario`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Alumno': c.id, 'X-Pin': c.pin },
      body: JSON.stringify({ palabra: limpia, contexto }),
      signal: control.signal,
    });
    if (r.status === 429 || r.status === 503) {
      const d: { error?: string } = await r.json().catch(() => ({}));
      return { estado: 'ocupado', mensaje: d.error ?? 'El diccionario está ocupado, prueba en un momento.' };
    }
    if (!r.ok) return { estado: 'error', mensaje: 'El diccionario no ha podido contestar ahora. Prueba otra vez en un rato.' };
    const d: { ficha?: FichaPalabra } = await r.json();
    if (!d.ficha || typeof d.ficha.palabra !== 'string') return { estado: 'error', mensaje: 'El diccionario no ha podido contestar ahora. Prueba otra vez en un rato.' };
    guardarPalabra({ palabra: limpia, contexto, ficha: d.ficha });
    return { estado: 'ok', ficha: d.ficha, desdeMovil: false };
  } catch {
    guardarPalabra({ palabra: limpia, contexto });
    return { estado: 'sin-servidor', mensaje: 'El ordenador de Adam no está encendido ahora mismo. He guardado la palabra en «Mis palabras» para que la busques luego.' };
  } finally {
    clearTimeout(t);
  }
}
