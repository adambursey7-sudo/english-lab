import type { Ejercicio } from '../banco/tipos';
import { URL_SERVIDOR } from '../config';
import { credencialesActivas } from './perfiles';

/**
 * Entregas al servidor del PC de Adam (`servidor/servidor.mjs`). Solo con sesión de alumno (con su PIN): el invitado
 * comparte por WhatsApp como siempre. Si el PC está apagado o no hay red, falla sin romper nada y la app cae al compartir.
 */
export type ResultadoEnvio = 'enviado' | 'sin-servidor' | 'sin-sesion' | 'sin-acceso' | 'saturado' | 'demasiado-grande';

/** Qué ha pasado según lo que contestó el servidor: no es lo mismo «apagado» que «te ha rechazado». */
export function resultadoDe(estado: number): ResultadoEnvio {
  if (estado >= 200 && estado < 300) return 'enviado';
  if (estado === 401 || estado === 403) return 'sin-acceso';
  if (estado === 429) return 'saturado';
  if (estado === 413) return 'demasiado-grande';
  return 'sin-servidor';
}

/** Texto para el alumno cuando un envío no ha salido (sin jerga: qué pasó y qué hacer). `que` = «tu texto» o «tu grabación». */
export function textoFalloEnvio(r: ResultadoEnvio, profe: string, que: 'texto' | 'grabacion'): string {
  switch (r) {
    case 'sin-acceso':
      return `${profe} tiene que revisar tu acceso. Avísale.`;
    case 'saturado':
      return 'Has mandado muchas cosas seguidas. Espera unos minutos y vuelve a probar.';
    case 'demasiado-grande':
      return que === 'texto' ? 'Ese texto es demasiado largo para enviarlo así. Mándaselo por WhatsApp con el botón.' : 'La grabación es demasiado larga para enviarla así. Compártela con el botón.';
    default:
      return que === 'texto'
        ? `No hemos podido enviárselo a ${profe} ahora mismo. Prueba otra vez en un rato o mándaselo por WhatsApp con el botón.`
        : `No hemos podido enviar tu grabación. Sigue aquí en el móvil: no salgas de esta pantalla hasta que se envíe, o compártela con el botón.`;
  }
}

const ESPERA_MS = 8000;

function cabeceras(extra: Record<string, string> = {}): Record<string, string> | undefined {
  const c = credencialesActivas();
  return c ? { 'X-Alumno': c.id, 'X-Pin': c.pin, ...extra } : undefined;
}

async function conLimite(url: string, init: RequestInit, ms = ESPERA_MS): Promise<Response> {
  const control = new AbortController();
  const t = setTimeout(() => control.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: control.signal });
  } finally {
    clearTimeout(t);
  }
}

export function hayServidor(): boolean {
  return URL_SERVIDOR !== '' && credencialesActivas() !== undefined;
}

export async function enviarTexto(ejercicio: Ejercicio, n: number, texto: string, titulo: string): Promise<ResultadoEnvio> {
  const h = cabeceras({ 'Content-Type': 'application/json' });
  if (!URL_SERVIDOR || !h) return 'sin-sesion';
  try {
    const r = await conLimite(`${URL_SERVIDOR}/api/entrega`, {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ ejercicio: ejercicio.id, n, numero: ejercicio.examenNumero ?? 0, parte: ejercicio.parte, titulo, texto }),
    });
    return resultadoDe(r.status);
  } catch {
    return 'sin-servidor';
  }
}

export async function enviarAudio(blob: Blob, ejercicio: Ejercicio, n: number, titulo: string): Promise<ResultadoEnvio> {
  const h = cabeceras({ 'Content-Type': blob.type || 'audio/mp4' });
  if (!URL_SERVIDOR || !h) return 'sin-sesion';
  const q = new URLSearchParams({ ejercicio: ejercicio.id, n: String(n), numero: String(ejercicio.examenNumero ?? 0), parte: String(ejercicio.parte), titulo });
  try {
    const r = await conLimite(`${URL_SERVIDOR}/api/audio?${q}`, { method: 'POST', headers: h, body: blob }, 60_000);
    return resultadoDe(r.status);
  } catch {
    return 'sin-servidor';
  }
}

/** Las notas que Adam puso desde la página de corregir (JSON de `NotasProfe`, sin filtrar), o null si no hay servidor. */
export async function pedirNotasServidor(): Promise<unknown | null> {
  const h = cabeceras();
  if (!URL_SERVIDOR || !h) return null;
  try {
    const r = await conLimite(`${URL_SERVIDOR}/api/notas`, { headers: h }, 4000);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}
