// Recorre en un móvil de 390 px lo que añade el loop de mejoras de los ejercicios. Arranca él solo un servidor de entregas
// con datos de mentira y la app en desarrollo.
// Uso: node scripts/flujo-mejoras.mjs <carpeta-capturas>     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fichaPin, guardarPines } from '../servidor/pines.mjs';

const salida = process.argv[2];
if (!salida) throw new Error('Falta la carpeta de las capturas.');
mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
// Otros puertos con FLUJO_PUERTO=<n> (servidor en n, app en n+1000): para que dos copias se puedan probar a la vez.
const PUERTO = Number(process.env.FLUJO_PUERTO ?? 4491);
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
for (const e of ['unhandledRejection', 'uncaughtException']) process.on(e, (x) => { console.error(x); acabar(1); });
for (const u of [`${API}/api/ping`, APP]) for (let i = 0; i < 80; i++) { try { if ((await fetch(u)).ok) break; } catch { /* aún no */ } await espera(250); }

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const errores = [];
async function movil(alumno, opciones = {}) {
  const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, ...opciones });
  if (alumno) await c.addInitScript((a) => localStorage.setItem('english-lab.sesion', `${a}:1234`), alumno);
  // El dictado mira qué mp3 sonó: se apunta cada vez que la app manda sonar un audio.
  await c.addInitScript(() => { const tocar = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function () { window.__ultimoAudio = this.src; return tocar.call(this); }; });
  const p = await c.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errores.push(m.text()); });
  // Las fuentes dan 403 solo aquí: node_modules es un enlace a otra carpeta y el servidor de Vite no sirve fuera de la suya.
  p.on('response', (r) => { if (r.status() >= 400 && !/\/@fs\/.*@fontsource/.test(r.url())) errores.push(`${r.status()} ${r.url()}`); });
  await p.goto(APP, { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
  if (!alumno) await p.getByRole('button', { name: /sin cuenta|invitado/i }).first().click();
  await p.waitForSelector('nav, .contenido.inicio', { timeout: 20000 });
  return p;
}
const foto = async (p, n, entera = false) => { await p.waitForTimeout(450); await p.screenshot({ path: join(salida, `${n}.jpg`), type: 'jpeg', quality: 80, fullPage: entera }); };
const cabe = async (p, donde) => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (d > 1) prueba(`Cabe en el móvil (${donde})`, false, `${d} px de más`); };

const pestana = (p, texto) => p.locator('nav button', { hasText: texto }).click();
// La sala abre recogida: la lista se elige desplegando «Words» y los juegos están dentro de su tipo.
const aLaSala = async (p) => { if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'Back', exact: true }).click(); };
const lista = async (p, nombre) => {
  await aLaSala(p);
  if ((await p.locator('.voc-listas').count()) === 0) await p.locator('.voc-lista-actual').click();
  await p.locator('.voc-listas').getByRole('button', { name: nombre, exact: true }).click();
};
const juego = async (p, titulo) => {
  const tarjeta = p.locator('.lista .tarjeta', { has: p.getByText(titulo, { exact: true }) });
  if ((await tarjeta.count()) === 0) { await aLaSala(p); await p.locator('.voc-tipos button', { hasText: titulo }).click(); }
  await tarjeta.click();
};
const avisosDe = () => { const d = join(dir, 'datos', 'avisos'); return existsSync(d) ? readdirSync(d).flatMap((f) => { try { return [JSON.parse(readFileSync(join(d, f), 'utf8'))]; } catch { return []; } }) : []; };
const hasta = async (cond, ms = 6000) => { for (let t = 0; t < ms; t += 200) { if (await cond()) return true; await espera(200); } return false; };
const fallar = (p) => p.evaluate(async () => {
  const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
  const m = await import('/src/vocabulario/motor.ts');
  const f = await import('/src/vocabulario/formas.ts').catch(() => null);
  const frase = document.querySelector('.voc-frase').textContent;
  const q = VOCABULARIO.palabras.find((x) => m.fraseConHueco(x) === frase);
  const buena = q.formas ? m.tapada(q) : f ? f.respuesta(q) : q.dice;
  [...document.querySelectorAll('.voc-opcion')].find((b) => b.textContent !== buena).click();
  return { buena, cambia: m.normaliza(m.tapada(q)) !== m.normaliza(q.dice) };
});

