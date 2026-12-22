// Recorre el vocabulario en un móvil de 390 px: inicio con la ronda y la clasificación, la ronda del día con fallos, los
// dieciséis juegos y los permisos. Arranca él solo un servidor de entregas con datos de mentira y la app en desarrollo.
// Uso: node scripts/flujo-vocabulario.mjs <carpeta-capturas>     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fichaPin, guardarPines } from '../servidor/pines.mjs';

const salida = process.argv[2];
if (!salida) throw new Error('Falta la carpeta de las capturas.');
mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
// Otros puertos con FLUJO_PUERTO=<n> (servidor en n, app en n+1000): para que dos copias se puedan probar a la vez.
const PUERTO = Number(process.env.FLUJO_PUERTO ?? 4391);
const API = `http://127.0.0.1:${PUERTO}`;
const APP = `http://127.0.0.1:${PUERTO + 1000}`;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); };

// Todos los alumnos con PIN 1234, solo aquí: los PIN van en la carpeta de datos del servidor de mentira, como en el de verdad.
const dir = mkdtempSync(join(tmpdir(), 'elab-vocab-'));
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

const ronda = (alumno, n, aciertos) => fetch(`${API}/api/vocabulario`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Alumno': alumno, 'X-Pin': '1234' }, body: JSON.stringify({ id: `prueba${alumno.replace(/-/g, '')}${n}`, fecha: new Date().toISOString(), juego: 'ronda', aciertos, total: 10 }) });
await ronda('josito', 1, 9); await ronda('josito', 2, 8); await ronda('laurita', 1, 7); await ronda('maria', 1, 7);

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const errores = [];
async function movil(alumno, opciones = {}) {
  const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, ...opciones });
  if (alumno) await c.addInitScript((a) => localStorage.setItem('english-lab.sesion', `${a}:1234`), alumno);
  // El dictado mira qué mp3 sonó: se apunta cada vez que la app manda sonar un audio.
  await c.addInitScript(() => { const tocar = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__ultimoAudio = this.src; return tocar.call(this); }; });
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
    const { VOCABULARIO, nombreAudio } = await import('/src/vocabulario/datos.ts');
    const m = await import('/src/vocabulario/motor.ts');
    const txt = (s) => document.querySelector(s)?.textContent ?? '';
    const enunciado = txt('.voc-pregunta > .silencio');
    const todas = VOCABULARIO.palabras;
    const boton = (t) => [...document.querySelectorAll('.voc-opcion')].find((b) => b.textContent === t);
    if (/flip the card/.test(enunciado)) { document.querySelector('.voc-pregunta > .btn').click(); await new Promise((r) => setTimeout(r, 60)); document.querySelectorAll('.voc-pregunta .fila-botones .btn')[bien ? 1 : 0].click(); return { juego: 'tarjetas' }; }
    if (/Write it in English/.test(enunciado)) {
      // Dos palabras pueden tener la misma traducción (pick up / collect: «recoger»): vale la del último audio que sonó.
      const es = txt('.voc-significado');
      const oido = window.__ultimoAudio ?? '';
      const suena = (q) => oido.includes(`/${nombreAudio(q)}.mp3`);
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
    if (/did you hear/.test(enunciado)) { document.querySelector('.voc-pregunta .voc-opcion').click(); return { juego: 'escuchar', azar: true }; }
    const frase = txt('.voc-frase');
    const prep = /preposition/.test(enunciado);
    const q = todas.find((x) => (prep ? x.tipo === 'prep' && m.fraseSinPreposicion(x) === frase : m.fraseConHueco(x) === frase));
    // La frase pide la forma que encaja (announce → announced): la da la propia app.
    const F = await import('/src/vocabulario/formas.ts');
    const buenas = prep ? m.preposicionesDe(q) : q.formas ? [m.tapada(q)] : [q.dice, F.respuesta(q)];
    const elegida = [...document.querySelectorAll('.voc-opcion')].find((b) => buenas.includes(b.textContent) === bien);
    if (!elegida) throw new Error(`No encuentro la ${bien ? 'buena' : 'mala'}: «${frase}» · ${enunciado} · opciones ${[...document.querySelectorAll('.voc-opcion')].map((b) => b.textContent).join(', ')} · buenas ${buenas.join(', ')} · palabra ${q?.id}`);
    elegida.click();
    return { juego: prep ? 'preposicion' : /family/.test(enunciado) ? 'familias' : 'completar' };
  }, bien);
  if (que.formas) { const [a, b] = await p.locator('.voc-formas input').all(); await a.fill(que.formas[0]); await b.fill(que.formas[1]); await p.locator('.voc-escribir .btn[type=submit]').click(); }
  if (que.escribir) { await p.locator('.voc-escribir input').fill(que.escribir[0]); await p.locator('.voc-escribir .btn[type=submit]').click(); }
  if (que.juego !== 'tarjetas') {
    const estado = await p.locator('.voc-respuesta').getAttribute('class');
    if (!que.azar && estado.includes('ok') !== bien) prueba(`Corrige bien (${que.juego})`, false, await p.locator('.voc-juego').innerText());
  }
  return que.juego;
}
const seguir = (p) => p.locator('.voc-juego > .btn').click();
/** La clasificación que se ve (podio y lista), como «puesto nombre puntos», con « yo» en la propia. */
const tablaDe = (p) => p.evaluate(() => {
  const podio = [...document.querySelectorAll('.clas-escalon')].map((e) => { const s = e.querySelectorAll(':scope > span'); return { puesto: Number(s[2].textContent), nombre: e.querySelector('b').textContent, puntos: s[1].textContent, yo: e.classList.contains('yo') }; });
  const lista = [...document.querySelectorAll('.clas-lista li')].map((li) => ({ puesto: Number(li.querySelector('.voc-puesto').textContent), nombre: li.querySelector('.clas-nombre').firstChild.textContent, puntos: li.querySelector('.clas-derecha b').textContent, yo: li.classList.contains('yo') }));
  return [...podio.sort((a, b) => a.puesto - b.puesto), ...lista].map((x) => `${x.puesto} ${x.nombre} ${x.puntos}${x.yo ? ' yo' : ''}`);
});
/** 10 puntos por cada día con 5 preguntas o más (servidor/clasificacion.mjs). */
const BONO = 10;

