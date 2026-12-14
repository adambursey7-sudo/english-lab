// PIN de 4 cifras de cada alumno. Ni la app ni el repositorio (que es público) llevan nada del PIN: lo comprueba el
// servidor de Adam contra `pines.json`, en su carpeta de datos (servidor/pines.mjs).
//   node scripts/pin.mjs                  → PIN nuevo al azar para todos
//   node scripts/pin.mjs eduardo          → PIN nuevo al azar para uno
//   node scripts/pin.mjs eduardo 1234     → ese PIN para ese alumno
// Los números quedan en «PIN English Lab.txt» del Escritorio. No hay que publicar nada ni reiniciar el servidor:
// el cambio vale en el momento, y el móvil que tuviera el PIN anterior lo vuelve a pedir. (Un alumno NUEVO sí pide
// publicar la app y reiniciar el servidor, que lee la lista de alumnos al arrancar.)
// Nunca se vuelve a dar un PIN anterior al 14/12/2026: sus huellas estuvieron en el repositorio público.
import { randomInt } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { archivoPines, fichaPin, guardarPines, leerPines } from '../servidor/pines.mjs';

const RAIZ = resolve(process.env.ENTREGAS_DIR ?? 'C:\\dev\\english-lab-entregas');
const [quien, pinDado] = process.argv.slice(2);
if (pinDado !== undefined && !/^\d{4}$/.test(pinDado)) {
  console.error('El PIN tiene que ser de 4 números.');
  process.exit(1);
}

const fuente = readFileSync(process.env.PERFILES_TS ?? new URL('../src/motor/perfiles.ts', import.meta.url), 'utf8');
const ids = [...fuente.matchAll(/\{ id: '([a-z0-9-]+)', nombre: '([^']+)'/g)].map((m) => ({ id: m[1], nombre: m[2] }));
const elegidos = quien ? ids.filter((p) => p.id === quien) : ids;
if (elegidos.length === 0) {
  console.error(`No hay ningún alumno «${quien}». Están: ${ids.map((p) => p.id).join(', ')}`);
  process.exit(1);
}

const escritorio = process.env.PIN_TXT_DIR ?? [join(homedir(), 'OneDrive', 'Escritorio'), join(homedir(), 'Desktop')].find(existsSync) ?? homedir();
const txt = join(escritorio, 'PIN English Lab.txt');
// Se conservan los PIN de los demás que ya estaban en el .txt.
const apuntados = new Map(existsSync(txt) ? [...readFileSync(txt, 'utf8').matchAll(/^(.+?): (\d{4})\r?$/gm)].map((m) => [m[1], m[2]]) : []);

/** Al azar, pero no uno de los que se prueban primero (0000, 1234, 4321…), ni el que ya tenía, ni el de otro alumno. */
function pinAlAzar(anterior, usados) {
  for (;;) {
    const pin = String(randomInt(0, 10000)).padStart(4, '0');
    const seguidas = '01234567890 09876543210'.includes(pin);
    if (new Set(pin).size >= 3 && !seguidas && pin !== anterior && !usados.has(pin)) return pin;
  }
}

mkdirSync(RAIZ, { recursive: true });
let pines;
try {
  pines = leerPines(RAIZ);
} catch (e) {
  console.error(`No se puede leer ${archivoPines(RAIZ)} (${e.message}). No se ha cambiado nada: arréglalo o bórralo y vuelve a dar PIN a todos.`);
  process.exit(1);
}
if (pinDado !== undefined && elegidos.some((p) => apuntados.get(p.nombre) === pinDado)) {
  console.error('Ese es el PIN que ya tiene. Si hay que cambiárselo, que sea por otro.');
  process.exit(1);
}
for (const p of elegidos) {
  const usados = new Set([...apuntados].filter(([nombre]) => nombre !== p.nombre).map(([, pin]) => pin));
  const pin = pinDado ?? pinAlAzar(apuntados.get(p.nombre), usados);
  pines[p.id] = fichaPin(p.id, pin);
  apuntados.set(p.nombre, pin);
  console.log(`${p.nombre}: ${pin}`);
}
guardarPines(RAIZ, pines);

const lineas = ids.filter((p) => apuntados.has(p.nombre)).map((p) => `${p.nombre}: ${apuntados.get(p.nombre)}`);
writeFileSync(txt, `PIN de English Lab (cada alumno entra en su perfil con el suyo)\r\n\r\n${lineas.join('\r\n')}\r\n`);
console.log(`Guardados en ${archivoPines(RAIZ)} y apuntados en ${txt}`);
