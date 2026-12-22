// Cambia traducciones en las listas sin tocar nada más de la ficha (ni el inglés, que la identifica, ni el resto).
// Uso: node scripts/aplicar-traducciones.mjs <archivo de cambios>   (líneas «inglés | traducción nueva | motivo»)
// Solo cambia la línea completa de la ficha (la que tiene tipo, traducción…); si hay dos o ninguna, avisa y no la toca.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';

const DIR = 'src/vocabulario/listas';
const cambios = readFileSync(process.argv[2], 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('//'))
  .map((l) => l.split('|').map((s) => s.trim()));
const archivos = readdirSync(DIR).filter((a) => a.endsWith('.txt')).sort();
const textos = Object.fromEntries(archivos.map((a) => [a, readFileSync(`${DIR}/${a}`, 'utf8').split('\n')]));
let hechos = 0;
for (const [id, nueva] of cambios) {
  const donde = [];
  for (const a of archivos) textos[a].forEach((l, i) => { const c = l.split('|'); if (c.length >= 5 && c[0].trim() === id) donde.push([a, i]); });
  if (donde.length !== 1) { console.log(`NO: «${id}» tiene ${donde.length} fichas completas`); continue; }
  const [a, i] = donde[0];
  const c = textos[a][i].split('|');
  c[2] = ` ${nueva} `;
  textos[a][i] = c.join('|');
  hechos++;
}
for (const a of archivos) writeFileSync(`${DIR}/${a}`, textos[a].join('\n'));
console.log(`${hechos} de ${cambios.length} cambiadas.`);
