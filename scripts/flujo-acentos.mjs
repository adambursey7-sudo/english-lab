// Recorre en un móvil de 390 px la sala de acentos (New → Accents): mapa y pasaporte, ficha de un sitio con sus cuatro
// pestañas, una grabación que suena, una partida entera (con el sello al acertar) y «Where's this from?» con audio.
// El servidor lo contesta la propia prueba (PIN de mentira): arrancar la app apuntando a una dirección que no existe.
// Uso: VITE_URL_SERVIDOR=http://127.0.0.1:59999 npx vite --port 5293 --strictPort
//      node scripts/flujo-acentos.mjs <carpeta-salida> [url]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const salida = process.argv[2] ?? 'salida/flujo-acentos';
const url = process.argv[3] ?? 'http://127.0.0.1:5293/';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
mkdirSync(salida, { recursive: true });

let fallos = 0;
const anota = (nombre, ok, detalle = '') => {
  if (!ok) fallos++;
  console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
};

const navegador = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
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
const audios = [];
p.on('response', (r) => { if (r.url().includes('/acentos/') && r.url().endsWith('.mp3')) audios.push(r.status()); });
const foto = async (n, entera = false) => { await p.waitForTimeout(350); await p.screenshot({ path: join(salida, `${n}.png`), fullPage: entera }); };
const cabe = async () => (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1;

await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForSelector('.contenido.inicio', { timeout: 20000 });
await p.locator('nav button', { hasText: 'New' }).click();
await p.waitForSelector('.nue-temas');
anota('Something new trae el tema «Accents»', await p.locator('.nue-tema.t-acentos').isVisible());
await foto('0-something-new', true);
await p.locator('.nue-tema.t-acentos').click();
await p.waitForSelector('.ace-mapa');
await foto('1-mapa');
await foto('1-mapa-entera', true);
anota('El mapa tiene los cinco sitios', (await p.locator('.ace-pin').count()) === 5);
anota('Pasaporte con cinco sellos vacíos', (await p.locator('.ace-pasaporte .ace-sello').count()) === 5 && (await p.locator('.ace-pasaporte .ace-sello.ok').count()) === 0);
anota('Seis juegos con los cinco sitios', (await p.locator('section.bloque .tarjeta').count()) === 6);
anota('Cabe en el móvil', await cabe());
// Los pines no se pisan.
const cajas = await p.locator('.ace-pin').evaluateAll((l) => l.map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
const pisan = cajas.some((a, i) => cajas.some((b, j) => j > i && a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]));
anota('Los nombres del mapa no se pisan', !pisan);

await p.locator('.ace-pin', { hasText: 'Dublin' }).click();
await p.waitForSelector('.ace-intro');
await foto('2-dublin-sonidos', true);
anota('Dublín abre en «Sounds» con sus ejemplos', (await p.locator('.ace-rasgo').count()) >= 4 && (await p.locator('.ace-ejemplos li').count()) >= 8);
for (const [pest, n] of [['Grammar', '3-dublin-gramatica'], ['Words', '4-dublin-palabras'], ['Listen', '5-dublin-oir']]) {
  await p.getByRole('tab', { name: pest }).click();
  await foto(n, true);
}
await p.getByRole('tab', { name: 'Grammar' }).click();
anota('La gramática avisa de que en el examen va la forma normal', /in your exam, use the standard form/.test(await p.locator('.ace-aviso').innerText()));
anota('Sale el perfecto con «after»', /I’m after eating/.test(await p.locator('.contenido').innerText()));
await p.getByRole('tab', { name: 'Listen' }).click();
anota('Tres grabaciones con su crédito', (await p.locator('.ace-muestra').count()) === 3 && (await p.locator('.ace-credito').count()) === 3);
await p.locator('.ace-oir').first().click();
await p.waitForTimeout(1500);
anota('La grabación se descarga y suena', audios.includes(200) || audios.includes(206), `respuestas ${audios.join(',')}; estado ${await p.locator('.ace-oir').first().getAttribute('class')}`);
anota('Cuatro juegos de Dublín', (await p.locator('section.bloque .tarjeta').count()) === 4);

// Una partida entera de «Local grammar» acertando todo: gana el sello.
await p.locator('section.bloque .tarjeta', { hasText: 'Local grammar' }).click();
await p.waitForSelector('.voc-pregunta');
await foto('6-partida-pregunta');
let vueltas = 0;
while (vueltas++ < 20) {
  await p.locator('.voc-opcion').first().click();
  if (vueltas === 1) await foto('7-partida-respuesta');
  const final = await p.getByRole('button', { name: /Finish|Next/ }).innerText();
  await p.getByRole('button', { name: /Finish|Next/ }).click();
  if (final === 'Finish') break;
}
await p.waitForSelector('.nota-grande');
await foto('8-partida-fin', true);
anota('La partida termina con la nota', /of/.test(await p.locator('.nota-grande').innerText()));
anota('Se apunta la ronda para la clasificación', await p.evaluate(() => Object.keys(localStorage).some((k) => (localStorage.getItem(k) ?? '').includes('a-gramatica-dub'))));
await p.getByRole('button', { name: /Back to Dublin/ }).click();
await p.getByRole('button', { name: 'Back' }).click();
await p.waitForSelector('.ace-mapa');

// Con el sello puesto a mano (80 %): se ve en el pasaporte.
await p.evaluate(() => localStorage.setItem('english-lab.acentos:maria', '["dub","aus"]'));
await p.getByRole('button', { name: 'Back' }).click();
await p.locator('.nue-tema.t-acentos').click();
await p.waitForSelector('.ace-mapa');
anota('El pasaporte enseña los sellos ganados', (await p.locator('.ace-pasaporte .ace-sello.ok').count()) === 2);
await foto('9-pasaporte-con-sellos');

// «Where's this from?» con audio, con los cinco sitios.
await p.locator('section.bloque .tarjeta', { hasText: 'Where’s this from?' }).click();
await p.waitForSelector('.voc-pregunta .ace-oir');
await foto('10-donde-pregunta');
await p.locator('.voc-pregunta .ace-oir').click();
await p.waitForTimeout(800);
await p.locator('.voc-opcion').first().click();
await foto('11-donde-respuesta', true);
anota('Tras contestar sale la pista y el crédito de la grabación', (await p.locator('.voc-respuesta .ace-credito').count()) === 1);
anota('Cabe en el móvil en el juego', await cabe());

anota('Sin errores en la página', errores.length === 0, errores.join(' | '));
await navegador.close();
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
