import { URL_SERVIDOR } from '../config';
import { credencialesActivas, perfilDe, recordados, type Perfil, type ResultadoPin } from './perfiles';

/**
 * El nombre que elige cada alumno (22/12/2026, decisión de Adam): es el que ven sus compañeros en la clasificación y con
 * el que la app le saluda. Lo guarda y lo comprueba el servidor de Adam (`servidor/apodos.mjs`), nunca la web pública; en
 * el móvil solo queda una copia del suyo para saludarle sin conexión. Adam ve siempre quién es quién.
 */
const clave = (id: string) => `english-lab.apodo:${id}`;
const ESPERA_MS = 8000;

/** El nombre elegido que este móvil recuerda de ese alumno (lo último que dijo el servidor). */
export function apodoLocal(id: string): string | undefined {
  try {
    const t = localStorage.getItem(clave(id));
    return t && t.length <= 40 ? t : undefined;
  } catch {
    return undefined;
  }
}

function guardarLocal(id: string, nombre: string | null): void {
  try {
    if (nombre) localStorage.setItem(clave(id), nombre);
    else localStorage.removeItem(clave(id));
  } catch {
    // Sin almacenamiento se le saluda con su nombre de siempre.
  }
}

/** Cómo se le llama en la app: el nombre que eligió o, si no ha elegido, el suyo. */
export function nombreVisible(perfil: Perfil): string {
  return apodoLocal(perfil.id) ?? perfil.nombre;
}

/** Igual que compara el servidor: sin tildes ni mayúsculas, solo letras y cifras. */
const comparable = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Quien ya entró en este móvil y eligió ese nombre: se le encuentra al buscarse sin preguntar al servidor. */
export function recordadoPorApodo(texto: string): { perfil: Perfil; pin: string } | undefined {
  const buscado = comparable(texto);
  if (!buscado) return undefined;
  return recordados().find((r) => comparable(apodoLocal(r.perfil.id) ?? '') === buscado);
}

async function pedir(ruta: string, init: RequestInit): Promise<Response | undefined> {
  if (!URL_SERVIDOR) return undefined;
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), ESPERA_MS);
  try {
    return await fetch(`${URL_SERVIDOR}${ruta}`, { ...init, cache: 'no-store', signal: control.signal });
  } catch {
    return undefined;
  } finally {
    clearTimeout(t);
  }
}

export interface MiNombre { nombre: string | null; vetado: boolean }

/** Pregunta al servidor cuál es su nombre elegido y pone al día la copia del móvil. Sin respuesta, undefined. */
export async function pedirApodo(): Promise<MiNombre | undefined> {
  const c = credencialesActivas();
  if (!c) return undefined;
  const r = await pedir('/api/nombre', { headers: { 'X-Alumno': c.id, 'X-Pin': c.pin } });
  if (!r || !r.ok) return undefined;
  try {
    const d = (await r.json()) as { nombre?: unknown; vetado?: unknown };
    const nombre = typeof d.nombre === 'string' && d.nombre ? d.nombre.slice(0, 40) : null;
    guardarLocal(c.id, nombre);
    return { nombre, vetado: d.vetado === true };
  } catch {
    return undefined;
  }
}

/** Por qué no vale un nombre (lo decide el servidor) o por qué no se ha podido cambiar. */
export type MotivoNombre = 'corto' | 'largo' | 'raro' | 'real' | 'cogido' | 'vetado' | 'limite' | 'sin-servidor';
const MOTIVOS: MotivoNombre[] = ['corto', 'largo', 'raro', 'real', 'cogido', 'vetado', 'limite'];

/** Cambia su nombre (vacío = volver al suyo de verdad). Devuelve el que queda, o el motivo de que no valga. */
export async function cambiarApodo(nombre: string): Promise<{ nombre: string | null } | { motivo: MotivoNombre }> {
  const c = credencialesActivas();
  if (!c) return { motivo: 'sin-servidor' };
  const r = await pedir('/api/nombre', { method: 'POST', headers: { 'X-Alumno': c.id, 'X-Pin': c.pin, 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre }) });
  if (!r) return { motivo: 'sin-servidor' };
  try {
    const d = (await r.json()) as { nombre?: unknown; motivo?: unknown };
    if (!r.ok) return { motivo: MOTIVOS.find((m) => m === d.motivo) ?? 'sin-servidor' };
    const queda = typeof d.nombre === 'string' && d.nombre ? d.nombre.slice(0, 40) : null;
    guardarLocal(c.id, queda);
    return { nombre: queda };
  } catch {
    return { motivo: 'sin-servidor' };
  }
}

/**
 * Entrar en un móvil nuevo con el nombre elegido y el PIN: la app no sabe de quién es ese nombre, lo dice el servidor.
 * Un nombre que no es de nadie contesta igual que un PIN malo.
 */
export async function entrarConUsuario(usuario: string, pin: string): Promise<{ resultado: ResultadoPin; perfil?: Perfil }> {
  const r = await pedir('/api/entrar', { headers: { 'X-Usuario': encodeURIComponent(usuario.trim().slice(0, 40)), 'X-Pin': pin } });
  if (!r) return { resultado: 'sin-servidor' };
  if (r.status === 401) return { resultado: 'mal' };
  if (r.status === 429) return { resultado: 'espera' };
  if (r.status !== 200) return { resultado: 'sin-servidor' };
  try {
    const d = (await r.json()) as { id?: unknown; nombre?: unknown };
    const perfil = perfilDe(typeof d.id === 'string' ? d.id : undefined);
    // Un alumno que esta versión de la app aún no conoce: hay que actualizarla.
    if (!perfil) return { resultado: 'sin-servidor' };
    guardarLocal(perfil.id, typeof d.nombre === 'string' && d.nombre ? d.nombre.slice(0, 40) : null);
    return { resultado: 'bien', perfil };
  } catch {
    return { resultado: 'sin-servidor' };
  }
}
