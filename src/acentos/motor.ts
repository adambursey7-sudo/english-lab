// Los juegos de la sala de acentos, sin pantalla: montan las preguntas a partir de datos.ts.
// «Where's this from?», «Who said it?» y «Train your ear» mezclan todos los sitios; los demás se juegan en uno o con todos.
import { CHARLAS, PREGUNTAS_CHARLA } from './charlas';
import { SITIOS, sitioPorId, type Muestra, type Sitio, type SitioId } from './datos';
import { COMUNES, comunesDe, conComunes, muestraDeVoz, VOCES, vocesDe, type Voz } from './voces';

export type JuegoAcento = 'donde' | 'significa' | 'local' | 'sonido' | 'quien' | 'gramatica' | 'distinto' | 'escribe' | 'charla' | 'oido';
type Azar = () => number;

export const JUEGOS_ACENTO: readonly { id: JuegoAcento; titulo: string; descripcion: string; mezcla: boolean; audio?: boolean }[] = [
  { id: 'distinto', titulo: 'Odd one out', descripcion: 'Three voices, one from a different place', mezcla: false, audio: true },
  { id: 'escribe', titulo: 'Write what you hear', descripcion: 'Listen to a local and write the missing words', mezcla: false, audio: true },
  { id: 'charla', titulo: 'Real talk', descripcion: 'Real people talking and an exam-style question', mezcla: false, audio: true },
  { id: 'sonido', titulo: 'Spot the sound', descripcion: 'How do they say this word there?', mezcla: false },
  { id: 'gramatica', titulo: 'Local grammar', descripcion: 'What does this local sentence really mean?', mezcla: false },
  { id: 'significa', titulo: 'What do they mean?', descripcion: 'A local word in a sentence: pick its meaning', mezcla: false },
  { id: 'local', titulo: 'Say it like a local', descripcion: 'From normal English to the way they say it', mezcla: false },
  { id: 'donde', titulo: 'Where’s this from?', descripcion: 'Listen to a real person and guess the place', mezcla: true, audio: true },
  { id: 'quien', titulo: 'Who said it?', descripcion: 'Read a sentence and guess where it’s from', mezcla: true },
  { id: 'oido', titulo: 'Train your ear', descripcion: 'Start with two places and go up', mezcla: true, audio: true },
];

/** «Real talk» solo existe donde hay grabaciones de gente hablando (no leyendo), y «Odd one out», donde leen las frases comunes. */
export const hayJuego = (juego: JuegoAcento, sitio: SitioId) => (juego === 'charla' ? charlas().some((c) => c.sitio === sitio) : juego !== 'distinto' || conComunes(sitio));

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
  /** «Odd one out»: las tres voces, en el orden A, B, C. */
  voces?: Muestra[];
  /** «Write what you hear»: las palabras que faltan, o la frase entera. */
  escribir?: { huecos: string[]; entera: boolean };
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

/** De oído casi no se distinguen: al escuchar, uno nunca es la trampa del otro. */
const PARECIDOS: Partial<Record<SitioId, SitioId[]>> = { can: ['ny'], ny: ['can'] };
const parecidos = (s: SitioId) => PARECIDOS[s] ?? [];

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
    const falsas = barajar(distintas(s.palabras.map((o) => o.significa)).filter((x) => x !== p.significa), azar).slice(0, 2);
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
  ].filter((a, i, l) => l.findIndex((b) => b.texto === a.texto) === i).map(({ texto, tambien }) => {
    const falsos = otrosSitios(s.id, tambien, azar);
    return {
      enunciado: `“${texto}”`, instruccion: 'Who said it?',
      opciones: [s.nombre, ...falsos.map((o) => o.nombre)], buena: s.nombre, explica: `That’s ${s.acento}.`, sitio: s.id, clave: `quien ${texto}`,
    };
  }));
}

/** Una voz del sitio leyendo una frase al azar (de las comunes o suya). */
function lectura(s: Sitio, azar: Azar, soloComunes = false): Muestra {
  const voz = barajar(vocesDe(s.id), azar)[0];
  const comunes = comunesDe(voz).map((f) => f.n);
  const frases = soloComunes ? comunes : [...comunes, ...voz.propias.map(([n]) => n)];
  return muestraDeVoz(voz, barajar(frases, azar)[0], `Someone from ${s.nombre} reading a sentence`);
}

const explicaMuestra = (m: Muestra) => `${m.quien}. ${m.pista}`.trim();

