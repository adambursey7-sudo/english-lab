// Tanda de EXAM STYLE para el revisor a ciegas (loop «Revisión total», bloque 1). No gasta cuota: solo escribe la tanda.
//   node scripts/tanda-estilo.mjs [salida.json]   (por defecto docs/loop-revision/tandas/estilo.json)
//
// Cada hueco de cada texto, tal como lo ve el alumno (los anteriores ya resueltos y los siguientes como «(3)»):
//   cloze y conversación  → elegir: ¿la buena es la buena y ninguna otra cabe?
//   open cloze            → escribir: TODAS las palabras que caben (si falta alguna, a un alumno se le da por mala).
// Palabra clave → clave: todas las respuestas posibles dentro del límite.
// Textos de la PAU → vf (verdadero o falso), elegir (qué frase lo demuestra) y escribir (la palabra que se busca).
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const salida = process.argv[2] ?? 'docs/loop-revision/tandas/estilo.json';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const E = await vite.ssrLoadModule('/src/estilo/textos.ts');
const M = await vite.ssrLoadModule('/src/estilo/motor.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const huella = (id) => { const l = cuaderno[id]; if (!l) throw new Error(`No está en el cuaderno: ${id}`); return l.huella; };
const h = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const tanda = [];
const pon = (id, sub, tipo, pregunta, clave) => tanda.push({ id: `${id}#${sub}`, huella: `${huella(id)}#${sub}:${h([pregunta, clave])}`, tipo, pregunta, clave });
const fijo = () => 0.5; // el orden de las opciones no importa al revisor

for (const ex of ['b1', 'b2', 'c1']) {
  E.CLOZE[ex].forEach((t, k) => M.pasosDeTexto(t, 'elegir', fijo).forEach((p, n) =>
    pon(`A.estilo.cloze.${ex}.${k}`, `hueco${n + 1}`, 'elegir', { texto: p.frase, opciones: p.opciones }, { buena: p.correctas[0], regla: p.regla })));
  E.ABIERTO[ex].forEach((t, k) => M.pasosDeTexto(t, 'escribir').forEach((p, n) =>
    pon(`A.estilo.abierto.${ex}.${k}`, `hueco${n + 1}`, 'escribir', { texto: p.frase, limite: 'exactly ONE word (open cloze)' }, { correctas: p.correctas, regla: p.regla })));
}
for (const ex of ['b2', 'c1']) {
  M.pasosDeClave(ex).forEach((p, k) => {
    const [min, max] = p.limite;
    pon(`A.estilo.clave.${ex}.${k}`, 'clave', 'clave', { primera: p.arriba, palabra: p.clave, segunda: p.frase, limite: `between ${min} and ${max} words, including the key word` }, { correctas: p.correctas, regla: p.regla });
  });
}
E.PAU.forEach((t, k) => {
  const texto = t.frases.join(' ');
  t.verdades.forEach(([af, v, pruebas], n) => {
    pon(`A.estilo.pau.${k}`, `vf${n + 1}`, 'vf', { texto, afirmacion: af }, { verdad: v });
    pon(`A.estilo.pau.${k}`, `prueba${n + 1}`, 'elegir', { texto: `Statement: “${af}”\nWhich sentence of the text proves whether it is true or false? ___`, opciones: [...t.frases] }, { buena: t.frases[pruebas[0]], todas: pruebas.map((i) => t.frases[i]) });
  });
  t.palabras.forEach(([def, palabra], n) =>
    pon(`A.estilo.pau.${k}`, `palabra${n + 1}`, 'escribir', { texto: `${texto}\n\nFind a word or expression in the text that means “${def}”: ___`, limite: 'copy it exactly as it appears in the text' }, { correctas: palabra.split('~').map((s) => s.trim()) }));
});
E.CONVERSACIONES.forEach((t, k) => M.pasosDeTexto(t, 'elegir', fijo).forEach((p, n) =>
  pon(`A.estilo.conversacion.${k}`, `hueco${n + 1}`, 'elegir', { texto: p.frase, opciones: p.opciones }, { buena: p.correctas[0], regla: p.regla })));

mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(salida, JSON.stringify(tanda, null, 1) + '\n');
const cuenta = {};
for (const q of tanda) cuenta[q.tipo] = (cuenta[q.tipo] ?? 0) + 1;
console.log(`${tanda.length} preguntas en ${salida}:`, cuenta);
