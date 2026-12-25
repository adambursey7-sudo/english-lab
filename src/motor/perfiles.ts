import { EXAMENES, ETIQUETA_EXAMEN, NOMBRES_EXAMEN, type Examen } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';

/** Un alumno de Adam: su nombre y el examen que prepara (el que se abre por defecto). */
export interface Perfil {
  id: string;
  nombre: string;
  examen: Examen;
  /** Si prepara más de uno (Alba: B1 y B2), todos, con `examen` el primero. Si falta, solo `examen`. */
  examenes?: Examen[];
  /** Foto redonda en `public/img/` (opcional; si falta, sale la inicial). Adam decidió publicarlas (29/10). */
  foto?: string;
  /** Adam: ve la parte de profesor y no compite en la clasificación. */
  profe?: true;
  /** Otros nombres con los que también se le encuentra al buscar (el que tenía antes de cambiárselo). */
  otrosNombres?: string[];
}

/**
 * Los alumnos (29/10/2026). El progreso de cada uno se guarda aparte en el móvil con su id. Cada uno entra con un PIN
 * de 4 cifras que le da Adam (`node scripts/pin.mjs`). Aquí no hay nada del PIN, ni su huella: la app y el repo son
 * públicos y cuatro cifras se sacan de una huella en un momento. Lo comprueba el servidor de Adam (`comprobarPin`).
 */
// En la versión de producto no hay alumnos: la lista queda vacía y el minificador quita los datos del paquete.
export const PERFILES: Perfil[] = import.meta.env.MODE === 'producto' ? [] : [
  { id: 'eduardo', nombre: 'Eduardo', examen: 'c1' },
  { id: 'gabriela', nombre: 'Gabi', examen: 'c1', otrosNombres: ['Gabriela'] },
  { id: 'adam', nombre: 'Adam', examen: 'c1', profe: true },
  { id: 'josito', nombre: 'Josito', examen: 'pau', foto: 'perfil-josito.jpg' },
  { id: 'laurita', nombre: 'Laurita', examen: 'pau', foto: 'perfil-laurita.jpg' },
  { id: 'maria', nombre: 'María', examen: 'pau', foto: 'perfil-maria.jpg' },
  { id: 'aroa', nombre: 'Aroa', examen: 'pau', foto: 'perfil-aroa.jpg' },
  { id: 'alba', nombre: 'Alba', examen: 'b1', examenes: ['b1', 'b2'] },
  { id: 'maria-l', nombre: 'María L', examen: 'b1', examenes: ['b1', 'b2'] },
  { id: 'claudia', nombre: 'Claudia', examen: 'b1', examenes: ['b1', 'b2', 'pau'] },
  { id: 'sergio', nombre: 'Sergio', examen: 'b2' },
  { id: 'javi', nombre: 'Javi', examen: 'c1', examenes: ['c1', 'pau'] },
  { id: 'fran', nombre: 'Fran', examen: 'b2' },
  { id: 'kate', nombre: 'Kate', examen: 'b2' },
];

// La sesión guarda `<id>:<PIN>`, ya comprobado por el servidor al entrar. Al abrir la app se le vuelve a preguntar
// (App.tsx): si Adam cambió el PIN, o alguien escribió la sesión a mano, se cierra y se pide el PIN. Sin conexión se
// sigue dentro con lo que hay en el móvil, pero el servidor no da ni acepta nada sin el PIN bueno.
const CLAVE = 'english-lab.sesion';
// Quién ha entrado ya con su PIN en este móvil (`{ id: PIN }`): al salir no se olvida, así la próxima vez toca su usuario
// y entra sin volver a escribirlo (decisión de Adam, 22/12/2026). Se quita con «Quitar» o si Adam le cambia el PIN.
const RECORDADOS = 'english-lab.recordados';
const FALLOS = 'english-lab.fallos-pin';
/** Claves de versiones anteriores que ya no se usan. */
const VIEJAS = ['english-lab.perfil'];

export function perfilDe(id: string | null | undefined): Perfil | undefined {
  return PERFILES.find((p) => p.id === id);
}

