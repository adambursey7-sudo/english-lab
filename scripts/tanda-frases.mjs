// Tanda de JUEGOS CON FRASES para el revisor a ciegas (loop «Revisión total», bloque 1 y bloque 4). No gasta cuota.
//   node scripts/tanda-frases.mjs <lista,lista…> [salida.json]
//
// Por cada palabra de esas listas, con las opciones que monta la app de verdad (varias semillas juntas):
//   #frase     Complete the sentence: su frase con hueco y todas las falsas que han salido en 6 partidas.
//   #prep      Which preposition?: la frase sin la preposición y TODAS las falsas posibles (son pocas).
//   #familia   Word families: la frase y todas las formas de su familia que salen como falsas.
//   #phrasal   Build the phrasal verb: la traducción y todas las combinaciones de verbo + partícula del tablero.
//   #def       Match up, True or false, Guess the word, Word rain: definición y frase → qué palabra es.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const listas = (process.argv[2] ?? '').split(',').filter(Boolean);
if (!listas.length) { console.error('Uso: node scripts/tanda-frases.mjs <lista,lista…> [salida.json]'); process.exit(1); }
const salida = process.argv[3] ?? `docs/loop-revision/tandas/frases-${listas.join('+')}.json`;
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = await vite.ssrLoadModule('/src/vocabulario/motor.ts');
const F = await vite.ssrLoadModule('/src/vocabulario/formas.ts');
const { VOCABULARIO: V, vecinas } = await vite.ssrLoadModule('/src/vocabulario/datos.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const h = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const tanda = [];
const pon = (id, sub, tipo, pregunta, clave) => {
  const l = cuaderno[id];
  if (!l) throw new Error(`No está en el cuaderno: ${id}`);
  // La lista de candidatas (todas las palabras) va una vez en un archivo aparte; la huella se calcula con ella dentro.
  const guardada = clave.candidatas ? { ...clave, candidatas: RUTA_CANDIDATAS } : clave;
  tanda.push({ id: `${id}#${sub}`, huella: `${l.huella}#${sub}:${h([pregunta, clave])}`, tipo, pregunta, clave: guardada });
};
const semillas = (n) => Array.from({ length: n }, (_, s) => { let x = (s + 1) * 7919; return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); });
const union = (fn, n) => [...new Set(semillas(n).flatMap(fn))];

const fichas = V.palabras.filter((p) => p.listas.some((l) => listas.includes(l)));
const candidatas = V.palabras.map((q) => q.dice);
const RUTA_CANDIDATAS = 'docs/loop-revision/tandas/candidatas.json';
mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(RUTA_CANDIDATAS, JSON.stringify(candidatas) + '\n');
const companeros = (p) => [...new Set(V.confusos.filter((g) => g.includes(p.id)).flat())].filter((x) => x !== p.id).map((x) => V.palabras.find((q) => q.id === x)?.dice ?? x);
const hayFamilia = new Set(V.familias.flat());
let saltadas = 0;

for (const p of fichas) {
  const id = `C.palabra.${p.id}`;
  if (!p.frase || !/\[/.test(p.frase)) { saltadas++; continue; }
  if (p.formas) {
    pon(id, 'frase', 'elegir', { frase: M.fraseConHueco(p), opciones: [M.tapada(p), ...union((a) => M.opcionesFormas(p, a), 6).filter((o) => o !== M.tapada(p))] }, { buena: M.tapada(p) });
  } else {
    const buena = F.respuesta(p);
    pon(id, 'frase', 'elegir', { frase: M.fraseConHueco(p), opciones: [buena, ...union((a) => F.opcionesFrase(p, a, vecinas(p)), 6).filter((o) => o !== buena)] }, { buena });
  }
  if (p.tipo === 'prep') {
    const { buena } = M.opcionesPreposicion(p);
    const malas = union((a) => M.opcionesPreposicion(p, a).opciones, 30).filter((o) => !M.preposicionesDe(p).includes(o));
    pon(id, 'prep', 'elegir', { frase: M.fraseSinPreposicion(p), opciones: [buena, ...malas] }, { buena });
  }
  if (hayFamilia.has(p)) {
    const ops = union((a) => M.opcionesFamilia(p, a), 20);
    if (ops.length) pon(id, 'familia', 'elegir', { frase: M.fraseConHueco(p), opciones: [p.dice, ...ops.filter((o) => o !== p.dice)] }, { buena: p.dice });
  }
  if (p.tipo === 'pv') {
    semillas(1).forEach((a, k) => {
      const { verbos, particulas } = M.opcionesPhrasal(p, a);
      const buena = `${M.piezasPhrasal(p).verbo} ${M.piezasPhrasal(p).particula}`;
      const combos = verbos.flatMap((v) => particulas.map((x) => `${v} ${x}`));
      pon(id, `phrasal${k + 1}`, 'elegir', { frase: `Which phrasal verb means «${p.es}» (Spanish)? ___`, opciones: [buena, ...combos.filter((c) => c !== buena)] }, { buena });
    });
  }
  pon(id, 'def', 'palabra', { definicion: p.def, frase: M.fraseConHueco(p), tipo: { v: 'verb', n: 'noun', adj: 'adjective', adv: 'adverb', exp: 'expression', pv: 'phrasal verb', prep: 'word + preposition' }[p.tipo] }, { palabra: p.dice, vale: [...p.vale, ...companeros(p)], candidatas });
}

mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(salida, JSON.stringify(tanda, null, 1) + '\n');
const cuenta = {};
for (const q of tanda) { const k = q.id.split('#')[1].replace(/\d+$/, ''); cuenta[k] = (cuenta[k] ?? 0) + 1; }
console.log(`${fichas.length} palabras (${saltadas} sin frase con hueco), ${tanda.length} preguntas →`, JSON.stringify(cuenta), '→', salida);
