// Recorre en un móvil de 390 px «Change my name»: una alumna elige nombre, lo ve en su saludo y en la clasificación, no
// puede coger el de otro ni el nombre de verdad de un compañero, entra con él en un móvil nuevo, a Adam le llega el correo
// con quién es quién y se lo quita desde la parte de profesor. Arranca él solo un servidor de entregas con datos de
// mentira (todos con el PIN 1234, sin cuenta de correo: los correos quedan en una carpeta) y la app en desarrollo.
// Uso: node scripts/flujo-nombres.mjs <carpeta-capturas>     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fichaPin, guardarPines } from '../servidor/pines.mjs';

const salida = process.argv[2];
if (!salida) throw new Error('Falta la carpeta de las capturas.');
mkdirSync(salida, { recursive: true });
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
// Otros puertos con FLUJO_PUERTO=<n> (servidor en n, app en n+1000).
const PUERTO = Number(process.env.FLUJO_PUERTO ?? 4591);
const API = `http://127.0.0.1:${PUERTO}`;
const APP = `http://127.0.0.1:${PUERTO + 1000}`;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); };

const dir = mkdtempSync(join(tmpdir(), 'elab-nombres-'));
const datos = join(dir, 'datos');
mkdirSync(datos, { recursive: true });
const alumnos = [...readFileSync('src/motor/perfiles.ts', 'utf8').matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]);
guardarPines(datos, Object.fromEntries(alumnos.map((id) => [id, fichaPin(id, '1234')])));
const procesos = [
  spawn(process.execPath, ['servidor/servidor.mjs'], { env: { ...process.env, PUERTO: String(PUERTO), ENTREGAS_DIR: datos, ORIGENES_EXTRA: APP }, stdio: 'ignore' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PUERTO + 1000), '--strictPort'], { env: { ...process.env, VITE_URL_SERVIDOR: API }, stdio: 'ignore' }),
];
const acabar = (codigo) => { for (const p of procesos) p.kill(); process.exit(codigo); };
for (const e of ['unhandledRejection', 'uncaughtException']) process.on(e, (x) => { console.error(x); acabar(1); });
for (const u of [`${API}/api/ping`, APP]) for (let i = 0; i < 80; i++) { try { if ((await fetch(u)).ok) break; } catch { /* aún no */ } await espera(250); }