// ---- 0. Entrar: el PIN lo comprueba el servidor ----
{
  const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  const e = await c.newPage();
  e.on('pageerror', (x) => errores.push(x.message));
  await e.goto(APP, { waitUntil: 'domcontentloaded' });
  await e.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
  await e.locator('#buscar-usuario').fill('aroa');
  await e.getByRole('button', { name: 'Buscar' }).click();
  const teclear = async (pin) => { for (const cifra of pin) await e.locator('.teclado button', { hasText: cifra }).click(); };
  await teclear('9876');
  await e.waitForFunction(() => /Ese no es/.test(document.querySelector('.aviso-pin')?.textContent ?? ''), null, { timeout: 8000 }).catch(() => {});
  prueba('Un PIN que no es el suyo no entra', /Ese no es/.test(await e.locator('.aviso-pin').innerText()) && (await e.locator('.contenido.inicio').count()) === 0);
  await foto(e, '0-pin-malo');
  await teclear('1234');
  await e.waitForSelector('.contenido.inicio', { timeout: 10000 }).catch(() => {});
  prueba('Con su PIN entra y se queda dentro', (await e.locator('.contenido.inicio').count()) === 1 && (await e.evaluate(() => localStorage.getItem('english-lab.sesion'))) === 'aroa:1234');
  prueba('La app que llega al móvil no lleva ninguna huella de PIN', !/[0-9a-f]{64}/.test(await (await fetch(`${APP}/src/motor/perfiles.ts`)).text()));
  // Un móvil que se quedó con el PIN de antes: al abrir la app se le saca y se le explica.
  await e.evaluate(() => localStorage.setItem('english-lab.sesion', 'aroa:0001'));
  await e.reload({ waitUntil: 'domcontentloaded' });
  await e.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
  await e.waitForSelector('#buscar-usuario', { timeout: 10000 }).catch(() => {});
  prueba('Con el PIN antiguo guardado, se le pide el nuevo', /Tu PIN ha cambiado/.test(await e.locator('.contenido').innerText()) && (await e.evaluate(() => localStorage.getItem('english-lab.sesion'))) === null);
  await foto(e, '0-pin-cambiado');
  await cabe(e, 'entrada');
  await c.close();
}

// ---- 1. Inicio de una alumna de PAU ----
const p = await movil('aroa');
await p.waitForSelector('.clas-escalon');
await foto(p, '1-inicio');
await cabe(p, 'inicio');
const filas = () => tablaDe(p);
let f = await filas();
prueba('La clasificación sale en el inicio, ordenada, con el bono del día', f.length === 3 && f[0] === `1 Josito ${17 + BONO}`, f.join(' | '));
prueba('Empatadas, el mismo puesto', f[1].startsWith('2') && f[2].startsWith('2'));
prueba('Quien aún no está en la lista sabe cómo entrar', /get on the list/.test(await p.locator('.clas-aviso').innerText()));
// Las otras vistas: quién más mejora, el trimestre, sus insignias, por destreza y la montaña.
for (const [vista, foto1] of [['Most improved', '1b-mejora'], ['This term', '1c-trimestre'], ['My badges', '1d-insignias']]) {
  await p.locator('.clas-vistas button', { hasText: vista }).click();
  await foto(p, foto1);
  await cabe(p, vista);
}
prueba('Las insignias salen con lo que falta', (await p.locator('.clas-insignias li').count()) === 10 && /of 5/.test(await p.locator('.clas-insignias').innerText()));
await p.locator('.clas-vistas button', { hasText: 'This week' }).click();
await p.locator('.clas-cats button', { hasText: 'Vocabulary' }).click();
prueba('Por destreza: el vocabulario sin el bono', (await filas())[0] === '1 Josito 17', (await filas()).join(' | '));
await p.locator('.clas-cats button', { hasText: 'Listening' }).click();
prueba('Una destreza sin puntos lo dice', /No listening points/.test(await p.locator('.voc-tabla').innerText()));
await p.locator('.clas-cats button', { hasText: 'All' }).click();
await p.getByRole('button', { name: 'Show the climb' }).click();
prueba('La montaña pone a todos', (await p.locator('.clas-montana circle').count()) === 3);
await foto(p, '1e-montana');
await p.getByRole('button', { name: 'Show the podium' }).click();