async function avisos() {
  // ---- 1. Bandera en un juego de preguntas ----
  const p = await movil('adam');
  await pestana(p, 'Games');
  await p.waitForTimeout(600);
  if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'See the games' }).click();
  await foto(p, '1-sala', true);
  await lista(p, 'A1');
  await juego(p, 'Complete the sentence');
  for (let i = 0; i < 40; i++) {
    if ((await p.locator('.nota-grande').count()) > 0) { await p.getByRole('button', { name: 'Play again' }).click(); await p.waitForSelector('.voc-opcion'); }
    const r = await fallar(p);
    if (r.cambia) { console.log('frase con otra forma:', r.buena); break; }
    await p.locator('.voc-juego > .btn').click();
  }
  await foto(p, '2-completar', true);
  if (process.env.SOLO_ANTES) acabar(0);
  await p.getByRole('button', { name: /Report a mistake/ }).click();
  await p.getByLabel('Tell us more (optional)').fill('I think two answers are right');
  await foto(p, '3-bandera-abierta', true);
  await cabe(p, 'bandera');
  await p.getByRole('button', { name: 'Send', exact: true }).click();
  prueba('El aviso de un juego llega al servidor', await hasta(() => avisosDe().length === 1), JSON.stringify(avisosDe()[0]));
  prueba('Lleva la pregunta, las opciones y lo contestado', /Pregunta: .*Opciones: .*Da por buena: /.test(avisosDe()[0]?.comentario ?? '') && avisosDe()[0]?.respuesta !== '');
  prueba('Y se lo dice al alumno', await hasta(async () => /Sent. Thank you/.test(await p.locator('.aviso-juego').innerText())));
  await foto(p, '4-bandera-enviada', true);
  await p.getByRole('button', { name: 'Exit' }).click();

  // ---- 2. En un juego con prisa: en la lista de falladas ----
  await juego(p, 'True or false?');
  for (let i = 0; i < 20; i++) { await p.waitForSelector('.voc-vf .btn:not(:disabled)', { timeout: 5000 }).catch(() => {}); await p.locator('.voc-cierto').click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(150); }
  await p.locator('.voc-juego > .btn').click({ timeout: 8000 });
  await p.waitForSelector('.voc-falladas');
  await p.locator('.voc-falladas .bandera').first().click();
  await foto(p, '5-falladas', true);
  await cabe(p, 'falladas');
  await p.getByRole('button', { name: 'Send', exact: true }).click();
  prueba('También desde la lista de falladas', await hasta(() => avisosDe().length === 2));

  // ---- 3. Gramática ----
  await p.getByRole('button', { name: 'Back to home' }).click();
  await pestana(p, 'New');
  await p.locator('.nue-tema.t-gramatica').click();
  await p.locator('.lista .tarjeta').first().click();
  await juego(p, 'Practice');
  await p.locator('.voc-opcion').first().click();
  await p.getByRole('button', { name: /Report a mistake/ }).click();
  await p.getByRole('button', { name: 'Send', exact: true }).click();
  prueba('Y desde la gramática', await hasta(() => avisosDe().some((a) => a.ejercicio.startsWith('juego-gramatica'))));
  await foto(p, '6-gramatica', true);
  await cabe(p, 'gramática');

  // ---- 4. Lo que ve Adam ----
  const clave = readFileSync(join(dir, 'datos', 'clave-adam.txt'), 'utf8').match(/[A-Za-z0-9_-]{12,}/)[0];
  await p.evaluate((c) => { sessionStorage.setItem('english-lab.clave-profe', c); location.hash = '#/profe'; }, clave);
  await p.waitForSelector('.aviso-recibido', { timeout: 10000 }).catch(() => {});
  await foto(p, '7-profe', true);
  prueba('La parte de profesor enseña los avisos', (await p.locator('.aviso-recibido').count()) === 3);
  await cabe(p, 'profesor');
  await p.getByRole('button', { name: 'Ya revisado' }).first().click();
  prueba('«Ya revisado» lo quita', await hasta(async () => avisosDe().length === 2 && (await p.locator('.aviso-recibido').count()) === 2));
}

