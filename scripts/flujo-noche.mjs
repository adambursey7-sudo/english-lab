// Lo nuevo en un móvil de 390 px, de día y de noche: Irregular verbs, Word formation, la gramática de linking words,
// Exam style y un juego de la sala. Saca una captura de cada pantalla y comprueba que nada se sale por los lados y que no
// hay errores en la página. El servidor lo contesta la propia prueba (PIN de mentira).
// Uso: VITE_URL_SERVIDOR=http://127.0.0.1:59999 node node_modules/vite/bin/vite.js --port 5292 --strictPort
//      node scripts/flujo-noche.mjs <carpeta-salida> [url]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const salida = process.argv[2] ?? 'salida/flujo-noche';
const url = process.argv[3] ?? 'http://127.0.0.1:5292/';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
mkdirSync(salida, { recursive: true });

let fallos = 0;
const anota = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); };
const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

for (const modo of ['dia', 'noche']) {
  const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true, colorScheme: modo === 'noche' ? 'dark' : 'light' });
  await contexto.route('http://127.0.0.1:59999/**', (ruta) => {
    const pedido = ruta.request();
    if (pedido.method() === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cors });
    const entrar = pedido.url().endsWith('/api/entrar');
    return ruta.fulfill({ status: entrar ? 200 : 404, headers: cors, contentType: 'application/json', body: entrar ? '{"ok":true}' : '{}' });
  });
  await contexto.addInitScript(() => localStorage.setItem('english-lab.sesion', 'maria:1234'));
  const p = await contexto.newPage();
  const errores = [];
  p.on('pageerror', (e) => errores.push(e.message));
  const foto = async (n) => { await p.waitForTimeout(400); await p.screenshot({ path: join(salida, `${modo}-${n}.jpg`), type: 'jpeg', quality: 70, fullPage: true }); };
  const cabe = async (donde) => { const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); anota(`${modo}: cabe en el móvil (${donde})`, d <= 1, d > 1 ? `${d} px de más` : ''); };
  const inicio = async () => { await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForSelector('.contenido.inicio', { timeout: 20000 }); };
  const nuevo = async () => { await inicio(); await p.locator('nav button', { hasText: 'New' }).click(); await p.waitForSelector('.nue-temas'); };

  await nuevo(); await foto('1-new'); await cabe('New');
  await p.locator('.nue-tema.t-verbos').click(); await p.waitForTimeout(500); await foto('2-verbos'); await cabe('verbos');
  const familia = p.locator('button', { hasText: 'I – A – U' }).first();
  if (await familia.count()) { await familia.click(); await p.waitForTimeout(500); await foto('2b-verbos-familia'); await cabe('familia de verbos'); }
  await nuevo(); await p.locator('.nue-tema.t-formacion').click(); await p.waitForTimeout(500); await foto('3-formacion'); await cabe('word formation');
  await p.getByRole('button', { name: /Step by step/ }).first().click(); await p.waitForTimeout(500); await foto('3b-formacion-pregunta'); await cabe('pregunta de word formation');
  await nuevo(); await p.locator('.nue-tema.t-gramatica').click(); await p.waitForTimeout(500);
  const linking = p.locator('button', { hasText: /Linking words/ }).first();
  if (await linking.count()) { await linking.click(); await p.waitForTimeout(500); }
  await foto('4-linking'); await cabe('linking words');
  await inicio(); await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-tipos'); await foto('5-sala'); await cabe('sala');
  await p.getByRole('button', { name: 'Practise like the exam' }).click(); await p.waitForTimeout(500); await foto('6-exam-style'); await cabe('exam style');
  const cloze = p.getByRole('button', { name: /Multiple-choice cloze|True or false, with evidence/ }).first();
  if (await cloze.count()) { await cloze.click(); await p.waitForTimeout(500); await foto('6b-exam-style-pregunta'); await cabe('pregunta de exam style'); }
  await inicio(); await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-tipos');
  await p.locator('.voc-tipos button').first().click(); await p.waitForTimeout(500); await foto('7-tipo'); await cabe('tipo de juego');
  const ficha = p.locator('.voc-ficha-juego').first();
  if (await ficha.count()) { await ficha.click(); await p.waitForTimeout(700); await foto('7b-juego'); await cabe('juego'); }
  // Los 16 juegos: la primera pregunta de cada uno, con el contraste de cada texto frente a su fondo (mínimo 3:1).
  const contraste = () => p.evaluate(() => {
    const rgb = (c) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const fondo = (e) => { for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.length >= 3 && (c[3] ?? 1) > 0.5 && !getComputedStyle(x).backgroundImage.includes('gradient')) return c; if (getComputedStyle(x).backgroundImage.includes('gradient')) return null; } return [255, 255, 255]; };
    const malos = [];
    for (const e of document.querySelectorAll('.voc-juego button, .voc-juego p, .voc-juego b, .voc-juego span, .voc-juego h2, .voc-juego h3')) {
      const r = e.getBoundingClientRect();
      const directo = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!r.width || !directo || getComputedStyle(e).visibility === 'hidden' || Number(getComputedStyle(e).opacity) < 0.5) continue;
      const b = fondo(e); if (!b) continue;
      const a = lum(rgb(getComputedStyle(e).color)), c = lum(b);
      const ratio = (Math.max(a, c) + 0.05) / (Math.min(a, c) + 0.05);
      if (ratio < 3) malos.push(`«${e.textContent.trim().slice(0, 25)}» ${ratio.toFixed(1)}:1`);
    }
    return malos;
  });
  const tipos = await (async () => { await inicio(); await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-tipos'); return p.locator('.voc-tipos button').count(); })();
  let jugados = 0;
  for (let t = 0; t < tipos; t++) {
    await inicio(); await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-tipos');
    await p.locator('.voc-tipos button').nth(t).click(); await p.waitForTimeout(300);
    const n = await p.locator('.voc-ficha-juego').count();
    for (let j = 0; j < n; j++) {
      if (j > 0) { await inicio(); await p.locator('nav button', { hasText: 'Games' }).click(); await p.waitForSelector('.voc-tipos'); await p.locator('.voc-tipos button').nth(t).click(); await p.waitForTimeout(300); }
      const f = p.locator('.voc-ficha-juego').nth(j);
      if (await f.isDisabled()) continue;
      const nombre = (await f.locator('b, h3').first().innerText().catch(() => `juego ${t}.${j}`)).trim();
      await f.click(); await p.waitForTimeout(700); jugados++;
      const malos = await contraste();
      anota(`${modo}: se lee bien (${nombre})`, malos.length === 0, malos.slice(0, 4).join(' · '));
      if (malos.length) await foto(`8-contraste-${nombre.replace(/\W+/g, '-')}`);
    }
  }
  anota(`${modo}: los 16 juegos abiertos`, jugados === 16, `${jugados}`);
  anota(`${modo}: sin errores en la página`, errores.length === 0, errores.join(' | '));
  await contexto.close();
}
await navegador.close();
console.log(fallos ? `${fallos} fallos` : 'Todo bien');
process.exit(fallos ? 1 : 0);
