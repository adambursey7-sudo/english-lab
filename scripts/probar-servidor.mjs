// Prueba el servidor de entregas en local con datos de mentira (carpeta temporal, alumnos de prueba): PIN, bloqueo,
// tamaños, entradas mal formadas, subidas a la vez, nombres con ../ y que la clave de Adam no salga en los registros.
// Uso: node scripts/probar-servidor.mjs        (sale con código 1 si algo falla)
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fichaPin, guardarPines } from '../servidor/pines.mjs';

const PUERTO = 4190 + Math.floor(Math.random() * 500);
const base = `http://127.0.0.1:${PUERTO}`;
const dir = mkdtempSync(join(tmpdir(), 'elab-servidor-'));
const perfiles = join(dir, 'perfiles.ts');
writeFileSync(perfiles, `export const PERFILES = [\n  { id: 'ana', nombre: 'Ana', examen: 'c1' },\n  { id: 'luis', nombre: 'Luis', examen: 'pau' },\n  { id: 'profe', nombre: 'Profe', examen: 'c1', profe: true },\n  { id: 'nuevo', nombre: 'Nuevo', examen: 'b1' },\n  { id: 'eva', nombre: 'Eva', examen: 'b2', examenes: ['b2', 'b1can'] },\n  { id: 'teo', nombre: 'Teo', examen: 'b2' },\n];\n`);
const datos = join(dir, 'datos');
// Los PIN, donde los tiene el servidor de verdad: en su carpeta de datos, no en la lista de alumnos. «nuevo» aún no tiene.
mkdirSync(datos, { recursive: true });
const pines = { ana: fichaPin('ana', '1234'), luis: fichaPin('luis', '4321'), profe: fichaPin('profe', '9999'), eva: fichaPin('eva', '5555'), teo: fichaPin('teo', '2468') };
guardarPines(datos, pines);

const proc = spawn(process.execPath, ['servidor/servidor.mjs'], { env: { ...process.env, DICCIONARIO_PRUEBA: '1', PUERTO: String(PUERTO), ENTREGAS_DIR: datos, PERFILES_TS: perfiles, MAX_DISCO_ALUMNO: '3000000' }, stdio: ['ignore', 'pipe', 'pipe'] });
let registro = '';
proc.stdout.on('data', (d) => (registro += d));
proc.stderr.on('data', (d) => (registro += d));
await new Promise((ok, mal) => { const t = setInterval(async () => { try { if ((await fetch(`${base}/api/ping`)).ok) { clearInterval(t); ok(); } } catch {} }, 150); setTimeout(() => mal(new Error('no arranca')), 8000); });
const CLAVE = readFileSync(join(datos, 'clave-adam.txt'), 'utf8').trim();

let fallos = 0;
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); };
const alumno = (id = 'ana', pin = '1234', extra = {}) => ({ 'X-Alumno': id, 'X-Pin': pin, ...extra });
const json = (h = alumno()) => ({ ...h, 'Content-Type': 'application/json' });
// Si el servidor corta la conexión (p. ej. al rechazar un cuerpo enorme) se cuenta como estado 0 en vez de romper la prueba.
const post = (ruta, cuerpo, cabeceras) => fetch(base + ruta, { method: 'POST', headers: cabeceras, body: cuerpo }).catch((e) => ({ status: 0, json: async () => ({}), error: e }));
const entrega = (texto = 'Hello world', extra = {}) => JSON.stringify({ ejercicio: 'c1-writing-1', n: 1, numero: 4, parte: 1, titulo: 'Essay', texto, ...extra });
const adam = (c = CLAVE) => ({ Authorization: `Bearer ${c}` });
const audioFalso = (n = 5000) => Buffer.alloc(n, 7);

