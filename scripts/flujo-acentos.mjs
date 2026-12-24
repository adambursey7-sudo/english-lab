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

const navegador = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] });
const contexto = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
await contexto.route('http://127.0.0.1:59999/**', (ruta) => {
  const pedido = ruta.request();
  if (pedido.method() === 'OPTIONS') return ruta.fulfill({ status: 204, headers: cors });
  const entrar = pedido.url().endsWith('/api/entrar');
  return ruta.fulfill({ status: entrar ? 200 : 404, headers: cors, contentType: 'application/json', body: entrar ? '{"ok":true}' : '{}' });
});
await contexto.addInitScript(() => localStorage.setItem('english-lab.sesion', 'adam:1234'));
const p = await contexto.newPage();
p.setDefaultTimeout(8000);
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
const audios = [];
p.on('response', (r) => { if (r.url().includes('/acentos/') && r.url().endsWith('.mp3')) audios.push(r.status()); });
const foto = async (n, entera = false) => { await p.waitForTimeout(350); await p.screenshot({ path: join(salida, `${n}.png`), fullPage: entera }); };
const cabe = async () => (await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)) <= 1;

await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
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
anota('El globo tiene los dieciocho sitios (15 completos y 3 en corto)', (await p.locator('.ace-pin[data-sitio]').count()) === 18);
anota('Pasaporte con quince sellos vacíos', (await p.locator('.ace-pasaporte .ace-sello').count()) === 15 && (await p.locator('.ace-pasaporte .ace-sello.ok').count()) === 0);
anota('Nueve juegos con todos los sitios', (await p.locator('section.bloque', { hasText: 'Play with all' }).locator('.tarjeta').count()) === 9);
anota('Cabe en el móvil', await cabe());
// El globo: gira con el dedo, no deja de bajar la página y las islas se abren en siete sitios que no se pisan.
const huella = () => p.locator('.ace-mapa canvas').evaluate((c) => c.toDataURL().length + c.toDataURL().slice(20000, 20400));
const visibles = () => p.locator('.ace-pin').evaluateAll((l) => l.filter((e) => getComputedStyle(e).visibility === 'visible').map((e) => e.dataset.sitio ?? 'islas').sort().join());
const globo = await p.locator('.ace-mapa').boundingBox();
const cdp = await contexto.newCDPSession(p);
const dedo = async (type, ...puntos) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: puntos.map(([x, y], id) => ({ x, y, id })) });
const [gx, gy] = [globo.x + globo.width / 2, globo.y + globo.height / 2];
const inicio = await visibles();
anota('De entrada se ven Nueva York, Canadá, Jamaica y el grupo de las islas', ['islas', 'ny', 'can', 'jam'].every((x) => inicio.split(',').includes(x)), inicio);
const antesDeGirar = await huella();
const bajada = await p.evaluate(() => scrollY);
await dedo('touchStart', [gx + 40, gy + 60]);
for (let k = 1; k <= 12; k++) { await dedo('touchMove', [gx + 40 - k * 14, gy + 60 - k * 5]); await p.waitForTimeout(16); }
await dedo('touchEnd');
await p.waitForTimeout(1500);
anota('Gira con el dedo y la página no se mueve', (await huella()) !== antesDeGirar && (await p.evaluate(() => scrollY)) === bajada);
await foto('1b-girado');
await p.getByRole('button', { name: 'See the whole world' }).click();
await p.waitForTimeout(1300);
await dedo('touchStart', [gx - 30, gy], [gx + 30, gy]);
for (let k = 1; k <= 10; k++) { await dedo('touchMove', [gx - 30 - k * 9, gy], [gx + 30 + k * 9, gy]); await p.waitForTimeout(16); }
await dedo('touchEnd');
await foto('1c-pellizco');
await p.getByRole('button', { name: 'See the whole world' }).click();
await p.waitForTimeout(1300);
/** Abre la ficha de un sitio desde el globo. */
const irA = async (id) => {
  if (!(await p.locator(`.ace-pin[data-sitio="${id}"]`).isVisible())) { await p.getByRole('button', { name: 'See the whole world' }).click(); await p.waitForTimeout(1300); }
  const islas = p.locator('.ace-pin.grupo');
  if (await islas.isVisible()) { await islas.click(); await p.waitForTimeout(1300); }
  await p.locator(`.ace-pin[data-sitio="${id}"]`).click();
  await p.locator('.ace-ficha .btn').click();
  await p.waitForSelector('.ace-intro');
};
anota('El botón del mundo vuelve al principio', (await visibles()) === inicio, await visibles());
// Los colores del inglés (24/12): leyenda, un país en corto con sus claves, un país sin dibujo y uno sin inglés.
anota('Leyenda con el rojo, el naranja, los cinco azules y el gris', (await p.locator('.ace-leyenda li').count()) === 8);
await p.locator('.ace-pin[data-sitio="jam"]').click();
await p.waitForTimeout(1300);
anota('Jamaica: papel, sonidos, gramática y palabras', /Main language[\s\S]*80% or more[\s\S]*Sounds[\s\S]*Grammar[\s\S]*Words/.test(await p.locator('.ace-ficha').innerText()));
await foto('1f-jamaica', true);
for (const id of ['ken', 'sgp', 'phl', 'jam']) {
  for (let k = 0; k < 9 && !(await p.locator(`.ace-pin[data-sitio="${id}"]`).isVisible()); k++) {
    if (!k) { await p.getByRole('button', { name: 'See the whole world' }).click(); await p.waitForTimeout(1300); }
    await dedo('touchStart', [gx + 60, gy]);
    for (let q = 1; q <= 6; q++) { await dedo('touchMove', [gx + 60 - q * 20, gy - q * 2]); await p.waitForTimeout(16); }
    await p.waitForTimeout(120); await dedo('touchEnd'); await p.waitForTimeout(200);
  }
  await p.locator(`.ace-pin[data-sitio="${id}"]`).click();
  await p.waitForTimeout(1300);
  const suena = p.waitForResponse((r) => (r.url().includes(`/acentos/${id}/`) || r.url().includes(`/acentos/voces/${id}-`)) && r.url().endsWith('.mp3')).catch(() => null);
  await p.locator('.ace-ficha .ace-oir').click();
  const r = await suena;
  await p.waitForTimeout(500);
  anota(`Voz de ${id}: suena y lleva su crédito`, !!r && [200, 206].includes(r.status()) && /Tap to stop/.test(await p.locator('.ace-ficha .ace-oir').innerText()) && /CC/.test(await p.locator('.ace-ficha .ace-credito').innerText()));
  await p.locator('.ace-ficha .ace-oir').click();
  // Si el lienzo se quedara en blanco, todos estos puntos serían transparentes o del color del cielo.
  const tonos = await p.locator('.ace-mapa canvas').evaluate((c) => { const g = c.getContext('2d'); return [0.2, 0.35, 0.65, 0.8].flatMap((x) => [0.2, 0.5, 0.8].map((y) => [...g.getImageData(c.width * x, c.height * y, 1, 1).data].join())); });
  anota(`El globo sigue pintado en ${id}`, tonos.every((x) => x !== '16,27,63,255' && !x.endsWith(',0')), [...new Set(tonos)].length + ' tonos');
  await foto(`1f-${id}`);
}
await p.getByRole('button', { name: 'See the whole world' }).click();
await p.waitForTimeout(1300);
const nyc = await p.locator('.ace-pin[data-sitio="ny"]').boundingBox();
await p.touchscreen.tap(nyc.x - 28, nyc.y + 8);
anota('Tocar Estados Unidos dice qué papel tiene el inglés', /United States[\s\S]*Main language[\s\S]*80% or more/.test(await p.locator('.ace-ficha').innerText().catch(() => '')));
await foto('1g-pais');
await p.getByRole('button', { name: 'See the whole world' }).click();
await p.waitForTimeout(1300);
await p.locator('.ace-pin.grupo').click();
await p.waitForTimeout(1300);
await foto('1d-islas');
anota('Las islas se abren en sus siete sitios', (await visibles()) === 'bel,bir,car,dub,edi,man,new', await visibles());
const cajas = await p.locator('.ace-pin').evaluateAll((l) => l.filter((e) => getComputedStyle(e).visibility === 'visible').flatMap((e) => [...e.querySelectorAll('i, span')]).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }));
anota('Los nombres caben en el globo', cajas.every((r) => r[0] >= globo.x && r[2] <= globo.x + globo.width && r[1] >= globo.y && r[3] <= globo.y + globo.height));
const pisan = cajas.some((a, i) => cajas.some((b, j) => j > i && a[0] + 4 < b[2] && b[0] + 4 < a[2] && a[1] + 1 < b[3] && b[1] + 1 < a[3]));
anota('Los nombres del mapa no se pisan', !pisan);

