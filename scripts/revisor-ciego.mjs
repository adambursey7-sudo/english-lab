// Revisor a ciegas (loop «Revisión total», 22/12/2026). Gasta cuota de Claude (modelo barato por defecto).
// Le da a otro modelo las preguntas SIN la solución, compara lo que contesta con la clave y deja marcas para el cuaderno.
// Lo que ya está resuelto con el mismo contenido no se vuelve a pagar (caché por huella en docs/loop-revision/ciego-cache.json).
//
//   node scripts/revisor-ciego.mjs <tanda.json> [--modelo haiku|sonnet] [--lote 15] [--marcas salida.json] [--sin-cache]
//
// tanda.json: [{ id, huella, tipo, pregunta: {...lo que ve el revisor}, clave: {...lo que no ve} }]
// Tipos y lo que lleva cada uno:
//   elegir      pregunta {frase con ___, opciones[]}                  clave {buena}
//   escribir    pregunta {frase con ___, pista?, limite?}             clave {correctas[]}
//   clave       pregunta {primera, palabra, segunda con ___, limite}  clave {correctas[]}
//   palabra     pregunta {definicion, frase con ___, tipo?}            clave {palabra, vale[]}
//   clasificar  pregunta {palabra, categorias[]}                    clave {categoria, tambien[]}
//   vf          pregunta {texto, afirmacion}                          clave {verdad: true|false}
// Salida: por cada id, {estado: coincide|por-mirar, nota, huella, por}. Con --marcas, en ese archivo (para cuaderno --marcar).
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const modelo = opt('--modelo', 'haiku');
const lote = Number(opt('--lote', 15));
const rutaMarcas = opt('--marcas');
const sinCache = args.includes('--sin-cache');
const tanda = JSON.parse(readFileSync(args[0], 'utf8'));
// Las candidatas pueden venir en un archivo aparte (tanda-frases): se cargan una vez.
const archivos = {};
for (const q of tanda) if (typeof q.clave?.candidatas === 'string') q.clave.candidatas = (archivos[q.clave.candidatas] ??= JSON.parse(readFileSync(q.clave.candidatas, 'utf8')));
const RUTA_CACHE = opt('--cache', 'docs/loop-revision/ciego-cache.json');
mkdirSync('docs/loop-revision', { recursive: true });
const cache = existsSync(RUTA_CACHE) ? JSON.parse(readFileSync(RUTA_CACHE, 'utf8')) : {};

// ---------- Los encargos, uno por tipo ----------
const COMUN =
  'You are an experienced examiner of English (Cambridge B1-C1 and the Spanish university entrance exam). ' +
  'You are checking exercises written for Spanish students BEFORE they are published. You do NOT see the answer key. ' +
  'Be strict: think like a careful native speaker and a good grammar reference (British English, American spellings also acceptable). ' +
  'Reply with ONLY a JSON object: {"<id>": {...}, ...}, one entry per question, nothing else.';