// --- PIN ---
prueba('Entrega con PIN bueno: 201', (await post('/api/entrega', entrega(), json())).status === 201);
prueba('Sin cabeceras: 401', (await post('/api/entrega', entrega(), { 'Content-Type': 'application/json' })).status === 401);
prueba('Alumno que no existe: 401', (await post('/api/entrega', entrega(), json(alumno('pepe')))).status === 401);
prueba('PIN de otro alumno: 401', (await post('/api/entrega', entrega(), json(alumno('ana', '4321')))).status === 401);
prueba('PIN con letras o largo: 401', (await post('/api/entrega', entrega(), json(alumno('ana', '12a4')))).status === 401 && (await post('/api/entrega', entrega(), json(alumno('ana', '123456')))).status === 401);
const entrar = async (id, pin) => (await fetch(`${base}/api/entrar`, { headers: alumno(id, pin) })).status;
prueba('Entrar con el PIN bueno: 200; con otro o sin nada: 401', (await entrar('ana', '1234')) === 200 && (await entrar('ana', '4321')) === 401 && (await fetch(`${base}/api/entrar`)).status === 401);
prueba('Un alumno al que aún no se le ha puesto PIN no entra, y no se le dice que el PIN está mal: 503', (await entrar('nuevo', '1234')) === 503 && (await entrar('nuevo', '0000')) === 503);
prueba('La huella antigua, la que iba en la app, ya no vale como PIN', (await entrar('ana', 'a'.repeat(64))) === 401);
// Una sesión guardada con el PIN de antes lo repite cada vez que se abre la app: eso no puede dejar bloqueado al alumno.
const viejas = [];
for (let i = 0; i < 12; i++) viejas.push(await entrar('eva', '1111'));
prueba('Repetir el mismo PIN malo (una sesión antigua) no bloquea', viejas.every((c) => c === 401) && (await entrar('eva', '5555')) === 200, viejas.join(','));
// Adam cambia un PIN con scripts/pin.mjs: vale en el momento, sin reiniciar, y el anterior deja de abrir.
await new Promise((r) => setTimeout(r, 30));
guardarPines(datos, { ...pines, eva: fichaPin('eva', '7777') });
prueba('Cambiar un PIN vale sin reiniciar el servidor y jubila el anterior', (await entrar('eva', '7777')) === 200 && (await entrar('eva', '5555')) === 401 && (await entrar('ana', '1234')) === 200);
// Antes, un acierto borraba los fallos: bastaba esperar a que el alumno de verdad abriese la app para seguir probando.
const teo = [];
for (const pin of ['0001', '0002', '0003', '0004', '2468', '0005', '2468']) teo.push(await entrar('teo', pin));
prueba('Un acierto por medio no borra los fallos: al quinto PIN malo, bloqueo', teo.join() === '401,401,401,401,200,401,429', teo.join(','));
guardarPines(datos, { ...pines, eva: fichaPin('eva', '7777'), teo: fichaPin('teo', '1357') });
prueba('Si Adam le cambia el PIN a un bloqueado, puede entrar con el nuevo', (await entrar('teo', '1357')) === 200);
// A medio escribir o roto, el archivo no deja a nadie fuera: siguen valiendo los PIN que ya estaban leídos.
await new Promise((r) => setTimeout(r, 30));
writeFileSync(join(datos, 'pines.json'), '{ "ana": ');
const conRoto = [await entrar('ana', '1234'), await entrar('eva', '7777'), await entrar('ana', '4321')];
guardarPines(datos, { ...pines, eva: fichaPin('eva', '7777'), teo: fichaPin('teo', '1357') });
prueba('Con pines.json roto siguen valiendo los PIN de antes, y se arregla al reescribirlo', conRoto.join() === '200,200,401' && (await entrar('ana', '1234')) === 200, conRoto.join(','));
prueba('Los PIN no se guardan en claro', !/"(1234|4321|9999|7777)"/.test(readFileSync(join(datos, 'pines.json'), 'utf8')));
prueba('Cada alumno recibe solo sus notas', (await (await fetch(`${base}/api/notas`, { headers: alumno('luis', '4321') })).json()).ana === undefined);

