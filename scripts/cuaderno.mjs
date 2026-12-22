// Cuaderno de revisión (loop «Revisión total», 22/12/2026). Una línea por cada cosa revisable de la app publicada.
// Lo crea y lo pone al día este script; no se rellena a mano. Si el contenido de una línea cambia, vuelve a «sin revisar».
//
//   node scripts/cuaderno.mjs                  → monta / pone al día docs/loop-revision/cuaderno.json y escribe el resumen
//   node scripts/cuaderno.mjs --resumen        → solo el resumen por parte
//   node scripts/cuaderno.mjs --marcar <archivo.json>  → aplica marcas {id: {estado, nota?, por?}} (las deja el revisor)
//
// Estados: sin-revisar · coincide (resuelto a ciegas y coincide) · por-mirar (no coincide) · arreglado · bien-tras-mirar
// Solo «coincide», «arreglado» y «bien-tras-mirar» cuentan como revisado.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const RUTA = 'docs/loop-revision/cuaderno.json';
const REVISADO = new Set(['coincide', 'arreglado', 'bien-tras-mirar']);
const ESTADOS = new Set(['sin-revisar', 'coincide', 'por-mirar', 'arreglado', 'bien-tras-mirar']);
const args = process.argv.slice(2);
const huella = (x) => createHash('sha1').update(JSON.stringify(x)).digest('hex').slice(0, 12);

const viejo = existsSync(RUTA) ? JSON.parse(readFileSync(RUTA, 'utf8')) : { lineas: {} };

if (args[0] === '--marcar') {
  // «A.conector.although#frase» y «…#funcion» van a la misma línea: por mirar si alguna lo está.
  const sueltas = JSON.parse(readFileSync(args[1], 'utf8'));
  const marcas = {};
  for (const [sub, m] of Object.entries(sueltas)) {
    const [id, que] = sub.split('#');
    const j = (marcas[id] ??= { estado: 'coincide', notas: [], huella: m.huella, por: m.por });
    if (m.estado !== 'coincide') { j.estado = m.estado; j.notas.push(`${que ? que + ': ' : ''}${m.nota}`); }
  }
  for (const m of Object.values(marcas)) m.nota = m.notas.join(' | ');
  let n = 0;
  for (const [id, m] of Object.entries(marcas)) {
    const l = viejo.lineas[id];
    if (!l) { console.log(`¡No existe ${id}!`); continue; }
    if (!ESTADOS.has(m.estado)) { console.log(`¡Estado raro en ${id}: ${m.estado}!`); continue; }
    if (m.huella && m.huella !== l.huella) { console.log(`Saltada ${id}: la revisaron con otro contenido.`); continue; }
    // Lo que ya se miró a mano con este mismo contenido no vuelve a «por mirar» por repetir el revisor.
    if (m.estado === 'por-mirar' && ['bien-tras-mirar', 'arreglado'].includes(l.estado) && m.huella === l.huella) continue;
    Object.assign(l, { estado: m.estado, nota: m.nota ?? l.nota, por: m.por ?? l.por, fecha: new Date().toISOString().slice(0, 10) });
    n++;
  }
  writeFileSync(RUTA, JSON.stringify(viejo, null, 1) + '\n');
  console.log(`${n} marcas aplicadas.`);
  resumen(viejo.lineas);
  process.exit(0);
}
if (args[0] === '--resumen') { resumen(viejo.lineas); process.exit(0); }

const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } });
const cargar = (r) => vite.ssrLoadModule(r);
const { BANCO } = await cargar('/src/banco/index.ts');
const E = await cargar('/src/estilo/textos.ts');
const FA = await cargar('/src/formacion/familias.ts');
const FM = await cargar('/src/formacion/motor.ts');
const FF = await cargar('/src/formacion/frases.ts');
const { TEMAS } = await cargar('/src/gramatica/temas.ts');
const { CONECTORES } = await cargar('/src/vocabulario/conectores.ts');
const { GRUPOS } = await cargar('/src/nuevo/verbos.ts');
const { VOCABULARIO: V } = await cargar('/src/vocabulario/datos.ts');
const { JUEGOS } = await cargar('/src/vocabulario/motor.ts');
await vite.close();

const nuevas = {};
const pon = (id, parte, grupo, que, contenido) => { nuevas[id] = { parte, grupo, que, huella: huella(contenido) }; };