function preguntasDonde(azar: Azar): Pregunta[] {
  return SITIOS.flatMap((s) => {
    const nueva = lectura(s, azar);
    return [...s.muestras, ...(s.muestras.some((m) => m.id === nueva.id) ? [] : [nueva])].map((m) => ({
      enunciado: 'Listen. Where is this person from?', instruccion: 'Where’s this from?',
      opciones: [s.nombre, ...otrosSitios(s.id, parecidos(s.id), azar).map((o) => o.nombre)], buena: s.nombre,
      explica: explicaMuestra(m), sitio: s.id, muestra: m, clave: `donde ${m.id}`,
    }));
  });
}

const LETRAS = ['Voice A', 'Voice B', 'Voice C'];

/** Tres voces con la misma frase: dos de un sitio y una de otro. Que una sea hombre o mujer nunca da la respuesta. */
function preguntasDistinto(sitio: SitioId | null, azar: Azar): Pregunta[] {
  const parejas = SITIOS.filter((s) => conComunes(s.id)).flatMap((s) => { const v = vocesDe(s.id); return v.flatMap((a, i) => v.slice(i + 1).map((b) => [a, b] as const)); });
  const trios = parejas.flatMap(([a, b]) => VOCES.filter((x) => !x.cv && x.sitio !== a.sitio && !parecidos(a.sitio).includes(x.sitio) && (x.sexo === a.sexo || x.sexo === b.sexo)).map((x) => ({ a, b, x })))
    .filter((t) => !sitio || t.a.sitio === sitio || t.x.sitio === sitio);
  // Repartido por sitios: si no, Dublín (que tiene más voces) saldría casi siempre.
  const vistos = new Set<string>();
  const elegidos = barajar(trios, azar).filter(({ a, x }) => { const c = `${a.sitio}|${x.sitio}`; return !vistos.has(c) && vistos.add(c); });
  const frases = barajar(COMUNES, azar);
  return elegidos.slice(0, POR_PARTIDA).map(({ a, b, x }, i) => {
    const f = [...frases.slice(i % frases.length), ...frases].find((c) => [a, b, x].every((v) => comunesDe(v).includes(c)))!;
    const orden = barajar<Voz>([a, b, x], azar);
    const casa = sitioPorId(a.sitio)!;
    const fuera = sitioPorId(x.sitio)!;
    const buena = LETRAS[orden.indexOf(x)];
    return {
      enunciado: 'Which voice is from a different place?', instruccion: 'All three say the same sentence. Two are from the same place.',
      opciones: LETRAS, buena, explica: `${buena} is from ${fuera.nombre}. The other two are from ${casa.nombre}.`,
      sitio: sitio ?? x.sitio, voces: orden.map((v) => muestraDeVoz(v, f.n, `Someone from ${sitioPorId(v.sitio)!.nombre}`)),
      clave: `distinto ${orden.map((v) => v.id).join(' ')} ${f.n}`,
    };
  });
}

