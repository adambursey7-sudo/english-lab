// Modelo del banco de ejercicios. Los textos de los ejercicios van en inglés; los nombres y la interfaz, en español.
// Formatos oficiales en docs/formatos.md.

import { ES_PRODUCTO } from '../marca';

/**
 * `b1`/`b2`: Cambridge B1 Preliminary y B2 First. `b1can`/`b2can`: pruebas de certificación B1 y B2 de Canarias
 * (comprensión escrita, producción escrita y mediación; formato en docs/formatos.md).
 */
export type Examen = 'b1' | 'b2' | 'b1can' | 'b2can' | 'c1' | 'pau';
/** Todos los exámenes, en el orden en que se ofrecen. */
export const EXAMENES: readonly Examen[] = ['b1', 'b2', 'b1can', 'b2can', 'c1', 'pau'];
/** Exámenes de Canarias (B1/B2): nota sobre 10 por actividad y destrezas propias. */
export function esCanarias(examen: Examen): boolean {
  return examen === 'b1can' || examen === 'b2can';
}
export function esExamen(x: unknown): x is Examen {
  return EXAMENES.includes(x as Examen);
}
/** Papel del examen. En la PAU solo hay uno (`prueba`, 6 preguntas sobre un texto). */
/** `comprension-escrita` y `mediacion` son de B1/B2 de Canarias (`b1can`, `b2can`); `writing` y `listening` valen para todos los exámenes. */
export type Destreza = 'reading-use' | 'comprension-escrita' | 'writing' | 'listening' | 'speaking' | 'mediacion' | 'prueba';

/** Un texto en inglés (lo que el alumno ve primero) y en español (lo que enseña el botón «Traducir»). */
export interface Bilingue {
  en: string;
  es: string;
}

/**
 * Explicación de una pregunta en tres partes (decisión de Adam, 30/11/2026): cuál es el error, qué hay que saber
 * para no equivocarse y cómo es lo correcto. En las de elegir opción, `porOpcion` dice por qué falla CADA opción mala
 * (una entrada por opción, en el mismo orden; `null` en la buena), para explicarle al alumno su respuesta y no una
 * cualquiera. Los ejercicios antiguos solo tienen `explicacion` (un texto); los nuevos traen las dos cosas.
 */
export interface Explica {
  /** El fallo típico en esta pregunta y por qué está mal. Falta en las de elegir opción (va `porOpcion`). */
  error?: Bilingue;
  /** La regla o la pista del texto, dicha de forma que sirva para la próxima vez. */
  regla: Bilingue;
  /** La respuesta buena y por qué, con la frase completa o las palabras del texto que lo prueban. */
  correcto: Bilingue;
  porOpcion?: (Bilingue | null)[];
}

interface ItemBase {
  n: number;
  /** Enunciado del item cuando no basta con el hueco del texto (pregunta de Reading Part 5, definición de la PAU…). */
  pregunta?: string;
  /** Explicación en tres partes y dos lenguas (solo en las preguntas que se corrigen solas). */
  explica?: Explica;
}

/** Elegir una opción entre varias, propias del item (Part 1, Reading Part 5, Listening 1 y 3). `correcta` es el índice en `opciones`. */
export interface ItemOpciones extends ItemBase {
  tipo: 'opciones';
  opciones: string[];
  correcta: number;
  explicacion: string;
}

/** Elegir de la lista común del ejercicio (`opcionesComunes`): escritores A–D, párrafos A–G, secciones, lista A–H del Listening 4. */
export interface ItemEmparejar extends ItemBase {
  tipo: 'emparejar';
  correcta: number;
  /** Si el ejercicio tiene varias listas (`listas`), de cuál elige este item; si falta, de `opcionesComunes`. */
  lista?: number;
  explicacion: string;
}

/**
 * Escribir una palabra o un trozo de texto que se compara con las correctas: open cloze, word formation (`raiz`),
 * completar frases del Listening 2 (`frase` con {{n}}), buscar la palabra del texto (PAU 3) y copiar el fragmento que
 * responde (PAU 2, `maxPalabras`).
 */