// --- Vocabulario y clasificación (antes de bloquear a luis) ---
const luis = alumno('luis', '4321');
const ronda = (id, aciertos, extra = {}) => post('/api/vocabulario', JSON.stringify({ id, fecha: new Date().toISOString(), juego: 'ronda', aciertos, total: 10, ...extra }), json(luis));
const BONO = 10; // 10 puntos por cada día con 5 preguntas o más
const tabla = async (h) => (await fetch(`${base}/api/clasificacion`, { headers: h })).json();
prueba('Sin puntos, todas las tablas salen vacías', Object.values((await tabla(luis)).grupos).every((g) => g.length === 0));
prueba('Ronda de vocabulario: 201', (await ronda('ronda00001', 8)).status === 201);
prueba('La misma ronda otra vez no cuenta doble: 200', (await ronda('ronda00001', 8)).status === 200 && (await tabla(luis)).grupos.pau[0].puntos === 8 + BONO);
prueba('Ronda sin id o vacía: 400', (await ronda('', 8)).status === 400 && (await ronda('ronda00002', 0, { total: 0 })).status === 400);
prueba('Aciertos inflados se recortan al total', (await ronda('ronda00003', 9999)).status === 201 && (await tabla(luis)).grupos.pau[0].puntos === 18 + BONO);
for (let i = 0; i < 6; i++) await ronda(`rondatope${i}`, 10);
prueba('Tope de 60 puntos de vocabulario al día (más 10 por haber practicado hoy)', (await tabla(luis)).grupos.pau[0].puntos === 60 + BONO);
await ronda('rondavieja1', 10, { fecha: new Date(Date.now() - 8 * 86_400_000).toISOString() });
prueba('Lo de hace más de una semana no suma', (await tabla(luis)).grupos.pau[0].puntos === 60 + BONO);
prueba('El vocabulario de Luis (PAU) no sale en las tablas de otros exámenes', Object.entries((await tabla(luis)).grupos).every(([e, g]) => e === 'pau' || g.length === 0));
await post('/api/vocabulario', JSON.stringify({ id: 'rondaeva001', fecha: new Date().toISOString(), juego: 'ronda', aciertos: 6, total: 10 }), json(alumno('eva', '7777')));
{ const g = (await tabla(luis)).grupos; prueba('El vocabulario suma en cada uno de los exámenes de su ficha, y solo en esos', g.b2[0]?.puntos === 6 + BONO && g.b1can[0]?.puntos === 6 + BONO && g.pau.length === 1 && g.c1.length === 0 && g.b1.length === 0, JSON.stringify(g)); }
// Un móvil con el reloj adelantado: la ronda se guarda con la hora del servidor (si no, el domingo a medianoche contaría en dos semanas).
await ronda('rondafutura1', 1, { fecha: new Date(Date.now() + 45_000).toISOString() });
prueba('Una fecha adelantada se guarda como «ahora», nunca en el futuro', JSON.parse(readFileSync(join(datos, 'vocabulario', 'luis.json'), 'utf8')).every((r) => Date.parse(r.fecha) <= Date.now()));
const intentoC1 = (id, aciertos) => post('/api/intento', JSON.stringify({ id, fecha: new Date().toISOString(), segundos: 60, partes: [{ ejercicio: 'c1-x', examen: 'c1', destreza: 'listening', numero: 1, parte: 1, nombreParte: 'x', aciertos, total: 8, vacias: 0, segundos: 60, respuestas: {} }] }), json());
await intentoC1('intentoaaa1', 5); await intentoC1('intentoaaa2', 7); await intentoC1('intentoaaa3', 3);
const deAna = await tabla(alumno());
prueba('Del mismo ejercicio cuenta solo la mejor vez', deAna.grupos.c1[0].puntos === 7 + BONO && deAna.grupos.c1[0].yo === true);
prueba('Todos ven todas las tablas, sin más datos que nombre y puntos', deAna.grupos.pau.length === 1 && Object.keys(deAna.grupos.pau[0]).join() === 'nombre,puntos,yo' && deAna.grupos.pau[0].yo === false);
const deProfe = await tabla(alumno('profe', '9999'));
prueba('El profesor ve todos los exámenes y no compite', deProfe.grupos.c1.length === 1 && deProfe.grupos.pau.length === 1 && !JSON.stringify(deProfe).includes('Profe'));
prueba('Clasificación sin PIN: 401', (await fetch(`${base}/api/clasificacion`)).status === 401);
// La tabla se guarda ya calculada: tiene que seguir al día y marcar «tú» según quién la pide.
await tabla(luis);
prueba('Otro intento de Ana: 201', (await intentoC1('intentoaaa4', 8)).status === 201);
const trasOtro = await tabla(luis);
prueba('La tabla guardada se rehace al entrar puntos nuevos', trasOtro.grupos.c1[0].puntos === 8 + BONO);
prueba('«Tú» depende de quién pide la tabla, no de quién la pidió antes', trasOtro.grupos.c1[0].yo === false && trasOtro.grupos.pau[0].yo === true && (await tabla(alumno())).grupos.c1[0].yo === true);
{
  const v = await tabla(alumno());
  const general = v.tablas?.todo?.semana ?? [];
  prueba('Tabla general con todos, porcentaje y días, sin ids de alumnos', v.version === 2 && general.length === 3 && general.every((p) => typeof p.acierto === 'number' && typeof p.dias === 'number') && !/"(ana|luis|eva)"/.test(JSON.stringify(v.tablas)), JSON.stringify(general));
  prueba('Cada uno recibe sus insignias y sus semanas', Array.isArray(v.yo?.insignias) && v.yo.insignias.some((i) => i.id === 'racha5') && v.yo.semanas.at(-1)?.puntos > 0);
}

