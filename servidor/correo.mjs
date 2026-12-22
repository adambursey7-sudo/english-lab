// Correo de aviso a Adam (un correo corto por intento y otro por cada aviso de error), sin dependencias.
// La cuenta que envía es la misma que recibe. La configuración vive FUERA del repo, en <datos>\correo.json:
//   { "cuenta": "…@gmail.com", "clave": "contraseña de aplicación" }      (opcionales: para, servidor, puerto, seguro, enlace)
// Si en <datos> hay un correo-clave.txt (lo deja Adam: la contraseña y, si quiere, la dirección en otra línea), se
// mete su contenido en correo.json y se borra el .txt.
// Sin cuenta o sin clave no se envía nada: cada correo se guarda como archivo en <datos>\correos. Si el envío falla,
// el correo espera en <datos>\correos\pendientes y se reintenta solo. La contraseña no sale nunca en registros ni errores.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { connect as conectarPlano } from 'node:net';
import { join } from 'node:path';
import { connect as conectarTls } from 'node:tls';

const DIRECCION = /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,190}\.[A-Za-z]{2,24}$/;
const MAX_POR_ALUMNO_HORA = Number(process.env.CORREOS_ALUMNO_HORA ?? 20);
const MAX_AL_DIA = Number(process.env.CORREOS_DIA ?? 200);
const MAX_PENDIENTES = 500;
const ESPERA_SMTP_MS = 20_000;

