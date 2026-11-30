// Simula de verdad los casos de error y los estados vacíos del alumno (sin red, audio, servidor que falla, en blanco,
// primera vez) a 390 px, y comprueba los textos. Entra como Adam con un PIN de prueba solo en esta página.
// Uso: node scripts/flujo-errores.mjs <carpeta-salida> [url]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { createHash } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { createRequire } from 'node:module';

const salida = process.argv[2] ?? 'docs/errores-alumno/capturas';
const url = process.argv[3] ?? 'http://127.0.0.1:5290/';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
mkdirSync(salida, { recursive: true });
const huella = createHash('sha256').update('english-lab:adam:1234').digest('hex');
let fallos = 0;
const anota = (nombre, ok, detalle = '') => {
  if (!ok) fallos++;
  console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`);
};

const navegador = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, permissions: [] });
await contexto.addInitScript(() => {
  try {
    if (!localStorage.getItem('english-lab.sesion')) localStorage.setItem('english-lab.sesion', 'adam:1234');
  } catch {}
});
await contexto.route('**/src/motor/perfiles.ts*', async (ruta) => {
  const r = await ruta.fetch();
  await ruta.fulfill({ response: r, body: (await r.text()).replace('97712cda8fec868a35dfca9d7edaef7948d9ecd430625ec69a59c71ea66b8859', huella) });
});
const p = await contexto.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
const foto = async (n) => {
  await p.waitForTimeout(300);
  await p.screenshot({ path: join(salida, `${n}.png`) });
};
const texto = async (sel) => (await p.locator(sel).allInnerTexts()).join(' | ');

async function abrir() {
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  const saltar = p.getByRole('button', { name: /saltar/i });
  if (await saltar.count()) await saltar.first().click({ timeout: 3000 }).catch(() => {});
  await p.waitForSelector('.cabecera', { timeout: 15000 });
}
const salirDirecto = async () => {
  await p.getByRole('button', { name: /salir del ejercicio/i }).click();
  const b = p.getByRole('button', { name: /salir y borrar/i });
  if (await b.count()) await b.click();
};
const abrirParte = async (destreza, filtro) => {
  await p.getByRole('button', { name: destreza }).first().click().catch(() => {});
  // La tarjeta «Hoy te toca» ya abre el ejercicio; si no, se elige la parte.
  if (!(await p.locator('.item').first().isVisible({ timeout: 1500 }).catch(() => false))) await p.locator('.tarjeta').filter({ hasText: filtro }).first().click();
  await p.waitForSelector('.item');
};

// 5. Primera vez, sin historial
await abrir();
await p.evaluate(() => {
  for (const k of Object.keys(localStorage)) if (k !== 'english-lab.sesion') localStorage.removeItem(k);
});
await abrir();
await foto('05-primera-vez-inicio');
anota('Primera vez: inicio con frase amable', (await texto('.cabecera')).includes('Aquí irá apareciendo tu progreso'));
await p.locator('.racha').click();
await p.waitForSelector('.resultados');
await foto('05-primera-vez-progreso');
const vacio = await texto('.hoja.vacio');
anota('Primera vez: «Mi progreso» vacío amable', vacio.includes('Aún no hay nada apuntado') && vacio.includes('notas de Adam'), vacio.slice(0, 90));
await p.getByRole('button', { name: /^inicio$/i }).click();

// 1. Se corta internet en el examen
await abrirParte(/reading/i, /multiple|part 1|cloze/i);
await contexto.setOffline(true);
await p.waitForSelector('.cinta-red');
const cinta = await texto('.cinta-red');
await foto('01-sin-internet');
anota('Sin red: cinta con qué pasó y qué hacer', cinta.includes('Te has quedado sin internet') && cinta.includes('se guarda en el móvil'), cinta);
await contexto.setOffline(false);
await p.waitForSelector('.cinta-red.vuelta');
anota('Vuelve la red: aviso verde', (await texto('.cinta-red')).includes('Ya tienes internet otra vez'));
await p.waitForSelector('.cinta-red', { state: 'detached', timeout: 7000 });
anota('El aviso verde se va solo', true);

// 4. Corregir con todo en blanco / con huecos
const ultimoBtn = p.locator('.pie .btn').first();
await ultimoBtn.click();
await p.waitForSelector('.confirmar');
const blanco = await texto('.confirmar');
await foto('04-en-blanco-cuadro');
anota('En blanco: cuadro «Todavía no has contestado nada»', blanco.includes('Todavía no has contestado nada en esta parte'), blanco.replace(/\n/g, ' · '));
await p.getByRole('button', { name: /volver al examen/i }).click();
anota('Volver al examen cierra el cuadro', (await p.locator('.confirmar').count()) === 0);
await ultimoBtn.click();
await p.getByRole('button', { name: /corregir igual|seguir igual/i }).click();
await p.waitForTimeout(500);
await foto('04-en-blanco-resultado');
const res = await texto('main');
const historial = await p.evaluate(() => localStorage.getItem('english-lab.historial:adam'));
anota('En blanco: no se apunta en el progreso', historial === null || historial === '[]', String(historial));
anota('En blanco: el resultado lo explica', /no se ha apuntado en tu progreso|Sin contestar/.test(res));
await p.getByRole('button', { name: /inicio|volver al inicio/i }).first().click();

// Con huecos (una contestada)
await abrirParte(/reading/i, /multiple|part 1|cloze/i);
const it = p.locator('.item').first();
if (await it.locator('.opcion').count()) await it.locator('.opcion').nth(1).click();
else await it.locator('input').first().fill('prueba');
await p.locator('.pie .btn').first().click();
await p.waitForSelector('.confirmar');
const faltan = await texto('.confirmar');
await foto('04-faltan-cuadro');
anota('Con huecos: dice cuántas y cuáles faltan', /Te faltan \d+ sin contestar/.test(faltan), faltan.replace(/\n/g, ' · ').slice(0, 120));
await p.getByRole('button', { name: /volver al examen/i }).click();

// Salir pierde lo escrito: avisa
await p.getByRole('button', { name: /salir del ejercicio/i }).click();
await p.waitForSelector('.confirmar');
await foto('06-salir-cuadro');
anota('Salir con respuestas: avisa de que se borran', (await texto('.confirmar')).includes('se borran tus respuestas'));
await p.getByRole('button', { name: /seguir con el examen/i }).click();
await salirDirecto();

// 2. Audio que no carga
await p.route('**/audio/*.mp3', (r) => r.abort());
await abrirParte(/listening/i, /./);
await p.waitForSelector('.reproductor');
await p.waitForTimeout(800);
await p.locator('.btn-play').click().catch(() => {});
await p.waitForTimeout(800);
const rep = await texto('.reproductor');
await foto('02-audio-no-carga');
anota('Audio no carga: texto claro', /No hemos podido cargar el audio|El audio necesita internet/.test(rep) && !/Preparando/.test(rep), rep.replace(/\n/g, ' · ').slice(0, 160));
await p.unroute('**/audio/*.mp3');
await contexto.setOffline(true);
await p.locator('.btn-play').click().catch(() => {});
await p.waitForTimeout(600);
const repOff = await texto('.reproductor');
anota('Audio sin red: «necesita internet… respuestas guardadas»', /necesita internet.*respuestas están guardadas/.test(repOff), repOff.replace(/\n/g, ' · ').slice(0, 160));
await contexto.setOffline(false);
await salirDirecto();

// Speaking: grabación sin enviar y servidor caído
await p.route('**/api/audio**', (r) => r.abort());
await p.getByRole('button', { name: /speaking/i }).first().click().catch(() => {});
await p.locator('.tarjeta').first().click();
await p.waitForSelector('.hablar');
await p.getByRole('button', { name: /empezar grabando/i }).first().click();
await p.waitForTimeout(1500);
await p.getByRole('button', { name: /^terminar$/i }).first().click();
await p.waitForSelector('.hablar audio');
await p.getByRole('button', { name: /enviar a adam/i }).first().click();
await p.waitForTimeout(1500);
const envioFallido = await texto('.hablar');
await foto('03-speaking-no-enviado');
anota('Speaking: envío caído dice qué hacer y ofrece compartir', /No hemos podido enviar tu grabación/.test(envioFallido) && (await p.getByRole('button', { name: /compartir la grabación/i }).count()) > 0, envioFallido.slice(-150).split('\n').join(' · '));
await p.locator('.pie .btn').first().click();
await p.waitForSelector('.confirmar');
const sinEnv = await texto('.confirmar');
await foto('03-speaking-aviso-salir');
anota('Speaking: avisa si se va sin enviar la grabación', /grabación sin enviar|grabación del speaking todavía no se ha enviado/.test(sinEnv), sinEnv.split('\n').join(' · '));
await p.getByRole('button', { name: /volver al examen/i }).click();
await p.unroute('**/api/audio**');
await salirDirecto();

// 3. Servidor de entregas: varios fallos
const cors = { 'access-control-allow-origin': '*' };
for (const [nombre, manejador, esperado] of [
  ['apagado', (r) => r.abort(), /No hemos podido enviárselo a Adam ahora mismo/],
  ['401', (r) => r.fulfill({ status: 401, body: '{}', headers: cors }), /Adam tiene que revisar tu acceso/],
  ['429', (r) => r.fulfill({ status: 429, body: '{}', headers: cors }), /muchas cosas seguidas/],
]) {
  await p.route('**/api/entrega', manejador);
  await abrirParte(/writing/i, /essay|part 1/i);
  await p.locator('textarea').first().fill('Nowadays, many people think that technology has changed the way we live. '.repeat(14));
  await p.locator('.pie .btn').first().click();
  const c = p.getByRole('button', { name: /corregir así|seguir así/i });
  if (await c.count()) await c.first().click();
  await p.waitForTimeout(500);
  await p.getByRole('button', { name: /enviar a adam/i }).first().click();
  await p.waitForTimeout(1200);
  const t = await texto('.resultado-item.pendiente .fila');
  await foto(`03-servidor-${nombre}`);
  anota(`Servidor ${nombre}: texto claro y botón de WhatsApp`, esperado.test(t) && (await p.getByRole('button', { name: /mandar por whatsapp/i }).count()) > 0, t.replace(/\n/g, ' · ').slice(0, 140));
  await p.unroute('**/api/entrega');
  await p.getByRole('button', { name: /inicio|volver al inicio/i }).first().click();
}

anota('Sin errores de JavaScript', errores.length === 0, errores.join(' / '));
await navegador.close();
console.log(fallos === 0 ? '\nTodo bien.' : `\n${fallos} comprobaciones fallan.`);
process.exit(fallos === 0 ? 0 : 1);
