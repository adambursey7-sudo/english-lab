// Los juegos de preguntas con cada tipo de lista, en un móvil de 390 px (loop «Revisión total», bloque 2): Flashcards,
// Listen and choose, Listen and write, Complete the sentence, Which preposition?, Build the phrasal verb, Word families y
// Three forms, con unidad 4, phrasal verbs, preposiciones, conectores, verbos irregulares y una de frecuencia. De cada
// pareja, una partida acertando todo y otra fallando todo. Mira lo que se da por bueno, la nota final, que cada pregunta
// tenga su bandera de avisar, que el audio que suena exista y que lo practicado suba en la sala.
// Arranca él solo un servidor de entregas con datos de mentira y la app en desarrollo (puertos 4591 y 5591).
// Uso: node scripts/flujo-juegos.mjs [juego,juego…] [lista,lista…]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fichaPin, guardarPines } from '../servidor/pines.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
const PUERTO = Number(process.env.FLUJO_PUERTO ?? 4591);
const API = `http://127.0.0.1:${PUERTO}`;
const APP = `http://127.0.0.1:${PUERTO + 1000}`;
const JUEGOS = (process.argv[2] ?? 'tarjetas,escuchar,dictado,completar,preposicion,phrasal,familias,formas').split(',');
const LISTAS = (process.argv[3] ?? 'unidad-4,phrasal-verbs,preposiciones,conectores,verbos-irregulares,frecuencia-3500').split(',');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
const resultados = [];
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); return ok; };

const dir = mkdtempSync(join(tmpdir(), 'elab-juegos-'));
mkdirSync(join(dir, 'datos'), { recursive: true });
const alumnos = [...readFileSync('src/motor/perfiles.ts', 'utf8').matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]);
guardarPines(join(dir, 'datos'), Object.fromEntries(alumnos.map((id) => [id, fichaPin(id, '1234')])));
const procesos = [
  spawn(process.execPath, ['servidor/servidor.mjs'], { env: { ...process.env, PUERTO: String(PUERTO), ENTREGAS_DIR: join(dir, 'datos'), ORIGENES_EXTRA: APP, DICCIONARIO_PRUEBA: '1' }, stdio: 'ignore' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PUERTO + 1000), '--strictPort'], { env: { ...process.env, VITE_URL_SERVIDOR: API }, stdio: 'ignore' }),
];
const acabar = (codigo) => { for (const p of procesos) p.kill(); process.exit(codigo); };
process.on('unhandledRejection', (e) => { console.error(e); acabar(1); });
for (const u of [`${API}/api/ping`, APP]) for (let i = 0; i < 80; i++) { try { if ((await fetch(u)).ok) break; } catch { /* aún no */ } await espera(250); }

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await c.addInitScript(() => localStorage.setItem('english-lab.sesion', 'aroa:1234'));
await c.addInitScript(() => { const tocar = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__ultimoAudio = this.src; return tocar.call(this).catch(() => {}); }; });
const p = await c.newPage();
const errores = [];
const audiosMal = new Set();
p.on('pageerror', (e) => errores.push(e.message));
p.on('response', (r) => { if (/\.mp3(\?|$)/.test(r.url()) && r.status() >= 400) audiosMal.add(r.url().split('/').pop()); });
await p.goto(APP, { waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForSelector('.contenido.inicio', { timeout: 20000 });

const nombres = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return { listas: Object.fromEntries(VOCABULARIO.listas.map((l) => [l.id, [l.fila, l.corto]])), juegos: Object.fromEntries(m.JUEGOS.map((g) => [g.id, g.titulo])) }; });