// A. Lo nuevo
for (const ex of ['b1', 'b2', 'c1']) {
  E.CLOZE[ex].forEach((t, k) => pon(`A.estilo.cloze.${ex}.${k}`, 'A', `Exam style ${ex.toUpperCase()}`, `Texto con opciones «${t.titulo}»`, t));
  E.ABIERTO[ex].forEach((t, k) => pon(`A.estilo.abierto.${ex}.${k}`, 'A', `Exam style ${ex.toUpperCase()}`, `Texto sin opciones «${t.titulo}»`, t));
}
for (const ex of ['b2', 'c1']) {
  const lineas = String(E.CLAVES[ex]).trim().split('\n').filter((l) => l.includes('|'));
  lineas.forEach((l, k) => pon(`A.estilo.clave.${ex}.${k}`, 'A', `Exam style ${ex.toUpperCase()}`, `Palabra clave: ${l.split('|')[0].trim()}`, l));
}
E.PAU.forEach((t, k) => pon(`A.estilo.pau.${k}`, 'A', 'Exam style PAU', `Texto de la PAU «${t.titulo}»`, t));
E.CONVERSACIONES.forEach((t, k) => pon(`A.estilo.conversacion.${k}`, 'A', 'Exam style B1', `Conversación «${t.titulo}»`, t));
FA.FAMILIAS.forEach((f) => pon(`A.familia.${f.raiz}`, 'A', 'Word formation: familias', `Familia de «${f.raiz}»`, f));
FM.ITEMS.forEach((x, k) => pon(`A.formacion.frase.${k}`, 'A', 'Word formation: frases', `Frase de «${x.base}»`, { f: x.frase, c: x.correctas, cl: x.clase, p: x.plural }));
FF.TEXTOS.forEach((t, k) => pon(`A.formacion.texto.${k}`, 'A', 'Word formation: textos', `Texto de ocho huecos «${t.titulo}»`, t));
CONECTORES.forEach((c) => pon(`A.conector.${c.id}`, 'A', 'Linking words: conectores', `Conector «${c.id}»`, c));
GRUPOS.forEach((g) => g.verbos.forEach((vb) => pon(`A.verbo.${g.id}.${vb.inf}`, 'A', 'Verbos irregulares (canción)', `${vb.inf} · ${vb.pasado} · ${vb.participio}`, vb)));
for (const x of ['secciones de color y dibujos', 'cartas, tablero y carrera', 'barra de «learnt»', 'récord de Beat the clock', 'botón «Practise like the exam»', 'lista de palabras en una línea', 'cinco tipos de juego en botones', 'llegar a los 16 juegos y a Exam style desde cualquier lista'])
  pon(`A.aspecto.${x}`, 'A', 'Aspecto nuevo de los juegos (jugarlo)', x, x);

// B. Los 16 juegos con cada tipo de lista, y la ronda
const TIPOS_LISTA = ['unidad-4', 'phrasal-verbs', 'preposiciones', 'conectores', 'verbos-irregulares', 'frecuencia-3500'];
for (const j of JUEGOS) for (const l of TIPOS_LISTA) pon(`B.juego.${j.id}.${l}`, 'B', `Juego «${j.titulo}» (jugarlo)`, `${j.titulo} con ${l}`, [j, l]);
pon('B.ronda', 'B', 'Ronda del día (jugarla)', 'Ronda del día de 10 palabras', 'ronda');

// C. Las palabras: una línea por palabra (frase y hueco, definición, tipo, sinónimos, audio)
for (const p of V.palabras) pon(`C.palabra.${p.id}`, 'C', `Palabras: ${p.listas[0]}`, `«${p.id}»`, { ...p, listas: undefined });

// D. Gramática
for (const t of TEMAS) {
  pon(`D.${t.id}.regla`, 'D', `Gramática: ${t.titulo}`, 'La regla y los ejemplos', [t.reglas, t.ejemplos]);
  t.preguntas.forEach((q, k) => pon(`D.${t.id}.${k}`, 'D', `Gramática: ${t.titulo}`, `${q.tipo === 'elegir' ? 'Elegir' : 'Reescribir'}: ${q.frase.slice(0, 70)}`, q));
  (t.parrafos ?? []).forEach((pa, k) => pon(`D.${t.id}.parrafo.${k}`, 'D', `Gramática: ${t.titulo}`, `Fill the paragraph «${pa.titulo}»`, pa));
}

