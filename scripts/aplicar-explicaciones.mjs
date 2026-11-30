// Mete en un examen generado las explicaciones en tres partes y dos lenguas escritas en un archivo aparte.
// Uso:  node scripts/aplicar-explicaciones.mjs <archivo.json> [--seco]        (no gasta cupo)
//       node scripts/aplicar-explicaciones.mjs --faltan <examen> <número>      (qué preguntas siguen sin explicación nueva)
//
// Formato del archivo (cada texto es un par [inglés, español]):
// { "<id del ejercicio>": { "<n>": { "error": [en, es], "regla": [en, es], "correcto": [en, es] } } }
// En las preguntas de elegir opción, en vez de "error" va "porOpcion": una entrada por opción, en el mismo orden,
// null en la correcta y [en, es] en cada mala. Opcional: "correctas": [...] cambia las respuestas aceptadas.
// La explicación antigua (`explicacion`, un texto) se sustituye por regla + correcto en inglés.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const DIR = 'src/banco/generados';
const CON_EXPLICACION = ['opciones', 'emparejar', 'palabra', 'transformacion', 'verdaderoFalso'];
const args = process.argv.slice(2);

const archivos = readdirSync(DIR).filter((f) => f.endsWith('.json')).map((f) => ({ ruta: join(DIR, f), datos: JSON.parse(readFileSync(join(DIR, f), 'utf8')) }));
const lista = (a) => (Array.isArray(a.datos) ? a.datos : []);

if (args[0] === '--faltan') {
  const [examen, numero] = [args[1], Number(args[2])];
  let faltan = 0, total = 0;
  for (const a of archivos) for (const e of lista(a)) {
    if (e.examen !== examen || e.examenNumero !== numero) continue;
    const sin = e.items.filter((i) => CON_EXPLICACION.includes(i.tipo) && !i.explica).map((i) => i.n);
    total += e.items.filter((i) => CON_EXPLICACION.includes(i.tipo)).length;
    faltan += sin.length;
    if (sin.length) console.log(`${e.id}: faltan ${sin.join(', ')}`);
  }
  console.log(`${examen} ${numero}: ${total - faltan} de ${total} preguntas con la explicación en tres partes.`);
  process.exit(faltan ? 2 : 0);
}

const seco = args.includes('--seco');
const fuente = JSON.parse(readFileSync(args.find((a) => !a.startsWith('--')), 'utf8'));
const errores = [];
const par = (p, donde) => {
  if (!Array.isArray(p) || p.length !== 2 || p.some((t) => typeof t !== 'string' || t.trim().length < 12)) { errores.push(`${donde}: hace falta [inglés, español] con frases de verdad`); return { en: '', es: '' }; }
  if (p[0].trim() === p[1].trim()) errores.push(`${donde}: el inglés y el español son el mismo texto`);
  return { en: p[0].trim(), es: p[1].trim() };
};

const tocados = new Set();
let puestas = 0;
for (const [id, preguntas] of Object.entries(fuente)) {
  const donde = archivos.find((a) => lista(a).some((e) => e.id === id));
  if (!donde) { errores.push(`${id}: no está en ${DIR}`); continue; }
  const e = lista(donde).find((x) => x.id === id);
  for (const [n, x] of Object.entries(preguntas)) {
    const i = e.items.find((it) => it.n === Number(n));
    const aqui = `${id} #${n}`;
    if (!i) { errores.push(`${aqui}: no existe esa pregunta`); continue; }
    if (!CON_EXPLICACION.includes(i.tipo)) { errores.push(`${aqui}: es de tipo ${i.tipo}, que no lleva explicación`); continue; }
    const explica = { regla: par(x.regla, `${aqui} regla`), correcto: par(x.correcto, `${aqui} correcto`) };
    if (i.tipo === 'opciones') {
      if (!Array.isArray(x.porOpcion) || x.porOpcion.length !== i.opciones.length) { errores.push(`${aqui}: porOpcion necesita ${i.opciones.length} entradas, una por opción`); continue; }
      explica.porOpcion = x.porOpcion.map((p, k) => {
        if (k === i.correcta) { if (p !== null) errores.push(`${aqui}: la opción ${String.fromCharCode(65 + k)} es la correcta y debe ir null`); return null; }
        return par(p, `${aqui} opción ${String.fromCharCode(65 + k)}`);
      });
    } else {
      explica.error = par(x.error, `${aqui} error`);
    }
    if (x.correctas) i.correctas = x.correctas;
    i.explica = i.tipo === 'opciones' ? explica : { error: explica.error, regla: explica.regla, correcto: explica.correcto };
    i.explicacion = `${explica.regla.en} ${explica.correcto.en}`;
    tocados.add(donde);
    puestas++;
  }
}

if (errores.length) {
  console.error(`No se ha guardado nada. ${errores.length} problema(s):\n${errores.map((x) => ` - ${x}`).join('\n')}`);
  process.exit(1);
}
if (!seco) for (const a of tocados) writeFileSync(a.ruta, JSON.stringify(a.datos, null, 1) + '\n', 'utf8');
console.log(`${puestas} explicaciones ${seco ? 'comprobadas (en seco, sin guardar)' : 'guardadas'} en ${[...tocados].map((a) => a.ruta).join(', ')}.`);
