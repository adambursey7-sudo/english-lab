// Los PIN de los alumnos. Viven FUERA del repositorio (que es público), en `pines.json` de la carpeta de datos del
// servidor: de cada alumno, una sal al azar y la huella scrypt de `<id>:<PIN>`. El número solo lo tiene Adam.
// Se ponen y se cambian con `node scripts/pin.mjs`; el servidor relee el archivo cuando cambia.
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const archivoPines = (raiz) => join(raiz, 'pines.json');

const calcular = (id, pin, sal) => scryptSync(`${id}:${pin}`, Buffer.from(sal, 'hex'), 32);

/** Lo que se guarda de un PIN nuevo. */
export function fichaPin(id, pin) {
  const sal = randomBytes(16).toString('hex');
  return { sal, huella: calcular(id, pin, sal).toString('hex') };
}

/** ¿Es ese el PIN de la ficha? Una ficha que falta o está mal escrita no abre a nadie. */
export function pinVale(ficha, id, pin) {
  if (!ficha || typeof ficha !== 'object' || !/^[0-9a-f]{32}$/.test(String(ficha.sal)) || !/^[0-9a-f]{64}$/.test(String(ficha.huella))) return false;
  return timingSafeEqual(calcular(id, pin, ficha.sal), Buffer.from(ficha.huella, 'hex'));
}

/**
 * id → ficha. Si el archivo aún no existe no hay ninguna (se crea con `scripts/pin.mjs`). Si existe pero no se deja leer
 * o está roto, lanza el error: quien llama decide, y nunca se confunde «no se pudo leer» con «nadie tiene PIN».
 */
export function leerPines(raiz) {
  let texto;
  try {
    texto = readFileSync(archivoPines(raiz), 'utf8');
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }
  const d = JSON.parse(texto);
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('pines.json no es una lista de alumnos.');
  return d;
}

export function guardarPines(raiz, pines) {
  const f = archivoPines(raiz);
  writeFileSync(`${f}.tmp`, JSON.stringify(pines, null, 2) + '\n');
  renameSync(`${f}.tmp`, f);
}