const aLaSala = async () => {
  if ((await p.locator('.voc-tipos').count()) === 0) {
    const atras = p.getByRole('button', { name: 'Back', exact: true });
    if (await atras.count()) await atras.click(); else await p.locator('nav button', { hasText: 'Games' }).click();
  }
  await p.waitForSelector('.voc-tipos');
};
const elegirLista = async (id) => {
  await aLaSala();
  if ((await p.locator('.voc-listas').count()) === 0) await p.locator('.voc-lista-actual').click();
  const [fila, corto] = nombres.listas[id];
  await p.getByRole('group', { name: fila === 'everyday' ? 'Everyday words' : 'Your course' }).getByRole('button', { name: corto.replace(/^Everyday /, ''), exact: true }).first().click();
};
const tarjetaDe = (titulo) => p.locator('.lista .tarjeta', { has: p.getByText(titulo, { exact: true }) });
const abrirJuego = async (titulo) => {
  await aLaSala();
  for (let i = 0; i < await p.locator('.voc-tipos button').count(); i++) {
    await p.locator('.voc-tipos button').nth(i).click();
    if (await tarjetaDe(titulo).count()) { if (await tarjetaDe(titulo).isDisabled()) return false; await tarjetaDe(titulo).click(); await p.waitForSelector('.voc-juego'); return true; }
    await p.getByRole('button', { name: 'Back', exact: true }).click();
  }
  throw new Error(`No encuentro el juego ${titulo}`);
};
const practicadas = async () => Number((await p.locator('.voc-mi-progreso').innerText()).match(/practised (\d+)/)?.[1] ?? NaN);

/** Contesta lo que haya en pantalla mirando las listas: bien o mal a propósito. Devuelve qué juego era. */
async function contestar(bien) {
  const que = await p.evaluate(async (bien) => {
    const { VOCABULARIO, nombreAudio } = await import('/src/vocabulario/datos.ts');
    const m = await import('/src/vocabulario/motor.ts');
    const F = await import('/src/vocabulario/formas.ts');
    const txt = (s) => document.querySelector(s)?.textContent ?? '';
    const enunciado = txt('.voc-pregunta > .silencio');
    const todas = VOCABULARIO.palabras;
    const opciones = () => [...document.querySelectorAll('.voc-opcion')];
    const boton = (t) => opciones().find((b) => b.textContent === t);
    const oido = window.__ultimoAudio ?? '';
    const suena = (q) => oido.includes(`/${nombreAudio(q)}.mp3`);
    if (/flip the card/.test(enunciado)) { document.querySelector('.voc-pregunta > .btn').click(); await new Promise((r) => setTimeout(r, 60)); document.querySelectorAll('.voc-pregunta .fila-botones .btn')[bien ? 1 : 0].click(); return { juego: 'tarjetas' }; }
    if (/Write it in English/.test(enunciado)) {
      const es = txt('.voc-significado');
      return { juego: 'dictado', escribir: bien ? todas.filter((q) => q.es === es).sort((a, b) => suena(b) - suena(a)).map((q) => q.dice) : ['zzz'] };
    }
    if (/Build the phrasal/.test(enunciado)) {
      const es = txt('.voc-significado');
      const z = m.piezasPhrasal(todas.find((q) => q.tipo === 'pv' && q.es === es && boton(m.piezasPhrasal(q).verbo) && boton(m.piezasPhrasal(q).particula)));
      const [v, x] = document.querySelectorAll('.voc-columna');
      [...v.children].find((b) => b.textContent === z.verbo).click();
      await new Promise((r) => setTimeout(r, 60));
      [...x.children].find((b) => (b.textContent === z.particula) === bien).click();
      return { juego: 'phrasal' };
    }
    if (/past participle/.test(enunciado)) { const q = todas.find((x) => x.formas && x.dice === txt('.voc-grande')); return { juego: 'formas', formas: bien ? q.formas.map((f) => m.variantes(f).at(-1)) : [m.variantes(q.formas[0])[0], 'zzz'] }; }
    if (/did you hear/.test(enunciado)) {
      // La buena es la palabra cuyo audio acaba de sonar.
      const buena = opciones().find((b) => todas.some((q) => q.dice === b.textContent && suena(q)));
      if (!buena) return { juego: 'escuchar', error: `No sé qué sonó: ${oido} · ${opciones().map((b) => b.textContent).join(', ')}` };
      (bien ? buena : opciones().find((b) => b !== buena)).click();
      return { juego: 'escuchar' };
    }
    const frase = txt('.voc-frase');
    const prep = /preposition/.test(enunciado);
    const q = todas.find((x) => (prep ? x.tipo === 'prep' && m.fraseSinPreposicion(x) === frase : m.fraseConHueco(x) === frase));
    if (!q) return { juego: '?', error: `No encuentro la palabra de «${frase}» (${enunciado})` };
    const buenas = prep ? m.preposicionesDe(q) : q.formas ? [m.tapada(q)] : [q.dice, F.respuesta(q)];
    // Al principio de la frase la opción va con mayúscula (Even though): se compara sin mayúsculas.
    const minus = buenas.map((x) => x.toLowerCase());
    const elegida = opciones().find((b) => minus.includes(b.textContent.toLowerCase()) === bien);
    if (!elegida) return { juego: '?', error: `Sin opción ${bien ? 'buena' : 'mala'}: «${frase}» · ${opciones().map((b) => b.textContent).join(', ')} · buenas ${buenas.join(', ')}` };
    elegida.click();
    return { juego: prep ? 'preposicion' : /family/.test(enunciado) ? 'familias' : 'completar' };
  }, bien);
  if (que.error) return que;
  if (que.formas) { const [a, b] = await p.locator('.voc-formas input').all(); await a.fill(que.formas[0]); await b.fill(que.formas[1]); await p.locator('.voc-escribir .btn[type=submit]').click(); }
  if (que.escribir) { await p.locator('.voc-escribir input').fill(que.escribir[0]); await p.locator('.voc-escribir .btn[type=submit]').click(); }
  if (que.juego !== 'tarjetas') {
    const estado = await p.locator('.voc-respuesta').getAttribute('class');
    que.corregida = estado.includes('ok') === bien;
    que.respuesta = (await p.locator('.voc-respuesta').innerText()).replace(/\n/g, ' · ').slice(0, 160);
  } else que.corregida = true;
  return que;
}