async function conectores() {
  const p = await movil('adam');
  await pestana(p, 'Games');
  await p.waitForTimeout(600);
  if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'See the games' }).click();
  await lista(p, 'Linking words');
  await juego(p, 'Complete the sentence');
  await p.locator('.voc-opcion').first().click();
  prueba('El juego dice qué lleva detrás', /\+ |goes inside|starts a new/.test(await p.locator('.voc-respuesta').innerText()));
  await foto(p, '3-completar', true);
  await cabe(p, 'completar conectores');
  await p.getByRole('button', { name: 'Exit' }).click();
  await juego(p, 'Four groups');
  await p.waitForSelector('.voc-casilla');
  await foto(p, '3-grupos', true);
  await cabe(p, 'grupos de conectores');
  await p.getByRole('button', { name: 'Exit' }).click();
  await pestana(p, 'New');
  await p.locator('.nue-tema.t-gramatica').click();
  await p.locator('.lista .tarjeta', { hasText: 'Linking words' }).click();
  await foto(p, '3-tema', true);
  await cabe(p, 'tema');
  await juego(p, 'Fill the paragraph');
  await foto(p, '3-parrafo', true);
  await cabe(p, 'párrafo');
  for (let i = 0; i < 12 && (await p.locator('.nota-grande').count()) === 0; i++) { await p.locator('.voc-opcion').nth(i % 4).click(); if (i === 1) await foto(p, '3-parrafo-hecho', true); await p.locator('.voc-juego > .btn').click(); }
  prueba('Al terminar propone tres para escribir', (await p.locator('.gra-escribir li').count()) === 3);
  await foto(p, '3-final', true);
  await cabe(p, 'final');
  const tres = await p.locator('.gra-escribir li b').allInnerTexts();
  await p.getByRole('button', { name: 'Back to home' }).click();
  await pestana(p, 'Exams');
  await p.waitForTimeout(500);
  await p.locator('.ficha', { hasText: 'Writing' }).first().click();
  await p.locator('.lista .tarjeta').first().click();
  await p.getByRole('button', { name: /^Elegir esta/ }).first().click({ timeout: 3000 }).catch(() => {});
  await p.waitForSelector('.para-escribir, textarea', { timeout: 10000 }).catch(() => {});
  await p.locator('textarea').first().fill(`It rained a lot. ${tres[0]} we went out.`);
  prueba('Salen con el writing y se marcan al usarlos', (await p.locator('.para-escribir .ya').count()) === 1);
  await p.locator('.para-escribir').scrollIntoViewIfNeeded();
  await foto(p, '3-writing');
  await cabe(p, 'writing');
}

async function formacion() {
  const p = await movil('adam');
  await pestana(p, 'New');
  await p.waitForTimeout(500);
  await foto(p, '4-nuevo', true);
  await p.locator('.nue-tema.t-formacion').click();
  await foto(p, '4-entrada', true);
  await cabe(p, 'word formation');
  const buenaAhora = () => p.evaluate(async () => {
    const m = await import('/src/formacion/motor.ts');
    const { TEXTOS } = await import('/src/formacion/frases.ts');
    // El hueco se lee de su propia caja: los textos con preguntas de verdad («…tell the difference?») tienen otros «?».
    const caja = document.querySelector('.voc-pregunta .voc-frase, .voc-pregunta .gra-parrafo').cloneNode(true);
    caja.querySelector('.gra-hueco').textContent = '___';
    const v = caja.textContent.trim();
    const x = [...m.ITEMS, ...TEXTOS.flatMap(m.itemsDeTexto)].find((i) => i.frase === v || i.frase.replace('?', '') === v || i.frase.replace('?', '___').replace('___', '?') === v || i.frase.split('___')[0] === v.split('___')[0] && i.base === document.querySelector('.gra-clave').textContent);
    return m.buena(x);
  });
  for (const [juego_, fallar_] of [['Step by step', 1], ['The exam text', 2]]) {
    await juego(p, juego_);
    let paso = 0;
    while ((await p.locator('.nota-grande').count()) === 0 && paso < 24) {
      const b = await buenaAhora();
      const mal = paso === fallar_;
      if ((await p.locator('.voc-opcion').count()) > 0) await p.locator('.voc-opcion').filter(mal ? { hasNotText: new RegExp(`^${b}$`) } : { hasText: new RegExp(`^${b}$`) }).first().click();
      else { await p.locator('.for-escribir input').fill(mal ? 'decidement' : b); if (paso === 6) await foto(p, '4-pista', true); await p.getByRole('button', { name: 'Check' }).click(); }
      if (mal) { await foto(p, `4-${juego_ === 'Step by step' ? 'elegir' : 'texto'}`, true); await cabe(p, juego_); }
      await p.locator('.voc-juego > .btn').click();
      paso++;
    }
    const nota = (await p.locator('.nota-grande .cifra').innerText()).replace(/\s+/g, ' ');
    prueba(`${juego_}: una mal y las demás bien`, nota === (juego_ === 'Step by step' ? '9 of 10' : '7 of 8'), nota);
    await foto(p, '4-final', true);
    await p.getByRole('button', { name: 'Back to Word formation' }).click();
  }
  await pestana(p, 'Games');
  await p.waitForTimeout(500);
  if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'See the games' }).click();
  await lista(p, 'All');
  await juego(p, 'Word families');
  prueba('Word families: cuatro opciones', (await p.locator('.voc-opcion').count()) === 4);
  await p.locator('.voc-opcion').first().click();
  await foto(p, '4-familias', true);
}

