// Comando único de antes de publicar (loop «Revisión total», bloque 8, 23/12/2026). Si algo falla, NO se publica.
//
//   node scripts/antes-de-publicar.mjs            → todo (tipos, pruebas, revisores, cuaderno, datos de alumnos)
//   node scripts/antes-de-publicar.mjs --rapido   → sin las pruebas ni la compilación (para mirar el cuaderno)
//
// Pasa, por orden:
//   1. tsc --noEmit y vitest run.
//   2. Revisores automáticos: auditar-banco (0 errores) y auditar-juegos.
//   3. Cuaderno: lo pone al día (node scripts/cuaderno.mjs) y exige que no quede nada «sin revisar» ni «por mirar».
//      Una pregunta nueva o cambiada vuelve sola a «sin revisar»: hay que resolverla a ciegas antes de publicar.
//   4. Datos de alumnos: en lo que se va a subir (diferencia con origin/master) no puede haber correos ni el nombre de ningún
//      alumno de pines.json (la carpeta de datos se toma de ENTREGAS_DIR o C:\dev\english-lab-entregas; solo se lee).
//   5. Avisos de la bandera sin atender: se enseñan (no frenan; se atienden en la página del profe).
// El hook .githooks/pre-push lo ejecuta solo al subir a master.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const rapido = process.argv.includes('--rapido');
const DATOS = process.env.ENTREGAS_DIR || 'C:/dev/english-lab-entregas';
const fallos = [];
const paso = (t) => console.log(`\n=== ${t}`);
const ejecuta = (cmd) => spawnSync(cmd, { shell: true, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

if (!rapido) {
  paso('Tipos (tsc)');
  let r = ejecuta('npx tsc --noEmit -p .');
  if (r.status !== 0) { console.log(r.stdout.slice(-3000)); fallos.push('tsc tiene errores'); } else console.log('OK');

  paso('Pruebas (vitest)');
  r = ejecuta('npx vitest run');
  const linea = (r.stdout.match(/Tests\s+.*$/m) || [''])[0].trim();
  console.log(linea || r.stdout.slice(-2000));
  if (r.status !== 0) {
    // Qué prueba ha fallado (para saber si es de verdad o una que se pasa de tiempo con el portátil cargado).
    console.log((r.stdout + r.stderr).split('\n').filter((l) => /FAIL|×|timed out|AssertionError/.test(l)).slice(0, 12).join('\n'));
    fallos.push(`pruebas fallidas (${linea})`);
  }
}

paso('Revisor del banco de exámenes');
let r = ejecuta('node scripts/auditar-banco.mjs');
const errores = Number((r.stdout.match(/Errores: (\d+)/) || [])[1] ?? NaN);
console.log(`Errores: ${errores}`);
if (!(errores === 0)) fallos.push(`auditar-banco: ${Number.isNaN(errores) ? 'no terminó' : errores + ' errores'}`);

paso('Revisor de los juegos');
r = ejecuta('node scripts/auditar-juegos.mjs');
console.log(r.stdout.trim().split('\n').slice(-5).join('\n'));
if (r.status !== 0) fallos.push('auditar-juegos encontró fallos');

paso('Cuaderno: lo nuevo, ¿resuelto a ciegas?');
r = ejecuta('node scripts/cuaderno.mjs');
if (r.status !== 0) { console.log(r.stderr.slice(-2000)); fallos.push('cuaderno.mjs no terminó'); }
else {
  const { lineas } = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8'));
  const REVISADO = new Set(['coincide', 'arreglado', 'bien-tras-mirar']);
  const pend = Object.entries(lineas).filter(([, l]) => !REVISADO.has(l.estado));
  if (pend.length) {
    const porParte = {};
    for (const [id, l] of pend) (porParte[`${l.parte ?? id[0]} · ${l.estado}`] ??= []).push(id);
    for (const [k, ids] of Object.entries(porParte)) console.log(`${k}: ${ids.length} (${ids.slice(0, 8).join(', ')}${ids.length > 8 ? '…' : ''})`);
    fallos.push(`${pend.length} líneas del cuaderno sin revisar o por mirar`);
  } else console.log(`OK: ${Object.keys(lineas).length} líneas revisadas`);
}

paso('Datos de alumnos en lo que se sube');
// Lo que se sube: de la base común con origin/master al commit que se publica (el hook pasa SUBIR_SHA).
const SUBE = process.env.SUBIR_SHA || 'HEAD';
const mb = ejecuta(`git merge-base ${SUBE} origin/master`);
const base = mb.status === 0 ? mb.stdout.trim() : '';
if (!base) fallos.push('no encuentro origin/master (haz git fetch): no puedo mirar lo que se sube');
// perfiles.ts guarda los nombres de pila por decisión de Adam: ahí no se buscan.
const diff = base ? ejecuta(`git diff ${base} ${SUBE} --unified=0 -- . ":(exclude)docs/loop-revision/cuaderno.json" ":(exclude)src/motor/perfiles.ts"`).stdout : '';
const nuevas = diff.split('\n').filter((l) => l.startsWith('+') && !l.startsWith('+++'));
const sinTildes = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const archivoPines = join(DATOS, 'pines.json');
const nombres = new Set(existsSync(archivoPines) ? Object.keys(JSON.parse(readFileSync(archivoPines, 'utf8'))) : []);
if (!existsSync(archivoPines)) console.log(`(No encuentro ${archivoPines}: solo miro correos y los nombres de los perfiles.)`);
// Los nombres que se ven (nombre y otrosNombres de cada perfil), además de las claves de pines.json.
const perfiles = readFileSync('src/motor/perfiles.ts', 'utf8');
for (const m of perfiles.matchAll(/\b(?:nombre|otrosNombres)\s*:\s*(\[[^\]]*\]|'[^']*')/g)) for (const s of m[1].matchAll(/'([^']+)'/g)) nombres.add(s[1]);
const buscar = [...new Set([...nombres].map(sinTildes))].filter((n) => n.length >= 3 && n !== 'adam');
const escapa = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PERMITIDOS = /noreply@anthropic\.com|[\w.+-]+@(?:example|ejemplo)\.[\w.]+/gi;
const huellas = [];
const reNombres = buscar.map((n) => new RegExp(`(?<!\\p{L})${escapa(n)}(?!\\p{L})`, 'giu'));
for (const l of nuevas) {
  // Lo que se enseña va siempre con correos y nombres tapados.
  let tapada = sinTildes(l).replace(/[\w.+-]+@[\w-]+\.[\w.]+/g, '***@***');
  const conCorreo = /[\w.+-]+@[\w-]+\.[\w.]+/.test(l.replace(PERMITIDOS, ''));
  const conNombre = reNombres.some((re) => new RegExp(re.source, 'iu').test(sinTildes(l)));
  for (const re of reNombres) tapada = tapada.replace(re, '***');
  if (conCorreo || conNombre) huellas.push(`${conCorreo ? 'correo' : ''}${conCorreo && conNombre ? ' y ' : ''}${conNombre ? 'nombre de alumno' : ''} en: ${tapada.slice(0, 100)}`);
}
if (huellas.length) { huellas.slice(0, 15).forEach((h) => console.log(h)); fallos.push(`${huellas.length} líneas con correos o nombres de alumnos`); }
else console.log(`OK (${nuevas.length} líneas nuevas, ${buscar.length} nombres mirados)`);

paso('Avisos de la bandera sin atender');
const carpetaAvisos = join(DATOS, 'avisos');
const avisos = existsSync(carpetaAvisos) ? readdirSync(carpetaAvisos).filter((f) => f.endsWith('.json')) : [];
for (const f of avisos) {
  try { const a = JSON.parse(readFileSync(join(carpetaAvisos, f), 'utf8')); console.log(`- ${String(a.fecha).slice(0, 10)} · ${a.ejercicio} · ${a.motivo} · ${a.comentario ?? ''}`.slice(0, 220)); } catch { console.log(`- ${f} (no se lee)`); }
}
console.log(avisos.length ? `${avisos.length} sin atender: mirarlos y marcarlos resueltos en la página del profe.` : 'Ninguno.');

console.log('\n' + (fallos.length ? `NO PUBLICAR:\n- ${fallos.join('\n- ')}` : 'TODO LIMPIO: se puede publicar.'));
process.exit(fallos.length ? 1 : 0);
