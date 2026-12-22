// Saca todas las fichas en tandas para que un revisor lea las traducciones: inglés | tipo | traducción | definición | frase.
// Uso: node scripts/exportar-traducciones.mjs <carpeta> [tandas=6]
import { createServer } from 'vite';
import { writeFileSync, mkdirSync } from 'node:fs';

const salida = process.argv[2];
if (!salida) { console.error('Falta la carpeta de salida.'); process.exit(2); }
const TANDAS = Number(process.argv[3] ?? 6);
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { VOCABULARIO: V } = await vite.ssrLoadModule('/src/vocabulario/datos.ts');
await vite.close();
mkdirSync(salida, { recursive: true });
const lineas = V.palabras.map((p) => `${p.id} | ${p.tipo} | ${p.es} | ${p.def} | ${p.frase.replace(/\[([^\]]+)\]/g, '$1')}`);
const por = Math.ceil(lineas.length / TANDAS);
for (let i = 0; i < TANDAS; i++) writeFileSync(`${salida}/tanda-${i + 1}.txt`, lineas.slice(i * por, (i + 1) * por).join('\n') + '\n');
console.log(`${lineas.length} fichas, ${por} por tanda`);