const pedir = (ruta, cabeceras, cuerpo) => fetch(`${API}${ruta}`, { method: cuerpo ? 'POST' : 'GET', headers: { ...cabeceras, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
const de = (alumno, pin = '1234') => ({ 'X-Alumno': alumno, 'X-Pin': pin });
const ronda = (alumno, n, aciertos) => pedir('/api/vocabulario', de(alumno), { id: `prueba${alumno.replace(/-/g, '')}${n}`, fecha: new Date().toISOString(), juego: 'ronda', aciertos, total: 10 });
await ronda('maria', 1, 9); await ronda('josito', 1, 8); await ronda('laurita', 1, 6);
// Los correos quedan guardados como .eml con el cuerpo en base64: de cada uno, su texto.
const textoDe = (eml) => Buffer.from((eml.split('Content-Transfer-Encoding: base64\r\n\r\n')[1] ?? '').split('\r\n--')[0].replace(/\s+/g, ''), 'base64').toString('utf8');
const correos = () => { const c = join(datos, 'correos'); return existsSync(c) ? readdirSync(c).filter((f) => f.endsWith('.eml')).map((f) => textoDe(readFileSync(join(c, f), 'utf8'))) : []; };
const hasta = async (cond, ms = 6000) => { for (let t = 0; t < ms; t += 200) { if (await cond()) return true; await espera(200); } return false; };

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const errores = [];
async function movil(alumno) {
  const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true });
  if (alumno) await c.addInitScript((a) => { if (!sessionStorage.getItem('ya')) { localStorage.setItem('english-lab.sesion', `${a}:1234`); sessionStorage.setItem('ya', '1'); } }, alumno);
  const p = await c.newPage();
  p.on('pageerror', (e) => errores.push(e.message));
  await p.goto(APP, { waitUntil: 'domcontentloaded' });
  await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
  await p.waitForSelector(alumno ? '.contenido.inicio' : '#buscar-usuario', { timeout: 20000 });
  return p;
}
const foto = async (p, n, entera = false) => { await p.waitForTimeout(450); await p.screenshot({ path: join(salida, `${n}.jpg`), type: 'jpeg', quality: 80, fullPage: entera }); };
const saludo = (p) => p.locator('.cabecera .titulo').first().innerText();
const abrirCambio = async (p) => { await p.getByRole('button', { name: 'Menu' }).click(); await p.getByRole('menuitem', { name: /Change my name/ }).click(); await p.waitForSelector('.cambiar-nombre'); };
const probar = async (p, nombre) => { await p.locator('#mi-nombre').fill(nombre); await p.getByRole('button', { name: 'Save', exact: true }).click(); };
// Lo que se lee en la clasificación del inicio (con pocos alumnos sale en podio, con más en lista).
const tabla = async (p) => (await p.locator('.clas').innerText().catch(() => '')).replace(/\s+/g, ' ');

// ---- 1. María elige nombre ----
const maria = await movil('maria');
prueba('Antes de elegir, la app la saluda con su nombre', (await saludo(maria)) === 'Hola, María');
await abrirCambio(maria);
await foto(maria, '1-cuadro');
prueba('El cuadro dice cómo se llama ahora', /Now you are María, your real name/.test(await maria.locator('.cambiar-nombre').innerText()));
for (const [nombre, aviso] of [['ab', /Too short/], ['hola 😀', /Only letters/], ['Josito', /someone else/], ['jos-ito', /someone else/], ['Gabriela', /someone else/], ['Adam', /someone else/], ['Teacher', /someone else/]]) {
  await probar(maria, nombre);
  prueba(`«${nombre}» no vale y dice por qué`, await hasta(async () => aviso.test(await maria.locator('.cambiar-nombre .aviso-pin').innerText().catch(() => ''))), await maria.locator('.cambiar-nombre .aviso-pin').innerText().catch(() => 'sin aviso'));
}
await foto(maria, '1-no-vale');
await probar(maria, 'Zorro Ártico');
await maria.waitForSelector('.cambiar-nombre', { state: 'detached' });
prueba('Con uno bueno el cuadro se cierra y la app la saluda con él', await hasta(async () => (await saludo(maria)) === 'Hola, Zorro Ártico'), await saludo(maria));
prueba('En la clasificación sale con el nombre elegido, y los demás con el suyo', await hasta(async () => { const t = await tabla(maria); return t.includes('Zorro Ártico') && t.includes('Josito') && !t.includes('María'); }), (await tabla(maria)).slice(0, 200));
await foto(maria, '2-inicio-con-nombre', true);
prueba('A Adam le llega un correo que dice quién es', await hasta(() => correos().some((c) => c.includes('María ha elegido un nombre nuevo') && c.includes('Ahora: «Zorro Ártico»'))), correos().join(' /// ').slice(0, 300));

// ---- 2. Los demás ----
const josito = await movil('josito');
prueba('Un compañero la ve con el nombre elegido, sin su nombre de verdad', await hasta(async () => { const t = await tabla(josito); return t.includes('Zorro Ártico') && t.includes('Laurita') && !t.includes('María'); }), (await tabla(josito)).slice(0, 200));
await abrirCambio(josito);
await probar(josito, 'zorro artico');
prueba('Nadie más puede coger ese nombre (ni sin tildes ni mayúsculas)', await hasta(async () => /already has that name/.test(await josito.locator('.cambiar-nombre .aviso-pin').innerText().catch(() => ''))));
await josito.getByRole('button', { name: 'Cancel' }).click();
prueba('Cancelar no cambia nada', (await saludo(josito)) === 'Hola, Josito');

// ---- 3. Entrar con el nombre elegido en un móvil nuevo ----
const nuevo = await movil(null);
await nuevo.locator('#buscar-usuario').fill('zorro artico');
await nuevo.getByRole('button', { name: 'Buscar' }).click();
await nuevo.waitForSelector('.teclado');
prueba('Buscándose por el nombre elegido pide el PIN, sin decir quién es', (await saludo(nuevo)) === 'Hola, zorro artico' && !(await nuevo.locator('.cabecera').innerText()).includes('María'));
for (const c of '9999') await nuevo.locator('.teclado button', { hasText: c }).first().click();
prueba('Con un PIN que no es el suyo no entra', await hasta(async () => /no valen/.test(await nuevo.locator('.aviso-pin').innerText())));
await foto(nuevo, '3-pin-malo');
for (const c of '1234') await nuevo.locator('.teclado button', { hasText: new RegExp(`^${c}$`) }).click();
await nuevo.waitForSelector('.contenido.inicio', { timeout: 15000 });
prueba('Con su PIN entra y la app sabe quién es', (await saludo(nuevo)) === 'Hola, Zorro Ártico' && (await nuevo.evaluate(() => localStorage.getItem('english-lab.sesion'))) === 'maria:1234', await saludo(nuevo));
await nuevo.getByRole('button', { name: 'Menu' }).click();
await nuevo.getByRole('menuitem', { name: /Sign out/ }).click();
await nuevo.waitForSelector('#buscar-usuario');
prueba('Al salir, en «¿Quién eres?» sale con el nombre elegido', (await nuevo.locator('.recordado b').innerText()) === 'Zorro Ártico');
await foto(nuevo, '3-quien-eres');
await nuevo.locator('#buscar-usuario').fill('Zorro Ártico');
await nuevo.getByRole('button', { name: 'Buscar' }).click();
await nuevo.waitForSelector('.contenido.inicio', { timeout: 15000 });
prueba('Y buscándose por ese nombre entra sin PIN, como con el de verdad', (await saludo(nuevo)) === 'Hola, Zorro Ártico');
const fantasma = await movil(null);
await fantasma.locator('#buscar-usuario').fill('Nadie Nunca');
await fantasma.getByRole('button', { name: 'Buscar' }).click();
await fantasma.waitForSelector('.teclado');
for (const c of '1234') await fantasma.locator('.teclado button', { hasText: new RegExp(`^${c}$`) }).click();
prueba('Un nombre que no es de nadie contesta lo mismo que un PIN malo', await hasta(async () => /no valen/.test(await fantasma.locator('.aviso-pin').innerText())));

// ---- 4. El servidor, por la puerta de atrás ----
prueba('Sin PIN no se puede cambiar el nombre de nadie', (await pedir('/api/nombre', de('josito', '0000'), { nombre: 'Trampa' })).status === 401);
prueba('El profesor no cambia de nombre', (await pedir('/api/nombre', de('adam'), { nombre: 'Trampa' })).status === 403);
prueba('Entrar con el nombre de otro y tu PIN no vale si los PIN son distintos (aquí todos 1234: solo que conteste quién es)', (await (await pedir('/api/entrar', { 'X-Usuario': encodeURIComponent('Zorro Ártico'), 'X-Pin': '1234' })).json()).id === 'maria');
const intento = { id: 'intentonombres1', fecha: new Date().toISOString(), segundos: 60, partes: [{ ejercicio: 'pau-1-reading', examen: 'pau', destreza: 'prueba', numero: 1, parte: 1, nombreParte: 'Reading', aciertos: 3, total: 4, vacias: 0, segundos: 60, respuestas: { 1: 'a' } }] };
prueba('Un intento suyo se guarda', (await pedir('/api/intento', de('maria'), intento)).status === 201);
prueba('El correo del intento lleva el nombre elegido y el de verdad', await hasta(() => correos().some((c) => c.includes('ha terminado un intento') && /Zorro[^\n]*\(Mar/.test(c))));

// ---- 5. Adam lo ve y se lo quita ----
const adam = await movil('adam');
const clave = readFileSync(join(datos, 'clave-adam.txt'), 'utf8').trim();
await adam.evaluate((c) => { sessionStorage.setItem('english-lab.clave-profe', c); location.hash = '#/profe'; }, clave);
await adam.waitForSelector('.nombre-elegido');
await foto(adam, '4-profe', true);
prueba('La parte de profesor enseña quién es quién', (await adam.locator('.nombre-elegido b').innerText()) === 'Zorro Ártico (María)' && (await adam.locator('.intento-profe b').first().innerText()).startsWith('Zorro Ártico (María)'), await adam.locator('.nombre-elegido b').innerText());
prueba('El profesor no tiene «Change my name»', await (async () => { const q = await movil('adam'); await q.getByRole('button', { name: 'Menu' }).click(); const n = await q.getByRole('menuitem', { name: /Change my name/ }).count(); await q.context().close(); return n === 0; })());
await adam.getByRole('button', { name: 'Quitárselo' }).click();
prueba('«Quitárselo» la deja con su nombre', await hasta(async () => (await adam.locator('.nombre-elegido b').innerText()) === 'María' && (await adam.getByRole('button', { name: 'Dejarle elegir otra vez' }).count()) === 1));
await foto(adam, '4-profe-quitado', true);
prueba('Los compañeros vuelven a verla con su nombre', await hasta(async () => (await (await pedir('/api/clasificacion', de('josito'))).json()).tablas.todo.semana.some((x) => x.nombre === 'María')));
prueba('Con el nombre quitado ya no se entra con él', (await pedir('/api/entrar', { 'X-Usuario': encodeURIComponent('Zorro Ártico'), 'X-Pin': '1234' })).status === 401);
await maria.reload({ waitUntil: 'domcontentloaded' });
await maria.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await maria.waitForSelector('.contenido.inicio');
prueba('A ella la app vuelve a saludarla con su nombre', await hasta(async () => (await saludo(maria)) === 'Hola, María'), await saludo(maria));
await abrirCambio(maria);
prueba('Y no puede elegir otro: se lo dice', await hasta(async () => /Adam has switched this off/.test(await maria.locator('.cambiar-nombre').innerText())) && (await maria.locator('#mi-nombre').isDisabled()));
await foto(maria, '5-vetado');
prueba('Tampoco saltándose la app', (await pedir('/api/nombre', de('maria'), { nombre: 'Otro Nombre' })).status === 403);
await maria.getByRole('button', { name: 'Cancel' }).click();
await adam.getByRole('button', { name: 'Dejarle elegir otra vez' }).click();
prueba('«Dejarle elegir otra vez» la quita de la lista', await hasta(async () => (await adam.locator('.nombre-elegido').count()) === 0));
await abrirCambio(maria);
await probar(maria, 'Lince');
prueba('Y entonces vuelve a poder elegir', await hasta(async () => (await saludo(maria)) === 'Hola, Lince'), await saludo(maria));
await abrirCambio(maria);
await maria.getByRole('button', { name: 'Use my real name' }).click();
prueba('«Use my real name» la devuelve al suyo', await hasta(async () => (await saludo(maria)) === 'Hola, María'), await saludo(maria));

// ---- 6. El límite de cambios al día ----
let ultimo = 0;
for (let i = 0; i < 6; i++) ultimo = (await pedir('/api/nombre', de('laurita'), { nombre: `Cambio ${i}` })).status;
prueba('Más de cinco cambios en un día no se admiten', ultimo === 429);

prueba('Sin errores de la página', errores.length === 0, errores.slice(0, 5).join(' | '));
console.log(fallos ? `${fallos} fallos` : 'Todo bien');
await navegador.close();
acabar(fallos ? 1 : 0);
