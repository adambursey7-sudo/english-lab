// Servidor de entregas de English Lab (en el PC de Adam, sin dependencias): recibe los writings y las grabaciones de
// speaking que los alumnos mandan desde el móvil, y deja a Adam corregirlas en una página (/corregir) y ponerles nota.
// También guarda cada intento entero de cada alumno (/api/intento) y avisa a Adam con un correo corto (correo.mjs).
// Los datos viven FUERA del repo (por defecto C:\dev\english-lab-entregas): son datos de alumnos.
//
// Uso:  node servidor/servidor.mjs            (puerto 4180)     o     servidor\arrancar.ps1
// Abrir al exterior: tailscale funnel --bg --https=10000 4180   (el 443 es de Jarvis y el 8443 de la vista previa).
// Seguridad: cada alumno se identifica con su PIN, que se comprueba contra pines.json (en la carpeta de datos, nunca en
// el repo ni en la app: ver pines.mjs); 5 PIN malos distintos bloquean a ese alumno 15 minutos; la página de Adam pide una clave larga (clave-adam.txt, creada al primer arranque); tamaños limitados.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync, createReadStream, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { consultar, limpiaContexto, limpiaPalabra } from './diccionario.mjs';
import { avisarPorCorreo, correoAviso, correoIntento, correoNombre, enlaceApp, reintentarPendientes, unaLinea } from './correo.mjs';
import { guardarApodos, idDeApodo, leerApodos, revisarApodo } from './apodos.mjs';
import { archivoPines, leerPines, pinVale } from './pines.mjs';
import { calcular as calcularClasificacion, diaDe as diaClasificacion, hechosDe, vistaPara as vistaClasificacion } from './clasificacion.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const PUERTO = Number(process.env.PUERTO ?? 4180);
const RAIZ = resolve(process.env.ENTREGAS_DIR ?? 'C:\\dev\\english-lab-entregas');
const MAX_JSON = 200_000;
const MAX_AUDIO = 25_000_000;
const MAX_DISCO_ALUMNO = Number(process.env.MAX_DISCO_ALUMNO ?? 500_000_000); // bytes por alumno: con su PIN nadie llena el disco del PC
const ORIGENES = new Set([
  'https://adambursey7-sudo.github.io',
  'https://msi.tail0b94b8.ts.net:8443',
  'http://localhost:4173', 'http://localhost:5173', 'http://127.0.0.1:4173', 'http://127.0.0.1:5173',
]);
for (const o of (process.env.ORIGENES_EXTRA ?? '').split(',').filter(Boolean)) ORIGENES.add(o);

mkdirSync(join(RAIZ, 'entregas'), { recursive: true });
const archivoClave = join(RAIZ, 'clave-adam.txt');
if (!existsSync(archivoClave)) writeFileSync(archivoClave, randomBytes(24).toString('hex') + '\n');
const CLAVE_ADAM = readFileSync(archivoClave, 'utf8').trim();