// ---- 2. Ronda del día: 10 palabras, dos falladas que vuelven ----
// Desde la sala recogida (22/12) la ronda está en Games, no en el inicio.
if ((await p.locator('.voc-ronda').count()) === 0) { await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-ronda'); }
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
prueba('La ronda es de 10 y las falladas vuelven a salir', nota.includes('of 10') && vueltas === 20 - buenas, `${nota}, ${vueltas} preguntas, juegos: ${[...vistos].join(', ')}`);
prueba('Al acabar la ronda dice cuánto ha subido el Teide', /^⛰️ \+\d[\d,]* m up the Teide/.test(await p.locator('.voc-subida').innerText().catch(() => '')));
await foto(p, '3-fin-de-ronda');
await p.getByRole('button', { name: 'Back to home' }).click();
const misPuntos = async () => (await filas()).find((x) => x.endsWith(' yo'))?.split(' ').at(-2);
for (let i = 0; i < 40 && (await misPuntos()) !== String(buenas + BONO); i++) await p.waitForTimeout(250);
f = await filas();
prueba('Sus puntos suben a la clasificación, con los 10 del día', f.some((x) => x.includes('Aroa') && x.endsWith(`${buenas + BONO} yo`)), f.join(' | '));
prueba('Y le dice cuánto le falta o cuánto saca', /to pass|ahead of|first/.test(await p.locator('.clas-aviso').innerText()), await p.locator('.clas-aviso').innerText());
// Sin el total de palabras: lo de hoy (hasta 10) y los metros del Teide de la semana (25 por acierto, de cualquier lista).
const aGames = async () => { if ((await p.locator('.voc-ronda').count()) === 0) { await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-ronda'); } };
await aGames();
const tarjeta = await p.locator('.voc-ronda').innerText();
const bienHoy = await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem('english-lab.vocabulario-dias:aroa') ?? '{}')).reduce((s, d) => s + d.bien, 0));
prueba('La ronda (en Games) enseña lo de hoy y el Teide, sin el total de palabras',
  bienHoy >= buenas && new RegExp(`Today: ${Math.min(10, bienHoy)} of 10`).test(tarjeta) && tarjeta.includes(`${(bienHoy * 25).toLocaleString('en-GB')} m this week`) && !/seen|of \d{3,}/.test(tarjeta) && (await p.locator('.voc-ronda .escalador').count()) === 1,
  tarjeta.replace(/\n/g, ' · '));
prueba('Con la barra de hoy a medias dice «Keep going»; llena, «Start»', (await p.locator('.voc-ronda .btn').first().innerText()) === (bienHoy < 10 ? 'Keep going' : 'Start'));
await p.locator('.voc-ronda').scrollIntoViewIfNeeded();
await foto(p, '4-inicio-despues');

// ---- 2a. «My words»: el registro, desde el inicio ----
await p.locator('.voc-ronda').getByRole('button', { name: 'My words' }).click();
await p.waitForSelector('.voc-registro');
const reg = await p.locator('.voc-registro').innerText();
prueba('«My words» enseña las que tocan, las difíciles y por tipo', /Due today/.test(reg) && /Hardest for you/.test(reg) && /missed 1 time/.test(reg) && /By type/.test(reg) && /By list/.test(reg) && /Learnt per week/.test(reg), reg.slice(0, 200).replace(/\n/g, ' · '));
await foto(p, '4b-my-words', true);
await cabe(p, 'My words');
await p.getByRole('button', { name: 'Back' }).click();
await p.waitForSelector('.voc-ronda, .contenido.inicio');
prueba('Desde «My words», «Back» vuelve a donde estaba', (await p.locator('.voc-ronda').count()) > 0);