const ENCARGO = {
  elegir:
    'Each question is a sentence with a gap (___) and options. For each one give: "answer" (the option text that fits best), ' +
    '"alsoCorrect" (EVERY other option that a native speaker would also accept in that gap, grammatically AND in meaning; [] if none), ' +
    '"problem" (null, or a short note if the sentence is unnatural, ambiguous, has an error, or gives the answer away).',
  escribir:
    'Each question is a sentence or text with a gap (___) and no options; there may be a hint and a word limit. For each one give: ' +
    '"answers" (EVERY answer a native speaker would accept in that gap, within the limit; include contractions, both spellings and ' +
    'common variants), "problem" (null, or a short note if the sentence is unnatural, ambiguous or wrong).',
  clave:
    'Each question is a key word transformation: complete the second sentence so it means the same as the first, using the key word ' +
    'UNCHANGED and keeping within the word limit (contractions count as two words). For each one give: "answers" (EVERY correct ' +
    'completion, including contractions and common variants), "problem" (null, or a short note if the task is flawed).',
  palabra:
    'Each question gives a definition and an example sentence with a gap. Find the English word or phrase. For each one give: ' +
    '"answer" (the word or phrase exactly as it fits the gap), "alsoCorrect" (other words that fit BOTH the definition and the gap ' +
    'equally well; [] if none), "definitionOk" (true/false: is the definition accurate for the word that fits?), ' +
    '"problem" (null, or a short note if the sentence is unnatural, ambiguous or wrong).',
  clasificar:
    'Each question gives an English word or phrase and a list of categories. For each one give: "answer" (the category it ' +
    'belongs to most typically, copied exactly from the list), "alsoFits" (EVERY other category from the list it is also commonly ' +
    'used for, so that a student could reasonably put it there; [] if none), "problem" (null, or a short note).',
  familia:
    'Each question gives a word family: English words with the word class the app says each one is (verb, noun, noun for a person, ' +
    'adjective, negative adjective, adverb), and a list of FAKE words that the app offers as wrong options. For each one give: ' +
    '"notWords" (words from the family that are not real, standard English words; [] if none), "wrongClass" (words from the family ' +
    'whose stated class is wrong, as "word: correct class"; [] if none), "realFakes" (FAKE words that are in fact real English ' +
    'words in a good dictionary; [] if none), "problem" (null, or a short note, e.g. a word that belongs to a different family).',
  vf:
    'Each question gives a text and a statement. For each one give: "answer" (TRUE or FALSE according to the text only), ' +
    '"problem" (null, or a short note if it cannot be decided from the text or both readings are possible).',
};

