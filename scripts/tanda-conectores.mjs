// Tanda de CONECTORES para el revisor a ciegas (loop «Revisión total», bloque 1). No gasta cuota: solo escribe la tanda.
//   node scripts/tanda-conectores.mjs [salida.json]   (por defecto docs/loop-revision/tandas/conectores.json)
//
// Por cada conector:
//   #frase    su frase con hueco frente a TODAS las opciones falsas que el juego le puede sacar (no una muestra al azar):
//             si el revisor dice que alguna también vale, un alumno puede ver una buena dada por mala.
//   #def      su definición y su frase: qué palabra es (Match up, True or false, Guess the word, Word rain).
//   #funcion  en qué grupo de «Four groups» va (solo los que pueden salir en el tablero).
//   #detras   qué lleva detrás (la explicación de la respuesta y los tres del writing).
// Y del tema de gramática «Linking words»: cada pregunta de elegir y de reescribir y cada hueco de «Fill the paragraph».
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const salida = process.argv[2] ?? 'docs/loop-revision/tandas/conectores.json';
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = await vite.ssrLoadModule('/src/vocabulario/motor.ts');
const F = await vite.ssrLoadModule('/src/vocabulario/formas.ts');
const C = await vite.ssrLoadModule('/src/vocabulario/conectores.ts');
const { VOCABULARIO: V, vecinas } = await vite.ssrLoadModule('/src/vocabulario/datos.ts');
const { TEMAS } = await vite.ssrLoadModule('/src/gramatica/temas.ts');
const G = await vite.ssrLoadModule('/src/gramatica/motor.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const huella = (id) => { const l = cuaderno[id]; if (!l) throw new Error(`No está en el cuaderno: ${id}`); return l.huella; };
const tanda = [];
// La huella lleva la pregunta tal como sale: si cambian la frase o las opciones, el revisor la vuelve a ver.
const h = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 8);
const pon = (id, sub, tipo, pregunta, clave) => tanda.push({ id: `${id}#${sub}`, huella: `${huella(id)}#${sub}:${h([pregunta, clave])}`, tipo, pregunta, clave });

const fichas = V.palabras.filter((p) => p.listas.includes('conectores'));
const grupos = V.confusos;
const companeros = (p) => [...new Set(grupos.filter((g) => g.includes(p.id)).flat())].filter((x) => x !== p.id);

// Lo que se sacaría el bloque de «Four groups»: los de DOS_USOS no salen en el tablero (se mira en el código).
const enTablero = new Set();
for (let s = 1; s <= 400; s++) {
  let x = s * 9301;
  const azar = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const t = M.montarGrupos(V.listas.find((l) => l.id === 'conectores').palabras, azar);
  t?.grupos.forEach((g) => g.palabras.forEach((p) => enTablero.add(p.id)));
}

for (const p of fichas) {
  const id = `A.conector.${p.id}`;
  const c = C.conector(p.id);
  if (!c) { console.log(`¡${p.id} no está en la tabla de conectores!`); continue; }
  const buena = F.respuesta(p);
  // Todas las falsas posibles: las que el juego deja pasar (no se confunden), con lo mismo detrás primero, como hace distractores.
  const todas = F.vecinasDeFrase(p, vecinas(p));
  const libres = todas.filter((q) => q !== p && !M.seConfunden(p, q) && M.normaliza(q.dice) !== M.normaliza(buena));
  const mismas = libres.filter((q) => C.conector(q.id)?.detras === c.detras);
  const suelto = c.detras === 'coma' || c.detras === 'dentro';
  const posibles = (suelto || mismas.length < 6 ? libres : mismas).map((q) => q.dice);
  pon(id, 'frase', 'elegir', { frase: M.fraseConHueco(p), opciones: [buena, ...new Set(posibles)] }, { buena });
  pon(id, 'def', 'palabra', { definicion: p.def, frase: M.fraseConHueco(p), tipo: 'linking word or phrase' }, { palabra: p.dice, vale: [...p.vale, ...companeros(p)], candidatas: fichas.map((q) => q.dice) });
  if (enTablero.has(p.id)) pon(id, 'funcion', 'clasificar', { palabra: p.dice, categorias: Object.values(C.FUNCIONES) }, { categoria: C.FUNCIONES[c.hace] });
  pon(id, 'detras', 'clasificar', { palabra: `${p.dice} (as a linking word)`, categorias: Object.values(C.DETRAS) }, { categoria: C.DETRAS[c.detras] });
}

const tema = TEMAS.find((t) => t.id === 'conectores');
tema.preguntas.forEach((q, k) => {
  const id = `D.conectores.${k}`;
  if (q.tipo === 'elegir') pon(id, 'elegir', 'elegir', { frase: q.frase, opciones: [...q.opciones] }, { buena: G.buena(q) });
  else pon(id, 'reescribir', 'clave', { primera: q.frase, palabra: q.clave, segunda: `${q.inicio} ___ ${q.fin}`.trim(), limite: 'as needed' }, { correctas: [...q.correctas] });
});
(tema.parrafos ?? []).forEach((pa, k) => G.pasosDeParrafo(pa).forEach((paso, h) =>
  pon(`D.conectores.parrafo.${k}`, `hueco${h + 1}`, 'elegir', { frase: paso.frase, opciones: [...paso.opciones] }, { buena: paso.opciones[0] })));

mkdirSync('docs/loop-revision/tandas', { recursive: true });
writeFileSync(salida, JSON.stringify(tanda, null, 1) + '\n');
const cuenta = {};
for (const q of tanda) cuenta[q.id.split('#')[1].replace(/\d+$/, '')] = (cuenta[q.id.split('#')[1].replace(/\d+$/, '')] ?? 0) + 1;
console.log(`${fichas.length} conectores, ${tanda.length} preguntas →`, cuenta);