/** Palabras de una frase, sin puntuación y en minúsculas; vale la ortografía americana. */
export function palabrasDe(t: string): string[] {
  return (t.toLowerCase().replace(/[’‘`´]/g, "'").match(/[a-z']+/g) ?? []).map((p) => (p === 'colors' ? 'colours' : p === 'traveling' ? 'travelling' : p));
}

/** Dónde puede ir un hueco: palabras con peso, que no se repitan en la frase ni sean nombres propios (tienen varias grafías). */
function sirvenDeHueco(texto: string): number[] {
  const ps = palabrasDe(texto);
  return texto.split(' ').flatMap((t, i) => { const w = palabrasDe(t)[0] ?? ''; return w.length >= 4 && (i === 0 || !/^[A-Z]/.test(t)) && ps.filter((x) => x === w).length === 1 ? [i] : []; });
}

function preguntasEscribe(sitios: Sitio[], azar: Azar): Pregunta[] {
  const todas = barajar(sitios.flatMap((s) => vocesDe(s.id).flatMap((v) => [...comunesDe(v).map((f) => f.n), ...v.propias.map(([n]) => n)].map((n) => ({ s, m: muestraDeVoz(v, n, `Someone from ${s.nombre}`) })))), azar)
    .filter(({ m }, i, l) => l.findIndex((o) => o.m.texto === m.texto) === i && sirvenDeHueco(m.texto!).length >= 2);
  const montar = ({ s, m }: { s: Sitio; m: Muestra }, entera: boolean): Pregunta => {
    const texto = m.texto!;
    const trozos = texto.split(' ');
    // Dos huecos, en el orden en que salen.
    const huecos = barajar(sirvenDeHueco(texto), azar).slice(0, 2).sort((a, b) => a - b);
    return {
      enunciado: entera ? 'Write the whole sentence.' : trozos.map((t, i) => (huecos.includes(i) ? t.replace(/[A-Za-z’'-]+/, '____') : t)).join(' '),
      instruccion: `${s.nombre}: ${entera ? 'listen and write everything' : 'listen and write the missing words'}`,
      opciones: [], buena: entera ? texto : huecos.map((i) => trozos[i].replace(/[^A-Za-z’'-]/g, '')).join(', '),
      explica: m.pista, sitio: s.id, muestra: m, escribir: { huecos: entera ? [] : huecos.map((i) => trozos[i].replace(/[^A-Za-z’'-]/g, '')), entera },
      clave: `escribe ${m.id}`,
    };
  };
  // Primero con huecos; las dos últimas, cortas y enteras.
  const cortas = todas.filter(({ m }) => palabrasDe(m.texto!).length <= 9).slice(0, 2);
  return [...todas.filter((t) => !cortas.includes(t)).slice(0, POR_PARTIDA - cortas.length).map((t) => montar(t, false)), ...cortas.map((t) => montar(t, true))];
}

/** ¿Está bien lo escrito? Los huecos, exactos; la frase entera admite un fallo pequeño (una palabra de cada siete). */
export function escritoBien(p: Pregunta, valores: string[]): boolean {
  if (!p.escribir) return false;
  if (!p.escribir.entera) return p.escribir.huecos.every((h, i) => palabrasDe(valores[i] ?? '').join(' ') === palabrasDe(h).join(' '));
  const a = palabrasDe(p.buena);
  const b = palabrasDe(valores[0] ?? '');
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  a.forEach((x, i) => {
    const nueva = [i + 1];
    b.forEach((y, j) => { nueva.push(Math.min(nueva[j] + 1, fila[j + 1] + 1, fila[j] + (x === y ? 0 : 1))); });
    fila = nueva;
  });
  return fila[b.length] <= Math.floor(a.length / 7);
}

function charlas(): { sitio: SitioId; muestra: Muestra; p: (typeof PREGUNTAS_CHARLA)[number] }[] {
  return PREGUNTAS_CHARLA.flatMap((p) => {
    const deCharla = CHARLAS.find((m) => m.id === p.muestra);
    if (deCharla) return [{ sitio: 'dub' as const, muestra: deCharla, p }];
    const s = SITIOS.find((x) => x.muestras.some((m) => m.id === p.muestra));
    return s ? [{ sitio: s.id, muestra: s.muestras.find((m) => m.id === p.muestra)!, p }] : [];
  });
}

function preguntasCharla(sitio: SitioId | null): Pregunta[] {
  return charlas().filter((c) => !sitio || c.sitio === sitio).map(({ sitio: s, muestra, p }) => ({
    enunciado: p.pregunta, instruccion: 'Listen and answer. You can listen again.', opciones: [p.buena, ...p.malas], buena: p.buena,
    explica: explicaMuestra(muestra), sitio: s, muestra, clave: `charla ${p.muestra}`,
  }));
}

/** «Train your ear»: por qué nivel va cada alumno y qué sitios confunde. */
export interface Oido { nivel: number; confunde: Record<string, number> }
export const NIVELES_OIDO: readonly SitioId[][] = [
  ['ny', 'edi'],
  ['ny', 'edi', 'aus'],
  ['ny', 'edi', 'aus', 'dub', 'new'],
  ['ny', 'edi', 'aus', 'dub', 'new', 'man', 'bir', 'bel'],
  ['ny', 'edi', 'aus', 'dub', 'new', 'man', 'bir', 'bel', 'car'],
  ['ny', 'edi', 'aus', 'dub', 'new', 'man', 'bir', 'bel', 'car', 'ind', 'zaf'],
  ['ny', 'edi', 'aus', 'dub', 'new', 'man', 'bir', 'bel', 'car', 'ind', 'zaf', 'can', 'nzl'],
  ['ny', 'edi', 'aus', 'dub', 'new', 'man', 'bir', 'bel', 'car', 'ind', 'zaf', 'can', 'nzl', 'sgp', 'phl'],
];
const CLAVE_OIDO = (perfilId: string) => `english-lab.acentos-oido:${perfilId}`;
const pareja = (a: SitioId, b: SitioId) => [a, b].sort().join('|');

export function leerOido(perfilId: string): Oido {
  const limpio: Oido = { nivel: 1, confunde: {} };
  try {
    const v = JSON.parse(localStorage.getItem(CLAVE_OIDO(perfilId)) ?? 'null') as Partial<Oido> | null;
    if (!v || typeof v !== 'object') return limpio;
    if (typeof v.nivel === 'number' && Number.isInteger(v.nivel)) limpio.nivel = Math.min(NIVELES_OIDO.length, Math.max(1, v.nivel));
    for (const [k, n] of Object.entries(v.confunde ?? {})) {
      const [a, b] = k.split('|');
      if (sitioPorId(a) && b && sitioPorId(b) && typeof n === 'number' && n > 0) limpio.confunde[k] = Math.min(n, 9);
    }
    return limpio;
  } catch { return limpio; }
}

function guardarOido(perfilId: string, o: Oido) {
  try { localStorage.setItem(CLAVE_OIDO(perfilId), JSON.stringify(o)); } catch { /* sin espacio: no pasa nada */ }
}

/** Apunta una respuesta de «¿de dónde es?»: fallar suma a esa pareja; acertar baja las que llevan ese sitio. */
export function apuntarOido(perfilId: string, bueno: SitioId, elegido: SitioId): void {
  const o = leerOido(perfilId);
  if (bueno !== elegido) o.confunde[pareja(bueno, elegido)] = Math.min(9, (o.confunde[pareja(bueno, elegido)] ?? 0) + 1);
  else for (const k of Object.keys(o.confunde)) if (k.split('|').includes(bueno)) { o.confunde[k] -= 0.5; if (o.confunde[k] <= 0) delete o.confunde[k]; }
  guardarOido(perfilId, o);
}

/** Sube de nivel con el 80 % en una partida entera. */
export function subirOido(perfilId: string, aciertos: number, total: number): { nivel: number; sube: boolean } {
  const o = leerOido(perfilId);
  const sube = total >= POR_PARTIDA && aciertos / total >= PARA_SELLO && o.nivel < NIVELES_OIDO.length;
  if (sube) { o.nivel += 1; guardarOido(perfilId, o); }
  return { nivel: o.nivel, sube };
}

/** Los dos sitios que más confunde (dos fallos o más). */
export function masConfundidos(o: Oido): [Sitio, Sitio] | null {
  const [k, n] = Object.entries(o.confunde).sort((a, b) => b[1] - a[1])[0] ?? [];
  if (!k || !n || n < 2) return null;
  const [a, b] = k.split('|');
  return [sitioPorId(a)!, sitioPorId(b)!];
}

function preguntasOido(o: Oido, azar: Azar): Pregunta[] {
  const ids = NIVELES_OIDO[o.nivel - 1];
  const duda = masConfundidos(o)?.filter((s) => ids.includes(s.id)) ?? [];
  // Lo que confunde sale el doble; el resto, por turnos.
  const turnos = [...(duda.length === 2 ? [...duda, ...duda] : []).map((s) => s.id), ...Array.from({ length: POR_PARTIDA }, (_, i) => i).flatMap(() => barajar(ids, azar))].slice(0, POR_PARTIDA);
  const usadas = new Set<string>();
  return turnos.map((id) => {
    const s = sitioPorId(id)!;
    let m = lectura(s, azar);
    for (let i = 0; i < 40 && usadas.has(m.id); i++) m = lectura(s, azar);
    usadas.add(m.id);
    const socio = duda.length === 2 && duda.some((d) => d.id === id) ? duda.find((d) => d.id !== id)! : null;
    const otros = barajar(ids.filter((x) => x !== id && x !== socio?.id && ![...parecidos(id), ...(socio ? parecidos(socio.id) : [])].includes(x)), azar).slice(0, socio ? 2 : 3).map((x) => sitioPorId(x)!.nombre);
    return {
      enunciado: 'Listen. Where is this person from?', instruccion: `Ear level ${o.nivel}`,
      opciones: [s.nombre, ...(socio ? [socio.nombre] : []), ...otros], buena: s.nombre, explica: explicaMuestra(m), sitio: s.id, muestra: m, clave: `oido ${m.id}`,
    };
  }).filter((p, i, l) => l.findIndex((q) => q.clave === p.clave) === i);
}

/** Una partida: hasta POR_PARTIDA preguntas, con las opciones barajadas y sin repetir ninguna. */
export function montarPartida(juego: JuegoAcento, sitio: SitioId | null, azar: Azar = Math.random, oido: Oido = { nivel: 1, confunde: {} }): Pregunta[] {
  // Estos dos ya vienen montados: el orden importa (voces A, B y C; primero los huecos y luego la frase entera).
  if (juego === 'distinto') return preguntasDistinto(sitio, azar);
  const sitios = sitiosDe(sitio);
  if (juego === 'escribe') return preguntasEscribe(sitios, azar);
  const todas = juego === 'sonido' ? preguntasSonido(sitios)
    : juego === 'gramatica' ? preguntasGramatica(sitios)
      : juego === 'significa' ? preguntasSignifica(sitios, azar)
        : juego === 'local' ? preguntasLocal(sitios, azar)
          : juego === 'quien' ? preguntasQuien(azar)
            : juego === 'charla' ? preguntasCharla(sitio)
              : juego === 'oido' ? preguntasOido(oido, azar)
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