/** Los alumnos, leídos de la propia app para no repetirlos (src/motor/perfiles.ts). Los PIN no están ahí: pines.mjs. */
function leerPerfiles() {
  const fuente = readFileSync(process.env.PERFILES_TS ?? join(AQUI, '..', 'src', 'motor', 'perfiles.ts'), 'utf8');
  const perfiles = new Set();
  for (const m of fuente.matchAll(/\{\s*id:\s*'([a-z0-9-]+)'/g)) perfiles.add(m[1]);
  // El nombre de pila de cada alumno (lo único suyo que sale en los correos).
  for (const m of fuente.matchAll(/\{\s*id:\s*'([a-z0-9-]+)',\s*nombre:\s*'([^'\\]{1,40})'/g)) NOMBRES.set(m[1], m[2]);
  // El profesor ve la clasificación, pero no compite.
  for (const [ficha, id] of fuente.matchAll(/\{\s*id:\s*'([a-z0-9-]+)'[^}]*\}/g)) {
    if (/profe:\s*true/.test(ficha)) PROFES.add(id);
    // Todos sus nombres de verdad (el de ahora, los de antes y el id): nadie más puede elegirlos (apodos.mjs).
    const otros = ficha.match(/otrosNombres:\s*\[([^\]]*)\]/);
    REALES.set(id, [id, ...(NOMBRES.has(id) ? [NOMBRES.get(id)] : []), ...(otros ? [...otros[1].matchAll(/'([^'\\]{1,40})'/g)].map((m) => m[1]) : [])]);
    // Sus exámenes, como `examenesPropios` de la app: `examenes` si lo tiene y, si no, `examen`. Ahí le suma el vocabulario.
    const lista = ficha.match(/examenes:\s*\[([^\]]*)\]/);
    const suyos = new Set(lista ? [...lista[1].matchAll(/'([a-z0-9]+)'/g)].map((m) => m[1]) : [...ficha.matchAll(/examen:\s*'([a-z0-9]+)'/g)].map((m) => m[1]));
    EXAMENES_DE.set(id, suyos);
  }
  return perfiles;
}
const EXAMENES_DE = new Map();
const PROFES = new Set();
const NOMBRES = new Map();
const REALES = new Map();
const PERFILES = leerPerfiles();
/** El nombre de verdad (el de pila que puso Adam). */
const nombreReal = (alumno) => unaLinea(NOMBRES.get(alumno) ?? alumno, 40);
// Los nombres que han elegido los alumnos (apodos.mjs). Solo este servidor escribe ese archivo: se lee una vez.
let apodos = leerApodos(RAIZ);
const apodoDe = (alumno) => (Object.hasOwn(apodos, alumno) && apodos[alumno].nombre ? unaLinea(apodos[alumno].nombre, 40) : undefined);
/** Lo que ven los compañeros (clasificación): el nombre elegido o, si no ha elegido, el de verdad. */
const nombrePublico = (alumno) => apodoDe(alumno) ?? nombreReal(alumno);
/** Lo que ve Adam (correos y parte de profesor): siempre quién es quién, «Elegido (De verdad)». */
const nombreDe = (alumno) => { const a = apodoDe(alumno); const r = nombreReal(alumno); return a && a !== r ? `${a} (${r})` : r; };
// Cambios de nombre: 5 al día por alumno (cada uno manda un correo a Adam).
const cambiosNombre = new Map();
function demasiadosCambios(id) {
  const ahora = Date.now();
  const lista = (cambiosNombre.get(id) ?? []).filter((t) => ahora - t < UN_DIA);
  if (lista.length >= 5) return true;
  lista.push(ahora);
  cambiosNombre.set(id, lista);
  return false;
}

const igual = (a, b) => {
  const x = Buffer.from(String(a));
  const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
};
// Los PIN se releen cuando cambia el archivo: `node scripts/pin.mjs` no pide reiniciar el servidor.
let pines = { cuando: -1, fichas: {} };
// scrypt es lento a propósito. El PIN que ya pasó se recuerda (su sha256, solo en memoria) para no repetirlo en cada petición.
const comprobados = new Map();
function pinesAlDia() {
  let cuando;
  try {
    cuando = statSync(archivoPines(RAIZ)).mtimeMs;
  } catch (e) {
    if (e.code !== 'ENOENT') return; // no se deja mirar ahora mismo: se sigue con los de antes
    cuando = 0;
  }
  if (cuando === pines.cuando) return;
  try {
    pines = { cuando, fichas: cuando === 0 ? {} : leerPines(RAIZ) };
  } catch {
    return; // a medio escribir o ilegible: valen los de antes y se vuelve a intentar en la siguiente petición
  }
  // PIN nuevos: lo recordado ya no vale, ni lo bueno ni lo malo, y quien estaba bloqueado puede probar con el suyo nuevo.
  comprobados.clear();
  fallos.clear();
}
function pinBueno(id, pin) {
  const rapida = createHash('sha256').update(`${id}:${pin}`).digest();
  const antes = comprobados.get(id);
  if (antes && timingSafeEqual(antes, rapida)) return true;
  if (!pinVale(pines.fichas[id], id, pin)) return false;
  comprobados.set(id, rapida);
  return true;
}

// Bloqueo por fallos: id del alumno (o «adam-panel») → { veces, hasta, bloqueos, probados }. Cada bloqueo seguido dura
// el doble (15 min, 30, 60… hasta 24 h) para que adivinar un PIN de 4 cifras por la puerta de internet no sea práctico;
// Un acierto NO lo pone a cero (si no, bastaría esperar a que el alumno de verdad abriese la app para seguir probando):
// se olvida tras un día entero sin fallos nuevos, o cuando Adam cambia los PIN. El mismo PIN malo repetido se rechaza
// sin contar otra vez ni calcular nada (alumnoDe): no acerca a adivinarlo, un móvil que sigue mandando el PIN antiguo no
// deja bloqueado al alumno y repetirlo sin parar no carga el servidor.
const fallos = new Map();
const UN_DIA = 24 * 3_600_000;
function fallosDe(clave) {
  const f = fallos.get(clave);
  if (f && f.hasta < Date.now() && Date.now() - f.ultimo > UN_DIA) {
    fallos.delete(clave);
    return undefined;
  }
  return f;
}
function bloqueado(clave) {
  const f = fallosDe(clave);
  return f !== undefined && f.hasta > Date.now();
}
function apuntaFallo(clave, tope, probado) {
  const f = fallosDe(clave) ?? { veces: 0, hasta: 0, bloqueos: 0, ultimo: 0, probados: new Set() };
  if (probado !== undefined) f.probados.add(probado);
  f.veces += 1;
  f.ultimo = Date.now();
  if (f.veces >= tope) {
    f.hasta = Date.now() + Math.min(15 * 60_000 * 2 ** f.bloqueos, 24 * 3_600_000);
    f.bloqueos += 1;
    f.veces = 0;
    f.probados.clear();
  }
  fallos.set(clave, f);
}
// Límite de envíos por alumno: 60 por hora.
const envios = new Map();
function demasiados(id) {
  const ahora = Date.now();
  const lista = (envios.get(id) ?? []).filter((t) => ahora - t < 3_600_000);
  if (lista.length >= 60) return true;
  lista.push(ahora);
  envios.set(id, lista);
  return false;
}

// Consultas al diccionario: 40 por hora y alumno (cada una que no esté en la caché gasta cuota de Claude).
const consultas = new Map();
function demasiadasConsultas(id) {
  const ahora = Date.now();
  const lista = (consultas.get(id) ?? []).filter((t) => ahora - t < 3_600_000);
  if (lista.length >= 40) return true;
  lista.push(ahora);
  consultas.set(id, lista);
  return false;
}

class Fallo extends Error {
  constructor(estado, mensaje) { super(mensaje); this.estado = estado; }
}

/** El id de quien escribe ese nombre al entrar: el que eligió (X-Usuario va con encodeURIComponent: lleva tildes). */
function idDeUsuario(req) {
  let escrito;
  try { escrito = decodeURIComponent(String(req.headers['x-usuario'] ?? '').slice(0, 200)); } catch { return ''; }
  return idDeApodo(escrito, apodos) ?? '';
}

function alumnoDe(req, id = String(req.headers['x-alumno'] ?? '').toLowerCase()) {
  const pin = String(req.headers['x-pin'] ?? '');
  if (!PERFILES.has(id) || !/^\d{4}$/.test(pin)) throw new Fallo(401, 'Alumno o PIN no válidos.');
  pinesAlDia();
  if (bloqueado(id)) throw new Fallo(429, 'Demasiados intentos: espera unos minutos.');
  // Sin PIN puesto (o sin pines.json) no es que el PIN esté mal: la app no debe echar a nadie por esto.
  if (!Object.hasOwn(pines.fichas, id)) throw new Fallo(503, 'Este alumno aún no tiene PIN.');
  if (fallosDe(id)?.probados.has(pin)) throw new Fallo(401, 'Alumno o PIN no válidos.');
  if (!pinBueno(id, pin)) { apuntaFallo(id, 5, pin); throw new Fallo(401, 'Alumno o PIN no válidos.'); }
  return id;
}

function adamAutorizado(req) {
  // La clave de Adam es larga (192 bits): acertarla a ciegas no es posible, así que la correcta pasa siempre. Si no,
  // cualquiera podría dejar a Adam fuera del panel mandando claves malas.
  const t = String(req.headers.authorization ?? '').replace(/^Bearer /, '');
  if (igual(t, CLAVE_ADAM)) return;
  apuntaFallo('adam-panel', 10);
  throw new Fallo(401, 'Clave no válida.');
}

async function cuerpo(req, max) {
  // Si el envío ya dice que es enorme, ni se empieza a leer.
  if (Number(req.headers['content-length'] ?? 0) > max) throw new Fallo(413, 'Archivo demasiado grande.');
  const trozos = [];
  let total = 0;
  for await (const t of req) {
    total += t.length;
    if (total > max) throw new Fallo(413, 'Archivo demasiado grande.');
    trozos.push(t);
  }
  return Buffer.concat(trozos);
}

/** El cuerpo como objeto JSON (no vale null, un número ni una lista): si no, 400. */
function objetoJson(buf) {
  let d;
  try { d = JSON.parse(buf.toString('utf8')); } catch { throw new Fallo(400, 'Envío mal formado.'); }
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Fallo(400, 'Envío mal formado.');
  return d;
}
/** Identificadores de ejercicio: solo letras, cifras, guion y guion bajo (nunca rutas). */
const idEjercicio = (t) => String(t ?? '').replace(/[^\w-]/g, '').slice(0, 80);
const limpio = (t, max = 120) => String(t ?? '').replace(/[^\p{L}\p{N} _.,:;()·'’+-]/gu, '').slice(0, max);
const carpetaDe = (alumno) => { const c = join(RAIZ, 'entregas', alumno); mkdirSync(c, { recursive: true }); return c; };
const nuevoId = () => `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}-${randomBytes(3).toString('hex')}`;

/** Bytes que ya ocupan las entregas de un alumno. */
function discoDe(alumno) {
  const c = join(RAIZ, 'entregas', alumno);
  if (!existsSync(c)) return 0;
  return readdirSync(c).reduce((s, f) => { try { return s + statSync(join(c, f)).size; } catch { return s; } }, 0);
}

function listarEntregas(alumno) {
  const base = join(RAIZ, 'entregas');
  const alumnos = alumno ? [alumno] : existsSync(base) ? readdirSync(base) : [];
  const todas = [];
  for (const a of alumnos) {
    const c = join(base, a);
    if (!existsSync(c)) continue;
    for (const f of readdirSync(c).filter((x) => x.endsWith('.json'))) {
      try { todas.push(JSON.parse(readFileSync(join(c, f), 'utf8'))); } catch { /* archivo a medias: se ignora */ }
    }
  }
  return todas.sort((x, y) => y.fecha.localeCompare(x.fecha));
}

// ---- intentos: todo lo que hace cada alumno, un archivo por intento ----
const MAX_INTENTO = 150_000;
const EXAMENES = ['c1', 'pau', 'b1', 'b2', 'b1can', 'b2can'];
const DESTREZAS = ['reading-use', 'comprension-escrita', 'writing', 'listening', 'speaking', 'mediacion', 'prueba'];
/** Texto que escribió el alumno: se guarda tal cual salvo caracteres de control, y recortado. */
const textoLibre = (t, max) => String(t ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').slice(0, max);
const entero = (v, min, max) => { const n = Math.trunc(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
const carpetaIntentos = (alumno) => join(RAIZ, 'intentos', alumno);

/** Deja el intento con la forma esperada, venga lo que venga del móvil. Lanza 400 si no tiene pies ni cabeza. */
function limpiarIntento(d, alumno) {
  const id = String(d.id ?? '');
  if (!/^[a-z0-9]{8,40}$/.test(id)) throw new Fallo(400, 'Intento no válido.');
  if (!Array.isArray(d.partes) || d.partes.length < 1 || d.partes.length > 20) throw new Fallo(400, 'Intento no válido.');
  const cuando = Date.parse(String(d.fecha ?? ''));
  const ahora = Date.now();
  // La fecha es la del móvil (el intento pudo esperar sin conexión), pero nunca del futuro ni de hace más de un año.
  const fecha = new Date(Number.isFinite(cuando) && cuando <= ahora + 60_000 && cuando > ahora - 366 * 86_400_000 ? Math.min(cuando, ahora) : ahora).toISOString();
  const partes =d.partes.map((p) => {
    if (!p || typeof p !== 'object') throw new Fallo(400, 'Intento no válido.');
    const ejercicio = idEjercicio(p.ejercicio);
    if (!ejercicio || !EXAMENES.includes(p.examen) || !DESTREZAS.includes(p.destreza)) throw new Fallo(400, 'Intento no válido.');
    const total = entero(p.total, 0, 200);
    const respuestas = {};
    if (p.respuestas && typeof p.respuestas === 'object' && !Array.isArray(p.respuestas)) {
      for (const [n, v] of Object.entries(p.respuestas).slice(0, 80)) {
        if (/^\d{1,3}$/.test(n) && typeof v === 'string') respuestas[n] = textoLibre(v, 6000);
      }
    }
    return { ejercicio, examen: p.examen, destreza: p.destreza, numero: entero(p.numero, 0, 9999), parte: entero(p.parte, 0, 99), nombreParte: limpio(p.nombreParte, 80), aciertos: entero(p.aciertos, 0, total), total, vacias: entero(p.vacias, 0, 200), segundos: entero(p.segundos, 0, 86_400), respuestas };
  });
  return { id, alumno, fecha, recibido: new Date(ahora).toISOString(), segundos: entero(d.segundos, 0, 86_400), partes };
}

/** Lo justo de cada intento de un alumno (sin las respuestas) y lo que ocupa. Se lee del disco una sola vez y se
 *  mantiene en memoria: solo este servidor escribe en esa carpeta. */
const indiceIntentos = new Map();
function intentosDe(alumno) {
  let lista = indiceIntentos.get(alumno);
  if (lista) return lista;
  lista = [];
  const c = carpetaIntentos(alumno);
  if (existsSync(c)) {
    for (const f of readdirSync(c).filter((x) => x.endsWith('.json'))) {
      try {
        const texto = readFileSync(join(c, f), 'utf8');
        lista.push({ ...resumenIntento(JSON.parse(texto)), bytes: Buffer.byteLength(texto) });
      } catch { /* archivo a medias: se ignora */ }
    }
  }
  indiceIntentos.set(alumno, lista);
  return lista;
}
const MAX_INTENTOS_ALUMNO = 5000;
/** Lo justo de un intento para la lista del profesor (sin las respuestas). */
const resumenIntento = (i) => ({ id: i.id, alumno: i.alumno, nombre: nombreDe(i.alumno), fecha: i.fecha, segundos: i.segundos, visto: i.visto === true, partes: i.partes.map((p) => ({ ejercicio: p.ejercicio, examen: p.examen, destreza: p.destreza, numero: p.numero, parte: p.parte, nombreParte: p.nombreParte, aciertos: p.aciertos, total: p.total, vacias: p.vacias })) });

// ---- vocabulario y clasificación de la semana ----
const carpetaVocabulario = join(RAIZ, 'vocabulario');
const MAX_RONDAS = 3000;
const rondas = new Map();
/** Las rondas de vocabulario de un alumno (en memoria después de leerlas: solo este servidor escribe ahí). */
function rondasDe(alumno) {
  if (rondas.has(alumno)) return rondas.get(alumno);
  let lista = [];
  const ruta = join(carpetaVocabulario, `${alumno}.json`);
  if (existsSync(ruta)) {
    try {
      const x = JSON.parse(readFileSync(ruta, 'utf8'));
      if (!Array.isArray(x)) throw new Error('no es una lista');
      lista = x.filter((r) => r && typeof r.id === 'string' && Number.isFinite(Date.parse(r.fecha)) && Number.isFinite(r.aciertos));
    } catch {
      // No se pisa un archivo que no se entiende: se aparta para poder mirarlo.
      renameSync(ruta, `${ruta}.roto-${Date.now()}`);
    }
  }
  rondas.set(alumno, lista);
  return lista;
}
/** Todo lo que ha hecho un alumno (partes de examen y rondas), en el formato de `clasificacion.mjs`. */
const hechosAlumno = (alumno) => hechosDe(intentosDe(alumno), rondasDe(alumno));

/** La clasificación que ve un alumno (ver `clasificacion.mjs`): el nombre que cada uno eligió (o el de pila), puntos y sus propias insignias.
 *  Todos pueden hacer todos los exámenes, así que todos ven todas las tablas; hace falta el PIN. */
function clasificacionPara(alumno) {
  const ahora = Date.now();
  const hoy = diaClasificacion(ahora);
  if (tablaHecha?.hoy !== hoy) {
    const alumnos = [...PERFILES.keys()].filter((a) => !PROFES.has(a)).map((a) => ({ id: a, nombre: nombrePublico(a), suyos: EXAMENES_DE.get(a) ?? new Set(), hechos: hechosAlumno(a) }));
    tablaHecha = calcularClasificacion(alumnos, EXAMENES, ahora);
  }
  return vistaClasificacion(tablaHecha, alumno, hechosAlumno(alumno), EXAMENES_DE.get(alumno) ?? new Set(), ahora);
}
/** La tabla ya calculada: vale hasta que entra un intento o una ronda, o cambia el día. Recorre todo lo de todos los
 *  alumnos, y pedirla no tiene límite por hora: sin esto, pedirla sin parar dejaría el servidor sin atender a nadie más. */
let tablaHecha = null;

const carpetaAvisos = join(RAIZ, 'avisos');
const archivoNotas = join(RAIZ, 'notas.json');
const leerNotas = () => (existsSync(archivoNotas) ? JSON.parse(readFileSync(archivoNotas, 'utf8')) : {});

function responder(res, estado, datos, extra = {}) {
  const texto = typeof datos === 'string' ? datos : JSON.stringify(datos);
  res.writeHead(estado, { 'Content-Type': typeof datos === 'string' ? 'text/html; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...extra });
  res.end(texto);
}

const servidor = createServer(async (req, res) => {
  const origen = String(req.headers.origin ?? '');
  const cors = ORIGENES.has(origen)
    ? { 'Access-Control-Allow-Origin': origen, Vary: 'Origin', 'Access-Control-Allow-Headers': 'Content-Type, X-Alumno, X-Pin, X-Usuario, Authorization', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' }
    : {};
  try {
    const url = new URL(req.url ?? '/', 'http://x');
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }

    if (req.method === 'GET' && url.pathname === '/api/ping') return responder(res, 200, { ok: true }, cors);
    // La app pregunta aquí si el PIN es el bueno antes de dejar entrar (ella no lo sabe) y al abrirse con una sesión guardada.
    // Con «X-Usuario» en vez de «X-Alumno» entra con el nombre que eligió (móvil nuevo): se le dice quién es. Un nombre
    // que no es de nadie contesta lo mismo que un PIN malo.
    if (req.method === 'GET' && url.pathname === '/api/entrar') {
      const id = req.headers['x-alumno'] === undefined && req.headers['x-usuario'] !== undefined ? alumnoDe(req, idDeUsuario(req)) : alumnoDe(req);
      return responder(res, 200, { ok: true, id, nombre: apodoDe(id) ?? null }, cors);
    }
    // El nombre que eligió (o ninguno) y si Adam le ha quitado el permiso de elegir.
    if (req.method === 'GET' && url.pathname === '/api/nombre') {
      const alumno = alumnoDe(req);
      return responder(res, 200, { nombre: apodoDe(alumno) ?? null, vetado: apodos[alumno]?.vetado === true }, cors);
    }
    // Elegir nombre (vacío = volver al de verdad). Libre, pero Adam recibe un correo en cada cambio y puede quitárselo.
    if (req.method === 'POST' && url.pathname === '/api/nombre') {
      const alumno = alumnoDe(req);
      if (PROFES.has(alumno)) throw new Fallo(403, 'El profesor no cambia de nombre.');
      const d = objetoJson(await cuerpo(req, 2_000));
      if (typeof d.nombre !== 'string') throw new Fallo(400, 'Falta el nombre.');
      if (apodos[alumno]?.vetado === true) return responder(res, 403, { error: 'Adam te ha quitado el nombre elegido.', motivo: 'vetado' }, cors);
      const antes = apodoDe(alumno);
      let nuevo;
      if (d.nombre.trim() !== '') {
        const r = revisarApodo(d.nombre.slice(0, 200), alumno, REALES, apodos);
        if (r.motivo) return responder(res, 400, { error: 'Ese nombre no vale.', motivo: r.motivo }, cors);
        // Elegir su propio nombre de verdad es lo mismo que no elegir ninguno.
        nuevo = r.nombre === nombreReal(alumno) ? undefined : r.nombre;
      }
      if (nuevo === antes) return responder(res, 200, { ok: true, nombre: antes ?? null }, cors);
      if (demasiadosCambios(alumno)) return responder(res, 429, { error: 'Demasiados cambios de nombre hoy.', motivo: 'limite' }, cors);
      const siguiente = { ...apodos };
      if (nuevo) siguiente[alumno] = { nombre: nuevo, fecha: new Date().toISOString() };
      else delete siguiente[alumno];
      guardarApodos(RAIZ, siguiente);
      apodos = siguiente;
      tablaHecha = null;
      void avisarPorCorreo(RAIZ, alumno, correoNombre(nombreReal(alumno), antes, nuevo, `${enlaceApp(RAIZ)}#/profe`));
      return responder(res, 200, { ok: true, nombre: nuevo ?? null }, cors);
    }

    // ---- alumnos ----
    if (req.method === 'POST' && url.pathname === '/api/entrega') {
      const alumno = alumnoDe(req);
      if (demasiados(alumno)) throw new Fallo(429, 'Demasiados envíos seguidos.');
      if (discoDe(alumno) > MAX_DISCO_ALUMNO) throw new Fallo(507, 'Espacio lleno: avisa a Adam.');
      const datos = objetoJson(await cuerpo(req, MAX_JSON));
      if (typeof datos.texto !== 'string') throw new Fallo(400, 'No hay texto.');
      const texto = datos.texto.slice(0, 20_000);
      if (!texto.trim()) throw new Fallo(400, 'No hay texto.');
      const meta = { id: nuevoId(), alumno, fecha: new Date().toISOString(), tipo: 'texto', ejercicio: idEjercicio(datos.ejercicio), n: Number(datos.n) || 0, numero: Number(datos.numero) || 0, parte: Number(datos.parte) || 0, titulo: limpio(datos.titulo, 200), texto };
      writeFileSync(join(carpetaDe(alumno), `${meta.id}.json`), JSON.stringify(meta, null, 1));
      return responder(res, 201, { ok: true, id: meta.id }, cors);
    }
    if (req.method === 'POST' && url.pathname === '/api/audio') {
      const alumno = alumnoDe(req);
      if (demasiados(alumno)) throw new Fallo(429, 'Demasiados envíos seguidos.');
      const tipo = String(req.headers['content-type'] ?? '');
      const ext = /mp4|m4a|aac/.test(tipo) ? 'm4a' : /webm/.test(tipo) ? 'webm' : /ogg/.test(tipo) ? 'ogg' : /mpeg|mp3/.test(tipo) ? 'mp3' : '';
      if (!ext) throw new Fallo(415, 'Formato de audio no admitido.');
      if (discoDe(alumno) > MAX_DISCO_ALUMNO) throw new Fallo(507, 'Espacio lleno: avisa a Adam.');
      const datos = await cuerpo(req, MAX_AUDIO);
      if (datos.length < 1000) throw new Fallo(400, 'La grabación está vacía.');
      const id = nuevoId();
      const c = carpetaDe(alumno);
      writeFileSync(join(c, `${id}.${ext}`), datos);
      const meta = { id, alumno, fecha: new Date().toISOString(), tipo: 'audio', ejercicio: idEjercicio(url.searchParams.get('ejercicio')), n: Number(url.searchParams.get('n')) || 0, numero: Number(url.searchParams.get('numero')) || 0, parte: Number(url.searchParams.get('parte')) || 0, titulo: limpio(url.searchParams.get('titulo'), 200), audio: `${id}.${ext}` };
      writeFileSync(join(c, `${id}.json`), JSON.stringify(meta, null, 1));
      return responder(res, 201, { ok: true, id }, cors);
    }
    if (req.method === 'POST' && url.pathname === '/api/diccionario') {
      const alumno = alumnoDe(req);
      if (demasiadasConsultas(alumno)) throw new Fallo(429, 'Demasiadas consultas seguidas: espera un poco.');
      const datos = objetoJson(await cuerpo(req, 5_000));
      const palabra = limpiaPalabra(datos.palabra);
      if (!palabra) throw new Fallo(400, 'Escribe una palabra (o una expresión de hasta tres).');
      try {
        return responder(res, 200, await consultar(RAIZ, palabra, limpiaContexto(datos.contexto)), cors);
      } catch (e) {
        throw new Fallo(e.estado ?? 502, e.message);
      }
    }
    // Un intento entero (lo que contestó en cada pregunta, la nota y el tiempo). El móvil lo reenvía hasta que llega:
    // si ya estaba, se contesta que sí y no se guarda ni se avisa otra vez.
    if (req.method === 'POST' && url.pathname === '/api/intento') {
      const alumno = alumnoDe(req);
      if (demasiados(`intento:${alumno}`)) throw new Fallo(429, 'Demasiados envíos seguidos.');
      const intento = limpiarIntento(objetoJson(await cuerpo(req, MAX_INTENTO)), alumno);
      const c = carpetaIntentos(alumno);
      const ruta = join(c, `${intento.id}.json`);
      if (existsSync(ruta)) return responder(res, 200, { ok: true, repetido: true }, cors);
      // La cuota del alumno cuenta también lo que ocupan sus intentos, no solo sus writings y audios.
      const suyos = intentosDe(alumno);
      const ocupan = suyos.reduce((s, i) => s + i.bytes, 0);
      if (discoDe(alumno) + ocupan > MAX_DISCO_ALUMNO || suyos.length >= MAX_INTENTOS_ALUMNO) throw new Fallo(507, 'Espacio lleno: avisa a Adam.');
      const ids = new Set(intento.partes.map((p) => p.ejercicio));
      const vez = 1 + suyos.filter((i) => i.partes.some((p) => ids.has(p.ejercicio))).length;
      mkdirSync(c, { recursive: true });
      const texto = JSON.stringify(intento, null, 1);
      writeFileSync(`${ruta}.tmp`, texto);
      renameSync(`${ruta}.tmp`, ruta);
      suyos.push({ ...resumenIntento(intento), bytes: Buffer.byteLength(texto) });
      tablaHecha = null;
      // El correo sale aparte: si falla o tarda, el intento ya está guardado y el alumno no espera.
      void avisarPorCorreo(RAIZ, alumno, correoIntento(intento, nombreDe(alumno), vez, `${enlaceApp(RAIZ)}#/profe/intento/${alumno}/${intento.id}`));
      return responder(res, 201, { ok: true }, cors);
    }
    // Una ronda de vocabulario: cuántas acertó. El móvil la reenvía hasta que llega; el id evita contarla dos veces.
    if (req.method === 'POST' && url.pathname === '/api/vocabulario') {
      const alumno = alumnoDe(req);
      if (demasiados(`vocabulario:${alumno}`)) throw new Fallo(429, 'Demasiados envíos seguidos.');
      const d = objetoJson(await cuerpo(req, 2_000));
      const id = String(d.id ?? '');
      const total = entero(d.total, 0, 40);
      if (!/^[a-z0-9]{8,40}$/.test(id) || total < 1) throw new Fallo(400, 'Ronda no válida.');
      const suyas = rondasDe(alumno);
      if (suyas.some((r) => r.id === id)) return responder(res, 200, { ok: true, repetido: true }, cors);
      const ahora = Date.now();
      const cuando = Date.parse(String(d.fecha ?? ''));
      // Con el reloj del móvil algo adelantado se guarda la hora de aquí: una fecha futura contaría en dos semanas.
      const fecha = new Date(Number.isFinite(cuando) && cuando <= ahora + 60_000 && cuando > ahora - 366 * 86_400_000 ? Math.min(cuando, ahora) : ahora).toISOString();
      const lista =[...suyas, { id, fecha, juego: idEjercicio(d.juego).slice(0, 20), aciertos: entero(d.aciertos, 0, total), total }].slice(-MAX_RONDAS);
      mkdirSync(carpetaVocabulario, { recursive: true });
      const ruta = join(carpetaVocabulario, `${alumno}.json`);
      writeFileSync(`${ruta}.tmp`, JSON.stringify(lista));
      renameSync(`${ruta}.tmp`, ruta);
      rondas.set(alumno, lista);
      tablaHecha = null;
      return responder(res, 201, { ok: true }, cors);
    }
    if (req.method === 'GET' && url.pathname === '/api/clasificacion') return responder(res, 200, clasificacionPara(alumnoDe(req)), cors);
    if (req.method === 'GET' && url.pathname === '/api/notas') {
      const alumno = alumnoDe(req);
      return responder(res, 200, { [alumno]: leerNotas()[alumno] ?? [] }, cors);
    }

    // Aviso de «este ejercicio parece tener un error»: un archivo por alumno + ejercicio + pregunta (reenviar lo pisa).
    if (req.method === 'POST' && url.pathname === '/api/aviso') {
      const alumno = alumnoDe(req);
      if (demasiados(`aviso:${alumno}`)) throw new Fallo(429, 'Demasiados avisos seguidos.');
      const d = objetoJson(await cuerpo(req, 5_000));
      const ejercicio = idEjercicio(d.ejercicio);
      const n = Math.trunc(Number(d.n));
      if (!ejercicio || !Number.isInteger(n) || n < 1 || n > 99) throw new Fallo(400, 'Aviso no válido.');
      const motivo = ['respuesta-mal', 'pregunta-rara', 'audio-texto', 'otro'].includes(d.motivo) ? d.motivo : 'otro';
      mkdirSync(carpetaAvisos, { recursive: true });
      const nombre = `${alumno}__${ejercicio}__${n}.json`;
      const aviso = { id: nombre.slice(0, -5), alumno, fecha: new Date().toISOString(), ejercicio, n, numero: Number(d.numero) || 0, parte: Number(d.parte) || 0, motivo, comentario: limpio(d.comentario, 500), respuesta: limpio(d.respuesta, 300) };
      // Reenviar el mismo aviso pisa el archivo, pero solo el primero manda correo.
      const nuevo = !existsSync(join(carpetaAvisos, nombre));
      writeFileSync(join(carpetaAvisos, nombre), JSON.stringify(aviso, null, 1));
      if (nuevo) void avisarPorCorreo(RAIZ, alumno, correoAviso(aviso, nombreDe(alumno), `${enlaceApp(RAIZ)}#/profe`));
      return responder(res, 201, { ok: true }, cors);
    }

    // ---- Adam ----
    if (url.pathname === '/corregir' && req.method === 'GET') return responder(res, 200, readFileSync(join(AQUI, 'corregir.html'), 'utf8'), { 'Content-Security-Policy': "default-src 'self' blob:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; media-src blob:; connect-src 'self'" });
    if (url.pathname.startsWith('/api/admin/')) {
      adamAutorizado(req);
      if (req.method === 'GET' && url.pathname === '/api/admin/entregas') return responder(res, 200, listarEntregas(), cors);
      // Los intentos de todos los alumnos, del más nuevo al más viejo (sin las respuestas: eso va en el de abajo).
      if (req.method === 'GET' && url.pathname === '/api/admin/intentos') {
        const todos = [...PERFILES.keys()].flatMap((a) => intentosDe(a)).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));
        return responder(res, 200, todos.slice(0, 400).map(({ bytes: _bytes, ...resumen }) => ({ ...resumen, nombre: nombreDe(resumen.alumno) })), cors);
      }
      const mi = /^\/api\/admin\/intento\/([a-z0-9-]{1,40})\/([a-z0-9]{8,40})$/.exec(url.pathname);
      if (mi && (req.method === 'GET' || req.method === 'POST')) {
        if (!PERFILES.has(mi[1])) throw new Fallo(404, 'No existe.');
        const ruta = join(carpetaIntentos(mi[1]), `${mi[2]}.json`);
        if (!existsSync(ruta)) throw new Fallo(404, 'No existe.');
        const intento = JSON.parse(readFileSync(ruta, 'utf8'));
        // POST = Adam ya lo ha visto: deja de salir como nuevo en su lista.
        if (req.method === 'POST' && intento.visto !== true) {
          intento.visto = true;
          writeFileSync(`${ruta}.tmp`, JSON.stringify(intento, null, 1));
          renameSync(`${ruta}.tmp`, ruta);
          const enIndice = intentosDe(mi[1]).find((x) => x.id === intento.id);
          if (enIndice) enIndice.visto = true;
        }
        return responder(res, 200, { ...intento, nombre: nombreDe(intento.alumno) }, cors);
      }
      // Los nombres elegidos, con quién es cada uno, y quitárselo a alguien (o dejarle elegir otra vez).
      if (req.method === 'GET' && url.pathname === '/api/admin/nombres') {
        const lista = [...PERFILES.keys()].filter((a) => !PROFES.has(a) && Object.hasOwn(apodos, a)).map((a) => ({ alumno: a, real: nombreReal(a), nombre: apodoDe(a) ?? null, vetado: apodos[a].vetado === true, fecha: apodos[a].fecha }));
        return responder(res, 200, lista.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), cors);
      }
      if (req.method === 'POST' && url.pathname === '/api/admin/nombre') {
        const d = objetoJson(await cuerpo(req, 2_000));
        const alumno = String(d.alumno ?? '');
        if (!PERFILES.has(alumno) || PROFES.has(alumno) || !['quitar', 'permitir'].includes(d.accion)) throw new Fallo(400, 'Petición no válida.');
        const siguiente = { ...apodos };
        // «quitar»: se queda con su nombre de verdad y no puede elegir otro; «permitir»: vuelve a poder elegir.
        if (d.accion === 'quitar') siguiente[alumno] = { vetado: true, fecha: new Date().toISOString() };
        else if (siguiente[alumno]?.vetado === true) delete siguiente[alumno];
        guardarApodos(RAIZ, siguiente);
        apodos = siguiente;
        tablaHecha = null;
        return responder(res, 200, { ok: true }, cors);
      }
      if (req.method === 'GET' && url.pathname === '/api/admin/avisos') {
        const lista = existsSync(carpetaAvisos) ? readdirSync(carpetaAvisos).filter((f) => f.endsWith('.json')).map((f) => { try { return JSON.parse(readFileSync(join(carpetaAvisos, f), 'utf8')); } catch { return null; } }).filter(Boolean) : [];
        return responder(res, 200, lista.sort((a, b) => String(b.fecha).localeCompare(String(a.fecha))), cors);
      }
      if (req.method === 'POST' && url.pathname === '/api/admin/aviso-resuelto') {
        const d = objetoJson(await cuerpo(req, 2_000));
        const id = String(d.id ?? '');
        if (!/^[a-z0-9-]+__[\w-]+__\d{1,2}$/.test(id)) throw new Fallo(400, 'Aviso no válido.');
        const ruta = join(carpetaAvisos, `${id}.json`);
        if (!existsSync(ruta)) throw new Fallo(404, 'No existe.');
        unlinkSync(ruta);
        return responder(res, 200, { ok: true }, cors);
      }
      const m = /^\/api\/admin\/audio\/([a-z0-9-]+)\/([0-9T-]+-[0-9a-f]{6}\.(?:m4a|webm|ogg|mp3))$/.exec(url.pathname);
      if (req.method === 'GET' && m) {
        const ruta = join(RAIZ, 'entregas', m[1], m[2]);
        if (!existsSync(ruta)) throw new Fallo(404, 'No existe.');
        res.writeHead(200, { 'Content-Type': m[2].endsWith('m4a') ? 'audio/mp4' : m[2].endsWith('mp3') ? 'audio/mpeg' : m[2].endsWith('ogg') ? 'audio/ogg' : 'audio/webm', 'Content-Length': statSync(ruta).size, ...cors });
        return createReadStream(ruta).pipe(res);
      }
      if (req.method === 'POST' && url.pathname === '/api/admin/nota') {
        const d = objetoJson(await cuerpo(req, MAX_JSON));
        const alumno = String(d.alumno ?? '');
        const id = String(d.id ?? '');
        if (!PERFILES.has(alumno) || !/^[0-9T-]+-[0-9a-f]{6}$/.test(id)) throw new Fallo(400, 'Entrega no válida.');
        const ruta = join(RAIZ, 'entregas', alumno, `${id}.json`);
        if (!existsSync(ruta)) throw new Fallo(404, 'No existe.');
        const nota = Number(d.nota);
        const sobre = Number(d.sobre) || 10;
        if (!Number.isFinite(nota) || nota < 0 || nota > sobre) throw new Fallo(400, 'Nota no válida.');
        const meta = JSON.parse(readFileSync(ruta, 'utf8'));
        // Ids de B1/B2 de Canarias: b1-cte-…, b1-pro-…, b1-med-… (comprensión, producción y mediación escritas).
        const canarias = /^(b1|b2)-(cte|pro|med)-/.exec(meta.ejercicio);
        const examen = /(^|-)pau-/.test(meta.ejercicio) ? 'pau' : canarias ? `${canarias[1]}can` : (/^(b1|b2)-/.exec(meta.ejercicio)?.[1] ?? 'c1');
        const destreza = examen === 'pau' ? 'prueba' : canarias?.[2] === 'med' ? 'mediacion' : meta.tipo === 'audio' ? 'speaking' : 'writing';
        const registro = { fecha: new Date().toISOString().slice(0, 10), examen, destreza, nota, sobre, ...(meta.numero ? { numero: meta.numero } : {}), ...(meta.parte ? { parte: meta.parte } : {}), ...(d.comentario ? { comentario: limpio(d.comentario, 1000) } : {}) };
        const notas = leerNotas();
        notas[alumno] = [...(notas[alumno] ?? []), registro];
        // Se escribe en un archivo aparte y se renombra: si el PC se apaga a mitad, notas.json no queda a medias.
        writeFileSync(`${archivoNotas}.tmp`, JSON.stringify(notas, null, 1));
        renameSync(`${archivoNotas}.tmp`, archivoNotas);
        meta.corregida = registro;
        writeFileSync(ruta, JSON.stringify(meta, null, 1));
        return responder(res, 200, { ok: true }, cors);
      }
    }
    throw new Fallo(404, 'No encontrado.');
  } catch (e) {
    const estado = e instanceof Fallo ? e.estado : 500;
    if (!(e instanceof Fallo)) console.error(e);
    // Si se rechaza antes de leer todo el cuerpo, se cierra la conexión (el cliente recibe el estado en vez de un corte).
    req.resume();
    responder(res, estado, { error: e instanceof Fallo ? e.message : 'Error del servidor.' }, { ...cors, Connection: 'close' });
  }
});

// Los correos que no pudieron salir (sin red, Gmail caído) se reintentan al arrancar y cada cinco minutos.
const reintento = setInterval(() => { void reintentarPendientes(RAIZ); }, Number(process.env.CORREO_REINTENTO_MS ?? 300_000));
reintento.unref();
void reintentarPendientes(RAIZ);

servidor.requestTimeout = 120_000;
servidor.listen(PUERTO, '127.0.0.1', () => {
  console.log(`English Lab · entregas en http://127.0.0.1:${PUERTO}/corregir   (datos en ${RAIZ}, ${PERFILES.size} alumnos)`);
  console.log(`Clave de Adam: ${archivoClave}`);
  pinesAlDia();
  const sinPin = [...PERFILES].filter((id) => !Object.hasOwn(pines.fichas, id));
  if (sinPin.length > 0) console.warn(`Sin PIN (no pueden entrar hasta que se les ponga con «node scripts/pin.mjs»): ${sinPin.join(', ')}`);
});