async function examen() {
  const p = await movil('maria');
  await pestana(p, 'Games');
  await p.waitForTimeout(500);
  if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'See the games' }).click();
  await foto(p, '5-sala');
  await p.getByRole('button', { name: 'Practise like the exam' }).click();
  prueba('Una alumna de la PAU ve primero la PAU', (await p.locator('.fichas .ficha[aria-pressed="true"]').innerText()) === 'PAU');
  await foto(p, '5-entrada', true);
  await juego(p, 'True or false, with evidence');
  const pistas = await p.evaluate(async () => {
    const { PAU } = await import('/src/estilo/textos.ts');
    return PAU.flatMap((t) => [...t.verdades.map(([a, v, pr]) => [a, `${v}:${pr[0]}`]), ...t.palabras.map(([d, w]) => [d, w.split('~')[0].trim()])]);
  });
  const sol = new Map(pistas);
  for (let k = 0; k < 9 && (await p.locator('.nota-grande').count()) === 0; k++) {
    const pregunta = (await p.locator('.voc-pregunta .voc-frase, .voc-pregunta .gra-parrafo').last().innerText()).trim();
    const clave = [...sol.keys()].find((x) => pregunta.includes(x));
    const r = sol.get(clave);
    if (/^(true|false):/.test(r)) {
      const [v, n] = r.split(':');
      await p.getByRole('button', { name: v.toUpperCase(), exact: true }).click();
      if (k === 0) await foto(p, '5-verdad', true);
      await p.locator('.est-frase').nth(k === 1 ? (Number(n) + 1) % 8 : Number(n)).click();
      if (k === 1) await foto(p, '5-verdad-mal', true);
    } else { await p.locator('.for-escribir input').fill(r); await p.getByRole('button', { name: 'Check' }).click(); }
    await p.locator('.voc-juego > .btn').click();
  }
  prueba('PAU: la prueba mal tocada cuenta como fallo', /^5 of 6/.test((await p.locator('.nota-grande .cifra').innerText()).replace(/\s+/g, ' ')));
  await p.getByRole('button', { name: 'Back to Exam style' }).click();
  for (const [ex, j, n] of [['B2', 'Multiple-choice cloze', 8], ['C1', 'Key word transformation', 6], ['B1', 'Open cloze', 6]]) {
    await p.locator('.fichas .ficha', { hasText: new RegExp(`^${ex}$`) }).click();
    await juego(p, j);
    await p.waitForSelector('.voc-pregunta');
    prueba(`${ex} ${j}: ${n} preguntas`, (await p.locator('.voc-juego > .silencio.pequeno').innerText()).startsWith(`1 of ${n}`));
    if ((await p.locator('.voc-opcion').count()) > 0) await p.locator('.voc-opcion').first().click();
    else if (j.startsWith('Key')) {
      await p.locator('.for-escribir input').fill('one two three four five six seven');
      await foto(p, '5-clave-limite', true);
      prueba('Con palabras de más no deja corregir', await p.getByRole('button', { name: 'Check' }).isDisabled());
      await p.locator('.for-escribir input').fill('one two three');
      await p.getByRole('button', { name: 'Check' }).click();
    } else { await p.locator('.for-escribir input').fill('the'); await p.getByRole('button', { name: 'Check' }).click(); }
    await foto(p, `5-${ex.toLowerCase()}`, true);
    await cabe(p, j);
    await p.getByRole('button', { name: 'Exit' }).click();
  }
}