// --- Bloqueo por fallos (con luis) ---
const codigos = [];
for (let i = 0; i < 6; i++) codigos.push((await post('/api/entrega', entrega(), json(alumno('luis', `000${i}`)))).status);
prueba('5 PIN malos distintos y luego bloqueo 429', codigos.slice(0, 5).every((c) => c === 401) && codigos[5] === 429, codigos.join(','));
prueba('Bloqueado aunque ponga el PIN bueno: 429', (await post('/api/entrega', entrega(), json(alumno('luis', '4321')))).status === 429 && (await entrar('luis', '4321')) === 429);
prueba('Ana no se ve afectada por el bloqueo de Luis', (await post('/api/entrega', entrega(), json())).status === 201);

// --- Tamaños y formato ---
prueba('JSON de 300 KB: 413', (await post('/api/entrega', entrega('x'.repeat(300_000)), json())).status === 413);
prueba('Texto largo (50 000) se recorta a 20 000', await (async () => {
  const r = await post('/api/entrega', entrega('palabra '.repeat(8000)), json());
  const id = (await r.json()).id;
  const g = JSON.parse(readFileSync(join(datos, 'entregas', 'ana', `${id}.json`), 'utf8'));
  return r.status === 201 && g.texto.length <= 20_000;
})());
prueba('Audio de 26 MB: 413', (await post('/api/audio?ejercicio=x', audioFalso(26_000_000), alumno('ana', '1234', { 'Content-Type': 'audio/webm' }))).status === 413);
prueba('Audio de 20 bytes: 400', (await post('/api/audio?ejercicio=x', audioFalso(20), alumno('ana', '1234', { 'Content-Type': 'audio/webm' }))).status === 400);
prueba('Audio con tipo raro (text/html): 415', (await post('/api/audio?ejercicio=x', audioFalso(), alumno('ana', '1234', { 'Content-Type': 'text/html' }))).status === 415);
prueba('Audio bueno: 201', (await post('/api/audio?ejercicio=c1-speaking-1&n=1', audioFalso(), alumno('ana', '1234', { 'Content-Type': 'audio/webm;codecs=opus' }))).status === 201);

