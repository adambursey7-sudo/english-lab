// Tanda de WORD FORMATION para el revisor a ciegas (loop «Revisión total», bloque 1). No gasta cuota: solo escribe la tanda.
//   node scripts/tanda-formacion.mjs [salida.json]   (por defecto docs/loop-revision/tandas/formacion.json)
//
//   A.familia.<raíz>#familia     cada forma existe y es de la clase que se dice; las «falsas» de verdad no existen.
//   A.formacion.frase.k#escribir la frase con la palabra en mayúsculas: TODAS las formas que caben (como en el examen).
//   A.formacion.frase.k#opciones la misma frase con todas las opciones que «Step by step» le puede sacar: ¿cabe otra?
//   A.formacion.texto.k#huecoN   cada hueco del texto de ocho, tal como lo ve el alumno.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const salida = process.argv[2] ?? 'docs/loop-revision/tandas/formacion.json';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const FA = await vite.ssrLoadModule('/src/formacion/familias.ts');
const FM = await vite.ssrLoadModule('/src/formacion/motor.ts');
const FF = await vite.ssrLoadModule('/src/formacion/frases.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const huella = (id) => { const l = cuaderno[id]; if (!l) throw new Error(`No está en el cuaderno: ${id}`); return l.huella; };
const h = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const tanda = [];
const pon = (id, sub, tipo, pregunta, clave) => tanda.push({ id: `${id}#${sub}`, huella: `${huella(id)}#${sub}:${h([pregunta, clave])}`, tipo, pregunta, clave });
const CLASE = { v: 'verb', n: 'noun', per: 'noun for a person', adj: 'adjective', neg: 'negative adjective', adv: 'adverb' };
const LIMITE = 'ONE word formed from the word in CAPITALS (any prefix, suffix or plural), as in a Cambridge word formation task';

for (const f of FA.FAMILIAS)
  pon(`A.familia.${f.raiz}`, 'familia', 'familia', { raiz: f.raiz, formas: f.formas.map((x) => `${x.dice} (${CLASE[x.clase]})`), falsas: f.falsas }, { formas: f.formas, falsas: f.falsas });

const semillas = Array.from({ length: 12 }, (_, s) => { let x = s + 7; return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); });
FM.ITEMS.forEach((x, k) => {
  const id = `A.formacion.frase.${k}`;
  pon(id, 'escribir', 'escribir', { texto: x.frase, palabra: x.base, limite: LIMITE }, { correctas: x.correctas });
  const todas = [...new Set(semillas.flatMap((az) => FM.opciones(x, az).map((o) => o.toLowerCase())))];
  pon(id, 'opciones', 'elegir', { texto: x.frase, palabra: x.base, opciones: todas }, { buena: x.correctas[0].toLowerCase() });
});

FF.TEXTOS.forEach((t, k) => FM.itemsDeTexto(t).forEach((x, n) =>
  pon(`A.formacion.texto.${k}`, `hueco${n + 1}`, 'escribir', { texto: x.frase, palabra: x.base, limite: LIMITE }, { correctas: x.correctas })));

mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(salida, JSON.stringify(tanda, null, 1) + '\n');
const cuenta = {};
for (const q of tanda) cuenta[q.tipo] = (cuenta[q.tipo] ?? 0) + 1;
console.log(`${tanda.length} preguntas en ${salida}:`, cuenta);