/** Sin mayúsculas, tildes ni espacios de más: «maria l» vale para «María L». */
function limpia(t: string): string {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** El alumno que se llama así (o se llamaba: `otrosNombres`), tal como lo escribe en «Buscar usuario». */
export function buscarPerfil(texto: string): Perfil | undefined {
  const buscado = limpia(texto);
  if (!buscado) return undefined;
  return PERFILES.find((p) => [p.nombre, ...(p.otrosNombres ?? [])].some((n) => limpia(n) === buscado));
}

/** El alumno que entró con su PIN en este móvil, o undefined si no hay sesión válida. */
export function perfilActivo(): Perfil | undefined {
  try {
    for (const k of VIEJAS) localStorage.removeItem(k);
    const [id, pin] = (localStorage.getItem(CLAVE) ?? '').split(':');
    const perfil = perfilDe(id);
    return perfil && /^\d{4}$/.test(pin ?? '') ? perfil : undefined;
  } catch {
    return undefined;
  }
}

/** Id y PIN de la sesión, para identificarse ante el servidor de entregas del PC de Adam. */
export function credencialesActivas(): { id: string; pin: string } | undefined {
  const perfil = perfilActivo();
  if (!perfil) return undefined;
  try {
    const [, pin] = (localStorage.getItem(CLAVE) ?? '').split(':');
    return pin ? { id: perfil.id, pin } : undefined;
  } catch {
    return undefined;
  }
}

/** Lo que contesta el servidor sobre un PIN: es ese, no lo es, hay que esperar (demasiados fallos) o no se sabe. */
export type ResultadoPin = 'bien' | 'mal' | 'espera' | 'sin-servidor';

/** Pregunta al servidor de Adam si ese es el PIN del alumno. Sin red o con su PC apagado no se puede saber. */
export async function comprobarPin(id: string, pin: string, enviar: typeof fetch = fetch): Promise<ResultadoPin> {
  if (!URL_SERVIDOR) return 'sin-servidor';
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), 8000);
  try {
    const r = await enviar(`${URL_SERVIDOR}/api/entrar`, { headers: { 'X-Alumno': id, 'X-Pin': pin }, cache: 'no-store', signal: control.signal });
    return r.status === 200 ? 'bien' : r.status === 401 ? 'mal' : r.status === 429 ? 'espera' : 'sin-servidor';
  } catch {
    return 'sin-servidor';
  } finally {
    clearTimeout(t);
  }
}

/** Tras 3 fallos seguidos hay que esperar 30 s (y otros 30 por cada fallo más). Devuelve los segundos que faltan. */
export function esperaPin(ahora = Date.now()): number {
  const { veces, ultimo } = leerFallos();
  if (veces < 3) return 0;
  return Math.max(0, Math.ceil((ultimo + (veces - 2) * 30_000 - ahora) / 1000));
}

export function apuntarFallo(ahora = Date.now()): void {
  try {
    localStorage.setItem(FALLOS, JSON.stringify({ veces: leerFallos().veces + 1, ultimo: ahora }));
  } catch {
    // Sin almacenamiento no se cuenta la espera.
  }
}

function leerFallos(): { veces: number; ultimo: number } {
  try {
    const f = JSON.parse(localStorage.getItem(FALLOS) ?? 'null') as { veces?: unknown; ultimo?: unknown } | null;
    return { veces: typeof f?.veces === 'number' ? f.veces : 0, ultimo: typeof f?.ultimo === 'number' ? f.ultimo : 0 };
  } catch {
    return { veces: 0, ultimo: 0 };
  }
}

/**
 * Entra con su perfil (el PIN ya comprobado por el servidor) y se queda dentro en este móvil. Si sale, el móvil lo
 * sigue recordando (`recordados`) y vuelve a entrar con un toque.
 */
export function elegirPerfil(perfil: Perfil, pin: string): void {
  try {
    localStorage.setItem(CLAVE, `${perfil.id}:${pin}`);
    localStorage.removeItem(FALLOS);
  } catch {
    // Sin almacenamiento: se le volverá a preguntar la próxima vez.
  }
  recordar(perfil.id, pin);
  conservarDatos();
}

