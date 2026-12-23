// Los juegos de la sala de acentos, sin pantalla: montan las preguntas a partir de datos.ts.
// «Where's this from?» y «Who said it?» mezclan los cinco sitios; los demás se juegan en un sitio o con todos.
import { SITIOS, sitioPorId, type Muestra, type Sitio, type SitioId } from './datos';

export type JuegoAcento = 'donde' | 'significa' | 'local' | 'sonido' | 'quien' | 'gramatica';
type Azar = () => number;

export const JUEGOS_ACENTO: readonly { id: JuegoAcento; titulo: string; descripcion: string; mezcla: boolean; audio?: boolean }[] = [
  { id: 'sonido', titulo: 'Spot the sound', descripcion: 'How do they say this word there?', mezcla: false },
  { id: 'gramatica', titulo: 'Local grammar', descripcion: 'What does this local sentence really mean?', mezcla: false },
  { id: 'significa', titulo: 'What do they mean?', descripcion: 'A local word in a sentence: pick its meaning', mezcla: false },
  { id: 'local', titulo: 'Say it like a local', descripcion: 'From normal English to the way they say it', mezcla: false },
  { id: 'donde', titulo: 'Where’s this from?', descripcion: 'Listen to a real person and guess the place', mezcla: true, audio: true },
  { id: 'quien', titulo: 'Who said it?', descripcion: 'Read a sentence and guess where it’s from', mezcla: true },
];

export const POR_PARTIDA = 8;
/** Acierto mínimo para ganar el sello de un sitio. */
export const PARA_SELLO = 0.8;

export interface Pregunta {
  /** Qué se pregunta (lo que sale grande). */
  enunciado: string;
  /** La instrucción pequeña de encima. */
  instruccion: string;
  opciones: string[];
  buena: string;
  /** Lo que se explica al contestar. */
  explica: string;
  sitio: SitioId;
  muestra?: Muestra;
  /** Para el aviso de fallo del juego. */
  clave: string;
}