// --- Mal formadas ---
const malas = [['no es JSON', '{nope'], ['null', 'null'], ['un número', '5'], ['una lista', '[1,2]'], ['texto vacío', entrega('   ')], ['texto es objeto', JSON.stringify({ texto: { a: 1 } })], ['vacío', '']];
for (const [nombre, c] of malas) {
  const r = await post('/api/entrega', c, json());
  prueba(`Entrada mal formada (${nombre}): 400 y no 500`, r.status === 400, String(r.status));
}
prueba('Ruta que no existe: 404', (await fetch(`${base}/api/nada`)).status === 404);
prueba('Método raro en /api/entrega: 404', (await fetch(`${base}/api/entrega`, { method: 'DELETE' })).status === 404);

// --- Nombres maliciosos ---
const antes = (a) => (existsSync(join(datos, 'entregas', a)) ? readdirSync(join(datos, 'entregas', a)).length : 0);
// Lo que el servidor crea a propósito; cualquier otra cosa sería un nombre que se ha escapado de su carpeta.
const SUYAS = ['entregas', 'intentos', 'vocabulario', 'correos', 'clave-adam.txt', 'pines.json', 'perfiles.ts', 'notas.json'];
const fuera = () => readdirSync(datos).filter((f) => !SUYAS.includes(f));
prueba('ejercicio y título con ../ no escapan de la carpeta', await (async () => {
  const r = await post('/api/entrega', entrega('hola', { ejercicio: '../../../etc/passwd', titulo: '..\\..\\boom/../x' }), json());
  const id = (await r.json()).id;
  const g = JSON.parse(readFileSync(join(datos, 'entregas', 'ana', `${id}.json`), 'utf8'));
  return r.status === 201 && !/[./\\]/.test(g.ejercicio) && fuera().length === 0;
})(), '');
prueba('Alumno con ../ en la cabecera: 401', (await post('/api/entrega', entrega(), json(alumno('../ana', '1234')))).status === 401);
prueba('Audio con ../ en la consulta no escapa', await (async () => {
  const r = await post('/api/audio?ejercicio=../../x&titulo=../../../y', audioFalso(), alumno('ana', '1234', { 'Content-Type': 'audio/mp4' }));
  return r.status === 201 && fuera().length === 0;
})());
prueba('Descargar audio con ../ en la ruta: 404', (await fetch(`${base}/api/admin/audio/..%2F..%2Fana/x.webm`, { headers: adam() })).status === 404 && (await fetch(`${base}/api/admin/audio/ana/..%2F..%2Fclave-adam.txt`, { headers: adam() })).status === 404);

// --- Dos a la vez ---
const [a, b] = await Promise.all([post('/api/entrega', entrega('uno'), json()), post('/api/entrega', entrega('dos'), json())]);
const ia = (await a.json()).id;
const ib = (await b.json()).id;
prueba('Dos subidas a la vez: las dos entran con id distinto', a.status === 201 && b.status === 201 && ia !== ib);
const veinte = await Promise.all(Array.from({ length: 20 }, (_, i) => post('/api/entrega', entrega(`t${i}`), json())));
const ids = new Set();
for (const r of veinte) if (r.status === 201) ids.add((await r.json()).id);
prueba('20 subidas a la vez (hasta el límite por hora): sin pérdidas ni ids repetidos', ids.size === veinte.filter((r) => r.status === 201).length && ids.size >= 10, `${ids.size} entraron`);