// E. Exámenes: una línea por pregunta (la huella incluye el ejercicio entero: si cambia el texto, vuelve a revisarse)
const NOMBRE = { pau: 'PAU', c1: 'C1', b2: 'B2', b1: 'B1', b1can: 'B1 Canarias', b2can: 'B2 Canarias' };
for (const e of BANCO) {
  const h = huella(e);
  const g = `Examen ${NOMBRE[e.examen] ?? e.examen} ${e.examenNumero ?? '-'}`;
  for (const i of e.items) nuevas[`E.${e.id}.${i.n}`] = { parte: 'E', grupo: g, que: `${e.destreza} parte ${e.parte} · pregunta ${i.n} (${i.tipo})`, huella: h, examen: e.examen, numero: e.examenNumero };
  if (e.audio) nuevas[`E.${e.id}.audio`] = { parte: 'E', grupo: g, que: `${e.destreza} parte ${e.parte} · audio`, huella: h, examen: e.examen, numero: e.examenNumero };
}

// F. Lo de alrededor
for (const x of ['corrección de lo escrito (mayúsculas, apóstrofos, contracciones, espacios, británico/americano)', 'resultado y nota', 'Mi progreso', 'puntos y clasificación', 'diccionario y My words', 'seguir un ejercicio a medias', 'modo oscuro', 'uso sin conexión', 'entrada con un toque, sin PIN, y «Quitar»', '«Change my name» (saludo y clasificación)', 'cambio de nombre de un perfil sin perder progreso'])
  pon(`F.${x}`, 'F', 'Lo de alrededor (probarlo)', x, x);

// Mezclar con lo que ya había
const hoy = new Date().toISOString().slice(0, 10);
const lineas = {};
let cambiadas = 0, nuevasN = 0, quitadas = 0;
for (const [id, l] of Object.entries(nuevas)) {
  const v = viejo.lineas[id];
  if (!v) { lineas[id] = { ...l, estado: 'sin-revisar', desde: hoy }; nuevasN++; }
  else if (v.huella !== l.huella && v.estado !== 'sin-revisar') { lineas[id] = { ...l, estado: 'sin-revisar', nota: `Cambió después de revisarla (${v.estado}${v.nota ? ': ' + v.nota : ''}).`, desde: hoy }; cambiadas++; }
  else lineas[id] = { ...v, ...l };
}
for (const id of Object.keys(viejo.lineas)) if (!nuevas[id]) quitadas++;

// Revisión previa de los exámenes en el loop «Banco de 40» (resueltos uno a uno antes de ver la clave): se apunta, no cuenta.
const previas = existsSync('docs/loop-banco-40/revision') ? readdirSync('docs/loop-banco-40/revision').map((f) => f.replace('.txt', '')) : [];
for (const l of Object.values(lineas)) if (l.parte === 'E' && previas.includes(`${l.examen}-${l.numero}`)) l.previa = 'banco-40';

mkdirSync('docs/loop-revision', { recursive: true });
writeFileSync(RUTA, JSON.stringify({ actualizado: hoy, lineas }, null, 1) + '\n');
console.log(`Cuaderno: ${Object.keys(lineas).length} líneas (${nuevasN} nuevas, ${cambiadas} cambiadas desde su revisión, ${quitadas} que ya no existen).`);
resumen(lineas);

function resumen(ls) {
  const porParte = {};
  const porGrupo = {};
  for (const l of Object.values(ls)) {
    const p = (porParte[l.parte] ??= { total: 0, revisado: 0, porMirar: 0, previa: 0 });
    const g = (porGrupo[`${l.parte} · ${l.grupo}`] ??= { total: 0, revisado: 0, porMirar: 0 });
    p.total++; g.total++;
    if (REVISADO.has(l.estado)) { p.revisado++; g.revisado++; }
    if (l.estado === 'por-mirar') { p.porMirar++; g.porMirar++; }
    if (l.previa) p.previa++;
  }
  const NOMBRES = { A: 'Lo nuevo', B: 'Los 16 juegos', C: 'Las palabras', D: 'Gramática', E: 'Exámenes', F: 'Lo de alrededor' };
  console.log('\nParte                 revisado / total   por mirar   (revisión previa)');
  for (const [k, p] of Object.entries(porParte).sort()) console.log(`${k} ${NOMBRES[k].padEnd(18)} ${String(p.revisado).padStart(7)} / ${String(p.total).padEnd(7)} ${String(p.porMirar).padStart(8)}   ${p.previa ? `(${p.previa})` : ''}`);
  writeFileSync('docs/loop-revision/resumen.json', JSON.stringify({ porParte, porGrupo }, null, 1) + '\n');
}