function preguntar(texto) {
  return new Promise((resolve, reject) => {
    const p = spawn('claude', ['-p', '--model', modelo, '--tools', '', '--no-session-persistence'], { shell: process.platform === 'win32' });
    let out = '', err = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('close', (c) => (c === 0 ? resolve(out) : reject(new Error(`claude falló (${c}): ${err.slice(0, 200)}`))));
    p.stdin.end(texto);
  });
}
const extraer = (t) => JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
export const norm = (s) => String(s ?? '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const en = (lista, x) => lista.some((c) => norm(c) === norm(x));

// ---------- Comparar con la clave ----------
function juzgar(q, r) {
  if (!r) return { estado: 'por-mirar', nota: 'El revisor no la contestó.' };
  const notas = [];
  if (r.problem) notas.push(`El revisor avisa: ${r.problem}`);
  switch (q.tipo) {
    case 'elegir': {
      if (norm(r.answer) !== norm(q.clave.buena)) notas.push(`Eligió «${r.answer}», la clave dice «${q.clave.buena}».`);
      const otras = (r.alsoCorrect ?? []).filter((o) => norm(o) !== norm(q.clave.buena) && q.pregunta.opciones.some((x) => norm(x) === norm(o)));
      if (otras.length) notas.push(`Dice que también valdría: ${otras.map((o) => `«${o}»`).join(', ')}.`);
      break;
    }
    case 'escribir': case 'clave': {
      const suyas = r.answers ?? [];
      if (!suyas.some((s) => en(q.clave.correctas, s))) notas.push(`Ninguna de sus respuestas está en la clave: ${suyas.map((s) => `«${s}»`).join(', ')}.`);
      const faltan = suyas.filter((s) => !en(q.clave.correctas, s));
      if (faltan.length && suyas.some((s) => en(q.clave.correctas, s))) notas.push(`Propone respuestas que no se aceptan: ${faltan.map((s) => `«${s}»`).join(', ')}.`);
      break;
    }
    case 'palabra': {
      const buenas = [q.clave.palabra, ...(q.clave.vale ?? [])];
      if (!en(buenas, r.answer)) notas.push(`Puso «${r.answer}», la palabra es «${q.clave.palabra}».`);
      const otras = (r.alsoCorrect ?? []).filter((o) => !en(buenas, o) && (!q.clave.candidatas || en(q.clave.candidatas, o)));
      if (otras.length) notas.push(`Dice que también valdría: ${otras.map((o) => `«${o}»`).join(', ')}.`);
      if (r.definitionOk === false) notas.push('Dice que la definición no corresponde.');
      break;
    }
    case 'clasificar': {
      if (norm(r.answer) !== norm(q.clave.categoria)) notas.push(`Lo puso en «${r.answer}», la app dice «${q.clave.categoria}».`);
      const otras = (r.alsoFits ?? []).filter((o) => norm(o) !== norm(q.clave.categoria) && q.pregunta.categorias.some((x) => norm(x) === norm(o)) && !(q.clave.tambien ?? []).some((t) => norm(t) === norm(o)));
      if (otras.length) notas.push(`Dice que también cabría en: ${otras.map((o) => `«${o}»`).join(', ')}.`);
      break;
    }
    case 'familia':
      if (r.notWords?.length) notas.push(`Dice que no existen: ${r.notWords.join(', ')}.`);
      if (r.wrongClass?.length) notas.push(`Dice que la clase está mal: ${r.wrongClass.join(', ')}.`);
      if (r.realFakes?.length) notas.push(`Dice que estas «falsas» sí existen: ${r.realFakes.join(', ')}.`);
      break;
    case 'vf':
      if (String(r.answer).toUpperCase().startsWith('T') !== q.clave.verdad) notas.push(`Contestó ${r.answer}, la clave dice ${q.clave.verdad ? 'TRUE' : 'FALSE'}.`);
      break;
    default: notas.push(`Tipo desconocido ${q.tipo}.`);
  }
  return notas.length ? { estado: 'por-mirar', nota: notas.join(' ') } : { estado: 'coincide', nota: '' };
}

// ---------- En marcha ----------
const clave = (q) => `${q.id}|${q.huella}|${q.tipo}`;
const pendientes = tanda.filter((q) => sinCache || !cache[clave(q)]);
console.log(`${tanda.length} preguntas, ${tanda.length - pendientes.length} ya en caché, ${pendientes.length} por resolver con ${modelo}.`);
const porTipo = {};
for (const q of pendientes) (porTipo[q.tipo] ??= []).push(q);
for (const [tipo, qs] of Object.entries(porTipo)) {
  for (let k = 0; k < qs.length; k += lote) {
    const trozo = qs.slice(k, k + lote);
    const cuerpo = Object.fromEntries(trozo.map((q) => [q.id, q.pregunta]));
    for (let intento = 1; intento <= 2; intento++) {
      try {
        const r = extraer(await preguntar(`${COMUN}\n\n${ENCARGO[tipo]}\n\n${JSON.stringify(cuerpo, null, 1)}`));
        for (const q of trozo) if (r[q.id]) cache[clave(q)] = { r: r[q.id], modelo };
        writeFileSync(RUTA_CACHE, JSON.stringify(cache, null, 1) + '\n');
        process.stdout.write(`${tipo} ${Math.min(k + lote, qs.length)}/${qs.length}\n`);
        break;
      } catch (e) { if (intento === 2) console.log(`! lote ${tipo} ${k}: ${e.message}`); }
    }
  }
}
const marcas = {};
let malas = 0;
for (const q of tanda) {
  const c = cache[clave(q)];
  const j = juzgar(q, c?.r);
  marcas[q.id] = { ...j, huella: q.huella.split('#')[0], por: `ciego-${c?.modelo ?? modelo}` };
  if (j.estado !== 'coincide') { malas++; console.log(`✘ ${q.id}: ${j.nota}`); }
}
console.log(`\nCoinciden ${tanda.length - malas} de ${tanda.length}; por mirar ${malas}.`);
if (rutaMarcas) writeFileSync(rutaMarcas, JSON.stringify(marcas, null, 1) + '\n');
