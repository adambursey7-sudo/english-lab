// Los nombres que eligen los alumnos (22/12/2026, decisión de Adam): cada uno puede ponerse el nombre que quiera, que es
// el que ven sus compañeros en la clasificación y con el que la app le saluda. Viven FUERA del repositorio, en
// `apodos.json` de la carpeta de datos: id → { nombre, fecha } o { vetado: true, fecha } si Adam se lo quitó (ya no
// puede elegir otro hasta que Adam le deje). Adam ve siempre quién es quién: «Apodo (Nombre)».
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const archivoApodos = (raiz) => join(raiz, 'apodos.json');
export const MIN_APODO = 3;
export const MAX_APODO = 16;
/** Nombres que no son de nadie pero se confunden con el profesor o con la app. */
const RESERVADOS = ['profe', 'profesor', 'profesora', 'teacher', 'admin', 'kate', 'englishlab', 'invitado', 'guest'];

const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
/** Cómo se comparan dos nombres: sin tildes ni mayúsculas, y solo letras y cifras («María_L» = «marial»). */
export const claveNombre = (t) => sinTildes(t).toLowerCase().replace(/[^a-z0-9]/g, '');
/** Lo que se guarda y se enseña: con los espacios de más fuera. */
export const limpiaApodo = (t) => String(t ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();

/**
 * ¿Puede ese alumno llamarse así? Devuelve `{ nombre }` (ya limpio) o `{ motivo }`:
 * «corto», «largo», «raro» (letras que no son las nuestras o símbolos), «real» (es el nombre de verdad de un compañero
 * o del profesor, o uno reservado) o «cogido» (ya lo eligió otro).
 * @param reales Map id → nombres de verdad de cada uno (el de ahora, los de antes y su id)
 * @param apodos lo guardado: id → { nombre? }
 */
export function revisarApodo(texto, id, reales, apodos) {
  const nombre = limpiaApodo(texto);
  if (nombre.length > MAX_APODO) return { motivo: 'largo' };
  // Solo letras latinas (con sus tildes y la ñ), cifras, espacio, punto, guion y guion bajo: nada que imite a otro
  // nombre con letras de otro alfabeto ni que rompa una tabla o un correo.
  if (!/^[a-z0-9 ._-]*$/i.test(sinTildes(nombre))) return { motivo: 'raro' };
  const clave = claveNombre(nombre);
  if (clave.length < MIN_APODO) return { motivo: 'corto' };
  if (RESERVADOS.includes(clave)) return { motivo: 'real' };
  for (const [otro, nombres] of reales) {
    if (otro !== id && nombres.some((n) => claveNombre(n) === clave)) return { motivo: 'real' };
  }
  for (const [otro, ficha] of Object.entries(apodos)) {
    if (otro !== id && ficha?.nombre && claveNombre(ficha.nombre) === clave) return { motivo: 'cogido' };
  }
  return { nombre };
}

/** El alumno que eligió ese nombre, tal como lo escribe al entrar en un móvil nuevo. */
export function idDeApodo(texto, apodos) {
  const clave = claveNombre(texto);
  if (clave.length < MIN_APODO) return undefined;
  return Object.keys(apodos).find((id) => apodos[id]?.nombre && claveNombre(apodos[id].nombre) === clave);
}

/** id → ficha. Si no existe aún, nadie ha elegido nombre. Si está roto se aparta (no se pisa) y se empieza de cero. */
export function leerApodos(raiz) {
  const ruta = archivoApodos(raiz);
  if (!existsSync(ruta)) return {};
  try {
    const d = JSON.parse(readFileSync(ruta, 'utf8'));
    if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('no es una lista de alumnos');
    const limpio = {};
    for (const [id, f] of Object.entries(d)) {
      if (!/^[a-z0-9-]{1,40}$/.test(id) || !f || typeof f !== 'object') continue;
      const fecha = typeof f.fecha === 'string' ? f.fecha.slice(0, 30) : '';
      if (f.vetado === true) limpio[id] = { vetado: true, fecha };
      else if (typeof f.nombre === 'string' && claveNombre(f.nombre).length >= MIN_APODO && f.nombre.length <= MAX_APODO) limpio[id] = { nombre: limpiaApodo(f.nombre), fecha };
    }
    return limpio;
  } catch {
    renameSync(ruta, `${ruta}.roto-${Date.now()}`);
    return {};
  }
}

export function guardarApodos(raiz, apodos) {
  const ruta = archivoApodos(raiz);
  writeFileSync(`${ruta}.tmp`, JSON.stringify(apodos, null, 1) + '\n');
  renameSync(`${ruta}.tmp`, ruta);
}