// ---- 2b. Cierra la app a media ronda ----
await aGames();
await p.locator('.voc-ronda .btn').first().click();
await contestar(p, false); await seguir(p);
let media = 0;
for (let i = 0; i < 2; i++) { await contestar(p, true); if ((await p.locator('.voc-respuesta').getAttribute('class')).includes('ok')) media++; await seguir(p); }
await p.reload({ waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
for (let i = 0; i < 40 && (await misPuntos()) !== String(buenas + media + BONO); i++) await p.waitForTimeout(250);
prueba('Cerrar la app a media ronda no pierde los puntos', (await misPuntos()) === String(buenas + media + BONO), `${buenas} + ${media} + ${BONO}: ${await misPuntos()}`);

// ---- 3. La sala: los dieciséis juegos ----
await p.locator('nav button', { hasText: 'Games' }).click();
await p.waitForSelector('.voc-tipos');
await foto(p, '5-sala', true);
// La sala abre recogida: el botón del examen, la lista elegida en una línea, la ronda y los cinco tipos de juego en grande.
const aLaSala = async () => { if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'Back', exact: true }).click(); };
const elegirLista = async (nombre) => {
  await aLaSala();
  if ((await p.locator('.voc-listas').count()) === 0) await p.locator('.voc-lista-actual').click();
  // «Phrasal verbs» está en las dos filas (curso y Everyday words): «Everyday:Phrasal verbs» elige la de abajo.
  const [fila, solo] = nombre.includes(':') ? nombre.split(':') : ['', nombre];
  const donde = fila ? p.getByRole('group', { name: `${fila} words` }) : p.locator('.voc-listas');
  await donde.getByRole('button', { name: solo, exact: true }).first().click();
};
const tarjetaDe = (titulo) => p.locator('.lista .tarjeta', { has: p.getByText(titulo, { exact: true }) });
const alTipoDe = async (titulo) => { if ((await tarjetaDe(titulo).count()) === 0) { await aLaSala(); await p.locator('.voc-tipos button', { hasText: titulo }).click(); } };
/** Todos los juegos, tipo a tipo: título → apagado. */
const juegosDeLaSala = async () => {
  await aLaSala();
  const todos = {};
  for (let i = 0; i < await p.locator('.voc-tipos button').count(); i++) {
    await p.locator('.voc-tipos button').nth(i).click();
    for (const [t, d] of await p.locator('.lista .tarjeta').evaluateAll((bs) => bs.map((b) => [b.querySelector('b').textContent, b.disabled]))) todos[t] = d;
    await p.getByRole('button', { name: 'Back', exact: true }).click();
  }
  return todos;
};
prueba('La sala abre recogida: sin juegos a la vista, con los cinco tipos en botones grandes', (await p.locator('.lista .tarjeta').count()) === 0 && (await p.locator('.voc-tipos button').count()) === 5 && (await p.locator('.voc-listas').count()) === 0);
prueba('La sala tiene los dieciséis juegos, repartidos en sus tipos', Object.keys(await juegosDeLaSala()).length === 16);
await p.locator('.voc-lista-actual').click();
await foto(p, '5-sala-listas', true);
prueba('Al tocar la lista elegida salen todas, en dos filas: tu curso y Everyday words', JSON.stringify(await p.locator('.voc-fila').allInnerTexts()) === JSON.stringify(['YOUR COURSE', 'EVERYDAY WORDS']) && (await p.getByRole('group', { name: 'Everyday words' }).locator('button').allInnerTexts()).join(' ') === (await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); return VOCABULARIO.listas.filter((l) => l.fila === 'everyday').map((l) => l.corto.replace(/^Everyday /, '')).join(' '); })));
// En la fila «Everyday words» el botón va sin «Everyday» (A1, B2…).
const esperado = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.listas.map((l) => [l.fila === 'everyday' ? `Everyday:${l.corto.replace(/^Everyday /, '')}` : l.corto, Object.fromEntries(m.JUEGOS.map((g) => [g.titulo, g.id === 'grupos' ? m.montarGrupos(l.palabras) === null : l.palabras.filter((x) => m.sirve(g.id, x)).length < 4]))]); });
for (const [corto, apagados] of esperado) {
  await elegirLista(corto);
  prueba(`Al elegir «${corto}» la lista se recoge y queda escrita`, (await p.locator('.voc-listas').count()) === 0 && (await p.locator('.voc-lista-actual b').innerText()).replace(/^Everyday /, '') === corto.replace(/^Everyday:/, ''));
  const hay = await juegosDeLaSala();
  prueba(`Juegos apagados en «${corto}» solo si no hay palabras`, Object.keys(apagados).every((t) => hay[t] === apagados[t]), `${Object.values(hay).filter(Boolean).length} apagados`);
}
await elegirLista('All');
// Las listas de la NGSL traen verbos irregulares corrientes (bet, freeze, swim…): con ellos Three forms ya se juega en «All».
await alTipoDe('Three forms');
await foto(p, '5-tipo', true);
prueba('En «All» entran los verbos irregulares de la NGSL: Three forms se puede jugar', !(await tarjetaDe('Three forms').isDisabled()));
for (const titulo of Object.keys(esperado[0][1])) {
  // Los juegos que en «All» salen apagados (Three forms) se juegan en la lista de verbos irregulares.
  await alTipoDe(titulo);
  const aparte = await tarjetaDe(titulo).isDisabled();
  if (aparte) { await elegirLista('Irregular verbs'); await alTipoDe(titulo); }
  await tarjetaDe(titulo).click();
  await p.waitForSelector('.voc-juego');
  if (titulo === 'Match up' || titulo === 'Memory') {
    await foto(p, `6-${titulo}`);
    const pares = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.palabras.map((q) => [q.dice, m.primera(q)]); });
    if (titulo === 'Match up') {
      const en = p.locator('.voc-columna').nth(0).locator('button');
      const es = p.locator('.voc-columna').nth(1).locator('button');
      const textos = await es.allInnerTexts();
      for (const [i, t] of (await en.allInnerTexts()).entries()) { await en.nth(i).click(); await es.nth(textos.findIndex((x) => pares.some(([a, b]) => a === t && b === x))).click(); }
    } else {
      const cartas = p.locator('.voc-carta');
      const n = await cartas.count();
      const texto = [];
      for (let i = 0; i < n; i += 2) { for (const k of [i, i + 1]) { await cartas.nth(k).click(); texto[k] = await cartas.nth(k).innerText(); } if (i === 2) await foto(p, '6-Memory-abiertas'); await p.waitForTimeout(1250); }
      for (let i = 0; i < n; i++) {
        if ((await cartas.nth(i).getAttribute('class')).includes('ok')) continue;
        const k = texto.findIndex((x, y) => y !== i && pares.some(([a, b]) => (a === texto[i] && b === x) || (b === texto[i] && a === x)));
        await cartas.nth(i).click(); await cartas.nth(k).click(); await p.waitForTimeout(120);
      }
    }
    await seguir(p);
  } else if (titulo === 'Beat the clock') {
    for (let i = 0; i < 3; i++) { await p.locator('.voc-opcion').first().click(); if (i === 1) await foto(p, '6-Contrarreloj'); await p.waitForTimeout(1150); }
    prueba('El contrarreloj baja', Number.parseInt(await p.locator('.voc-marcador b').innerText(), 10) < 60);
    await p.getByRole('button', { name: 'Exit' }).click();
    continue;
  } else if (titulo === 'The climb') {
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
    prueba('La escalada avisa de cuál era la buena', /^It was “.+”: .+\. Your camp holds you/.test(await p.locator('.voc-aviso').innerText()), await p.locator('.voc-aviso').innerText());
    for (let i = 0; i < 12 && (await p.locator('.voc-opcion').count()) > 0; i++) await responder(true);
    prueba('La escalada llega a la cima', /Summit.*1000 metres/.test(await p.locator('.voc-respuesta').innerText().catch(() => '')) && /in 14 questions/.test(await p.locator('.voc-respuesta').innerText()));
    await foto(p, '6-La-escalada-cima');
    await seguir(p);
  } else if (titulo === 'True or false?') {
    // Contesta bien todas menos la tercera, mirando si ese significado es el de esa palabra.
    for (let i = 0; i < 20; i++) {
      await p.waitForSelector('.voc-vf .btn:not(:disabled)', { timeout: 5000 });
      await p.evaluate(async (bien) => {
        const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
        const m = await import('/src/vocabulario/motor.ts');
        const en = document.querySelector('.voc-verdad .voc-grande').textContent;
        const es = document.querySelector('.voc-verdad .voc-significado').textContent.replace(/^= /, '');
        const cierto = VOCABULARIO.palabras.some((q) => q.dice === en && m.primera(q) === es);
        document.querySelector(cierto === bien ? '.voc-cierto' : '.voc-falso').click();
      }, i !== 2);
      if (i === 0) await foto(p, '6-True-or-false');
      if (i === 2) { await p.waitForTimeout(200); await foto(p, '6-True-or-false-fallo'); prueba('True or false corrige el fallo', /^Wrong: .+ = .+/.test(await p.locator('.voc-verdad .silencio').innerText())); }
      await cabe(p, titulo);
      await p.waitForFunction((n) => !document.querySelector('.voc-marcador') || document.querySelector('.voc-marcador span').textContent.startsWith(`${n + 2} of`) || n === 19, i, { timeout: 5000 }).catch(() => {});
    }
    await p.waitForSelector('.voc-respuesta', { timeout: 5000 });
    prueba('True or false cuenta aciertos y racha', /19 of 20 right.*Best streak: 17/s.test(await p.locator('.voc-respuesta').innerText()), await p.locator('.voc-respuesta').innerText());
    await seguir(p);
  } else if (titulo === 'Four groups') {
    // Saca los grupos mirando las listas, como lo haría quien se las sabe: por tipo, o buscando los cuatro finales con los
    // que cada casilla va con uno solo.
    const resolver = () => p.evaluate(async () => {
      const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
      const todas = VOCABULARIO.palabras;
      const casillas = [...document.querySelectorAll('.voc-casilla')].map((b) => b.textContent);
      if (!/ending/.test(document.querySelector('.voc-marcador span').textContent)) {
        const clase = (t) => { const q = todas.find((x) => x.dice === t); return `${q.tipo}${t.includes(' ') ? '+' : ''}`; };
        return Object.values(Object.groupBy(casillas, clase));
      }
      const finales = (t) => todas.filter((q) => q.dice.toLowerCase().startsWith(`${t} `) && q.dice.split(' ').length === t.split(' ').length + 1).map((q) => q.dice.split(' ').at(-1));
      const de = Object.fromEntries(casillas.map((t) => [t, finales(t)]));
      const posibles = [...new Set(Object.values(de).flat())];
      const n = casillas.length / 4;
      const elegir = (desde, llevo) => {
        if (llevo.length === n) return casillas.every((t) => de[t].filter((x) => llevo.includes(x)).length === 1) && llevo.every((x) => casillas.filter((t) => de[t].includes(x)).length === 4) ? llevo : null;
        for (let i = desde; i < posibles.length; i++) { const r = elegir(i + 1, [...llevo, posibles[i]]); if (r) return r; }
        return null;
      };
      const f = elegir(0, []);
      return f.map((x) => casillas.filter((t) => de[t].includes(x)));
    });
    const marcar = async (textos) => { for (const t of textos) await p.locator('.voc-casilla', { hasText: new RegExp(`^${t}$`) }).click(); await p.getByRole('button', { name: 'Submit' }).click();
      // Si falla, siguen marcadas (como en Connections): se desmarcan para el siguiente intento.
      const quitar = p.getByRole('button', { name: 'Deselect' });
      if (await quitar.isVisible() && await quitar.isEnabled()) await quitar.click(); };
    let g = await resolver();
    await foto(p, '6-Four-groups');
    await cabe(p, titulo);
    await marcar([...g[0].slice(0, 3), g[1][0]]);
    prueba('Four groups avisa de «One away…»', /One away/.test(await p.locator('.voc-aviso').innerText()));
    for (const grupo of g) await marcar(grupo);
    await foto(p, '6-Four-groups-resuelto');
    prueba('Four groups se resuelve y cuenta el fallo', /Solved with 1 mistake/.test(await p.locator('.voc-respuesta').innerText()) && (await p.locator('.voc-grupo').count()) === 4);
    await seguir(p);
    prueba('Las cuatro del fallo no cuentan como sabidas', (await p.locator('.cifra').innerText()).replace(/\s+/g, ' ') === '12 of 16');
    // Otra partida, perdiendo: cuatro grupos mal y se enseñan todos.
    await p.getByRole('button', { name: 'Play again' }).click();
    g = await resolver();
    for (let i = 0; i < 4; i++) await marcar([g[0][i], g[1][i], g[2][i], g[3][i]].map((x, k) => (k === 0 ? x : g[k][(i + k) % 4])));
    prueba('Four groups: con cuatro fallos se acaba y enseña los grupos', /Out of mistakes/.test(await p.locator('.voc-respuesta').innerText()) && (await p.locator('.voc-grupo.perdido').count()) === 4);
    await foto(p, '6-Four-groups-perdido');
    await seguir(p);
  } else if (titulo === 'Word rain') {
    await p.getByRole('button', { name: 'Start', exact: true }).click();
    prueba('Word rain: al empezar, el cuadro de escribir ya tiene el foco', await p.evaluate(() => document.activeElement?.matches('.voc-escribir-lluvia input') ?? false));
    // La primera se deja caer: quita una vida y enseña cuál era.
    await p.waitForSelector('.voc-gota.caida', { timeout: 20000 });
    await foto(p, '6-Word-rain-caida');
    prueba('Word rain: la que llega al suelo quita una vida y dice cuál era', (await p.locator('.voc-marcador b').getAttribute('aria-label')) === '2 lives left' && (await p.locator('.voc-gota.caida').innerText()).length > 0);
    // Las demás se escriben bien, sin Enter: se van en cuanto la palabra está bien.
    for (let i = 0; i < 400 && (await p.locator('.voc-respuesta').count()) === 0; i++) {
      const t = await p.locator('.voc-gota:not(.caida)').first().innerText({ timeout: 300 }).catch(() => null);
      if (!t) { await p.waitForTimeout(200); continue; }
      const candidatas = await p.evaluate(async (t) => {
        const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
        const m = await import('/src/vocabulario/motor.ts');
        return VOCABULARIO.palabras.filter((q) => m.primera(q) === t).map((q) => q.dice);
      }, t);
      // Con la última palabra se acaba el juego y el cuadro desaparece: entonces no se busca más.
      const cuadro = p.locator('.voc-escribir-lluvia input');
      for (const c of candidatas) {
        if ((await cuadro.count()) === 0) break;
        await cuadro.fill(c, { timeout: 2000 }).catch(() => {});
        if ((await cuadro.count()) === 0 || (await cuadro.inputValue({ timeout: 1000 }).catch(() => '')) === '') break;
      }
      if (i === 1) await foto(p, '6-Word-rain');
      await cabe(p, titulo);
    }
    const r = await p.locator('.voc-respuesta').innerText();
    prueba('Word rain: se salvan todas las demás', /rain has stopped.*You saved 15 of 16 words/s.test(r), r.replace(/\n/g, ' '));
    await seguir(p);
  } else if (titulo === 'Guess the word') {
    const objetivo = () => p.evaluate(async () => {
      const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
      const m = await import('/src/vocabulario/motor.ts');
      const es = document.querySelector('.voc-pista').textContent;
      const n = document.querySelector('.voc-fila-letras').children.length;
      return VOCABULARIO.palabras.find((q) => m.primera(q) === es && m.sirve('adivina', q) && q.dice.length === n).dice;
    });
    for (let w = 0; w < 3; w++) {
      const o = await objetivo();
      // Un intento corto (avisa), uno malo, y luego la buena; la última palabra, seis malos.
      await p.keyboard.type(o.slice(0, 2)); await p.keyboard.press('Enter');
      if (w === 0) prueba('Guess the word avisa si faltan letras', /has \d+ letters/.test(await p.locator('.voc-juego > .silencio[aria-live]').innerText()));
      for (let k = 0; k < 2; k++) await p.keyboard.press('Backspace');
      const mala = [...o].reverse().join('') === o ? 'z'.repeat(o.length) : [...o].reverse().join('');
      for (let k = 0; k < (w === 2 ? 6 : 1); k++) { await p.keyboard.type(mala); await p.keyboard.press('Enter'); }
      if (w === 0) {
        await foto(p, '6-Guess-the-word');
        prueba('Guess the word colorea las letras y el teclado', (await p.locator('.voc-letra.bien, .voc-letra.otra, .voc-letra.no').count()) === o.length && (await p.locator('.voc-teclado .no, .voc-teclado .otra, .voc-teclado .bien').count()) > 0);
      }
      if (w < 2) {
        // Con el teclado de la pantalla, como en el móvil.
        for (const c of o) await p.locator('.voc-teclado button', { hasText: new RegExp(`^${c}$`) }).click();
        // La segunda, con las teclas de la pantalla y el Enter del ordenador: no debe volver a pulsar la última tecla.
        if (w === 0) await p.locator('.voc-teclado button', { hasText: 'Enter' }).click(); else await p.keyboard.press('Enter');
      }
      await cabe(p, titulo);
      const r = await p.locator('.voc-respuesta').innerText();
      prueba(`Guess the word, palabra ${w + 1}`, w < 2 ? /Got it in 2 tries/.test(r) : /^It was/.test(r), r.split('\n')[0]);
      if (w === 2) await foto(p, '6-Guess-the-word-fallo');
      await seguir(p);
    }
  } else {
    for (let i = 0; i < 25 && (await p.locator('.nota-grande').count()) === 0; i++) {
      if (titulo === 'Flashcards' && i === 0) await foto(p, '6-Tarjetas');
      const j = await contestar(p, true);
      if (i === 0 && j !== 'tarjetas') await foto(p, `6-${j}`);
      await cabe(p, titulo);
      if (j !== 'tarjetas') await seguir(p); else await p.waitForTimeout(60);
    }
  }
  const fin = (await p.locator('.cifra').innerText().catch(() => 'no termina')).replace(/\s+/g, ' ');
  prueba(`Juego terminado: ${titulo}`, /^\d+ of \d+$/.test(fin), fin);
  await p.getByRole('button', { name: 'See the games' }).click();
  if (aparte) await elegirLista('All');
}

