// Prueba el registro de intentos y los correos de aviso con TODO de mentira: carpeta temporal, alumnos de prueba y un
// servidor de correo falso que solo apunta lo que recibe. No toca los datos reales ni manda ningún correo de verdad.
// Uso: node scripts/probar-correos.mjs        (sale con código 1 si algo falla)
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'elab-correos-'));
const huella = (id, pin) => createHash('sha256').update(`english-lab:${id}:${pin}`).digest('hex');
const perfiles = join(dir, 'perfiles.ts');
writeFileSync(perfiles, `export const PERFILES = [\n  { id: 'ana', nombre: 'Ana', examen: 'c1', pin: '${huella('ana', '1234')}' },\n  { id: 'luis', nombre: 'Luis', examen: 'pau', pin: '${huella('luis', '4321')}' },\n];\n`);

let fallos = 0;
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
async function hasta(condicion, ms = 5000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await condicion()) return true; await espera(80); }
  return false;
}

// ---------- servidor de correo de mentira ----------
function correoFalso({ rechazarPrimero = false } = {}) {
  const recibidos = [];
  let rechazados = 0;
  const servidor = createServer((s) => {
    let resto = '';
    let fase = 'orden';
    const m = { de: '', para: '', datos: '', usuario: '', clave: '' };
    s.setEncoding('utf8');
    s.write('220 correo de mentira\r\n');
    s.on('error', () => {});
    s.on('data', (d) => {
      resto += d;
      for (;;) {
        if (fase === 'datos') {
          const fin = resto.indexOf('\r\n.\r\n');
          if (fin === -1) return;
          m.datos = resto.slice(0, fin);
          resto = resto.slice(fin + 5);
          fase = 'orden';
          // Para probar que un mensaje rechazado no atasca a los demás: al primero se le dice que no (y definitivo).
          if (rechazarPrimero && rechazados === 0) { rechazados++; s.write('554 este mensaje no lo quiero\r\n'); continue; }
          recibidos.push({ ...m });
          s.write('250 recibido\r\n');
          continue;
        }
        const salto = resto.indexOf('\r\n');
        if (salto === -1) return;
        const linea = resto.slice(0, salto);
        resto = resto.slice(salto + 2);
        if (fase === 'usuario') { m.usuario = Buffer.from(linea, 'base64').toString(); fase = 'clave'; s.write('334 UGFzc3dvcmQ6\r\n'); }
        else if (fase === 'clave') { m.clave = Buffer.from(linea, 'base64').toString(); fase = 'orden'; s.write('235 dentro\r\n'); }
        else if (/^EHLO/i.test(linea)) s.write('250-mentira\r\n250 AUTH LOGIN\r\n');
        else if (/^AUTH LOGIN/i.test(linea)) { fase = 'usuario'; s.write('334 VXNlcm5hbWU6\r\n'); }
        else if (/^MAIL FROM:/i.test(linea)) { m.de = linea.slice(10); s.write('250 vale\r\n'); }
        else if (/^RCPT TO:/i.test(linea)) { m.para = linea.slice(8); s.write('250 vale\r\n'); }
        else if (/^DATA/i.test(linea)) { fase = 'datos'; s.write('354 venga\r\n'); }
        else if (/^QUIT/i.test(linea)) { s.end('221 adiós\r\n'); return; }
        else s.write('500 no entiendo\r\n');
      }
    });
  });
  return { recibidos, servidor, abrir: (puerto = 0) => new Promise((ok) => servidor.listen(puerto, '127.0.0.1', () => ok(servidor.address().port))), cerrar: () => new Promise((ok) => servidor.close(() => ok())) };
}

