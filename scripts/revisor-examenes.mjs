// Revisor de EXÁMENES (loop «Revisión total», bloque 6). Gasta cuota de Claude (modelo barato por defecto).
//   node scripts/revisor-examenes.mjs <examen> <números, p. ej. 1-12, 3,5 o sin> [--modelo haiku] [--marcas salida.json] [--paralelo 3]
//
// Por cada ejercicio, dos encargos:
//   A, a ciegas: el ejercicio entero (texto, guion del audio si lo hay) SIN la clave. Lo que contesta se corrige con la
//      misma función de la app (corrigeItem): si la app le daría por mala una respuesta, o dice que valen dos, se apunta.
//   B, con la clave: explicación de cada pregunta frente a la clave; enunciado, palabras y modelo de writing y speaking.
// Además, sin gastar: que el audio exista y dure lo que pide su guion; que el modelo de writing cumpla su número de palabras.
// Salida: marcas {id del cuaderno: {estado: coincide|por-mirar, nota, huella, por}} para cuaderno --marcar.
// Caché por id y huella del ejercicio en docs/loop-revision/examenes-cache.json (lo ya resuelto no se vuelve a pagar).
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const [examen, rango] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
// «sin» = los ejercicios sueltos, sin número de examen.
const numeros = new Set(String(rango).split(',').flatMap((r) => { if (r === 'sin') return [undefined]; const [a, b] = r.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, k) => a + k) : [a]; }));
const modelo = opt('--modelo', 'haiku');
const rutaMarcas = opt('--marcas', `docs/loop-revision/tandas/examenes-${examen}.json`);
const paralelo = Number(opt('--paralelo', 3));

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const { BANCO } = await vite.ssrLoadModule('/src/banco/index.ts');
const C = await vite.ssrLoadModule('/src/motor/corregir.ts');
await vite.close();

const cuaderno = JSON.parse(readFileSync('docs/loop-revision/cuaderno.json', 'utf8')).lineas;
const RUTA_CACHE = 'docs/loop-revision/examenes-cache.json';
const cache = existsSync(RUTA_CACHE) ? JSON.parse(readFileSync(RUTA_CACHE, 'utf8')) : {};
const EVALUABLES = new Set(['opciones', 'emparejar', 'palabra', 'transformacion', 'verdaderoFalso']);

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
const guionTexto = (a) => a.guion.filter((l) => 'texto' in l).map((l) => `${l.quien}: ${l.texto}`).join('\n');
const letra = (k) => String.fromCharCode(65 + k);

const COMUN = 'You are an experienced examiner of English (Cambridge B1-C1 and the Spanish university entrance exam, PAU). ' +
  'Be strict, like a careful native speaker with a good grammar and dictionary. Reply with ONLY a JSON object, nothing else.';

function ciego(e) {
  const items = e.items.filter((i) => EVALUABLES.has(i.tipo)).map((i) => {
    const { correcta: _a, correctas: _b, explicacion: _c, explica: _d, pruebas: _p, ...resto } = i;
    return resto;
  });
  const { audio, items: _i, ...base } = e;
  return { ...base, items, ...(audio ? { transcript: guionTexto(audio) } : {}) };
}

const ENCARGO_A =
  'Solve this exam exercise as a top student, WITHOUT an answer key. For each question number give an object: ' +
  'multiple choice and matching → {"answer": "<letter A, B, C… in the order of its options or of the common list>", "alsoCorrect": [letters of EVERY other option a fair examiner would also have to accept; [] if none]}; ' +
  'gaps, word formation, copy-from-text and key word transformations → {"answers": [EVERY answer a fair examiner would accept, within any word limit; for a transformation only the words that go in the gap]}; ' +
  'TRUE/FALSE → {"answer": "TRUE" or "FALSE", "evidence": "<the shortest exact quotation from the text that proves it>"}. ' +
  'Add "problem": null, or a short note if the question is ambiguous, has an error, or cannot be answered from the text. ' +
  'Reply {"<n>": {...}, ...}.';