// ---- 4. El audio existe para todas ----
// De 50 en 50: con miles de palabras, todas a la vez hacen fallar peticiones del navegador.
const faltan = await p.evaluate(async () => {
  const { VOCABULARIO, nombreAudio } = await import('/src/vocabulario/datos.ts');
  const n = [...new Set(VOCABULARIO.palabras.map(nombreAudio))];
  const r = [];
  for (let i = 0; i < n.length; i += 50) {
    r.push(...await Promise.all(n.slice(i, i + 50).map(async (x) => { const q = await fetch(`/vocab/${x}.mp3`, { method: 'HEAD' }); return (q.headers.get('content-type') ?? '').startsWith('audio') ? '' : x; })));
  }
  return r.filter(Boolean);
});
prueba('Todas las palabras tienen su audio', faltan.length === 0, faltan.join(', '));

// ---- 4b. Gramática: la sala, la regla y una partida de Practice entera ----
await p.getByRole('button', { name: 'Back', exact: true }).click();
// Desde el 19/12 la gramática se abre desde «New».
await p.locator('nav button', { hasText: 'New' }).click();
await p.locator('.nue-tema.t-gramatica').click();
prueba('La sala de gramática tiene los ocho temas', (await p.locator('.lista .tarjeta').count()) === 8);
await foto(p, '9-gramatica');
await cabe(p, 'gramática');
await p.locator('.lista .tarjeta', { hasText: 'Conditionals' }).click();
prueba('Cada tema empieza con la regla y sus dos juegos', (await p.locator('.gra-regla li').count()) >= 4 && (await p.locator('.lista .tarjeta').count()) === 2);
await foto(p, '9-gramatica-regla');
await p.locator('.lista .tarjeta', { hasText: 'Practice' }).click();
let escritas = 0;
for (let i = 0; i < 30 && (await p.locator('.nota-grande').count()) === 0; i++) {
  if (await p.locator('.gra-reescribir').count()) {
    if (escritas === 0) await foto(p, '9-gramatica-reescribir');
    escritas++;
    await p.locator('.gra-reescribir input').fill('had studied');
    await p.getByRole('button', { name: 'Check' }).click();
  } else {
    if (i === 0) await foto(p, '9-gramatica-elegir');
    await p.locator('.gra-opciones .voc-opcion').first().click();
  }
  await p.locator('.voc-respuesta').waitFor();
  if (i === 1) await foto(p, '9-gramatica-respuesta');
  await cabe(p, 'gramática');
  await p.getByRole('button', { name: /^(Next|Finish)$/ }).click();
}
const finGramatica = (await p.locator('.cifra').innerText().catch(() => 'no termina')).replace(/\s+/g, ' ');
prueba('Practice termina: 10 preguntas, con alguna de escribir', /^\d+ of 10$/.test(finGramatica) && escritas >= 2, `${finGramatica}, ${escritas} escritas`);
await foto(p, '9-gramatica-fin');

