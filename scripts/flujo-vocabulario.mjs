// Recorre el vocabulario en un móvil de 390 px: inicio con la ronda y la clasificación, la ronda del día con fallos, los
// once juegos y los permisos. Arranca él solo un servidor de entregas con datos de mentira y la app en desarrollo.
// Uso: node scripts/flujo-vocabulario.mjs <carpeta-capturas>     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const salida = process.argv[2];
if (!salida) throw new Error('Falta la carpeta de las capturas.');
mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
const API = 'http://127.0.0.1:4391';
const APP = 'http://127.0.0.1:5391';
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); };

// Todos los alumnos con PIN 1234, solo aquí: la huella se cambia al vuelo y el código no se toca.
const conPin = (t) => t.replace(/(\{\s*(?:"?id"?):\s*['"]([a-z0-9-]+)['"][^}]*?pin:\s*['"])[0-9a-f]{64}/g, (_, antes, id) => antes + createHash('sha256').update(`english-lab:${id}:1234`).digest('hex'));
const dir = mkdtempSync(join(tmpdir(), 'elab-vocab-'));
writeFileSync(join(dir, 'perfiles.ts'), conPin(readFileSync('src/motor/perfiles.ts', 'utf8')));
const procesos = [
  spawn(process.execPath, ['servidor/servidor.mjs'], { env: { ...process.env, PUERTO: '4391', ENTREGAS_DIR: join(dir, 'datos'), PERFILES_TS: join(dir, 'perfiles.ts'), ORIGENES_EXTRA: APP, DICCIONARIO_PRUEBA: '1' }, stdio: 'ignore' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5391', '--strictPort'], { env: { ...process.env, VITE_URL_SERVIDOR: API }, stdio: 'ignore' }),
];
const acabar = (codigo) => { for (const p of procesos) p.kill(); process.exit(codigo); };
process.on('unhandledRejection', (e) => { console.error(e); acabar(1); });
for (const u of [`${API}/api/ping`, APP]) for (let i = 0; i < 80; i++) { try { if ((await fetch(u)).ok) break; } catch { /* aún no */ } await espera(250); }

const ronda = (alumno, n, aciertos) => fetch(`${API}/api/vocabulario`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Alumno': alumno, 'X-Pin': '1234' }, body: JSON.stringify({ id: `prueba${alumno.replace(/-/g, '')}${n}`, fecha: new Date().toISOString(), juego: 'ronda', aciertos, total: 10 }) });
await ronda('josito', 1, 9); await ronda('josito', 2, 8); await ronda('laurita', 1, 7); await ronda('maria', 1, 7);

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const errores = [];
async function movil(alumno, opciones = {}) {
  const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, ...opciones });
  if (alumno) await c.addInitScript((a) => localStorage.setItem('english-lab.sesion', `${a}:1234`), alumno);
  await c.route('**/src/motor/perfiles.ts*', async (r) => { const x = await r.fetch(); await r.fulfill({ response: x, body: conPin(await x.text()) }); });
  const p = await c.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await p.goto(APP, { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
  if (!alumno) await p.getByRole('button', { name: /sin cuenta|invitado/i }).first().click();
  await p.waitForSelector('.contenido.inicio', { timeout: 20000 });
  return p;
}
const foto = async (p, n, entera = false) => { await p.waitForTimeout(450); await p.screenshot({ path: join(salida, `${n}.jpg`), type: 'jpeg', quality: 80, fullPage: entera }); };
const cabe = async (p, donde) => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (d > 1) prueba(`Cabe en el móvil (${donde})`, false, `${d} px de más`); };

/** Contesta lo que haya en pantalla mirando las listas: bien o mal a propósito. */
async function contestar(p, bien) {
  const que = await p.evaluate(async (bien) => {
    const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
    const m = await import('/src/vocabulario/motor.ts');
    const txt = (s) => document.querySelector(s)?.textContent ?? '';
    const enunciado = txt('.voc-pregunta > .silencio');
    const todas = VOCABULARIO.palabras;
    const boton = (t) => [...document.querySelectorAll('.voc-opcion')].find((b) => b.textContent === t);
    if (/dale la vuelta/.test(enunciado)) { document.querySelector('.voc-pregunta > .btn').click(); await new Promise((r) => setTimeout(r, 60)); document.querySelectorAll('.voc-pregunta .fila-botones .btn')[bien ? 1 : 0].click(); return { juego: 'tarjetas' }; }
    if (/Escríbela/.test(enunciado)) { const es = txt('.voc-significado'); return { juego: 'dictado', escribir: bien ? todas.filter((q) => q.es === es).map((q) => q.dice) : ['zzz'] }; }
    if (/Monta/.test(enunciado)) {
      const es = txt('.voc-significado');
      const z = m.piezasPhrasal(todas.find((q) => q.tipo === 'pv' && q.es === es && boton(m.piezasPhrasal(q).verbo) && boton(m.piezasPhrasal(q).particula)));
      const [v, x] = document.querySelectorAll('.voc-columna');
      [...v.children].find((b) => b.textContent === z.verbo).click();
      await new Promise((r) => setTimeout(r, 60));
      [...x.children].find((b) => (b.textContent === z.particula) === bien).click();
      return { juego: 'phrasal' };
    }
    if (/has oído/.test(enunciado)) { document.querySelector('.voc-pregunta .voc-opcion').click(); return { juego: 'escuchar', azar: true }; }
    const frase = txt('.voc-frase');
    const prep = /preposición/.test(enunciado);
    const q = todas.find((x) => (prep ? x.tipo === 'prep' && m.fraseSinPreposicion(x) === frase : m.fraseConHueco(x) === frase));
    const buenas = prep ? m.preposicionesDe(q) : [q.dice];
    [...document.querySelectorAll('.voc-opcion')].find((b) => buenas.includes(b.textContent) === bien).click();
    return { juego: prep ? 'preposicion' : /familia/.test(enunciado) ? 'familias' : 'completar' };
  }, bien);
  if (que.escribir) { await p.locator('.voc-escribir input').fill(que.escribir[0]); await p.locator('.voc-escribir .btn[type=submit]').click(); }
  if (que.juego !== 'tarjetas') {
    const estado = await p.locator('.voc-respuesta').getAttribute('class');
    if (!que.azar && estado.includes('ok') !== bien) prueba(`Corrige bien (${que.juego})`, false, await p.locator('.voc-juego').innerText());
  }
  return que.juego;
}
const seguir = (p) => p.locator('.voc-juego > .btn').click();

// ---- 1. Inicio de una alumna de PAU ----
const p = await movil('aroa');
await p.waitForSelector('.voc-tabla li');
await foto(p, '1-inicio');
await cabe(p, 'inicio');
const filas = () => p.locator('.voc-tabla li').allInnerTexts();
let f = await filas();
prueba('La clasificación sale en el inicio, ordenada', f.length === 3 && /Josito/.test(f[0]) && /17/.test(f[0]), f.join(' | ').replace(/\n/g, ' '));
prueba('Empatadas, el mismo puesto', f[1].startsWith('2') && f[2].startsWith('2'));

// ---- 2. Ronda del día: 10 palabras, dos falladas que vuelven ----
await p.locator('.voc-ronda .btn').first().click();
const vistos = new Set();
let vueltas = 0;
for (; vueltas < 30 && (await p.locator('.nota-grande').count()) === 0; vueltas++) {
  const j = await contestar(p, vueltas !== 1 && vueltas !== 3);
  if (!vistos.has(j)) await foto(p, `2-ronda-${j}`);
  vistos.add(j);
  await cabe(p, `ronda ${j}`);
  await seguir(p);
}
const nota = (await p.locator('.cifra').innerText()).replace(/\s+/g, ' ');
const buenas = Number(nota.split(' ')[0]);
prueba('La ronda es de 10 y las falladas vuelven a salir', nota.includes('de 10') && vueltas === 20 - buenas, `${nota}, ${vueltas} preguntas, juegos: ${[...vistos].join(', ')}`);
await foto(p, '3-fin-de-ronda');
await p.getByRole('button', { name: 'Volver al inicio' }).click();
await p.waitForFunction((n) => [...document.querySelectorAll('.voc-tabla li.yo')].some((x) => x.textContent.includes('Aroa') && x.textContent.endsWith(String(n))), buenas, { timeout: 10000 }).catch(() => {});
f = await filas();
prueba('Sus puntos suben a la clasificación', f.some((x) => /Aroa \(tú\)/.test(x) && x.trim().endsWith(String(buenas))), f.join(' | ').replace(/\n/g, ' '));
prueba('El inicio cuenta las palabras vistas', /Has visto 10 de 395/.test(await p.locator('.voc-ronda').innerText()));
await foto(p, '4-inicio-despues');

// ---- 2b. Cierra la app a media ronda ----
await p.locator('.voc-ronda .btn').first().click();
await contestar(p, false); await seguir(p);
let media = 0;
for (let i = 0; i < 2; i++) { await contestar(p, true); if ((await p.locator('.voc-respuesta').getAttribute('class')).includes('ok')) media++; await seguir(p); }
await p.reload({ waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForFunction((n) => document.querySelector('.voc-tabla li.yo b')?.textContent === String(n), buenas + media, { timeout: 10000 }).catch(() => {});
prueba('Cerrar la app a media ronda no pierde los puntos', (await p.locator('.voc-tabla li.yo b').innerText()) === String(buenas + media), `${buenas} + ${media}`);

// ---- 3. La sala: los once juegos ----
await p.getByRole('button', { name: 'Ver los juegos' }).click();
await foto(p, '5-sala', true);
prueba('La sala tiene los once juegos', (await p.locator('.lista .tarjeta').count()) === 11);
const esperado = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.listas.map((l) => [l.corto, m.JUEGOS.map((g) => l.palabras.filter((x) => m.sirve(g.id, x)).length < 4)]); });
for (const [corto, apagados] of esperado) {
  await p.getByRole('button', { name: corto, exact: true }).click();
  const hay = await p.locator('.lista .tarjeta').evaluateAll((bs) => bs.map((b) => b.disabled));
  prueba(`Juegos apagados en «${corto}» solo si no hay palabras`, JSON.stringify(hay) === JSON.stringify(apagados), `${hay.filter(Boolean).length} apagados`);
}
await p.getByRole('button', { name: 'Todas', exact: true }).click();
for (const titulo of await p.locator('.lista .tarjeta b').allInnerTexts()) {
  await p.locator('.lista .tarjeta', { has: p.getByText(titulo, { exact: true }) }).click();
  await p.waitForSelector('.voc-juego');
  if (titulo === 'Emparejar' || titulo === 'Parejas') {
    await foto(p, `6-${titulo}`);
    const pares = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.palabras.map((q) => [q.dice, m.primera(q)]); });
    if (titulo === 'Emparejar') {
      const en = p.locator('.voc-columna').nth(0).locator('button');
      const es = p.locator('.voc-columna').nth(1).locator('button');
      const textos = await es.allInnerTexts();
      for (const [i, t] of (await en.allInnerTexts()).entries()) { await en.nth(i).click(); await es.nth(textos.findIndex((x) => pares.some(([a, b]) => a === t && b === x))).click(); }
    } else {
      const cartas = p.locator('.voc-carta');
      const n = await cartas.count();
      const texto = [];
      for (let i = 0; i < n; i += 2) { for (const k of [i, i + 1]) { await cartas.nth(k).click(); texto[k] = await cartas.nth(k).innerText(); } if (i === 2) await foto(p, '6-Parejas-abiertas'); await p.waitForTimeout(1250); }
      for (let i = 0; i < n; i++) {
        if ((await cartas.nth(i).getAttribute('class')).includes('ok')) continue;
        const k = texto.findIndex((x, y) => y !== i && pares.some(([a, b]) => (a === texto[i] && b === x) || (b === texto[i] && a === x)));
        await cartas.nth(i).click(); await cartas.nth(k).click(); await p.waitForTimeout(120);
      }
    }
    await seguir(p);
  } else if (titulo === 'Contrarreloj') {
    for (let i = 0; i < 3; i++) { await p.locator('.voc-opcion').first().click(); if (i === 1) await foto(p, '6-Contrarreloj'); await p.waitForTimeout(1150); }
    prueba('El contrarreloj baja', Number.parseInt(await p.locator('.voc-marcador b').innerText(), 10) < 60);
    await p.getByRole('button', { name: 'Salir' }).click();
    continue;
  } else if (titulo === 'La escalada') {
    // Elige la buena o una mala mirando las listas y espera a que salga la pregunta siguiente (o la cima).
    const responder = async (bien) => {
      await p.evaluate(async (bien) => {
        const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
        const m = await import('/src/vocabulario/motor.ts');
        const es = document.querySelector('.voc-significado').textContent;
        const buenas = VOCABULARIO.palabras.filter((q) => m.primera(q) === es).map((q) => q.dice);
        [...document.querySelectorAll('.voc-opcion')].find((b) => buenas.includes(b.textContent) === bien).click();
      }, bien);
      await p.waitForFunction(() => !document.querySelector('.voc-opcion:disabled'), null, { timeout: 5000 });
    };
    const metros = async () => Number.parseInt(await p.locator('.voc-marcador b').innerText(), 10);
    const alturas = [];
    // Cuatro bien (campamento), un fallo que no baja, sube uno, baja uno y otro fallo que tampoco pasa del campamento.
    for (const [i, bien] of [true, true, true, true, false, true, false, false].entries()) {
      await responder(bien);
      alturas.push(await metros());
      if (i === 2) await foto(p, '6-La-escalada');
      if (i === 6) await foto(p, '6-La-escalada-fallo');
      await cabe(p, titulo);
    }
    prueba('La escalada sube con los aciertos y baja con los fallos, sin pasar del campamento', alturas.join() === '100,200,300,400,400,500,400,400', alturas.join(' '));
    prueba('La escalada avisa de cuál era la buena', /^Era «.+»: .+\. El campamento te sujeta/.test(await p.locator('.voc-aviso').innerText()), await p.locator('.voc-aviso').innerText());
    for (let i = 0; i < 12 && (await p.locator('.voc-opcion').count()) > 0; i++) await responder(true);
    prueba('La escalada llega a la cima', /Cima.*1000 metros/.test(await p.locator('.voc-respuesta').innerText().catch(() => '')) && /en 14 preguntas/.test(await p.locator('.voc-respuesta').innerText()));
    await foto(p, '6-La-escalada-cima');
    await seguir(p);
  } else {
    for (let i = 0; i < 25 && (await p.locator('.nota-grande').count()) === 0; i++) {
      if (titulo === 'Tarjetas' && i === 0) await foto(p, '6-Tarjetas');
      const j = await contestar(p, true);
      if (i === 0 && j !== 'tarjetas') await foto(p, `6-${j}`);
      await cabe(p, titulo);
      if (j !== 'tarjetas') await seguir(p); else await p.waitForTimeout(60);
    }
  }
  const fin = (await p.locator('.cifra').innerText().catch(() => 'no termina')).replace(/\s+/g, ' ');
  prueba(`Juego terminado: ${titulo}`, /^\d+ de \d+$/.test(fin), fin);
  await p.getByRole('button', { name: 'Ver los juegos' }).click();
}

// ---- 4. El audio existe para todas ----
const faltan = await p.evaluate(async () => { const { VOCABULARIO, nombreAudio } = await import('/src/vocabulario/datos.ts'); const n = [...new Set(VOCABULARIO.palabras.map(nombreAudio))]; const r = await Promise.all(n.map(async (x) => { const q = await fetch(`/vocab/${x}.mp3`, { method: 'HEAD' }); return (q.headers.get('content-type') ?? '').startsWith('audio') ? '' : x; })); return r.filter(Boolean); });
prueba('Todas las palabras tienen su audio', faltan.length === 0, faltan.join(', '));

// ---- 5. Quién ve qué ----
const c1 = await movil('eduardo');
await c1.waitForTimeout(800);
prueba('Un alumno de C1 entra en C1, con su clasificación', (await c1.locator('.voc-ronda').count()) === 0 && /C1/.test(await c1.locator('.voc-tabla h2').innerText()));
const examenes = await c1.locator('.fichas[aria-label="Examen"] .ficha').allInnerTexts();
prueba('Puede entrar en todos los exámenes, el suyo primero', examenes.length === 6 && /C1/.test(examenes[0]), examenes.join(' | '));
await cabe(c1, 'inicio con todos los exámenes');
await foto(c1, '7-inicio-c1');
await c1.locator('.fichas .ficha', { hasText: 'PAU' }).first().click();
await c1.waitForSelector('.voc-tabla li');
prueba('Y en la PAU ve el vocabulario y su clasificación', (await c1.locator('.voc-ronda').count()) === 1 && /Josito/.test(await c1.locator('.voc-tabla').innerText()));
await foto(c1, '7-c1-en-pau');
const invitado = await movil(null);
prueba('El invitado no ve ni vocabulario ni clasificación', (await invitado.locator('.voc-ronda, .voc-tabla').count()) === 0);
const profe = await movil('adam');
await profe.locator('.fichas .ficha', { hasText: 'PAU' }).first().click();
await profe.waitForSelector('.voc-tabla li');
prueba('Adam, en PAU, ve la clasificación y el vocabulario', (await profe.locator('.voc-tabla li').count()) === 4 && (await profe.locator('.voc-ronda').count()) === 1);
const oscuro = await movil('aroa', { colorScheme: 'dark' });
await oscuro.waitForSelector('.voc-tabla li');
await foto(oscuro, '8-inicio-oscuro');

// ---- 6. Con el PC de Adam apagado ----
procesos[0].kill();
const sinPc = await movil('maria');
await sinPc.waitForFunction(() => /No se ha podido/.test(document.querySelector('.voc-tabla')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
prueba('Con el PC apagado lo dice y se puede jugar', /subirán solos/.test(await sinPc.locator('.voc-tabla').innerText()) && (await sinPc.locator('.voc-ronda .btn').first().isEnabled()));

const raros = errores.filter((e) => !/Failed to load resource|ERR_CONNECTION/.test(e));
prueba('Sin errores en la página', raros.length === 0, [...new Set(raros)].join(' | ').slice(0, 600));
await navegador.close();
console.log(fallos ? `\n${fallos} prueba(s) con fallo.` : '\nTodo bien.');
acabar(fallos ? 1 : 0);