/** Lee la configuración (y recoge la contraseña de correo-clave.txt si Adam la ha dejado). null = no se puede enviar. */
export function leerConfig(raiz) {
  const archivo = join(raiz, 'correo.json');
  const archivoClave = join(raiz, 'correo-clave.txt');
  let c = {};
  try { if (existsSync(archivo)) c = JSON.parse(readFileSync(archivo, 'utf8')); } catch { c = {}; }
  if (!c || typeof c !== 'object' || Array.isArray(c)) c = {};
  if (existsSync(archivoClave)) {
    try {
      // El archivo lleva la contraseña y, si Adam quiere, también la dirección de la cuenta en otra línea (la que
      // tiene la arroba). Las contraseñas de aplicación de Google se enseñan en grupos de cuatro letras con espacios:
      // se quitan.
      const lineas = readFileSync(archivoClave, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const direccion = lineas.find((l) => DIRECCION.test(l));
      if (direccion) c.cuenta = direccion;
      const clave = lineas.filter((l) => l !== direccion).join('').replace(/\s+/g, '');
      if (clave && typeof c.cuenta === 'string') {
        c.clave = clave;
        writeFileSync(`${archivo}.tmp`, JSON.stringify(c, null, 1));
        renameSync(`${archivo}.tmp`, archivo);
        unlinkSync(archivoClave);
      }
    } catch { /* se intentará en el siguiente correo */ }
  }
  const cuenta = typeof c.cuenta === 'string' ? c.cuenta.trim() : '';
  const para = typeof c.para === 'string' && c.para.trim() ? c.para.trim() : cuenta;
  if (!DIRECCION.test(cuenta) || !DIRECCION.test(para)) return null;
  const seguro = c.seguro !== false;
  const clave = typeof c.clave === 'string' ? c.clave : '';
  const servidor = typeof c.servidor === 'string' && /^[A-Za-z0-9.-]{1,200}$/.test(c.servidor) ? c.servidor : 'smtp.gmail.com';
  // Sin cifrar solo se habla con un servidor de este mismo PC (el de mentira de las pruebas): la contraseña no sale
  // nunca en claro por la red. Y sin contraseña no se va a un servidor de verdad.
  if (!seguro && !['127.0.0.1', 'localhost'].includes(servidor)) return null;
  if (!clave && seguro) return null;
  return {
    cuenta, para, clave, seguro, servidor,
    puerto: Number.isInteger(c.puerto) && c.puerto > 0 && c.puerto < 65536 ? c.puerto : 465,
  };
}

/** Dónde abre el botón del correo: la app (parte de profesor). Se puede cambiar con "enlace" en correo.json o URL_APP. */
export function enlaceApp(raiz) {
  let enlace = process.env.URL_APP ?? 'https://adambursey7-sudo.github.io/english-lab/';
  try {
    const c = JSON.parse(readFileSync(join(raiz, 'correo.json'), 'utf8'));
    if (typeof c?.enlace === 'string' && /^https?:\/\/[^\s"'<>]{1,200}$/.test(c.enlace)) enlace = c.enlace;
  } catch { /* sin archivo: el de siempre */ }
  return enlace.endsWith('/') ? enlace : `${enlace}/`;
}

// ---------- el mensaje ----------

export const escapar = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** Una sola línea, sin saltos ni caracteres de control (para el asunto y los nombres: nadie cuela cabeceras). */
export const unaLinea = (t, max = 200) => String(t ?? '').replace(/[\x00-\x1f\x7f]|\p{Zl}|\p{Zp}/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

const b64 = (t) => Buffer.from(t, 'utf8').toString('base64');
const enLineas = (t) => t.replace(/.{1,76}/g, '$&\r\n').trimEnd();
/** Asunto con tildes (RFC 2047), partido en trozos cortos. */
function asuntoCodificado(asunto) {
  const trozos = [];
  let actual = '';
  for (const letra of unaLinea(asunto, 160)) {
    if (Buffer.byteLength(actual + letra, 'utf8') > 39) { trozos.push(actual); actual = ''; }
    actual += letra;
  }
  if (actual) trozos.push(actual);
  return trozos.map((x) => `=?UTF-8?B?${b64(x)}?=`).join('\r\n ');
}

/** El mensaje entero (cabeceras y cuerpo en texto y en HTML), listo para mandar o para guardar como .eml. */
export function montarMensaje({ de, para, asunto, texto, html, fecha = new Date() }) {
  if (!DIRECCION.test(de) || !DIRECCION.test(para)) throw new Error('Dirección de correo no válida.');
  const frontera = `=_elab_${randomBytes(9).toString('hex')}`;
  return [
    `From: English Lab <${de}>`,
    `To: <${para}>`,
    `Subject: ${asuntoCodificado(asunto)}`,
    `Date: ${fecha.toUTCString().replace('GMT', '+0000')}`,
    `Message-ID: <${randomBytes(12).toString('hex')}@english-lab>`,
    'MIME-Version: 1.0',
    'Auto-Submitted: auto-generated',
    `Content-Type: multipart/alternative; boundary="${frontera}"`,
    '',
    `--${frontera}`,
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    enLineas(b64(texto)),
    `--${frontera}`,
    'Content-Type: text/html; charset=utf-8',
    'Content-Transfer-Encoding: base64',
    '',
    enLineas(b64(html)),
    `--${frontera}--`,
    '',
  ].join('\r\n');
}

const hoja = (titulo, filas, boton, pie) => `<!doctype html><html lang="es"><body style="margin:0;padding:16px;background:#f3eee4;font-family:Segoe UI,Arial,sans-serif;color:#3b2519">
<div style="max-width:480px;margin:0 auto;background:#fcfaf5;border:1px solid #ddd2bf;border-radius:10px;padding:18px">
<p style="margin:0 0 12px;font-size:18px;font-weight:700">${titulo}</p>
<table role="presentation" style="width:100%;border-collapse:collapse;font-size:15px">${filas.map(([a, b]) => `<tr><td style="padding:6px 0;border-bottom:1px solid #ddd2bf;color:#7a6150">${escapar(a)}</td><td style="padding:6px 0;border-bottom:1px solid #ddd2bf;text-align:right;font-weight:600">${escapar(b)}</td></tr>`).join('')}</table>
${boton ? `<p style="margin:16px 0 0"><a href="${escapar(boton.enlace)}" style="display:inline-block;background:#3b2519;color:#fcfaf5;text-decoration:none;font-weight:600;padding:10px 16px;border-radius:8px">${escapar(boton.texto)}</a></p>` : ''}
${pie ? `<p style="margin:14px 0 0;font-size:13px;color:#7a6150">${escapar(pie)}</p>` : ''}
</div></body></html>`;

const ORDINALES = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto'];
const ordinalIntento = (n) => (n >= 1 && n <= 5 ? `${ORDINALES[n - 1]} intento` : `Intento número ${n}`);
function duracion(segundos) {
  const s = Math.max(0, Math.round(Number(segundos) || 0));
  if (s === 0) return '';
  return s < 60 ? 'menos de un minuto' : `${Math.round(s / 60)} min`;
}
const PREFIJO = { c1: 'C1', pau: 'PAU', b1: 'B1', b2: 'B2', b1can: 'B1 Canarias', b2can: 'B2 Canarias' };
const NOMBRE_DESTREZA = { 'reading-use': 'Reading', writing: 'Writing', listening: 'Listening', speaking: 'Speaking', prueba: 'Prueba', mediacion: 'Mediación', 'comprension-escrita': 'Comprensión escrita' };

/** «C1, examen 3 · Reading, parte 2» (una parte) o «C1, examen 3 · Reading entero» (varias partes). */
export function tituloIntento(intento) {
  const p = intento.partes[0];
  if (!p) return 'Ejercicio';
  const examen = `${PREFIJO[p.examen] ?? 'Examen'}${p.numero ? `, examen ${p.numero}` : ''}`;
  const destrezas = [...new Set(intento.partes.map((x) => NOMBRE_DESTREZA[x.destreza] ?? x.destreza))];
  if (intento.partes.length === 1) return `${examen} · ${destrezas[0]}${p.examen === 'pau' ? '' : `, parte ${p.parte}`}${p.nombreParte ? ` (${p.nombreParte})` : ''}`;
  return `${examen} · ${destrezas.join(' y ')}${p.examen === 'pau' ? '' : ` (${intento.partes.length} partes)`}`;
}

/** El correo corto de un intento: quién, qué examen, nota, fallos y el botón que lo abre en la app. Solo el nombre de pila. */
export function correoIntento(intento, nombre, vez, enlace) {
  const aciertos = intento.partes.reduce((s, p) => s + p.aciertos, 0);
  const total = intento.partes.reduce((s, p) => s + p.total, 0);
  const vacias = intento.partes.reduce((s, p) => s + p.vacias, 0);
  const libres = intento.partes.filter((p) => p.total === 0).length;
  const titulo = tituloIntento(intento);
  const tiempo = duracion(intento.segundos);
  const filas = [['Qué', titulo], ['Cuándo', `${ordinalIntento(vez)} · ${new Date(intento.fecha).toLocaleString('es-ES', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}${tiempo ? ` · ${tiempo}` : ''}`]];
  if (total > 0) {
    filas.push(['Nota', `${aciertos} de ${total}`]);
    filas.push(['Fallos', String(total - aciertos)]);
  }
  if (vacias > 0) filas.push(['Sin contestar', String(vacias)]);
  if (libres > 0) filas.push(['Para corregir tú', libres === 1 ? 'Una parte que no se corrige sola' : `${libres} partes que no se corrigen solas`]);
  const asunto = `${nombre}: ${total > 0 ? `${aciertos} de ${total}` : 'hecho'} · ${titulo}`;
  const pie = 'Aviso automático de English Lab. El examen entero, con cada fallo, se ve en la app al pulsar el botón.';
  const texto = [`${nombre} ha terminado un intento.`, ...filas.map(([a, b]) => `${a}: ${b}`), '', `Verlo en la app: ${enlace}`, '', pie].join('\n');
  return { asunto, texto, html: hoja(`${escapar(nombre)} ha terminado un intento`, filas, { texto: 'Ver el intento', enlace }, pie) };
}

const MOTIVOS = { 'respuesta-mal': 'Cree que la respuesta correcta está mal', 'pregunta-rara': 'La pregunta o las opciones tienen un error', 'audio-texto': 'El audio o el texto no cuadran', otro: 'Otra cosa' };

/** El correo de «este ejercicio parece tener un error» (la bandera de una pregunta). */
export function correoAviso(aviso, nombre, enlace) {
  const filas = [['Ejercicio', `${aviso.ejercicio}${aviso.numero ? ` (examen ${aviso.numero}, parte ${aviso.parte})` : ''}`], ['Pregunta', String(aviso.n)], ['Motivo', MOTIVOS[aviso.motivo] ?? MOTIVOS.otro]];
  if (aviso.respuesta) filas.push(['Su respuesta', aviso.respuesta]);
  if (aviso.comentario) filas.push(['Comentario', aviso.comentario]);
  const asunto = `${nombre} avisa de un posible error · pregunta ${aviso.n}`;
  const pie = 'Aviso automático de English Lab. Los avisos están también en la página de corregir.';
  const texto = [`${nombre} ha marcado una pregunta con la bandera.`, ...filas.map(([a, b]) => `${a}: ${b}`), '', `Página de corregir: ${enlace}`, '', pie].join('\n');
  return { asunto, texto, html: hoja(`${escapar(nombre)} avisa de un posible error`, filas, { texto: 'Abrir la página de corregir', enlace }, pie) };
}

/** El correo de «un alumno ha cambiado el nombre con el que sale en la app». `antes` y `nuevo` vacíos = su nombre de verdad. */
export function correoNombre(real, antes, nuevo, enlace) {
  const filas = [['Alumno', real], ['Antes', antes ? `«${antes}»` : `${real} (su nombre)`], ['Ahora', nuevo ? `«${nuevo}»` : `${real} (su nombre)`]];
  const asunto = nuevo ? `${real} ahora se llama «${nuevo}» en la app` : `${real} vuelve a usar su nombre en la app`;
  const titulo = nuevo ? `${escapar(real)} ha elegido un nombre nuevo` : `${escapar(real)} vuelve a usar su nombre`;
  const pie = 'Aviso automático de English Lab. Es el nombre que ven sus compañeros en la clasificación. Si no te parece bien, se lo quitas en la parte de profesor, en «Nombres elegidos».';
  const texto = [nuevo ? `${real} ha elegido un nombre nuevo.` : `${real} vuelve a usar su nombre.`, ...filas.map(([a, b]) => `${a}: ${b}`), '', `Parte de profesor: ${enlace}`, '', pie].join('\n');
  return { asunto, texto, html: hoja(titulo, filas, { texto: 'Ver los nombres elegidos', enlace }, pie) };
}

// ---------- el envío (SMTP) ----------

/** Manda un mensaje ya montado. Lanza Error con un texto corto (nunca con la contraseña) si algo no va. */
export function enviarSmtp(cfg, mensaje) {
  return new Promise((ok, mal) => {
    const s = cfg.seguro ? conectarTls({ host: cfg.servidor, port: cfg.puerto, servername: cfg.servidor }) : conectarPlano({ host: cfg.servidor, port: cfg.puerto });
    let hecho = false;
    const fin = (e) => { if (hecho) return; hecho = true; clearTimeout(t); s.destroy(); e ? mal(e) : ok(); };
    const t = setTimeout(() => fin(new Error('El servidor de correo tarda demasiado.')), ESPERA_SMTP_MS);
    // Cada paso: qué código se espera y qué se manda después. Los datos sensibles van en `manda`, nunca en el error.
    const cuerpo = `${mensaje.replace(/\r?\n/g, '\r\n').replace(/^\./gm, '..')}\r\n.`;
    const pasos = [
      { espera: 220, manda: 'EHLO english-lab.local' },
      ...(cfg.clave ? [{ espera: 250, manda: 'AUTH LOGIN' }, { espera: 334, manda: b64(cfg.cuenta) }, { espera: 334, manda: b64(cfg.clave) }, { espera: 235, manda: `MAIL FROM:<${cfg.cuenta}>` }] : [{ espera: 250, manda: `MAIL FROM:<${cfg.cuenta}>` }]),
      { espera: 250, manda: `RCPT TO:<${cfg.para}>` },
      { espera: 250, manda: 'DATA' },
      { espera: 354, manda: cuerpo },
      { espera: 250, manda: 'QUIT' },
    ];
    const primerPasoDelMensaje = pasos.findIndex((p) => p.manda.startsWith('RCPT TO:'));
    let i = 0;
    let resto = '';
    s.setEncoding('utf8');
    s.on('error', () => fin(new Error('No se pudo hablar con el servidor de correo.')));
    s.on('close', () => fin(i >= pasos.length ? undefined : new Error('El servidor de correo cortó la conexión.')));
    s.on('data', (d) => {
      resto += d;
      let salto;
      while ((salto = resto.indexOf('\n')) !== -1) {
        const linea = resto.slice(0, salto).replace(/\r$/, '');
        resto = resto.slice(salto + 1);
        if (/^\d{3}-/.test(linea)) continue; // respuesta de varias líneas: se espera a la última
        const codigo = Number(linea.slice(0, 3));
        if (i >= pasos.length) return fin();
        const paso = pasos[i];
        if (codigo !== paso.espera) {
          // Un «no» definitivo (5xx) a ESTE mensaje, ya dentro de la cuenta: reintentarlo no sirve. Lo demás (no deja
          // entrar, está ocupado) es cosa del servidor o de la configuración y afecta a todos por igual.
          const e = new Error(`El servidor de correo contestó ${codigo || 'algo raro'} en el paso ${i + 1}.`);
          e.rechazado = codigo >= 500 && codigo < 600 && i >= primerPasoDelMensaje;
          return fin(e);
        }
        i += 1;
        s.write(`${paso.manda}\r\n`);
        if (i >= pasos.length) return fin();
      }
    });
  });
}

// ---------- la cola: enviar, o guardar para que no se pierda ----------

const enviados = new Map(); // alumno → momentos de sus últimos correos
let delDia = { dia: '', n: 0 };

function dentroDelLimite(alumno, ahora = Date.now()) {
  const dia = new Date(ahora).toISOString().slice(0, 10);
  if (delDia.dia !== dia) delDia = { dia, n: 0 };
  const lista = (enviados.get(alumno) ?? []).filter((t) => ahora - t < 3_600_000);
  if (lista.length >= MAX_POR_ALUMNO_HORA || delDia.n >= MAX_AL_DIA) return false;
  lista.push(ahora);
  enviados.set(alumno, lista);
  delDia.n += 1;
  return true;
}

// Con milésimas, para que los archivos queden en el orden en que se escribieron.
const nombreArchivo = () => `${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 23)}-${randomBytes(3).toString('hex')}.eml`;
function guardar(carpeta, mensaje) {
  mkdirSync(carpeta, { recursive: true });
  const archivo = join(carpeta, nombreArchivo());
  writeFileSync(archivo, mensaje);
  return archivo;
}

/**
 * Manda un correo de aviso o, si no se puede, lo guarda. Nunca lanza: el intento del alumno ya está guardado aparte.
 * Devuelve 'enviado', 'guardado' (no hay cuenta o contraseña), 'limite' (demasiados seguidos; queda en la carpeta) o
 * 'pendiente' (falló el envío; se reintenta solo).
 */
export async function avisarPorCorreo(raiz, alumno, correo) {
  const carpeta = join(raiz, 'correos');
  try {
    const cfg = leerConfig(raiz);
    if (!cfg) {
      // Sin configuración se guarda igual, con una dirección de relleno, para que Adam vea qué le habría llegado.
      guardar(carpeta, montarMensaje({ de: 'sin-configurar@english-lab.invalid', para: 'sin-configurar@english-lab.invalid', ...correo }));
      return 'guardado';
    }
    const mensaje = montarMensaje({ de: cfg.cuenta, para: cfg.para, ...correo });
    if (!dentroDelLimite(alumno)) { guardar(join(carpeta, 'sin-enviar-por-limite'), mensaje); return 'limite'; }
    try {
      await enviarSmtp(cfg, mensaje);
      return 'enviado';
    } catch (e) {
      console.error('correo:', e.message);
      const pendientes = join(carpeta, 'pendientes');
      if (!existsSync(pendientes) || readdirSync(pendientes).length < MAX_PENDIENTES) guardar(pendientes, mensaje);
      return 'pendiente';
    }
  } catch (e) {
    console.error('correo:', e.message);
    return 'pendiente';
  }
}

let reintentando = false;
/** Vuelve a mandar los correos que se quedaron esperando (al arrancar y cada pocos minutos). Devuelve cuántos salieron. */
export async function reintentarPendientes(raiz) {
  const pendientes = join(raiz, 'correos', 'pendientes');
  if (reintentando || !existsSync(pendientes)) return 0;
  const cfg = leerConfig(raiz);
  if (!cfg) return 0;
  reintentando = true;
  let salieron = 0;
  try {
    for (const f of readdirSync(pendientes).filter((x) => x.endsWith('.eml')).sort().slice(0, 30)) {
      try {
        await enviarSmtp(cfg, readFileSync(join(pendientes, f), 'utf8'));
        unlinkSync(join(pendientes, f));
        salieron += 1;
      } catch (e) {
        // Sin servidor o sin poder entrar: se deja todo para la próxima vuelta. Si lo rechazado es este mensaje, se
        // aparta (queda en «rechazados» para que Adam lo vea) y se sigue con los demás.
        if (!e.rechazado) break;
        console.error('correo: un mensaje pendiente ha sido rechazado y se aparta.');
        mkdirSync(join(raiz, 'correos', 'rechazados'), { recursive: true });
        renameSync(join(pendientes, f), join(raiz, 'correos', 'rechazados', f));
      }
    }
  } finally {
    reintentando = false;
  }
  return salieron;
}