await p.locator('.ace-pin[data-sitio="dub"]').click();
await p.waitForSelector('.ace-ficha');
await foto('1e-ficha-dublin', true);
anota('La ficha del globo dice por qué se conoce y suena', /Book of Kells/.test(await p.locator('.ace-ficha').innerText()));
await p.locator('.ace-ficha .btn').click();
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
anota('Siete juegos de Dublín y «Your turn»', (await p.locator('section.bloque .tarjeta').count()) === 8);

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
await p.evaluate(() => localStorage.setItem('english-lab.acentos:adam', '["dub","aus"]'));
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

// Lo nuevo del 23/12 (noche): misma frase, tres voces, escribir, charla, tu turno y niveles de oído.
const alMapa = async () => { for (let k = 0; k < 3 && !(await p.locator('.ace-mapa').count()); k++) await p.locator('.cabecera button').last().click(); await p.waitForSelector('.ace-mapa'); };
const abrir = async (t) => { await alMapa(); await p.locator('.tarjeta', { hasText: t }).first().click(); };
const sonado = async (n) => { const antes = audios.length; await n.click(); for (let k = 0; k < 20 && audios.length === antes; k++) await p.waitForTimeout(100); return audios.slice(antes).some((x) => x === 200 || x === 206); };
await abrir('The same sentence');
await p.waitForSelector('.ace-voz');
anota('Misma frase: trece sitios', (await p.locator('.ace-voz').count()) === 13);
anota('Misma frase: suena y marca la palabra', (await sonado(p.locator('.ace-voz', { hasText: 'Dublin' }))) && (await p.locator('.ace-frase mark').innerText()) === 'things');
await p.getByRole('button', { name: /Another voice/ }).click();
anota('Misma frase: cambia de voz', /Voice 2 of 4/.test(await p.locator('.ace-voz', { hasText: 'Dublin' }).innerText()));
await foto('12-misma-frase', true);
anota('Misma frase: cabe', await cabe());
await abrir('Odd one out');
await p.waitForSelector('.voc-pregunta .ace-oir');
anota('Tres voces con la misma frase', (await p.locator('.voc-pregunta .ace-oir').count()) === 3 && await sonado(p.locator('.voc-pregunta .ace-oir').first()));
await p.locator('.voc-opcion').first().click();
await foto('13-distinta', true);
await abrir('Write what you hear');
await p.waitForSelector('.ace-escribir');
await foto('14-escribe');
anota('Escribir: dos huecos', (await p.locator('.ace-escribir input').count()) === 2);
for (let k = 0; k < 2; k++) await p.locator('.ace-escribir input').nth(k).fill('zzz');
await p.getByRole('button', { name: 'Check' }).click();
anota('Escribir: corrige y enseña la frase', /They said/.test(await p.locator('.voc-respuesta').innerText()));
await foto('15-escribe-respuesta', true);
anota('Escribir: cabe', await cabe());
await abrir('Real talk');
await p.waitForSelector('.voc-pregunta .voc-frase');
anota('Charla: audio y tres respuestas', (await p.locator('.voc-opcion').count()) === 3 && await sonado(p.locator('.voc-pregunta .ace-oir')));
await foto('16-charla', true);
await abrir('Your turn');
await p.getByRole('button', { name: /Record yourself/ }).click();
await p.waitForSelector('text=Stop recording', { timeout: 5000 });
await p.waitForTimeout(700);
await p.getByRole('button', { name: /Stop recording/ }).click();
await p.waitForSelector('text=Listen to both', { timeout: 5000 });
anota('Tu turno: graba y deja oír las dos', await sonado(p.getByRole('button', { name: /Listen to both/ })));
await foto('17-tu-turno', true);
anota('Tu turno: cabe', await cabe());
await alMapa();
await p.getByRole('button', { name: /Play level 1/ }).click();
await p.waitForSelector('.voc-pregunta');
for (let k = 0; k < 20; k++) {
  await p.locator('.voc-opcion').first().click();
  const b = p.getByRole('button', { name: /^(Finish|Next)$/ });
  const fin = (await b.innerText()) === 'Finish';
  await b.click();
  if (fin) break;
}
await p.waitForSelector('.ace-nivel-fin');
await foto('18-oido-fin', true);
await alMapa();
anota('Oído: vuelve al mapa con su nivel', /Level [12] of 8/.test(await p.locator('.ace-oido').innerText()));
await foto('19-mapa-final', true);
await irA('car');
await p.waitForSelector('.ace-sonido-voz');
anota('Cardiff: sonidos con voz', (await p.locator('.ace-sonido-voz').count()) === 3 && await sonado(p.locator('.ace-sonido-voz .ace-oir').first()));
await foto('20-cardiff', true);
anota('Cardiff: sin «Real talk»', (await p.locator('.tarjeta', { hasText: 'Real talk' }).count()) === 0);
// Singapur y Filipinas (24/12): completos, con voces de Common Voice y sin «Odd one out».
for (const [id, nombre] of [['sgp', 'Singapore'], ['phl', 'The Philippines']]) {
  await alMapa();
  await p.locator('.tarjeta.ace-sitio', { hasText: nombre }).click();
  await p.getByRole('tab', { name: 'Listen' }).click();
  anota(`${nombre}: tres voces suyas con crédito CC0`, (await p.locator('.ace-muestra').count()) === 3 && /CC0/.test(await p.locator('.ace-muestra .ace-credito').first().innerText()) && await sonado(p.locator('.ace-muestra .ace-oir').first()));
  await foto(`21-${id}`, true);
  anota(`${nombre}: bandera y juegos, sin «Odd one out»`, (await p.locator('.ace-intro .ace-bandera').evaluate((e) => e.naturalWidth > 0)) && (await p.locator('.tarjeta', { hasText: 'Write what you hear' }).count()) === 1 && (await p.locator('.tarjeta', { hasText: 'Odd one out' }).count()) === 0);
  await p.locator('.tarjeta', { hasText: 'Write what you hear' }).click();
  await p.waitForSelector('.ace-escribir');
  anota(`${nombre}: se juega con su voz`, await sonado(p.locator('.voc-pregunta .ace-oir')));
  await p.locator('.cabecera button').last().click();
  await p.locator('.tarjeta', { hasText: 'Your turn' }).click();
  anota(`${nombre}: «Your turn» con sus frases`, /Sentence 1 of 1[0-9]/.test(await p.locator('.ace-elegir').innerText()) && await sonado(p.locator('.ace-comparar .ace-oir')));
  anota(`${nombre}: cabe`, await cabe());
}
anota('Sin errores en la página', errores.length === 0, errores.join(' | '));
await navegador.close();
console.log(fallos ? `\n${fallos} fallos` : '\nTodo bien');
process.exit(fallos ? 1 : 0);