/** Lo que dice un mensaje: asunto ya descifrado y sus dos cuerpos (texto y HTML). */
function leerMensaje(crudo) {
  const [cabeza] = crudo.split('\r\n\r\n');
  const asunto = [...cabeza.replace(/\r\n /g, ' ').matchAll(/=\?UTF-8\?B\?([^?]+)\?=/g)].map((x) => Buffer.from(x[1], 'base64').toString()).join('');
  const cuerpos = [...crudo.matchAll(/Content-Transfer-Encoding: base64\r\n\r\n([A-Za-z0-9+/=\r\n]+)/g)].map((x) => Buffer.from(x[1].replace(/\s/g, ''), 'base64').toString());
  return { cabeza, asunto, texto: cuerpos[0] ?? '', html: cuerpos[1] ?? '' };
}

// ---------- arrancar un servidor de English Lab sobre una carpeta de mentira ----------
let puertoLibre = 4700 + Math.floor(Math.random() * 400);
async function arrancar(datos, extra = {}) {
  const PUERTO = puertoLibre++;
  const base = `http://127.0.0.1:${PUERTO}`;
  const proc = spawn(process.execPath, ['servidor/servidor.mjs'], { env: { ...process.env, DICCIONARIO_PRUEBA: '1', PUERTO: String(PUERTO), ENTREGAS_DIR: datos, PERFILES_TS: perfiles, URL_APP: 'https://app.example/english-lab', ...extra }, stdio: ['ignore', 'pipe', 'pipe'] });
  const s = { base, proc, registro: '', datos };
  proc.stdout.on('data', (d) => (s.registro += d));
  proc.stderr.on('data', (d) => (s.registro += d));
  if (!(await hasta(async () => { try { return (await fetch(`${base}/api/ping`)).ok; } catch { return false; } }, 8000))) throw new Error('el servidor no arranca');
  s.clave = readFileSync(join(datos, 'clave-adam.txt'), 'utf8').trim();
  return s;
}
const alumno = (id = 'ana', pin = '1234') => ({ 'X-Alumno': id, 'X-Pin': pin, 'Content-Type': 'application/json' });
const adam = (s) => ({ Authorization: `Bearer ${s.clave}` });
const post = (s, ruta, cuerpo, cabeceras) => fetch(s.base + ruta, { method: 'POST', headers: cabeceras, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) }).catch(() => ({ status: 0, json: async () => ({}) }));
let serie = 0;
const idNuevo = () => `prueba${String(++serie).padStart(6, '0')}abcdef`;
const intento = (extra = {}, parte = {}) => ({
  id: idNuevo(), fecha: new Date().toISOString(), segundos: 480,
  partes: [{ ejercicio: 'c1-rue-1-libraries', examen: 'c1', destreza: 'reading-use', numero: 1, parte: 1, nombreParte: 'Multiple-choice cloze', aciertos: 6, total: 8, vacias: 1, segundos: 480, respuestas: { 1: '0', 2: '3', 3: "don't «know» <b>x</b>" }, ...parte }],
  ...extra,
});
const eml = (carpeta) => (existsSync(carpeta) ? readdirSync(carpeta).filter((f) => f.endsWith('.eml')) : []);