// --- Panel de Adam ---
prueba('Panel sin clave: 401', (await fetch(`${base}/api/admin/entregas`)).status === 401);
prueba('Panel con clave buena: 200 y lista las entregas', await (async () => { const r = await fetch(`${base}/api/admin/entregas`, { headers: adam() }); return r.status === 200 && (await r.json()).length > 5; })());
const lista = await (await fetch(`${base}/api/admin/entregas`, { headers: adam() })).json();
const una = lista.find((e) => e.tipo === 'texto');
const notaMala = async (c) => (await post('/api/admin/nota', c, { ...adam(), 'Content-Type': 'application/json' })).status;
prueba('Nota con JSON roto: 400 y no 500', (await notaMala('{x')) === 400);
prueba('Nota con null: 400', (await notaMala('null')) === 400);
prueba('Nota fuera de rango: 400', (await notaMala(JSON.stringify({ alumno: 'ana', id: una.id, nota: 11 }))) === 400);
prueba('Nota con id raro: 400', (await notaMala(JSON.stringify({ alumno: 'ana', id: '../../notas', nota: 5 }))) === 400);
prueba('Nota buena: 200', (await notaMala(JSON.stringify({ alumno: 'ana', id: una.id, nota: 8, sobre: 10, comentario: 'Good <b>job</b>' }))) === 200);
const notas = await (await fetch(`${base}/api/notas`, { headers: alumno() })).json();
prueba('La nota llega al alumno', notas.ana?.length === 1 && notas.ana[0].nota === 8);
const dosNotas = await Promise.all([1, 2, 3, 4, 5].map((n) => post('/api/admin/nota', JSON.stringify({ alumno: 'ana', id: una.id, nota: n }), { ...adam(), 'Content-Type': 'application/json' })));
const notas2 = await (await fetch(`${base}/api/notas`, { headers: alumno() })).json();
prueba('Cinco notas a la vez: no se pierde ninguna', dosNotas.every((r) => r.status === 200) && notas2.ana.length === 6, `${notas2.ana.length}`);
const gc = [];
for (let i = 0; i < 10; i++) gc.push((await fetch(`${base}/api/admin/entregas`, { headers: adam('mala') })).status);
// (el «Panel sin clave» de arriba ya contó como el primer fallo)
prueba('Clave mala: siempre 401 (no hay bloqueo que se pueda provocar desde fuera)', gc.every((c) => c === 401), gc.join(','));
prueba('Tras muchas claves malas, la buena de Adam sigue entrando', (await fetch(`${base}/api/admin/entregas`, { headers: adam() })).status === 200);

// --- Diccionario (sin llamar a Claude: DICCIONARIO_PRUEBA=1) ---
const dic = (cuerpo, h = json()) => post('/api/diccionario', typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo), h);
prueba('Diccionario sin PIN: 401', (await dic({ palabra: 'run' }, { 'Content-Type': 'application/json' })).status === 401);
prueba('Diccionario con PIN malo: 401', (await dic({ palabra: 'run' }, json(alumno('ana', '0000')))).status === 401);
const d1 = await dic({ palabra: 'Reluctant', contexto: 'She was {{3}} reluctant to leave.' });
const f1 = await d1.json();
prueba('Diccionario: ficha con palabra y traducción', d1.status === 200 && f1.ficha?.palabra === 'reluctant' && f1.ficha?.traduccion !== '' && f1.cache === false, JSON.stringify(f1).slice(0, 120));
const d2 = await (await dic({ palabra: 'Reluctant', contexto: 'She was {{3}} reluctant to leave.' })).json();
prueba('Diccionario: la misma consulta sale de la caché', d2.cache === true);
prueba('Diccionario: palabra vacía o sin letras: 400', (await dic({ palabra: '' })).status === 400 && (await dic({ palabra: '1234 !!' })).status === 400);
prueba('Diccionario: más de tres palabras: 400', (await dic({ palabra: 'one two three four' })).status === 400);
prueba('Diccionario: cuerpo no JSON o lista: 400', (await dic('hola')).status === 400 && (await dic('[1]')).status === 400);
prueba('Diccionario: cuerpo enorme: 413', (await dic({ palabra: 'run', contexto: 'x'.repeat(9000) })).status === 413);
prueba('Diccionario: nombre con ../ no sale de la carpeta', await (async () => {
  const r = await dic({ palabra: '../../etc/passwd' });
  return r.status === 200 && !existsSync(join(datos, 'etc'));
})());
const codigosDic = [];
for (let i = 0; i < 45; i++) codigosDic.push((await dic({ palabra: `palabra${String.fromCharCode(97 + (i % 26))}${String.fromCharCode(97 + Math.floor(i / 26))}` })).status);
prueba('Diccionario: a las 40 consultas por hora, 429', codigosDic.includes(429) && codigosDic.slice(0, 20).every((c) => c === 200), codigosDic.join(',').slice(-60));

