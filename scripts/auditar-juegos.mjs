// Revisa los juegos de vocabulario con las funciones de verdad de la app, sin navegador: monta las opciones de todas las
// palabras en todos los juegos y busca preguntas mal hechas.
// Uso: node scripts/auditar-juegos.mjs [--todo] [--probar]
//   --todo: todos los ejemplos (si no, 12 por fallo). --probar: planta fallos a propósito y comprueba que los encuentra.
// Acaba en 1 si hay fallos.
import { createServer } from 'vite';

const todo = process.argv.includes('--todo');
const probar = process.argv.includes('--probar');
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const M = await vite.ssrLoadModule('/src/vocabulario/motor.ts');
const F = await vite.ssrLoadModule('/src/vocabulario/formas.ts');
const { VOCABULARIO: V } = await vite.ssrLoadModule('/src/vocabulario/datos.ts');
const n = M.normaliza;
let semilla = 7;
const azar = () => { semilla = (semilla * 1664525 + 1013904223) % 4294967296; return semilla / 4294967296; };
const fallos = new Map();
const apunta = (clase, texto) => { if (!fallos.has(clase)) fallos.set(clase, []); fallos.get(clase).push(texto); };

// De cada texto que puede salir en un botón, a qué palabras corresponde.
const porTexto = new Map();
for (const q of V.palabras) for (const t of new Set([n(q.dice), ...(q.tipo === 'prep' ? [] : [n(F.respuesta(q))])])) porTexto.set(t, [...(porTexto.get(t) ?? []), q]);

/** Lo que tiene que cumplir cualquier pregunta de elegir. */
function mirar(juego, p, opciones, buena, frase) {
  const donde = `${p.id} [${p.listas[0]}] ${opciones.join(' / ')}`;
  if (new Set(opciones.map(n)).size !== opciones.length) apunta(`${juego}: opciones repetidas`, donde);
  if (opciones.length !== 4) apunta(`${juego}: ${opciones.length} opciones`, donde);
  if (opciones.filter((o) => o === buena).length !== 1) apunta(`${juego}: la buena no sale una vez`, donde);
  const vale = (q) => q !== p && q.tipo === p.tipo && M.seConfunden(p, q);
  for (const o of opciones) if (o !== buena && !(p.formas && n(o) === n(p.dice)) && (porTexto.get(n(o)) ?? []).some((q) => vale(q) && n(q.dice) !== n(p.dice))) apunta(`${juego}: otra opción también vale`, `${donde} -> ${o}`);
  if (frase) {
    if (!frase.includes(M.HUECO)) apunta(`${juego}: frase sin hueco`, donde);
    if (/(?<!\/)\ban? _____/i.test(frase)) apunta(`${juego}: a/an delata la respuesta`, `${donde}: ${frase}`);
    if (p.frase.split('[').length === 2 && n(p.frase.replace(/\[[^\]]+\]/, buena)) !== n(M.fraseEntera(p))) apunta(`${juego}: la buena no completa la frase`, `${donde}: ${p.frase}`);
  }
}

const general = V.general.filter((p) => !p.formas);
for (const p of general) mirar('Complete the sentence', p, F.opcionesFrase(p, azar), F.respuesta(p), M.fraseConHueco(p));
for (const p of V.palabras.filter((x) => x.formas)) mirar('Complete the sentence (irregulares)', p, M.opcionesFormas(p, azar), M.tapada(p), M.fraseConHueco(p));
for (const p of V.palabras.filter((x) => M.sirve('preposicion', x))) mirar('Which preposition?', p, M.opcionesPreposicion(p, azar).opciones, M.preposicionesDe(p)[0]);
for (const p of V.familias.flat()) if (!M.sirve('familias', p)) apunta('Word families: sin cuatro opciones', p.id);
for (const p of V.palabras.filter((x) => M.sirve('familias', x))) {
  const o = M.opcionesFamilia(p, azar);
  mirar('Word families', p, o, p.dice);
}
// Un phrasal verb sin nada apuntado en `x:` casi siempre tiene un sinónimo que no se ha mirado.
for (const p of V.palabras.filter((x) => x.tipo === 'pv')) if (/[,;]/.test(p.es) && p.noOfrecer.length === 0 && !V.confusos.some((g) => g.includes(p.id))) apunta('phrasal sin sinónimos apuntados (aviso)', `${p.id}: ${p.es}`);

if (probar) {
  const antes = new Set(fallos.keys());
  const p = V.palabras.find((x) => x.id === 'approach');
  mirar('PRUEBA', p, ['approached', 'approached', 'ate', 'ran'], 'approached', 'A dog _____ us.');
  mirar('PRUEBA', p, ['approach', 'eat', 'run'], 'approach', M.fraseConHueco(p));
  mirar('PRUEBA', p, ['approached', 'a', 'b', 'c'], 'approached', 'It was a _____ us.');
  const s = V.palabras.find((x) => x.id === 'nonetheless');
  mirar('PRUEBA', s, ['nonetheless', 'nevertheless', 'b', 'c'], 'nonetheless');
  const nuevos = [...fallos.keys()].filter((k) => !antes.has(k));
  const espera = ['opciones repetidas', '3 opciones', 'la buena no completa la frase', 'a/an delata la respuesta', 'otra opción también vale'];
  for (const e of espera) console.log(nuevos.some((k) => k.endsWith(e)) ? 'lo caza:' : 'NO LO CAZA:', e);
  await vite.close();
  process.exit(espera.every((e) => nuevos.some((k) => k.endsWith(e))) ? 0 : 1);
}
console.log('palabras revisadas:', V.palabras.length);
for (const [clase, l] of fallos) {
  console.log(`\n== ${clase}: ${l.length}`);
  for (const t of todo ? l : l.filter((_, i) => i % Math.ceil(l.length / 12) === 0)) console.log('  ' + t);
}
await vite.close();
process.exit([...fallos.keys()].some((k) => !k.includes('aviso')) ? 1 : 0);
