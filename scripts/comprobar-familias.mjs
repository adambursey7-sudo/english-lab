// Comprueba que ninguna forma falsa de src/formacion/familias.ts exista en inglés.
// Uso: node scripts/comprobar-familias.mjs lista-de-palabras.txt (una por línea; por ejemplo, words_alpha.txt de dwyl/english-words)
import { readFileSync } from 'node:fs';
const hay = new Set(readFileSync(process.argv[2], 'utf8').split(/\r?\n/).map((s) => s.trim().toLowerCase()));
const tabla = /const TABLA = `\n([\s\S]*?)`;/.exec(readFileSync('src/formacion/familias.ts', 'utf8').replace(/\r/g, ''))[1].trim().split('\n');
const malas = tabla.flatMap((l) => { const c = l.split('|').map((s) => s.trim()); return c[7].split(',').map((s) => s.trim()).filter((s) => hay.has(s)).map((s) => `${c[0]}: ${s}`); });
console.log(`${tabla.length} familias. ${malas.length ? `Existen de verdad:\n${malas.join('\n')}` : 'Ninguna falsa existe.'}`);
process.exit(malas.length ? 1 : 0);