// ---- 5. Quién ve qué ----
const c1 = await movil('eduardo');
await c1.waitForTimeout(800);
prueba('Un alumno de C1 entra en C1, con su clasificación', /C1/.test(await c1.locator('.clas-fichas').innerText()));
// Desde el 19/12 el examen se elige en la pestaña «Exams».
const pestana = async (pg, nombre) => { await pg.locator('nav button', { hasText: nombre }).click(); await pg.waitForTimeout(300); };
await pestana(c1, 'Exams');
const examenes = await c1.locator('.fichas[aria-label="Examen"] .ficha').allInnerTexts();
prueba('Puede entrar en todos los exámenes, el suyo primero', examenes.length === 6 && /C1/.test(examenes[0]), examenes.join(' | '));
await cabe(c1, 'inicio con todos los exámenes');
await foto(c1, '7-inicio-c1');
await c1.locator('.fichas .ficha', { hasText: 'PAU' }).first().click();
await pestana(c1, 'Home');
await c1.waitForSelector('.clas-escalon');
prueba('Y en la PAU ve su clasificación', /Josito/.test(await c1.locator('.voc-tabla').innerText()));
await foto(c1, '7-c1-en-pau');
const invitado = await movil(null);
prueba('El invitado no ve ni vocabulario, ni gramática, ni clasificación', (await invitado.locator('.voc-ronda, .gra-tarjeta, .voc-tabla').count()) === 0);
const profe = await movil('adam');
await pestana(profe, 'Exams');
await profe.locator('.fichas .ficha', { hasText: 'PAU' }).first().click();
await pestana(profe, 'Home');
await profe.waitForSelector('.clas-escalon');
prueba('Adam, en PAU, ve la clasificación', (await tablaDe(profe)).length === 4 && (await profe.locator('.clas-aviso').count()) === 0, (await tablaDe(profe)).join(' | '));
const oscuro = await movil('aroa', { colorScheme: 'dark' });
await oscuro.waitForSelector('.clas-escalon');
await foto(oscuro, '8-inicio-oscuro');