// =====================================================================================
// 1. Sin cuenta de correo: el intento se guarda y el correo queda como archivo en la carpeta
// =====================================================================================
const datos1 = join(dir, 'sin-correo');
const s1 = await arrancar(datos1);
const uno = intento();
prueba('Intento sin PIN: 401', (await post(s1, '/api/intento', uno, { 'Content-Type': 'application/json' })).status === 401);
prueba('Intento con PIN de otro: 401', (await post(s1, '/api/intento', uno, alumno('ana', '4321'))).status === 401);
prueba('Intento bueno: 201', (await post(s1, '/api/intento', uno, alumno())).status === 201);
const guardado = JSON.parse(readFileSync(join(datos1, 'intentos', 'ana', `${uno.id}.json`), 'utf8'));
prueba('Se guarda entero: alumno, nota, tiempo, sin contestar y lo que respondió', guardado.alumno === 'ana' && guardado.partes[0].aciertos === 6 && guardado.partes[0].vacias === 1 && guardado.segundos === 480 && guardado.partes[0].respuestas['3'] === "don't «know» <b>x</b>", JSON.stringify(guardado.partes[0].respuestas));
const repetido = await post(s1, '/api/intento', uno, alumno());
prueba('El mismo intento otra vez: 200 y no se duplica', repetido.status === 200 && (await repetido.json()).repetido === true && readdirSync(join(datos1, 'intentos', 'ana')).length === 1);
await hasta(() => eml(join(datos1, 'correos')).length >= 1);
prueba('Sin cuenta configurada: un correo guardado como archivo (y solo uno, el repetido no avisa)', eml(join(datos1, 'correos')).length === 1, `${eml(join(datos1, 'correos')).length}`);
const m1 = leerMensaje(readFileSync(join(datos1, 'correos', eml(join(datos1, 'correos'))[0]), 'utf8'));
prueba('El correo es corto: nombre de pila, examen, nota y fallos', /^Ana: 6 de 8 · C1, examen 1 · Reading, parte 1/.test(m1.asunto) && m1.texto.includes('Nota: 6 de 8') && m1.texto.includes('Fallos: 2') && m1.texto.includes('Sin contestar: 1') && m1.texto.includes('Primer intento'), m1.asunto);
prueba('El botón lleva a ese intento en la parte de profesor de la app', m1.html.includes(`href="https://app.example/english-lab/#/profe/intento/ana/${uno.id}"`) && m1.texto.includes(`#/profe/intento/ana/${uno.id}`));
prueba('El correo no lleva lo que contestó el alumno ni la clave de Adam', !m1.html.includes('«know»') && !m1.texto.includes('«know»') && !m1.html.includes(s1.clave));

// Entradas raras
const malos = [
  ['id con ruta', intento({ id: '../../x' })], ['id corto', intento({ id: 'abc' })], ['sin partes', intento({ partes: [] })], ['partes no es lista', intento({ partes: 'x' })],
  ['examen inventado', intento({}, { examen: 'c9' })], ['destreza inventada', intento({}, { destreza: 'baile' })], ['parte nula', intento({ partes: [null] })], ['25 partes', intento({ partes: Array.from({ length: 25 }, () => intento().partes[0]) })],
];
for (const [nombre, cuerpo] of malos) prueba(`Intento mal formado (${nombre}): 400`, (await post(s1, '/api/intento', cuerpo, alumno())).status === 400);
prueba('Intento que no es JSON: 400', (await post(s1, '/api/intento', '{nope', alumno())).status === 400);
prueba('Intento enorme (200 KB): 413', (await post(s1, '/api/intento', intento({}, { respuestas: { 1: 'x'.repeat(200_000) } }), alumno())).status === 413);
const sucio = intento({ alumno: 'luis', fecha: '2999-01-01T00:00:00.000Z' }, { ejercicio: '../../etc/passwd', nombreParte: '<script>alert(1)</script>', aciertos: 99, total: 8, respuestas: { 1: 'a\u0000b', 'x/../y': 'no', 2: 5, 3: 'z'.repeat(9000) } });
prueba('Intento con trampas: entra limpio', (await post(s1, '/api/intento', sucio, alumno())).status === 201);
const limpio = JSON.parse(readFileSync(join(datos1, 'intentos', 'ana', `${sucio.id}.json`), 'utf8'));
prueba('… a nombre de quien puso el PIN, no del que diga el envío', limpio.alumno === 'ana' && !existsSync(join(datos1, 'intentos', 'luis')));
prueba('… sin rutas, sin etiquetas, nota recortada al máximo y fecha que no es del futuro', !/[./\\]/.test(limpio.partes[0].ejercicio) && !/[<>]/.test(limpio.partes[0].nombreParte) && limpio.partes[0].aciertos === 8 && Date.parse(limpio.fecha) <= Date.now() + 60_000, JSON.stringify([limpio.partes[0].ejercicio, limpio.partes[0].nombreParte, limpio.partes[0].aciertos]));
prueba('… respuestas: solo números de pregunta, solo textos, sin caracteres de control y recortadas', Object.keys(limpio.partes[0].respuestas).join() === '1,3' && limpio.partes[0].respuestas['1'] === 'ab' && limpio.partes[0].respuestas['3'].length === 6000, Object.keys(limpio.partes[0].respuestas).join());
prueba('Nada sale de la carpeta de datos', readdirSync(datos1).every((f) => ['clave-adam.txt', 'entregas', 'intentos', 'correos'].includes(f)), readdirSync(datos1).join(','));
await hasta(() => eml(join(datos1, 'correos')).length >= 2);
const m2 = leerMensaje(readFileSync(join(datos1, 'correos', eml(join(datos1, 'correos')).sort()[1]), 'utf8'));
prueba('El correo de ese intento no lleva etiquetas del alumno', !/<script/i.test(m2.html) && !/<script/i.test(m2.texto));

