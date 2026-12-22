// Enseña la pista de «Guess the word» de algunas palabras que comparten traducción. Uso: node scripts/ver-pistas.mjs [ids…]
import { createServer } from 'vite';

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = await vite.ssrLoadModule('/src/vocabulario/motor.ts');
const { VOCABULARIO: V } = await vite.ssrLoadModule('/src/vocabulario/datos.ts');
await vite.close();
const ids = process.argv.slice(2);
const elegidas = ids.length ? V.palabras.filter((p) => ids.includes(p.id)) : V.palabras.filter((p) => M.sirve('adivina', p) && M.pistaAdivina(p)).slice(0, 12);
for (const p of elegidas) console.log(`${M.primera(p)} → ${p.dice}: ${M.pistaAdivina(p) ?? '(sin pista)'}`);