function conClave(e) {
  const items = e.items.map((i) => {
    const comunes = C.comunesDe(e, i);
    const base = { n: i.n, tipo: i.tipo, pregunta: i.pregunta };
    if (i.tipo === 'redaccion') return { ...base, textType: i.tipoTexto, task: i.enunciado, words: `${i.minPalabras}-${i.maxPalabras}`, model: i.modelo };
    if (i.tipo === 'hablar') return { ...base, examiner: i.interlocutor, questions: i.preguntas, pictures: i.imagenes, centralQuestion: i.preguntaCentral, ideas: i.ideas, model: i.modelo };
    const clave = i.tipo === 'opciones' ? `${letra(i.correcta)}) ${i.opciones[i.correcta]}` : i.tipo === 'emparejar' ? `${letra(i.correcta)}) ${comunes[i.correcta] ?? ''}` : i.tipo === 'verdaderoFalso' ? `${i.correcta ? 'TRUE' : 'FALSE'} — ${i.pruebas.join(' / ')}` : i.correctas.join(' / ');
    const { frase, clave: palabraClave, inicio, fin, opciones, afirmacion, raiz } = i;
    return { ...base, frase, keyWord: palabraClave, inicio, fin, opciones, afirmacion, raiz, key: clave, explanation: i.explica ? { rule: i.explica.regla.en, correct: i.explica.correcto.en, error: i.explica.error?.en } : i.explicacion };
  });
  const { audio, items: _i, ...base } = e;
  return { ...base, items, ...(audio ? { transcript: guionTexto(audio) } : {}) };
}

const ENCARGO_B =
  'This is an exam exercise WITH its answer key, explanations and model answers. For EVERY item give {"ok": true|false, "problem": null or a short note}. ' +
  'ok is false only for a real fault: the key is wrong; the explanation contradicts the key, the text or the grammar, or explains a different answer; ' +
  'for writing (redaccion): the task is unclear or impossible in that number of words, or the model answer does not do the task, has language errors or does not fit the level; ' +
  'for speaking (hablar): the examiner\'s words or questions are unnatural or wrong, or the model does not fit. Ignore style preferences. Reply {"<n>": {...}, ...}.';

function duracionMp3(ruta) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', ruta], { encoding: 'utf8', shell: process.platform === 'win32' });
  return Number(r.stdout.trim()) || null;
}
function esperado(a) {
  const palabras = a.guion.reduce((s, l) => s + ('texto' in l ? l.texto.split(/\s+/).length : 0), 0);
  const pausas = a.guion.reduce((s, l) => s + ('pausa' in l ? l.pausa : 0), 0) / 1000;
  return palabras / 2.6 + pausas;
}