// ---- 6. Con el PC de Adam apagado ----
procesos[0].kill();
const sinPc = await movil('maria');
await sinPc.waitForFunction(() => /couldn’t load/.test(document.querySelector('.voc-tabla')?.textContent ?? ''), null, { timeout: 15000 }).catch(() => {});
// Para entonces la app ya ha preguntado por el PIN y no le han contestado: no por eso se echa a nadie.
prueba('Con el PC apagado, quien ya había entrado sigue dentro', (await sinPc.evaluate(() => localStorage.getItem('english-lab.sesion'))) === 'maria:1234' && (await sinPc.locator('#buscar-usuario').count()) === 0);
const avisoSinPc = await sinPc.locator('.voc-tabla').innerText();
await sinPc.locator('nav button', { hasText: 'Games' }).click();
await sinPc.waitForSelector('.voc-ronda').catch(() => {});
prueba('Con el PC apagado lo dice y se puede jugar', /upload on their own/.test(avisoSinPc) && (await sinPc.locator('.voc-ronda .btn').first().isEnabled()));

const raros = errores.filter((e) => !/Failed to load resource|ERR_CONNECTION/.test(e));
prueba('Sin errores en la página', raros.length === 0, [...new Set(raros)].join(' | ').slice(0, 600));
await navegador.close();
console.log(fallos ? `\n${fallos} prueba(s) con fallo.` : '\nTodo bien.');
acabar(fallos ? 1 : 0);