// Parte de profesor
prueba('Lista de intentos sin clave: 401', (await fetch(`${s1.base}/api/admin/intentos`)).status === 401);
prueba('Lista de intentos con el PIN de un alumno: 401', (await fetch(`${s1.base}/api/admin/intentos`, { headers: alumno() })).status === 401);
const lista = await (await fetch(`${s1.base}/api/admin/intentos`, { headers: adam(s1) })).json();
prueba('Lista de intentos con la clave: los dos, con el nombre y sin las respuestas', lista.length === 2 && lista.every((i) => i.nombre === 'Ana' && i.visto === false && i.partes.every((p) => p.respuestas === undefined)), JSON.stringify(lista.map((i) => i.id)));
const entero = await (await fetch(`${s1.base}/api/admin/intento/ana/${uno.id}`, { headers: adam(s1) })).json();
prueba('Un intento entero: con lo que contestó y sin marcar como visto al mirarlo así', entero.partes[0].respuestas['2'] === '3' && entero.visto !== true);
prueba('Abrirlo desde la app lo marca como visto', (await post(s1, `/api/admin/intento/ana/${uno.id}`, '', adam(s1))).status === 200 && (await (await fetch(`${s1.base}/api/admin/intentos`, { headers: adam(s1) })).json()).find((i) => i.id === uno.id).visto === true);
prueba('Intento de otro alumno, inventado o con ruta: 404', (await fetch(`${s1.base}/api/admin/intento/luis/${uno.id}`, { headers: adam(s1) })).status === 404 && (await fetch(`${s1.base}/api/admin/intento/pepe/${uno.id}`, { headers: adam(s1) })).status === 404 && (await fetch(`${s1.base}/api/admin/intento/ana/..%2F..%2Fclave-adam`, { headers: adam(s1) })).status === 404);
prueba('Un intento entero sin clave: 401', (await fetch(`${s1.base}/api/admin/intento/ana/${uno.id}`)).status === 401);

// Aviso de error (la bandera)
const aviso = { ejercicio: 'c1-rue-1-libraries', n: 3, numero: 1, parte: 1, motivo: 'respuesta-mal', comentario: 'La B también vale <img src=x onerror=alert(1)>', respuesta: 'B' };
const antesAviso = eml(join(datos1, 'correos')).length;
prueba('Aviso de error: 201', (await post(s1, '/api/aviso', aviso, alumno())).status === 201);
await hasta(() => eml(join(datos1, 'correos')).length > antesAviso);
const m3 = eml(join(datos1, 'correos')).map((f) => leerMensaje(readFileSync(join(datos1, 'correos', f), 'utf8'))).find((m) => m.asunto.includes('avisa')) ?? { asunto: '', texto: '', html: '' };
prueba('El aviso manda su correo: quién, qué pregunta y el motivo', /^Ana avisa de un posible error · pregunta 3$/.test(m3.asunto) && m3.texto.includes('Cree que la respuesta correcta está mal') && m3.texto.includes('La B también vale'), m3.asunto);
prueba('El comentario del alumno no mete etiquetas en el correo', !/<img/i.test(m3.html));
await post(s1, '/api/aviso', aviso, alumno());
await espera(400);
prueba('El mismo aviso otra vez no manda otro correo', eml(join(datos1, 'correos')).length === antesAviso + 1);
prueba('El registro del servidor no tiene errores internos', !/TypeError|SyntaxError|ReferenceError|at .*\.mjs/.test(s1.registro), s1.registro.split('\n').find((l) => /Error/.test(l)) ?? '');
s1.proc.kill();