export interface ItemPalabra extends ItemBase {
  tipo: 'palabra';
  correctas: string[];
  raiz?: string;
  frase?: string;
  maxPalabras?: number;
  explicacion: string;
}

/** Key word transformation: completar la segunda frase con 3–6 palabras usando la clave. */
export interface ItemTransformacion extends ItemBase {
  tipo: 'transformacion';
  frase: string;
  clave: string;
  inicio: string;
  fin: string;
  correctas: string[];
  explicacion: string;
}

/** PAU 1: TRUE/FALSE con la prueba copiada del texto. La respuesta del alumno es «TRUE» o «FALSE», salto de línea y la prueba. */
export interface ItemVerdaderoFalso extends ItemBase {
  tipo: 'verdaderoFalso';
  afirmacion: string;
  correcta: boolean;
  /** Fragmentos del texto que valen como prueba (se compara normalizado; cualquiera de ellos). */
  pruebas: string[];
  explicacion: string;
}

export type TipoTexto = 'essay' | 'email' | 'letter' | 'proposal' | 'report' | 'review' | 'composition' | 'situation' | 'dialogue' | 'story' | 'article' | 'blog' | 'note' | 'mediation';

/** Texto libre que corrige Adam: Writing del C1, redacción y situaciones de la PAU, réplicas del diálogo. Se enseña un modelo. */
export interface ItemRedaccion extends ItemBase {
  tipo: 'redaccion';
  tipoTexto: TipoTexto;
  enunciado: string;
  minPalabras: number;
  maxPalabras: number;
  /** Respuesta modelo que se enseña al terminar. */
  modelo: string;
  /** Lista de comprobación para autoevaluarse (de las escalas oficiales). */
  criterios: string[];
  explicacion?: string;
}

/** Speaking: una parte o fase con reloj, preguntas del interlocutor y, si toca, imágenes descritas o ideas de la hoja. */
export interface ItemHablar extends ItemBase {
  tipo: 'hablar';
  /** Lo que dice el examinador (en inglés). */
  interlocutor: string;
  preguntas: string[];
  /** Part 2: las tres fotos, descritas en texto (sin fotos con derechos). */
  imagenes?: string[];
  /** Part 3: pregunta del centro de la hoja e ideas alrededor. */
  preguntaCentral?: string;
  ideas?: string[];
  segundos: number;
  segundosLectura?: number;
  /** Ejemplo de respuesta o puntos que conviene tocar. */
  modelo?: string;
}

export type Item = ItemOpciones | ItemEmparejar | ItemPalabra | ItemTransformacion | ItemVerdaderoFalso | ItemRedaccion | ItemHablar;

/** Tipos que la app corrige sola; el resto se guarda y se manda a Adam. */
export const TIPOS_EVALUABLES: ReadonlySet<Item['tipo']> = new Set<Item['tipo']>(['opciones', 'emparejar', 'palabra', 'transformacion', 'verdaderoFalso']);

export interface Hablante {
  id: string;
  /** Quién es (en inglés, para la transcripción): «Josh, a botany student». */
  descripcion: string;
  /** Voz de edge-tts: en-GB-RyanNeural, en-GB-SoniaNeural, en-GB-MaisieNeural (niña), en-IE-ConnorNeural, en-AU-NatashaNeural… */
  voz: string;
}

export type LineaGuion = { quien: string; texto: string } | { pausa: number };

export interface Audio {
  /** Ruta del mp3 dentro de public/ (p. ej. `audio/c1-lis-1-1.mp3`). Si no existe, la app lee el guion con la voz del móvil. */
  archivo: string;
  hablantes: Hablante[];
  /** Guion completo, con el supervisor incluido. `pausa` en milisegundos. */
  guion: LineaGuion[];
  /** Veces que se oye en el examen real (2 en Cambridge). */
  veces: number;
}

export interface Seccion {
  letra: string;
  titulo?: string;
  texto: string;
}