await p.locator('nav button', { hasText: 'Games' }).click();
for (const lista of LISTAS) {
  await elegirLista(lista);
  for (const juego of JUEGOS) {
    const titulo = nombres.juegos[juego];
    for (const bien of [true, false]) {
      const antes = await (async () => { await aLaSala(); return practicadas(); })();
      if (!(await abrirJuego(titulo))) { if (bien) console.log(`· ${titulo} con ${lista}: no se juega (apagado)`); break; }
      let preguntas = 0, sinBandera = 0;
      const malas = [];
      for (; preguntas < 30 && (await p.locator('.nota-grande').count()) === 0; preguntas++) {
        const r = await contestar(bien);
        if (r.error) { malas.push(r.error); break; }
        if (!r.corregida) malas.push(`${bien ? 'buena dada por mala' : 'mala dada por buena'}: ${r.respuesta}`);
        if (r.juego !== 'tarjetas') {
          // La bandera sale con la corrección, dentro de la respuesta.
          if ((await p.locator('.voc-respuesta .bandera').count()) === 0) { sinBandera++; if (sinBandera === 1) console.log('   sin bandera:', (await p.locator('.voc-juego').innerHTML()).slice(0, 600)); }
          await p.locator('.voc-juego > .btn').click();
        } else await espera(60);
      }
      const nota = (await p.locator('.cifra').innerText().catch(() => 'no termina')).replace(/\s+/g, ' ');
      const [hechas, total] = nota.split(' of ').map(Number);
      const notaBien = bien ? hechas === total : hechas === 0;
      await p.getByRole('button', { name: 'See the games' }).click().catch(() => {});
      await aLaSala();
      const despues = await practicadas();
      const ok = prueba(`${titulo} · ${lista} · ${bien ? 'acertando' : 'fallando'}`, malas.length === 0 && notaBien && sinBandera === 0 && despues >= antes,
        `${nota}${malas.length ? ` · ${malas.slice(0, 2).join(' | ')}` : ''}${sinBandera ? ` · ${sinBandera} sin bandera` : ''}${despues < antes ? ' · lo practicado no sube' : ''}`);
      resultados.push({ juego, lista, bien, ok, nota, malas });
      if (!ok && malas.length) { await p.getByRole('button', { name: 'Exit' }).click().catch(() => {}); await aLaSala().catch(() => {}); }
    }
  }
}
prueba('Todo el audio que sonó existe', audiosMal.size === 0, [...audiosMal].slice(0, 10).join(', '));
const raros = errores.filter((e) => !/Failed to load resource|ERR_CONNECTION|play\(\)/.test(e));
prueba('Sin errores en la página', raros.length === 0, [...new Set(raros)].join(' | ').slice(0, 400));
console.log(`\n${resultados.length} partidas, ${resultados.filter((r) => !r.ok).length} con fallo.`);
await navegador.close();
acabar(fallos ? 1 : 0);