// =====================================================================================
// 2. Con cuenta: los correos salen por el servidor de correo (de mentira)
// =====================================================================================
const falso = correoFalso();
const puertoCorreo = await falso.abrir();
const datos2 = join(dir, 'con-correo');
mkdirSync(datos2, { recursive: true });
const CONTRASENA = 'abcd efgh ijkl mnop';
writeFileSync(join(datos2, 'correo.json'), JSON.stringify({ cuenta: 'profe@example.com', seguro: false, servidor: '127.0.0.1', puerto: puertoCorreo }));
writeFileSync(join(datos2, 'correo-clave.txt'), `${CONTRASENA}\n`);
const s2 = await arrancar(datos2, { CORREOS_ALUMNO_HORA: '3', CORREO_REINTENTO_MS: '600' });
const a1 = intento({}, { ejercicio: 'g-pau-prueba-1-x6', examen: 'pau', destreza: 'prueba', numero: 6, nombreParte: 'Comprensión del texto', aciertos: 7, total: 10, vacias: 0 });
prueba('Con cuenta: intento 201', (await post(s2, '/api/intento', a1, alumno('luis', '4321'))).status === 201);
prueba('El correo llega al servidor de correo', await hasta(() => falso.recibidos.length === 1), `${falso.recibidos.length}`);
const r1 = falso.recibidos[0];
const c1 = leerMensaje(r1.datos);
prueba('Sale de la cuenta y llega a la misma cuenta', r1.de === '<profe@example.com>' && r1.para === '<profe@example.com>' && /From: English Lab <profe@example\.com>/.test(c1.cabeza));
prueba('Entra con la cuenta y la contraseña de aplicación (sin espacios)', r1.usuario === 'profe@example.com' && r1.clave === CONTRASENA.replace(/\s/g, ''));
prueba('El archivo de la contraseña se borra y queda guardada en correo.json', !existsSync(join(datos2, 'correo-clave.txt')) && JSON.parse(readFileSync(join(datos2, 'correo.json'), 'utf8')).clave === CONTRASENA.replace(/\s/g, ''));
prueba('Asunto y cuerpo del correo de la PAU', /^Luis: 7 de 10 · PAU, examen 6 · Prueba/.test(c1.asunto) && c1.texto.includes('Primer intento') && c1.html.includes('Ver el intento'), c1.asunto);
const a2 = intento({}, a1.partes[0]);
await post(s2, '/api/intento', a2, alumno('luis', '4321'));
await hasta(() => falso.recibidos.length === 2);
prueba('La segunda vez del mismo ejercicio dice «Segundo intento»', leerMensaje(falso.recibidos[1]?.datos ?? '').texto.includes('Segundo intento'));
await post(s2, '/api/intento', intento({}, a1.partes[0]), alumno('luis', '4321'));
await hasta(() => falso.recibidos.length === 3);
const cuarto = intento({}, a1.partes[0]);
prueba('Cuarto intento en una hora: se guarda igual (201)', (await post(s2, '/api/intento', cuarto, alumno('luis', '4321'))).status === 201 && existsSync(join(datos2, 'intentos', 'luis', `${cuarto.id}.json`)));
await hasta(() => eml(join(datos2, 'correos', 'sin-enviar-por-limite')).length === 1);
prueba('… pero su correo no sale: pasa del límite por alumno y queda en la carpeta', falso.recibidos.length === 3 && eml(join(datos2, 'correos', 'sin-enviar-por-limite')).length === 1, `${falso.recibidos.length} enviados`);
prueba('El límite de un alumno no frena a otro', (await post(s2, '/api/intento', intento(), alumno())).status === 201 && (await hasta(() => falso.recibidos.length === 4)));