export interface Ejercicio {
  id: string;
  examen: Examen;
  destreza: Destreza;
  /** Número de la parte dentro del examen (Part 1, Part 2…; en la PAU, la pregunta 1–6). */
  parte: number;
  nombreParte: string;
  /** Número del examen completo al que pertenece (examen 1, 2…), para montarlo entero en PDF. */
  examenNumero?: number;
  titulo?: string;
  instrucciones: string;
  minutos: number;
  /** Texto con los huecos marcados como {{n}}. Las partes sin texto (Part 4) no lo llevan. */
  texto?: string;
  /** Varios textos o secciones con letra (Reading 6 y 8). */
  secciones?: Seccion[];
  /** Lista común de la que eligen los items `emparejar` (A, B, C… por orden). */
  opcionesComunes?: string[];
  /** Varias listas con título (Listening Part 4: Task One y Task Two); cada item `emparejar` dice con `lista` cuál usa. */
  listas?: { titulo: string; opciones: string[] }[];
  /** El alumno solo responde a N de los items (Writing Part 2: 1 de 3; PAU 5: 3 de 5). */
  elegir?: number;
  audio?: Audio;
  items: Item[];
}

/** Respuestas del alumno a un ejercicio: número del item → lo que escribió (en opciones y emparejar, el índice como texto). */
export type Respuestas = Record<number, string>;

export const NOMBRES_EXAMEN: Record<Examen, string> = {
  b1: ES_PRODUCTO ? 'B1 Preliminary' : 'Cambridge B1 Preliminary',
  b2: ES_PRODUCTO ? 'B2 First' : 'Cambridge B2 First',
  c1: ES_PRODUCTO ? 'C1 Advanced' : 'Cambridge C1 Advanced',
  pau: 'PAU · Inglés',
  b1can: 'Inglés B1 · Canarias',
  b2can: 'Inglés B2 · Canarias',
};

/** Texto de los botones para elegir examen en las pantallas del profe. */
export const FICHA_EXAMEN: Record<Examen, string> = { b1: 'B1 Preliminary', b2: 'B2 First', b1can: 'B1 Canarias', b2can: 'B2 Canarias', c1: 'C1 Advanced', pau: 'PAU Canarias' };

/** Nombre corto para etiquetas y listas: «B1», «C1», «PAU». */
export const ETIQUETA_EXAMEN: Record<Examen, string> = { b1: 'B1', b2: 'B2', b1can: 'B1 Can.', b2can: 'B2 Can.', c1: 'C1', pau: 'PAU' };

/** Papeles que se ofrecen por examen (la PAU solo tiene la prueba escrita). */
export const DESTREZAS_DE: Record<Examen, Destreza[]> = {
  b1: ['reading-use', 'writing', 'listening', 'speaking'],
  b2: ['reading-use', 'writing', 'listening', 'speaking'],
  b1can: ['comprension-escrita', 'listening', 'writing', 'mediacion'],
  b2can: ['comprension-escrita', 'listening', 'writing', 'mediacion'],
  c1: ['reading-use', 'writing', 'listening', 'speaking'],
  pau: ['prueba'],
};

/** El B1 Preliminary tiene un papel «Reading» a secas; el B2 y el C1, «Reading & Use of English». */
export function nombreDestreza(examen: Examen, destreza: Destreza): string {
  return examen === 'b1' && destreza === 'reading-use' ? 'Reading' : NOMBRES_DESTREZA[destreza];
}

export const NOMBRES_DESTREZA: Record<Destreza, string> = {
  'reading-use': 'Reading & Use of English',
  'comprension-escrita': 'Comprensión escrita',
  writing: 'Writing',
  listening: 'Listening',
  speaking: 'Speaking',
  mediacion: 'Mediación escrita',
  prueba: 'Prueba escrita',
};

export const ORDEN_DESTREZAS: Destreza[] = ['reading-use', 'comprension-escrita', 'writing', 'listening', 'speaking', 'mediacion', 'prueba'];

/** Cómo se llama una parte en pantalla: «Part 3» en Cambridge, «Pregunta 4» (o «Preguntas 1–3») en la PAU. */
export function etiquetaParte(examen: Examen, parte: number): string {
  if (examen === 'pau') return parte === 1 ? 'Preguntas 1–3' : `Pregunta ${parte}`;
  return `Part ${parte}`;
}