export function barajar<T>(lista: readonly T[], azar: Azar = Math.random): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(azar() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

const distintas = (lista: string[]) => [...new Set(lista)];

function sitiosDe(sitio: SitioId | null): Sitio[] {
  if (!sitio) return SITIOS;
  const s = sitioPorId(sitio);
  return s ? [s] : [];
}

/** Sitios que sirven de opción falsa en «¿de dónde es?» (sin los que también lo dicen). */
function otrosSitios(bueno: SitioId, tambien: SitioId[] = [], azar: Azar, n = 3): Sitio[] {
  return barajar(SITIOS.filter((s) => s.id !== bueno && !tambien.includes(s.id)), azar).slice(0, n);
}

function preguntasSonido(sitios: Sitio[]): Pregunta[] {
  return sitios.flatMap((s) => s.sonidos.flatMap((son) => son.ejemplos.map((e) => ({
    enunciado: e.palabra, instruccion: `How does someone from ${s.nombre} say it?`,
    opciones: [e.suena, ...e.trampas], buena: e.suena, explica: `${son.titulo}. ${son.explica}`, sitio: s.id, clave: `${s.id} ${e.palabra}`,
  }))));
}

function preguntasGramatica(sitios: Sitio[]): Pregunta[] {
  return sitios.flatMap((s) => s.gramatica.flatMap((g) => g.ejemplos.map((e) => ({
    enunciado: e.local, instruccion: `In ${s.nombre}, this means…`,
    opciones: [e.estandar, ...e.trampas], buena: e.estandar, explica: `${g.titulo}. ${g.explica}`, sitio: s.id, clave: `${s.id} ${e.local}`,
  }))));
}

function preguntasSignifica(sitios: Sitio[], azar: Azar): Pregunta[] {
  return sitios.flatMap((s) => s.palabras.map((p) => {
    const falsas = barajar(s.palabras.filter((o) => o.significa !== p.significa), azar).slice(0, 2).map((o) => o.significa);
    return {
      enunciado: p.ejemplo, instruccion: `${s.nombre}: what does “${p.palabra}” mean?`,
      opciones: [p.significa, ...falsas], buena: p.significa, explica: `“${p.palabra}” = ${p.significa} (${p.es}).`, sitio: s.id, clave: `${s.id} ${p.palabra}`,
    };
  }));
}

function preguntasLocal(sitios: Sitio[], azar: Azar): Pregunta[] {
  return sitios.flatMap((s) => s.frases.map((f) => {
    // Las falsas, de otros sitios: así también se aprende a distinguirlos.
    const ajenas = SITIOS.filter((o) => o.id !== s.id && !(f.tambien ?? []).includes(o.id)).flatMap((o) => o.frases.filter((x) => !(x.tambien ?? []).includes(s.id)).map((x) => ({ x, o })));
    const falsas = barajar(ajenas, azar).filter((a, i, l) => l.findIndex((b) => b.o.id === a.o.id) === i).slice(0, 2);
    return {
      enunciado: f.estandar, instruccion: `How would someone from ${s.nombre} say it?`,
      opciones: [f.local, ...falsas.map((a) => a.x.local)], buena: f.local,
      explica: `In ${s.nombre}: “${f.local}”${falsas.length ? `. ${falsas.map((a) => `“${a.x.local}” is from ${a.o.nombre}`).join('; ')}.` : ''}`,
      sitio: s.id, clave: `${s.id} ${f.estandar}`,
    };
  }));
}

function preguntasQuien(azar: Azar): Pregunta[] {
  return SITIOS.flatMap((s) => [
    ...s.frases.map((f) => ({ texto: f.local, tambien: f.tambien })),
    ...s.palabras.map((p) => ({ texto: p.ejemplo, tambien: p.tambien })),
  ].map(({ texto, tambien }) => {
    const falsos = otrosSitios(s.id, tambien, azar);
    return {
      enunciado: `“${texto}”`, instruccion: 'Who said it?',
      opciones: [s.nombre, ...falsos.map((o) => o.nombre)], buena: s.nombre, explica: `That’s ${s.acento}.`, sitio: s.id, clave: `quien ${texto}`,
    };
  }));
}

function preguntasDonde(azar: Azar): Pregunta[] {
  return SITIOS.flatMap((s) => s.muestras.map((m) => ({
    enunciado: 'Listen. Where is this person from?', instruccion: 'Where’s this from?',
    opciones: [s.nombre, ...otrosSitios(s.id, [], azar).map((o) => o.nombre)], buena: s.nombre,
    explica: `${m.quien}. ${m.pista}`, sitio: s.id, muestra: m, clave: `donde ${m.id}`,
  })));
}

/** Una partida: hasta POR_PARTIDA preguntas, con las opciones barajadas y sin repetir ninguna. */
export function montarPartida(juego: JuegoAcento, sitio: SitioId | null, azar: Azar = Math.random): Pregunta[] {
  const sitios = sitiosDe(sitio);
  const todas = juego === 'sonido' ? preguntasSonido(sitios)
    : juego === 'gramatica' ? preguntasGramatica(sitios)
      : juego === 'significa' ? preguntasSignifica(sitios, azar)
        : juego === 'local' ? preguntasLocal(sitios, azar)
          : juego === 'quien' ? preguntasQuien(azar)
            : preguntasDonde(azar);
  return barajar(todas, azar).slice(0, POR_PARTIDA).map((p) => ({ ...p, opciones: barajar(distintas(p.opciones), azar) }));
}

/** Nombre del juego para la clasificación (cuenta como vocabulario; máximo 20 letras en el servidor). */
export const juegoDeRonda = (juego: JuegoAcento, sitio: SitioId | null) => `a-${juego}-${sitio ?? 'mix'}`.slice(0, 20);

/** Sellos del pasaporte (un sitio por sello), por alumno. */
const CLAVE = (perfilId: string) => `english-lab.acentos:${perfilId}`;

export function leerSellos(perfilId: string): SitioId[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLAVE(perfilId)) ?? '[]');
    return Array.isArray(v) ? SITIOS.map((s) => s.id).filter((id) => v.includes(id)) : [];
  } catch { return []; }
}

/** Gana el sello si ha jugado en ese sitio con al menos el 80 %. Devuelve los sellos y si es nuevo. */
export function apuntarSello(perfilId: string, sitio: SitioId | null, aciertos: number, total: number): { sellos: SitioId[]; nuevo: boolean } {
  const sellos = leerSellos(perfilId);
  if (!sitio || total === 0 || aciertos / total < PARA_SELLO || sellos.includes(sitio)) return { sellos, nuevo: false };
  const nuevos = SITIOS.map((s) => s.id).filter((id) => id === sitio || sellos.includes(id));
  try { localStorage.setItem(CLAVE(perfilId), JSON.stringify(nuevos)); } catch { /* sin espacio: no pasa nada */ }
  return { sellos: nuevos, nuevo: true };
}