/** Sale a «¿Quién eres?», pero el móvil no lo olvida: sigue en la lista de los que entran con un toque. */
export function salirPerfil(): void {
  // Quien ya estaba dentro antes de que existiera la lista entra en ella al salir.
  const c = credencialesActivas();
  if (c) recordar(c.id, c.pin);
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // nada que quitar
  }
}

function leerRecordados(): Record<string, string> {
  const validos: Record<string, string> = {};
  try {
    const r = JSON.parse(localStorage.getItem(RECORDADOS) ?? 'null') as unknown;
    if (!r || typeof r !== 'object' || Array.isArray(r)) return validos;
    for (const [id, pin] of Object.entries(r)) if (perfilDe(id) && typeof pin === 'string' && /^\d{4}$/.test(pin)) validos[id] = pin;
  } catch {
    // Lista ilegible: como si no hubiera nadie.
  }
  return validos;
}

function recordar(id: string, pin: string): void {
  try {
    localStorage.setItem(RECORDADOS, JSON.stringify({ ...leerRecordados(), [id]: pin }));
  } catch {
    // Sin almacenamiento no se recuerda a nadie.
  }
}

/** Los alumnos que ya entraron con su PIN en este móvil, con el PIN que el servidor dio por bueno. */
export function recordados(): { perfil: Perfil; pin: string }[] {
  const lista = leerRecordados();
  const c = credencialesActivas();
  if (c) lista[c.id] = c.pin;
  return PERFILES.filter((p) => lista[p.id]).map((p) => ({ perfil: p, pin: lista[p.id] }));
}

/** El PIN con el que ese alumno entró en este móvil, si el móvil lo recuerda. */
export function pinRecordado(id: string): string | undefined {
  return recordados().find((r) => r.perfil.id === id)?.pin;
}

/** Este móvil deja de recordarlo (lo pide él con «Quitar», o su PIN ya no vale): tendrá que escribir el PIN otra vez. */
export function olvidarPerfil(id: string): void {
  try {
    const lista = leerRecordados();
    delete lista[id];
    localStorage.setItem(RECORDADOS, JSON.stringify(lista));
    if ((localStorage.getItem(CLAVE) ?? '').split(':')[0] === id) localStorage.removeItem(CLAVE);
  } catch {
    // nada que quitar
  }
}

/** Pide al navegador que no borre por su cuenta lo guardado de esta web (algunos lo hacen tras días sin abrirla). */
function conservarDatos(): void {
  try {
    void navigator.storage?.persist?.()?.catch(() => undefined);
  } catch {
    // Navegador sin esa función: se queda como estaba.
  }
}

/**
 * Exámenes que se ofrecen (decisión de Adam, 14/12/2026): todos a todo el mundo. A cada alumno le salen primero los que
 * prepara, y la app se le abre en el suyo.
 */
export function examenesDe(perfil: Perfil | undefined): Examen[] {
  if (!perfil || perfil.profe) return [...EXAMENES];
  return [...new Set([...examenesPropios(perfil), ...EXAMENES])];
}

/** Los exámenes que prepara el alumno (puede entrar en todos: `examenesDe`). */
export function examenesPropios(perfil: Perfil): Examen[] {
  return perfil.examenes ?? [perfil.examen];
}

/** Perfiles de un examen, en el orden de la lista. */
export function perfilesDe(examen: Examen): Perfil[] {
  return PERFILES.filter((p) => examenesPropios(p).includes(examen));
}

/** Examen o exámenes del alumno para la cabecera: «Cambridge B1 Preliminary» o «Cambridge B1 + B2». */
export function etiquetaExamenes(perfil: Perfil): string {
  const propios = examenesPropios(perfil);
  if (propios.length === 1) return NOMBRES_EXAMEN[propios[0]];
  const cambridge = propios.every((x) => x !== 'pau');
  return `${cambridge ? 'Cambridge ' : ''}${propios.map((x) => ETIQUETA_EXAMEN[x]).join(' + ')}`;
}

/** Lo de dentro del círculo del alumno: su foto o, si no tiene, su inicial. */
export function caraDe(perfil: Perfil): { foto?: string; letra: string } {
  return { foto: perfil.foto && `${import.meta.env.BASE_URL}img/${perfil.foto}`, letra: inicial(perfil.nombre) };
}

export function inicial(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase();
}
