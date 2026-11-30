// Revisión uno a uno de un examen del banco (loop «Banco de 40»). No gasta cupo.
//   node scripts/revision-ciega.mjs <examen> <número> [destreza]            → el examen SIN respuestas, para resolverlo
//   node scripts/revision-ciega.mjs <examen> <número> [destreza] --clave     → la clave, alternativas y explicaciones
//   node scripts/revision-ciega.mjs <examen> <número> --comparar <archivo>   → compara un JSON {id: {n: respuesta}} con la clave
// En --comparar, las respuestas de opciones y emparejar van como letra (A, B…); verdadero/falso como T o F.
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const args = process.argv.slice(2);
const pos = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--comparar');
const [examen, numeroTxt, destreza] = pos;
const numero = Number(numeroTxt);
const verClave = args.includes('--clave');
const iComparar = args.indexOf('--comparar');
if (!examen || !numero) {
  console.error('Uso: node scripts/revision-ciega.mjs <examen> <número> [destreza] [--clave | --comparar archivo.json]');
  process.exit(1);
}

const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' });
const { BANCO } = await vite.ssrLoadModule('/src/banco/index.ts');
const { normaliza } = await vite.ssrLoadModule('/src/motor/corregir.ts');
await vite.close();

const ORDEN = ['reading-use', 'comprension-escrita', 'prueba', 'writing', 'listening', 'speaking', 'mediacion'];
const partes = BANCO.filter((e) => e.examen === examen && e.examenNumero === numero && (!destreza || e.destreza === destreza))
  .sort((a, b) => ORDEN.indexOf(a.destreza) - ORDEN.indexOf(b.destreza) || a.parte - b.parte);
if (partes.length === 0) { console.error(`No hay partes de ${examen} ${numero}${destreza ? ` (${destreza})` : ''}.`); process.exit(1); }

const L = (k) => String.fromCharCode(65 + k);
const comunes = (e, i) => (i.lista !== undefined ? e.listas?.[i.lista]?.opciones : e.opcionesComunes) ?? e.secciones?.map((s) => s.letra) ?? [];

function claveDe(e, i) {
  if (i.tipo === 'opciones' || i.tipo === 'emparejar') return L(i.correcta);
  if (i.tipo === 'verdaderoFalso') return i.correcta ? 'T' : 'F';
  if (i.tipo === 'palabra' || i.tipo === 'transformacion') return i.correctas.join(' | ');
  return '';
}

if (iComparar >= 0) {
  const mias = JSON.parse(readFileSync(args[iComparar + 1], 'utf8'));
  let bien = 0, total = 0;
  for (const e of partes) {
    for (const i of e.items) {
      const clave = claveDe(e, i);
      if (!clave) continue;
      total++;
      const mia = String(mias[e.id]?.[i.n] ?? '').trim();
      const ok = i.tipo === 'palabra' || i.tipo === 'transformacion' ? i.correctas.some((c) => normaliza(c) === normaliza(mia)) : mia.toUpperCase().startsWith(clave);
      if (ok) bien++;
      else console.log(`DISTINTA  ${e.id} #${i.n}: yo «${mia}» · clave «${clave}»`);
    }
  }
  console.log(`\nCoinciden ${bien} de ${total}.`);
  process.exit(0);
}

for (const e of partes) {
  console.log(`\n\n######## ${e.id} · ${e.destreza} parte ${e.parte} · ${e.nombreParte} · ${e.minutos} min${e.elegir ? ` · elegir ${e.elegir}` : ''}`);
  if (verClave) {
    for (const i of e.items) {
      const c = claveDe(e, i);
      if (c) console.log(`#${i.n} CLAVE: ${c}${i.pruebas ? ` · pruebas: ${i.pruebas.join(' | ')}` : ''}\n    EXPLICACIÓN: ${i.explicacion ?? '(falta)'}${i.explica ? '\n    [tres partes: sí]' : ''}`);
      else if (i.modelo) console.log(`#${i.n} MODELO (${String(i.modelo).split(/\s+/).length} palabras): ${i.modelo}${i.criterios ? `\n    CRITERIOS: ${i.criterios.join(' · ')}` : ''}`);
    }
    continue;
  }
  if (e.titulo) console.log(`TÍTULO: ${e.titulo}`);
  console.log(`INSTRUCCIONES: ${e.instrucciones}`);
  if (e.texto) console.log(`TEXTO:\n${e.texto}`);
  for (const s of e.secciones ?? []) console.log(`[${s.letra}]${s.titulo ? ` ${s.titulo}` : ''}\n${s.texto}`);
  if (e.opcionesComunes) console.log(`LISTA: ${e.opcionesComunes.map((o, k) => `${L(k)}) ${o}`).join('  ')}`);
  for (const [k, l] of (e.listas ?? []).entries()) console.log(`LISTA ${k} «${l.titulo}»: ${l.opciones.map((o, j) => `${L(j)}) ${o}`).join('  ')}`);
  if (e.audio) {
    console.log(`AUDIO (${e.audio.veces} veces) · hablantes: ${e.audio.hablantes.map((h) => `${h.id}=${h.descripcion} [${h.voz}]`).join('; ')}`);
    console.log(e.audio.guion.map((l) => ('texto' in l ? `  ${l.quien}: ${l.texto}` : `  (pausa ${l.pausa})`)).join('\n'));
  }
  for (const i of e.items) {
    const trozos = [`#${i.n} [${i.tipo}]`];
    if (i.pregunta) trozos.push(i.pregunta);
    if (i.afirmacion) trozos.push(i.afirmacion);
    if (i.raiz) trozos.push(`RAÍZ ${i.raiz}`);
    if (i.frase) trozos.push(`FRASE: ${i.frase}`);
    if (i.clave) trozos.push(`CLAVE-PALABRA ${i.clave} → ${i.inicio} ____ ${i.fin}`);
    if (i.maxPalabras && i.tipo === 'palabra') trozos.push(`(máx. ${i.maxPalabras} palabras)`);
    if (i.opciones) trozos.push(i.opciones.map((o, k) => `${L(k)}) ${o}`).join('  '));
    if (i.tipo === 'emparejar' && i.lista !== undefined) trozos.push(`(lista ${i.lista}: ${comunes(e, i).length} opciones)`);
    if (i.enunciado) trozos.push(`${i.tipoTexto} ${i.minPalabras}-${i.maxPalabras} palabras: ${i.enunciado}`);
    if (i.interlocutor) trozos.push(`EXAMINADOR: ${i.interlocutor} · preguntas: ${(i.preguntas ?? []).join(' / ')}${i.imagenes ? ` · fotos: ${i.imagenes.join(' / ')}` : ''}${i.preguntaCentral ? ` · centro: ${i.preguntaCentral} · ideas: ${(i.ideas ?? []).join(' / ')}` : ''} · ${i.segundos}s`);
    console.log(trozos.join(' · '));
  }
}
