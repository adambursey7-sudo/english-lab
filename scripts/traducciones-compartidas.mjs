// Lista las traducciones que se ven iguales en los juegos para dos palabras inglesas distintas («resolver» = solve y
// resolve). Es normal que las haya: los juegos las tratan (nunca salen juntas como opciones, Word rain acepta cualquiera y
// Guess the word da la definición como pista). Lo vigila src/vocabulario/traducciones.test.ts; esto es solo para mirarlas.
// Uso: node scripts/traducciones-compartidas.mjs [--lista]   (--lista: escribe todos los grupos, no solo el total)
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = await vite.ssrLoadModule('/src/vocabulario/motor.ts');
const { VOCABULARIO: V } = await vite.ssrLoadModule('/src/vocabulario/datos.ts');
await vite.close();

const n = M.normaliza;
const visto = (p) => M.primera(p).toLowerCase().replace(/\s+/g, ' ').trim();
const grupos = new Map();
for (const p of V.palabras) {
  const k = visto(p);
  if (!grupos.has(k)) grupos.set(k, new Map());
  // Una misma palabra en dos fichas (envy (n) / envy (v)) cuenta una vez: se escribe igual.
  grupos.get(k).set(n(p.dice), p);
}
const repetidas = [...grupos].filter(([, m]) => m.size > 1).sort(([a], [b]) => a.localeCompare(b, 'es'));
if (process.argv.includes('--lista')) {
  for (const [es, m] of repetidas) console.log(`${es}\t${[...m.values()].map((p) => `${p.id} [${p.listas.join(',')}] {${p.es}}`).join('  |  ')}`);
}
console.log(`${repetidas.length} traducciones repetidas (${repetidas.reduce((s, [, m]) => s + m.size, 0)} palabras).`);