// El servidor de correo se cae: el intento se guarda y el correo espera
await falso.cerrar();
const caido = intento();
prueba('Sin servidor de correo: el intento se guarda igual (201)', (await post(s2, '/api/intento', caido, alumno())).status === 201 && existsSync(join(datos2, 'intentos', 'ana', `${caido.id}.json`)));
prueba('… y su correo queda esperando', await hasta(() => eml(join(datos2, 'correos', 'pendientes')).length === 1), `${eml(join(datos2, 'correos', 'pendientes')).length}`);
const falso2 = correoFalso();
await falso2.abrir(puertoCorreo);
prueba('Cuando vuelve el servidor de correo, el pendiente sale solo', await hasta(() => falso2.recibidos.length === 1 && eml(join(datos2, 'correos', 'pendientes')).length === 0, 6000), `${falso2.recibidos.length} recibidos, ${eml(join(datos2, 'correos', 'pendientes')).length} pendientes`);
// Dos correos esperando y, al volver, el servidor de correo rechaza el primero para siempre: no atasca al segundo
await falso2.cerrar();
await post(s2, '/api/intento', intento(), alumno());
await hasta(() => eml(join(datos2, 'correos', 'pendientes')).length === 1);
// (el segundo se pone a mano copiando el primero: Ana ya está en su límite de correos por hora)
const esperando = eml(join(datos2, 'correos', 'pendientes'))[0];
if (esperando) writeFileSync(join(datos2, 'correos', 'pendientes', `9999-${esperando}`), readFileSync(join(datos2, 'correos', 'pendientes', esperando)));
prueba('Dos correos esperando con el servidor de correo caído', eml(join(datos2, 'correos', 'pendientes')).length === 2);
const falso3 = correoFalso({ rechazarPrimero: true });
await falso3.abrir(puertoCorreo);
prueba('Un correo rechazado para siempre se aparta y el siguiente sale', await hasta(() => falso3.recibidos.length === 1 && eml(join(datos2, 'correos', 'pendientes')).length === 0 && eml(join(datos2, 'correos', 'rechazados')).length === 1, 6000), `${falso3.recibidos.length} recibidos, ${eml(join(datos2, 'correos', 'pendientes')).length} pendientes, ${eml(join(datos2, 'correos', 'rechazados')).length} rechazados`);
await falso3.cerrar();
prueba('La contraseña del correo no sale en los registros del servidor', !s2.registro.includes(CONTRASENA) && !s2.registro.includes(CONTRASENA.replace(/\s/g, '')));
prueba('La clave de Adam no sale en los registros ni en los correos', !s2.registro.includes(s2.clave) && falso.recibidos.every((r) => !r.datos.includes(s2.clave)));
prueba('El registro no tiene errores internos', !/TypeError|SyntaxError|ReferenceError|at .*\.mjs/.test(s2.registro), s2.registro.split('\n').find((l) => /Error/.test(l)) ?? '');
s2.proc.kill();

// La cuota de disco del alumno cuenta también sus intentos (aquí, 20 KB)
const s4 = await arrancar(join(dir, 'cuota'), { MAX_DISCO_ALUMNO: '20000' });
const codigos = [];
for (let k = 0; k < 6; k++) codigos.push((await post(s4, '/api/intento', intento({}, { respuestas: { 1: 'palabra '.repeat(700) } }), alumno())).status);
prueba('Cuota: pasados los 20 KB de intentos, 507 (y lo anterior queda guardado)', codigos[0] === 201 && codigos.includes(507) && codigos.indexOf(507) >= 3, codigos.join(','));
// Al reiniciar, el servidor recuerda lo que hay en el disco (la lista del profesor y la cuota salen de ahí).
s4.proc.kill();
await espera(300);
const s5 = await arrancar(join(dir, 'cuota'), { MAX_DISCO_ALUMNO: '20000' });
const trasReinicio = await (await fetch(`${s5.base}/api/admin/intentos`, { headers: adam(s5) })).json();
prueba('Tras reiniciar el servidor, los intentos siguen en la lista y la cuota sigue contando', trasReinicio.length === codigos.filter((c) => c === 201).length && trasReinicio.every((i) => i.bytes === undefined) && (await post(s5, '/api/intento', intento(), alumno())).status === 507, `${trasReinicio.length}`);
s5.proc.kill();

