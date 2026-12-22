// Recorre en un móvil de 390 px la sala de juegos: abre recogida (botón del examen, la lista elegida en una línea, la
// ronda del día y los cinco tipos de juego en botones grandes), la lista se despliega al tocarla y los juegos salen al
// entrar en su tipo. El servidor lo contesta la propia prueba (PIN de mentira): la app debe arrancarse apuntando a una
// dirección que no existe, para no llamar al de verdad.
// Uso: VITE_URL_SERVIDOR=http://127.0.0.1:59999 npx vite --port 5292 --strictPort
//      node scripts/flujo-sala.mjs <carpeta-salida> [url]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const salida = process.argv[2] ?? 'salida/flujo-sala';
const url = process.argv[3] ?? 'http://127.0.0.1:5292/';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
mkdirSync(salida, { recursive: true });

let fallos = 0;
const anota = (nombre, ok, detalle = '') => {
  if (!ok) fallos++;
  console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
};

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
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
const foto = async (n, entera = false) => { await p.waitForTimeout(350); await p.screenshot({ path: join(salida, `${n}.png`), fullPage: entera }); };
const alto = (sel) => p.locator(sel).first().evaluate((e) => Math.round(e.getBoundingClientRect().height));

await p.goto(url, { waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForSelector('.contenido.inicio', { timeout: 20000 });
await p.locator('nav button', { hasText: 'Games' }).click();
await p.waitForSelector('.voc-tipos');
await foto('1-sala', true);
await foto('1-sala-primera-pantalla');

anota('Arriba solo queda el botón del examen, en pequeño', (await p.locator('.est-tarjeta').count()) === 0 && (await alto('.est-boton')) <= 46, `${await alto('.est-boton')} px`);
anota('La lista de palabras ocupa una línea y dice cuál está elegida', (await alto('.voc-que-lista')) <= 46 && (await p.locator('.voc-lista-actual b').innerText()) === 'All' && (await p.locator('.voc-listas').count()) === 0, `${await alto('.voc-que-lista')} px`);
anota('La ronda del día sigue en su sitio', await p.locator('.voc-ronda').getByRole('button', { name: 'Start' }).isVisible());
anota('Los juegos no salen abiertos: cinco botones grandes, uno por tipo', (await p.locator('.voc-ficha-juego').count()) === 0 && (await p.locator('.voc-tipos button').count()) === 5 && (await alto('.voc-tipos button')) >= 96);
anota('Los tipos van debajo del porcentaje', await p.evaluate(() => document.querySelector('.voc-mi-progreso').getBoundingClientRect().bottom <= document.querySelector('.voc-tipos').getBoundingClientRect().top));
anota('Cabe en el móvil', (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1);

// La lista: se despliega al tocarla y se recoge al elegir.
await p.locator('.voc-lista-actual').click();
await foto('2-listas-abiertas', true);
anota('Al tocar la lista salen todas, en sus dos filas', JSON.stringify(await p.locator('.voc-fila').allInnerTexts()) === JSON.stringify(['YOUR COURSE', 'EVERYDAY WORDS']) && (await p.locator('.voc-listas .ficha').count()) >= 6);
await p.locator('.voc-listas').getByRole('button', { name: 'A2', exact: true }).click();
anota('Al elegir una se recoge y queda escrita', (await p.locator('.voc-listas').count()) === 0 && /A2/.test(await p.locator('.voc-lista-actual b').innerText()), await p.locator('.voc-lista-actual b').innerText());
anota('El porcentaje pasa a ser el de esa lista', /A2/.test(await p.locator('.voc-mi-progreso').innerText()));
await p.reload({ waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForSelector('.contenido.inicio', { timeout: 20000 });
await p.locator('nav button', { hasText: 'Games' }).click();
await p.waitForSelector('.voc-tipos');
anota('Al volver a abrir la app sale la última lista que se eligió', /A2/.test(await p.locator('.voc-lista-actual b').innerText()));
await p.locator('.voc-lista-actual').click();
await p.locator('.voc-listas').getByRole('button', { name: 'All', exact: true }).click();

// Los tipos: se entra en cada uno y ahí están sus juegos.
const titulos = new Set();
for (let i = 0; i < 5; i++) {
  const tipo = p.locator('.voc-tipos button').nth(i);
  const nombre = await tipo.locator('b').innerText();
  const anunciados = (await tipo.locator('small').innerText()).split(' · ');
  await tipo.click();
  await p.waitForSelector('.voc-ficha-juego');
  const dentro = await p.locator('.voc-ficha-juego b').allInnerTexts();
  dentro.forEach((t) => titulos.add(t));
  anota(`«${nombre}»: al entrar salen sus juegos (${dentro.length}) y la cabecera lleva su nombre`, JSON.stringify(dentro) === JSON.stringify(anunciados) && (await p.locator('.cabecera .titulo').innerText()) === nombre && (await p.evaluate(() => scrollY)) === 0, dentro.join(', '));
  if (i === 0 || i === 2) await foto(`3-tipo-${i + 1}`, true);
  anota(`«${nombre}»: cabe en el móvil`, (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1);
  if (i === 0) {
    // Jugar uno y volver: se vuelve a su tipo, no a la sala entera.
    await p.locator('.voc-ficha-juego:not([disabled])').first().click();
    await p.waitForSelector('.voc-juego');
    await p.getByRole('button', { name: 'Exit', exact: true }).click();
    anota('Al salir de un juego se vuelve a su tipo', (await p.locator('.cabecera .titulo').innerText()) === nombre && (await p.locator('.voc-ficha-juego').count()) === dentro.length);
    // Y desde un tipo se salta a otro sin volver atrás.
    const otro = p.locator('.voc-otros-tipos button').first();
    const cual = (await otro.innerText()).trim();
    await otro.click();
    anota('Desde un tipo se pasa a otro con los botones de abajo', (await p.locator('.cabecera .titulo').innerText()) === cual && (await p.locator('.voc-otros-tipos button').count()) === 4);
  }
  await p.getByRole('button', { name: 'Back', exact: true }).click();
  await p.waitForSelector('.voc-tipos');
}
anota('Entre los cinco tipos están los dieciséis juegos', titulos.size === 16, String(titulos.size));

// El botón del examen sigue llevando a «Exam style».
await p.getByRole('button', { name: 'Practise like the exam' }).click();
anota('El botón de arriba abre «Exam style»', (await p.locator('.cabecera .titulo').innerText()) === 'Exam style');
await foto('4-exam-style');
await p.getByRole('button', { name: 'Back', exact: true }).click();
anota('Y «Back» vuelve a la sala', (await p.locator('.voc-tipos button').count()) === 5);

// En un ordenador, los cinco tipos en fila.
await p.setViewportSize({ width: 1100, height: 800 });
await foto('5-ordenador', true);

anota('Sin errores de la página', errores.length === 0, errores.join(' | '));
await navegador.close();
console.log(fallos === 0 ? '\nTodo bien.' : `\n${fallos} fallo(s).`);
process.exit(fallos === 0 ? 0 : 1);