/** Palabras que se traducen igual (resolver = solve y resolve): Guess the word da pista y Word rain acepta cualquiera. */
async function traducciones() {
  const p = await movil('adam');
  await pestana(p, 'Games');
  await p.waitForTimeout(600);
  if ((await p.locator('.voc-tipos').count()) === 0) await p.getByRole('button', { name: 'See the games' }).click();
  await lista(p, 'A1');
  // Lo que se ve → las palabras posibles, con la app de verdad.
  const candidatas = (vista, letras) => p.evaluate(async ([v, n]) => {
    const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
    const m = await import('/src/vocabulario/motor.ts');
    return VOCABULARIO.palabras.filter((x) => m.primera(x) === v && (!n || x.dice.length === n)).map((x) => ({ dice: x.dice, compartida: m.mismaTraduccion(x).length > 0 }));
  }, [vista, letras]);

  // ---- Guess the word ----
  await juego(p, 'Guess the word');
  let conPista = 0, sinPista = 0, bienPista = true;
  for (let i = 0; i < 12 && conPista === 0; i++) {
    await p.waitForSelector('.voc-pista');
    const vista = (await p.locator('.voc-pista').innerText()).trim();
    const letras = await p.locator('.voc-fila-letras').first().locator('.voc-letra').count();
    const c = await candidatas(vista, letras);
    const hay = (await p.locator('.voc-pista-def').count()) > 0;
    if (c.some((x) => x.compartida)) { conPista++; if (!hay) bienPista = false; await foto(p, '6-adivina-pista', true); await cabe(p, 'pista'); } else { sinPista++; if (hay) bienPista = false; }
    await p.keyboard.type(c[0].dice.toLowerCase());
    await p.keyboard.press('Enter');
    await p.waitForSelector('.voc-respuesta');
    const siguiente = p.getByRole('button', { name: /Next word|Finish/ });
    if ((await siguiente.innerText()) === 'Finish') { await siguiente.click(); await p.getByRole('button', { name: 'Play again' }).click(); } else await siguiente.click();
  }
  prueba('Guess the word: la pista sale cuando otra palabra se traduce igual, y solo entonces', conPista > 0 && bienPista, `${conPista} con pista, ${sinPista} sin`);
  await p.getByRole('button', { name: 'Exit' }).click();

  // ---- Word rain ----
  await juego(p, 'Word rain');
  await p.getByRole('button', { name: 'Start' }).click();
  let probadas = 0, aceptadas = 0;
  for (let t = 0; t < 120 && probadas < 2; t++) {
    await p.waitForTimeout(400);
    if ((await p.locator('.voc-gota:not(.caida)').count()) === 0) continue;
    const vista = (await p.locator('.voc-gota:not(.caida)').first().innerText()).trim();
    const c = await candidatas(vista);
    // Las que no se comparten se contestan bien, para no quedarse sin vidas.
    if (c.length < 2) { if (c[0]) { await p.locator('.voc-escribir-lluvia input').fill(c[0].dice); await p.keyboard.press('Enter'); } continue; }
    const antes = Number((await p.locator('.voc-marcador span').first().innerText()).split(' ')[0]);
    // La última de las que se traducen así: si no es la suya, es justo el caso de «resolver».
    await p.locator('.voc-escribir-lluvia input').fill(c.at(-1).dice);
    await p.keyboard.press('Enter');
    await p.waitForTimeout(300);
    probadas++;
    if (Number((await p.locator('.voc-marcador span').first().innerText()).split(' ')[0]) > antes) aceptadas++;
  }
  if (probadas) await foto(p, '7-lluvia', true);
  prueba('Word rain: acepta cualquiera de las que se traducen igual', probadas > 0 && aceptadas === probadas, `${aceptadas} de ${probadas}`);
}

// Cada parte, en su propio proceso si se quiere ir más rápido: PARTE=conectores FLUJO_PUERTO=4691 node scripts/flujo-mejoras.mjs
const PARTES = { avisos, conectores, formacion, examen, traducciones };
for (const nombre of process.env.PARTE ? [process.env.PARTE] : Object.keys(PARTES)) await PARTES[nombre]();

prueba('Sin errores en la consola', errores.length === 0, errores.slice(0, 5).join(' | '));
console.log(fallos ? `${fallos} fallos` : 'Todo bien');
acabar(fallos ? 1 : 0);