// =====================================================================================
// 3. Piezas sueltas del correo
// =====================================================================================
const { leerConfig, montarMensaje, unaLinea, escapar } = await import('../servidor/correo.mjs');
const datos3 = join(dir, 'config');
mkdirSync(datos3);
prueba('Sin correo.json no hay envío', leerConfig(datos3) === null);
writeFileSync(join(datos3, 'correo.json'), JSON.stringify({ cuenta: 'profe@example.com' }));
prueba('Con cuenta pero sin contraseña no hay envío (a Gmail no se va sin ella)', leerConfig(datos3) === null);
writeFileSync(join(datos3, 'correo.json'), JSON.stringify({ cuenta: 'profe@example.com\r\nBcc: otro@example.com', clave: 'x' }));
prueba('Una cuenta con saltos de línea no vale', leerConfig(datos3) === null);
writeFileSync(join(datos3, 'correo.json'), JSON.stringify({ cuenta: 'profe@example.com', clave: 'x', seguro: false, servidor: 'smtp.example.com' }));
prueba('Sin cifrar solo se habla con este mismo PC: la contraseña no viaja en claro', leerConfig(datos3) === null);
writeFileSync(join(datos3, 'correo.json'), JSON.stringify({ cuenta: 'profe@example.com', clave: 'x' }));
prueba('Con cuenta y contraseña: Gmail, cifrado, y se escribe a sí misma', (() => { const c = leerConfig(datos3); return c?.servidor === 'smtp.gmail.com' && c.puerto === 465 && c.seguro === true && c.para === 'profe@example.com'; })());
const datos6 = join(dir, 'solo-txt');
mkdirSync(datos6);
writeFileSync(join(datos6, 'correo-clave.txt'), 'profe@example.com\r\nabcd efgh ijkl mnop\r\n');
prueba('Con solo el archivo de texto (dirección y contraseña en dos líneas) queda todo configurado', (() => { const c = leerConfig(datos6); return c?.cuenta === 'profe@example.com' && c.clave === 'abcdefghijklmnop' && !existsSync(join(datos6, 'correo-clave.txt')); })());
writeFileSync(join(datos3, 'correo.json'), '{roto');
prueba('Un correo.json roto no tumba nada', leerConfig(datos3) === null);
prueba('El asunto no deja colar cabeceras', unaLinea('Hola\r\nBcc: x@y.zz') === 'Hola Bcc: x@y.zz' && !/\r\nBcc/.test(montarMensaje({ de: 'a@b.com', para: 'a@b.com', asunto: 'Hola\r\nBcc: x@y.zz', texto: 't', html: 'h' }).split('\r\n\r\n')[0].replace(/\r\n /g, ' ').replace(/^(?!Subject).*$/gm, '')));
prueba('Las direcciones raras se rechazan', (() => { try { montarMensaje({ de: 'a@b.com>\r\nRCPT TO:<x@y.zz', para: 'a@b.com', asunto: 'a', texto: 't', html: 'h' }); return false; } catch { return true; } })());
prueba('El HTML del alumno se escapa', escapar('<b>"x" & \'y\'</b>') === '&lt;b&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/b&gt;');

console.log(fallos === 0 ? '\nTodo bien.' : `\n${fallos} prueba(s) con fallo.`);
process.exit(fallos === 0 ? 0 : 1);
