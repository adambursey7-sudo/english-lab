// Recorre en un móvil de 390 px la entrada de un alumno: buscarse y escribir el PIN la primera vez, salir y volver con un
// toque, buscarse otra vez sin PIN, «Quitar», y el PIN que Adam ha cambiado. El servidor lo contesta la propia prueba (un
// PIN de mentira, 1234): la app debe arrancarse apuntando a una dirección que no existe, para no llamar al de verdad.
// Uso: VITE_URL_SERVIDOR=http://127.0.0.1:59999 npx vite --port 5291 --strictPort
//      node scripts/flujo-entrada.mjs <carpeta-salida> [url]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const salida = process.argv[2] ?? 'salida/flujo-entrada';
const url = process.argv[3] ?? 'http://127.0.0.1:5291/';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
mkdirSync(salida, { recursive: true });

let fallos = 0;
const anota = (nombre, ok, detalle = '') => {
  if (!ok) fallos++;
  console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
};

const navegador = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
// El «servidor de Adam» de la prueba: solo conoce el PIN bueno del momento. Todo lo demás que pida la app, vacío.
let pinBueno = '1234';
let preguntas = 0;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
await contexto.route('http://127.0.0.1:59999/**', (ruta) => {
  const pedido = ruta.request();
  if (pedido.method() === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cors });
  if (!pedido.url().endsWith('/api/entrar')) return ruta.fulfill({ status: 404, headers: cors, contentType: 'application/json', body: '{}' });
  preguntas++;
  const bien = pedido.headers()['x-pin'] === pinBueno;
  return ruta.fulfill({ status: bien ? 200 : 401, headers: cors, contentType: 'application/json', body: bien ? '{"ok":true}' : '{"error":"PIN"}' });
});
const pagina = await contexto.newPage();
const errores = [];
pagina.on('pageerror', (e) => errores.push(e.message));
const foto = async (n) => { await pagina.waitForTimeout(350); await pagina.screenshot({ path: join(salida, `${n}.png`) }); };
const titulo = () => pagina.locator('.cabecera .titulo').first().innerText();

async function abrir() {
  await pagina.goto(url, { waitUntil: 'domcontentloaded' });
  const saltar = pagina.getByRole('button', { name: /saltar/i });
  await saltar.first().click({ timeout: 4000 }).catch(() => {});
  await pagina.waitForSelector('.cabecera', { timeout: 15000 });
}
async function salir() {
  await pagina.getByRole('button', { name: 'Menu' }).click();
  await pagina.getByRole('menuitem', { name: /sign out/i }).click();
  await pagina.waitForSelector('.buscar-usuario');
}
async function buscar(nombre) {
  await pagina.locator('#buscar-usuario').fill(nombre);
  await pagina.getByRole('button', { name: 'Buscar', exact: true }).click();
}
async function teclear(pin) {
  for (const c of pin) await pagina.locator('.teclado').getByRole('button', { name: c, exact: true }).click();
}

// 1. Primera vez: nadie recordado, se busca por el nombre de antes y escribe el PIN.
await abrir();
anota('Primera vez: no hay nadie recordado', (await pagina.locator('.recordado').count()) === 0);
await foto('01-primera-vez');
await buscar('gabriela');
await pagina.waitForSelector('.teclado');
anota('«Gabriela» encuentra a Gabi', (await titulo()).includes('Gabi') && !(await titulo()).includes('Gabriela'), await titulo());
await teclear('1111');
await pagina.waitForFunction(() => document.querySelector('.aviso-pin')?.textContent?.includes('Ese no es'));
anota('Un PIN malo no entra', true);
await teclear('1234');
await pagina.waitForSelector('.cabecera.con-cuenta, .menu-app');
anota('Con el PIN bueno entra', (await titulo()).includes('Hola, Gabi'), await titulo());
await foto('02-dentro');

// 2. Cierra y abre la app: sigue dentro sin tocar nada.
await abrir();
anota('Al abrir la app otra vez sigue dentro', (await titulo()).includes('Hola, Gabi'), await titulo());

// 3. Sale: su usuario queda arriba y entra con un toque, sin PIN.
await salir();
anota('Al salir, su usuario queda en la pantalla de entrada', (await pagina.locator('.recordado .perfil').innerText()).includes('Gabi'));
await foto('03-recordada');
const desborde = await pagina.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
anota('Sin scroll horizontal en la entrada', desborde <= 1, desborde > 1 ? `${desborde}px de más` : '');
await pagina.locator('.recordado .perfil').click();
await pagina.waitForSelector('.menu-app');
anota('Con un toque entra, sin teclado de PIN', (await titulo()).includes('Hola, Gabi') && (await pagina.locator('.teclado').count()) === 0);

// 4. Sale y se busca escribiendo el nombre: también entra directa.
await salir();
await buscar('Gabi');
await pagina.waitForSelector('.menu-app');
anota('Buscándose por el nombre entra directa, sin PIN', (await titulo()).includes('Hola, Gabi') && (await pagina.locator('.teclado').count()) === 0);

// 5. Otro alumno en el mismo móvil: él sí escribe su PIN, y luego salen los dos.
await salir();
await buscar('eduardo');
await pagina.waitForSelector('.teclado');
anota('A quien no ha entrado nunca aquí sí le pide el PIN', (await titulo()).includes('Eduardo'));
await teclear('1234');
await pagina.waitForSelector('.menu-app');
await salir();
anota('Dos alumnos en el mismo móvil: salen los dos', (await pagina.locator('.recordado').count()) === 2);
await foto('04-dos-recordados');

// 6. «Quitar»: pregunta antes, y después vuelve a pedir el PIN.
await pagina.getByRole('button', { name: /Quitar a Eduardo/ }).click();
await foto('05-quitar');
await pagina.getByRole('button', { name: 'Quitar', exact: true }).click();
anota('«Quitar» lo saca de la lista', (await pagina.locator('.recordado').count()) === 1);
await buscar('Eduardo');
await pagina.waitForSelector('.teclado');
anota('Al quitado le vuelve a pedir el PIN', true);
await pagina.getByRole('button', { name: 'Volver' }).click();

// 7. Adam le cambia el PIN: el móvil la deja entrar un momento, el servidor dice que no, sale y ya no la recuerda.
pinBueno = '9999';
await pagina.locator('.recordado .perfil').click();
await pagina.waitForSelector('.aviso-pin.mal');
anota('PIN cambiado: la saca y se lo explica', (await pagina.locator('.aviso-pin.mal').first().innerText()).includes('Tu PIN ha cambiado'));
anota('PIN cambiado: el móvil ya no la recuerda', (await pagina.locator('.recordado').count()) === 0);
await foto('06-pin-cambiado');

// 8. Con el ordenador de Adam apagado, quien está recordado entra igual.
pinBueno = '1234';
await buscar('gabi');
await pagina.waitForSelector('.teclado');
await teclear('1234');
await pagina.waitForSelector('.menu-app');
await salir();
await contexto.unroute('http://127.0.0.1:59999/**');
await contexto.route('http://127.0.0.1:59999/**', (ruta) => ruta.abort());
await pagina.locator('.recordado .perfil').click();
await pagina.waitForSelector('.menu-app');
await pagina.waitForTimeout(1500);
anota('Sin servidor, la recordada entra y se queda dentro', (await titulo()).includes('Hola, Gabi'));

anota('Sin errores de JavaScript', errores.length === 0, errores.join(' | '));
console.log(`Preguntas al servidor de la prueba: ${preguntas}`);
await navegador.close();
process.exit(fallos ? 1 : 0);
