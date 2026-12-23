// Tanda de GRAMÁTICA para el revisor a ciegas (loop «Revisión total», bloque 5). No gasta cuota: solo escribe la tanda.
//   node scripts/tanda-gramatica.mjs [salida.json] [temas separados por coma]
// Cada pregunta de elegir y de reescribir y cada hueco de «Fill the paragraph» de los temas (todos menos «conectores»,
// que ya pasó en la vuelta 1). La regla de cada tema no va al revisor: se compara a mano con dos gramáticas.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const salida = process.argv[2] ?? 'docs/loop-revision/tandas/gramatica.json';
const solo = process.argv[3]?.split(',');
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { TEMAS } = await vite.ssrLoadModule('/src/gramatica/temas.ts');
const G = await vite.ssrLoadModule('/src/gramatica/motor.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const huella = (id) => { const l = cuaderno[id]; if (!l) throw new Error(`No está en el cuaderno: ${id}`); return l.huella; };
const tanda = [];
const h = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const pon = (id, sub, tipo, pregunta, clave) => tanda.push({ id: `${id}#${sub}`, huella: `${huella(id)}#${sub}:${h([pregunta, clave])}`, tipo, pregunta, clave });

for (const tema of TEMAS) {
  if (tema.id === 'conectores' || (solo && !solo.includes(tema.id))) continue;
  tema.preguntas.forEach((q, k) => {
    const id = `D.${tema.id}.${k}`;
    if (q.tipo === 'elegir') pon(id, 'elegir', 'elegir', { frase: q.frase, opciones: [...q.opciones] }, { buena: G.buena(q) });
    else pon(id, 'reescribir', 'clave', { primera: q.frase, palabra: q.clave, segunda: `${q.inicio} ___ ${q.fin}`.trim(), limite: 'as needed' }, { correctas: [...q.correctas] });
  });
  (tema.parrafos ?? []).forEach((pa, k) => G.pasosDeParrafo(pa).forEach((paso, n) =>
    pon(`D.${tema.id}.parrafo.${k}`, `hueco${n + 1}`, 'elegir', { frase: paso.frase, opciones: [...paso.opciones] }, { buena: paso.opciones[0] })));
}

mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(salida, JSON.stringify(tanda, null, 1) + '\n');
const cuenta = {};
for (const q of tanda) { const t = q.id.split('.')[1]; cuenta[t] = (cuenta[t] ?? 0) + 1; }
console.log(`${tanda.length} preguntas →`, cuenta);