async function revisar(e) {
  const marcas = {};
  const notas = Object.fromEntries(e.items.map((i) => [i.n, []]));
  const evaluables = e.items.filter((i) => EVALUABLES.has(i.tipo));
  if (evaluables.length) {
    const r = extraer(await preguntar(`${COMUN}\n${ENCARGO_A}\n\n${JSON.stringify(ciego(e))}`));
    for (const i of evaluables) {
      const d = r[String(i.n)];
      const ns = notas[i.n];
      if (!d) { ns.push('El revisor no la contestó.'); continue; }
      const comunes = C.comunesDe(e, i);
      if (i.tipo === 'opciones' || i.tipo === 'emparejar') {
        const k = String(d.answer ?? '').trim().toUpperCase().charCodeAt(0) - 65;
        if (!C.corrigeItem(i, String(k), comunes).correcto) ns.push(`Eligió ${d.answer}, la clave dice ${letra(i.correcta)}.`);
        const otras = (d.alsoCorrect ?? []).map((x) => String(x).trim().toUpperCase()[0]).filter((x) => x && x !== letra(i.correcta));
        if (otras.length) ns.push(`Dice que también valdría: ${otras.join(', ')}.`);
      } else if (i.tipo === 'verdaderoFalso') {
        const c = C.corrigeItem(i, `${d.answer}\n${d.evidence ?? ''}`, comunes);
        if (String(d.answer).toUpperCase().startsWith('T') !== i.correcta) ns.push(`Dijo ${d.answer}, la clave dice ${i.correcta ? 'TRUE' : 'FALSE'}.`);
        else if (!c.correcto) ns.push(`Acierta, pero la app no le acepta la prueba «${d.evidence}».`);
      } else {
        const suyas = (d.answers ?? []).map(String);
        const malas = suyas.filter((s) => !C.corrigeItem(i, s, comunes).correcto);
        if (suyas.length && malas.length === suyas.length) ns.push(`Ninguna de sus respuestas se acepta: ${malas.map((s) => `«${s}»`).join(', ')}.`);
        else if (malas.length) ns.push(`La app no acepta: ${malas.map((s) => `«${s}»`).join(', ')}.`);
      }
      if (d.problem) ns.push(`Avisa: ${d.problem}`);
    }
  }
  const b = extraer(await preguntar(`${COMUN}\n${ENCARGO_B}\n\n${JSON.stringify(conClave(e))}`));
  for (const i of e.items) {
    const d = b[String(i.n)];
    if (d && d.ok === false) notas[i.n].push(`Con la clave: ${d.problem ?? 'algo falla'}`);
    if (i.tipo === 'redaccion' && i.modelo) {
      // En el diálogo, el modelo trae dos réplicas posibles separadas por « / »: cuenta la más larga.
      const p = Math.max(...i.modelo.split(/\s+\/\s+/).map((x) => C.palabrasRedaccion(x)));
      if (p < i.minPalabras * 0.9 || p > i.maxPalabras * 1.1) notas[i.n].push(`El modelo tiene ${p} palabras; pide ${i.minPalabras}-${i.maxPalabras}.`);
    }
  }
  for (const i of e.items) marcas[`E.${e.id}.${i.n}`] = { estado: notas[i.n].length ? 'por-mirar' : 'coincide', nota: notas[i.n].join(' ') };
  if (e.audio) {
    const ruta = `public/${e.audio.archivo}`;
    const nota = [];
    if (!existsSync(ruta)) nota.push(`Falta el audio ${e.audio.archivo}.`);
    else {
      const dur = duracionMp3(ruta), esp = esperado(e.audio);
      if (!dur) nota.push('No se puede leer la duración del audio.');
      else if (dur < esp * 0.6 || dur > esp * 1.7) nota.push(`El audio dura ${Math.round(dur)} s y el guion pide unos ${Math.round(esp)} s.`);
    }
    marcas[`E.${e.id}.audio`] = { estado: nota.length ? 'por-mirar' : 'coincide', nota: nota.join(' ') };
  }
  return marcas;
}

const lista = BANCO.filter((e) => e.examen === examen && numeros.has(e.examenNumero));
const pendientes = lista.filter((e) => cache[e.id]?.huella !== cuaderno[`E.${e.id}.${e.items[0].n}`]?.huella);
console.log(`${lista.length} ejercicios (${pendientes.length} por revisar) de ${examen} ${rango}`);
let siguiente = 0;
async function trabajador() {
  while (siguiente < pendientes.length) {
    const e = pendientes[siguiente++];
    for (let intento = 1; intento <= 2; intento++) {
      try {
        cache[e.id] = { huella: cuaderno[`E.${e.id}.${e.items[0].n}`]?.huella, marcas: await revisar(e) };
        writeFileSync(RUTA_CACHE, JSON.stringify(cache, null, 1) + '\n');
        const malas = Object.values(cache[e.id].marcas).filter((m) => m.estado !== 'coincide').length;
        console.log(`${malas ? '✘' : '✔'} ${e.id} (${malas} por mirar)`);
        break;
      } catch (err) {
        if (intento === 2) console.log(`! ${e.id}: ${err.message}`);
      }
    }
  }
}
await Promise.all(Array.from({ length: paralelo }, trabajador));

const salida = {};
for (const e of lista) for (const [id, m] of Object.entries(cache[e.id]?.marcas ?? {})) {
  if (!cuaderno[id]) continue;
  salida[id] = { ...m, huella: cuaderno[id].huella, por: `examenes-${modelo}` };
}
writeFileSync(rutaMarcas, JSON.stringify(salida, null, 1) + '\n');
const n = Object.values(salida);
console.log(`Coinciden ${n.filter((m) => m.estado === 'coincide').length} de ${n.length}; por mirar ${n.filter((m) => m.estado !== 'coincide').length}.`);