// --- Clave en registros ---
prueba('La clave de Adam no sale en los registros del servidor', !registro.includes(CLAVE), registro.includes('Error') ? 'hay errores en el registro' : '');
prueba('El registro no tiene errores internos (500)', !/TypeError|SyntaxError|at .*\.mjs/.test(registro), registro.split('\n').find((l) => /Error/.test(l)) ?? '');

// --- Cabeceras ---
const ping = await fetch(`${base}/api/ping`, { headers: { Origin: 'https://malo.example' } });
prueba('Origen desconocido: sin CORS', ping.headers.get('access-control-allow-origin') === null);
const ok = await fetch(`${base}/api/ping`, { headers: { Origin: 'https://adambursey7-sudo.github.io' } });
prueba('GitHub Pages sí tiene CORS', ok.headers.get('access-control-allow-origin') === 'https://adambursey7-sudo.github.io');
const pag = await fetch(`${base}/corregir`);
prueba('La página de corregir lleva Content-Security-Policy', (pag.headers.get('content-security-policy') ?? '').includes("default-src 'self'"));

// --- Avisos de ejercicios con posible error ---
const aviso = { ejercicio: 'c1-reading-use-1', n: 3, numero: 1, parte: 1, motivo: 'respuesta-mal', comentario: 'La B también vale', respuesta: 'B' };
prueba('Aviso sin PIN: 401', (await post('/api/aviso', JSON.stringify(aviso), { 'Content-Type': 'application/json' })).status === 401);
prueba('Aviso con PIN: 201', (await post('/api/aviso', JSON.stringify(aviso), json())).status === 201);
prueba('Aviso sin número de pregunta: 400', (await post('/api/aviso', JSON.stringify({ ...aviso, n: 0 }), json())).status === 400);
prueba('Aviso repetido no duplica', (await post('/api/aviso', JSON.stringify(aviso), json())).status === 201 && (await (await fetch(`${base}/api/admin/avisos`, { headers: adam() })).json()).filter((x) => x.n === 3).length === 1);
prueba('Lista de avisos sin clave: 401', (await fetch(`${base}/api/admin/avisos`)).status === 401);
prueba('Aviso con ruta en el ejercicio: queda limpio', (await post('/api/aviso', JSON.stringify({ ...aviso, ejercicio: '../../x' }), json())).status === 201 && (await (await fetch(`${base}/api/admin/avisos`, { headers: adam() })).json()).every((x) => /^[\w-]+$/.test(x.ejercicio)));
const av = (await (await fetch(`${base}/api/admin/avisos`, { headers: adam() })).json())[0];
prueba('Marcar aviso revisado: 200 y desaparece', (await post('/api/admin/aviso-resuelto', JSON.stringify({ id: av.id }), json(adam())).then((r) => r.status)) === 200 && !(await (await fetch(`${base}/api/admin/avisos`, { headers: adam() })).json()).some((x) => x.id === av.id));

// --- Cuota de disco por alumno (aquí 3 MB) ---
const audioBueno = alumno('ana', '1234', { 'Content-Type': 'audio/webm' });
const c1 = (await post('/api/audio?ejercicio=x', audioFalso(2_000_000), audioBueno)).status;
const c2 = (await post('/api/audio?ejercicio=x', audioFalso(2_000_000), audioBueno)).status;
const c3 = (await post('/api/audio?ejercicio=x', audioFalso(5000), audioBueno)).status;
const c4 = (await post('/api/entrega', entrega(), json())).status;
prueba('Cuota de disco: pasada la cuota, 507 en audio y texto', c1 === 201 && c2 === 201 && c3 === 507 && c4 === 507, [c1, c2, c3, c4].join(','));

proc.kill();
if (process.env.VER_REGISTRO) console.log('--- registro ---\n' + registro);
console.log(fallos === 0 ? '\nTodo bien.' : `\n${fallos} prueba(s) con fallo.`);
process.exit(fallos === 0 ? 0 : 1);
