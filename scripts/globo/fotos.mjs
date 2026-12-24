// Fotos del globo en claro y oscuro, en ordenador, y Australia; mide también cuánto tarda en pintarse.
// Uso (con la app en marcha como en flujo-acentos.mjs): node scripts/globo/fotos.mjs <carpeta> [url]
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const [salida, url = 'http://localhost:5293/'] = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
const nav = await chromium.launch({ channel: 'chrome', headless: true });
for (const [nombre, width, height, colorScheme] of [['oscuro', 390, 844, 'dark'], ['pc', 1280, 800, 'light'], ['pequeno', 320, 568, 'light']]) {
  const c = await nav.newContext({ viewport: { width, height }, deviceScaleFactor: 2, colorScheme });
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await c.route('http://127.0.0.1:59999/**', (r) => r.fulfill(r.request().method() === 'OPTIONS' ? { status: 204, headers: cors } : { status: r.request().url().endsWith('/api/entrar') ? 200 : 404, headers: cors, contentType: 'application/json', body: '{"ok":true}' }));
  await c.addInitScript(() => localStorage.setItem('english-lab.sesion', 'adam:1234'));
  const p = await c.newPage();
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto(url, { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
  await p.waitForSelector('.contenido.inicio', { timeout: 20000 });
  await p.locator('nav button', { hasText: 'New' }).click();
  await p.locator('.nue-tema.t-acentos').click();
  await p.waitForSelector('.ace-mapa');
  if (nombre === 'oscuro') {
    const s = await c.newCDPSession(p);
    await s.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    console.log('ms por cuadro girando, procesador 4 veces más lento:', await p.evaluate(() => new Promise((ok) => { const t0 = performance.now(); let n = 0; const f = () => (++n < 60 ? requestAnimationFrame(f) : ok(((performance.now() - t0) / 60).toFixed(1))); requestAnimationFrame(f); })));
    await s.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  }
  // El mundo entero, cara a cara: qué dibujos se ven y si alguno tapa a otro.
  await p.getByRole('button', { name: 'See the whole world' }).click();
  await p.waitForTimeout(1300);
  for (let k = 0; k < 6; k++) {
    const pisan = await p.locator('.ace-pin').evaluateAll((l) => { const c = l.filter((e) => getComputedStyle(e).visibility === 'visible').flatMap((e) => [...e.querySelectorAll(':scope > i, :scope > span')].filter((x) => getComputedStyle(x).opacity !== '0').map((x) => ({ de: e.dataset.sitio ?? 'islas', r: x.getBoundingClientRect() }))); return c.flatMap((a, i) => c.slice(i + 1).filter((b) => b.de !== a.de && a.r.left + 3 < b.r.right && b.r.left + 3 < a.r.right && a.r.top + 2 < b.r.bottom && b.r.top + 2 < a.r.bottom).map((b) => `${a.de}/${b.de}`)); });
    console.log(nombre, 'cara', k, 'se pisan:', [...new Set(pisan)].join() || 'ninguno');
    await p.locator('.ace-mundo').screenshot({ path: join(salida, `${nombre}-cara${k}.png`) });
    const g = await p.locator('.ace-mapa').boundingBox(), [gx, gy] = [g.x + g.width / 2, g.y + g.height / 2], paso = g.height * 0.23;
    await p.mouse.move(gx + paso, gy + 20); await p.mouse.down(); await p.mouse.move(gx - paso, gy + (k < 1 ? -8 : 20), { steps: 6 }); await p.waitForTimeout(150); await p.mouse.up(); await p.waitForTimeout(150);
  }
  await p.getByRole('button', { name: 'See the whole world' }).click();
  await p.waitForTimeout(1300);
  await p.locator('.ace-pin.grupo').click();
  await p.waitForTimeout(1500);
  const caja = await p.locator('.ace-mapa').boundingBox();
  const fuera = await p.locator('.ace-pin').evaluateAll((l, c) => l.filter((e) => getComputedStyle(e).visibility === 'visible').flatMap((e) => [...e.querySelectorAll('i, span')]).filter((e) => { const r = e.getBoundingClientRect(); return r.left < c.x || r.right > c.x + c.width || r.top < c.y || r.bottom > c.y + c.height; }).map((e) => e.textContent), caja);
  console.log(nombre, 'globo', JSON.stringify(caja), 'lienzo', JSON.stringify(await p.locator('.ace-mapa canvas').boundingBox()), 'nombres cortados:', fuera.join() || 'ninguno');
  await p.screenshot({ path: join(salida, `${nombre}-islas.png`) });
  await p.getByRole('button', { name: 'See the whole world' }).click();
  await p.waitForTimeout(1300);
  const b = await p.locator('.ace-mapa').boundingBox(), [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  for (let k = 0; k < 9 && !(await p.locator('.ace-pin[data-sitio="aus"]').isVisible()); k++) {
    await p.mouse.move(x + 60, y); await p.mouse.down(); await p.mouse.move(x - 60, y - 15, { steps: 6 }); await p.waitForTimeout(120); await p.mouse.up();
  }
  await p.locator('.ace-pin[data-sitio="aus"]').click();
  await p.waitForTimeout(1400);
  await p.screenshot({ path: join(salida, `${nombre}-australia.png`), fullPage: true });
  await c.close();
}
await nav.close();
