// Tanda de VERBOS IRREGULARES (canción) para el revisor a ciegas (loop «Revisión total», bloque 1). Solo escribe la tanda.
//   node scripts/tanda-verbos.mjs [salida.json]   (por defecto docs/loop-revision/tandas/verbos.json)
//
// Por cada verbo (línea A.verbo.<grupo>.<inf>):
//   #pasado, #participio   escribir: TODAS las formas que se aceptan (si la app no acepta una buena, se da por mala).
//   #elegir-pasado, #elegir-participio   todas las opciones que la prueba le puede sacar: ¿alguna falsa vale?
//   #grupo                 en qué grupo de sonido va, con el patrón de cada grupo como categoría.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const salida = process.argv[2] ?? 'docs/loop-revision/tandas/verbos.json';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const VB = await vite.ssrLoadModule('/src/nuevo/verbos.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const huella = (id) => { const l = cuaderno[id]; if (!l) throw new Error(`No está en el cuaderno: ${id}`); return l.huella; };
const h = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const tanda = [];
const pon = (id, sub, tipo, pregunta, clave) => tanda.push({ id: `${id}#${sub}`, huella: `${huella(id)}#${sub}:${h([pregunta, clave])}`, tipo, pregunta, clave });
const semillas = Array.from({ length: 20 }, (_, s) => { let x = s + 3; return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); });
const NOMBRE = { pasado: 'past simple', participio: 'past participle' };
const categorias = VB.GRUPOS.map((g) => `${g.titulo}: ${g.patron}`);

for (const g of VB.GRUPOS) for (const vb of g.verbos) {
  const id = `A.verbo.${g.id}.${vb.inf}`;
  for (const f of ['pasado', 'participio']) {
    const texto = `Write the ${NOMBRE[f]} of the verb “${vb.inf}” (${vb.es}). ___`;
    pon(id, f, 'escribir', { texto, limite: 'one word; standard forms accepted in Cambridge exams (British or American)' }, { correctas: VB.formas(vb[f]) });
    const todas = [...new Set(semillas.flatMap((az) => VB.opcionesDe(g, vb, f, az)))];
    pon(id, `elegir-${f}`, 'elegir', { texto: `The ${NOMBRE[f]} of “${vb.inf}” is ___.`, opciones: todas }, { buena: VB.formas(vb[f])[0] });
  }
  pon(id, 'grupo', 'clasificar', { palabra: `${vb.inf}, ${vb.pasado}, ${vb.participio}`, categorias }, { categoria: `${g.titulo}: ${g.patron}` });
}

mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(salida, JSON.stringify(tanda, null, 1) + '\n');
const cuenta = {};
for (const q of tanda) cuenta[q.tipo] = (cuenta[q.tipo] ?? 0) + 1;
console.log(`${tanda.length} preguntas en ${salida}:`, cuenta);
