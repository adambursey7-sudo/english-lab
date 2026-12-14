import { consejosDe, type ConsejoParte } from '../banco/consejos';
import type { Ejercicio, Item, Respuestas } from '../banco/tipos';
import { PROFE } from '../marca';
import { comunesDe, corrigeEjercicio, letra, textoRespuesta } from './corregir';

/**
 * El ayudante flotante (Kate y Luke): contesta con lo que la app ya trae guardado, sin servidor. Antes de corregir da
 * pistas que no dicen la respuesta; después explica cada fallo entero. Decisiones de Adam (14/12/2026): pistas solo
 * al practicar una parte suelta, no en un examen completo; las dudas libres (con Claude) quedan para más adelante.
 */

/** ¿Se dan pistas? Solo cuando se practica una parte suelta: en un examen de varias partes el simulacro va en serio. */
export function daPistas(totalPartes: number): boolean {
  return totalPartes === 1;
}

/** Qué pide cada tipo de pregunta, dicho en español y sin palabras de examen. */
function tareaDe(item: Item, ejercicio: Ejercicio): string {
  switch (item.tipo) {
    case 'opciones':
      return ejercicio.texto?.includes(`{{${item.n}}}`)
        ? 'Cada hueco del texto tiene varias opciones: toca el hueco y elige la que encaja. Solo una vale.'
        : 'En cada pregunta elige una opción. Solo una es correcta.';
    case 'emparejar':
      return 'Cada pregunta se contesta con una letra de la lista (A, B, C…): busca quién o qué párrafo encaja.';
    case 'palabra':
      if (item.raiz) return 'En cada hueco escribe una palabra formada con la que va en mayúsculas al lado (un nombre, un adjetivo, un adverbio…).';
      if (item.maxPalabras) return `Copia del texto las palabras exactas que responden, sin pasar de ${item.maxPalabras}.`;
      if (item.frase) return 'Completa cada frase con una palabra o una frase corta, tal como se oye.';
      if (item.pregunta) return 'Lee cada pregunta y contesta con una sola palabra.';
      return 'Escribe una sola palabra en cada hueco.';
    case 'transformacion':
      return 'Completa la segunda frase para que diga lo mismo que la primera. Usa la palabra clave sin cambiarla y escribe de 3 a 6 palabras.';
    case 'verdaderoFalso':
      return 'Di si cada afirmación es TRUE o FALSE y copia del texto las palabras que lo prueban.';
    case 'redaccion':
      return `Escribe el texto que se pide, de ${item.minPalabras} a ${item.maxPalabras} palabras. No se corrige solo: se lo envías a ${PROFE}.`;
    case 'hablar':
      return `Habla en voz alta siguiendo el reloj. Puedes grabarte y enviárselo a ${PROFE}.`;
  }
}

/** «¿Qué hay que hacer aquí?»: una línea por cada tipo de pregunta del ejercicio, más el audio y el tiempo. */
export function queHayQueHacer(ejercicio: Ejercicio): string[] {
  const lineas = [...new Set(ejercicio.items.map((i) => tareaDe(i, ejercicio)))];
  if (ejercicio.elegir !== undefined && ejercicio.elegir < ejercicio.items.length) lineas.push(`No hay que hacerlas todas: elige ${ejercicio.elegir} de ${ejercicio.items.length}.`);
  if (ejercicio.audio) lineas.push(ejercicio.audio.veces > 1 ? `El audio se oye ${ejercicio.audio.veces} veces: lee las preguntas antes de darle a reproducir.` : 'Lee las preguntas antes de darle a reproducir el audio.');
  if (ejercicio.minutos > 0) lineas.push(`Tiempo orientativo: ${ejercicio.minutos} ${ejercicio.minutos === 1 ? 'minuto' : 'minutos'}.`);
  return lineas;
}

/** Una pista general para cuando la pregunta no trae una propia (o la suya diría la respuesta). */
function pistaGeneral(item: Item, ejercicio: Ejercicio): string {
  switch (item.tipo) {
    case 'opciones':
      return ejercicio.texto?.includes(`{{${item.n}}}`)
        ? 'Lee la frase entera, antes y después del hueco. Fíjate en qué palabra suele ir con las de al lado (una preposición, una expresión hecha) y descarta las que no encajan.'
        : `Busca ${ejercicio.audio ? 'en el audio' : 'en el texto'} el trozo que habla de esto. La buena dice lo mismo con otras palabras; desconfía de la que repite palabras tal cual.`;
    case 'emparejar':
      return 'Quédate con la idea clave de la pregunta y busca dónde se dice eso mismo con otras palabras. Empieza por las que tengas seguras y ve descartando letras.';
    case 'palabra':
      if (item.raiz) return 'Decide primero qué clase de palabra falta (nombre, adjetivo, adverbio o verbo). Después mira si tiene que ir en negativo o en plural.';
      if (item.maxPalabras) return 'La respuesta está copiada del texto, palabra por palabra. Busca la frase que habla de esto y copia solo lo necesario.';
      if (item.frase) return 'Lee la frase antes de escuchar y piensa qué tipo de palabra falta (un lugar, un número, un nombre…). Se escribe tal como se oye.';
      if (item.pregunta) return 'Busca en el texto una palabra que signifique lo mismo que dice la pregunta y que sea de la misma clase (nombre, verbo, adjetivo…).';
      return 'Casi siempre es una palabra pequeña: preposición, artículo, auxiliar, relativo o conector. Mira qué piden la palabra de antes y la de después.';
    case 'transformacion':
      return 'Piensa qué estructura pide la palabra clave (pasiva, condicional, comparación, una expresión hecha…) y mantén el mismo tiempo verbal que la primera frase.';
    case 'verdaderoFalso':
      return 'Busca en el texto la frase que habla de esto y compárala despacio con la afirmación: un solo detalle distinto la hace falsa.';
    case 'redaccion':
      return 'Antes de escribir, apunta tres o cuatro ideas y decide si el tono es formal o informal. Contesta a todo lo que pide el enunciado.';
    case 'hablar':
      return 'No busques la frase perfecta: habla sin pararte, da tu opinión con una razón y enlaza las ideas (because, however, on the other hand…).';
  }
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const escapar = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** ¿Aparece `parte` en `texto` como palabra o expresión entera? (las dos ya en minúsculas y sin tildes). */
const contiene = (texto: string, parte: string) => parte.length >= 2 && new RegExp(`(^|[^a-z0-9])${escapar(parte)}([^a-z0-9]|$)`).test(texto);

/** ¿La pista diría la respuesta? Si nombra la palabra buena, la letra buena o «verdadero/falso», no se enseña. */
export function delataRespuesta(pista: string, item: Item, comunes: string[] = []): boolean {
  const texto = sinTildes(pista);
  switch (item.tipo) {
    case 'opciones':
      return contiene(texto, sinTildes(item.opciones[item.correcta] ?? ''));
    case 'palabra':
    case 'transformacion':
      return item.correctas.some((c) => contiene(texto, sinTildes(c)));
    case 'emparejar': {
      const buena = comunes[item.correcta] ?? '';
      // La letra buena suelta y en mayúscula («el párrafo C») o el texto de la opción buena.
      return new RegExp(`(^|[^A-Za-zÀ-ÿ])${letra(item.correcta)}([^A-Za-zÀ-ÿ]|$)`).test(pista) || contiene(texto, sinTildes(buena));
    }
    case 'verdaderoFalso':
      return /\b(true|false|verdader[oa]s?|fals[oa]s?)\b/.test(texto) || item.pruebas.some((p) => contiene(texto, sinTildes(p)));
    default:
      return false;
  }
}

export interface Pista {
  texto: string;
  /** true = es la pista de esta pregunta en concreto; false = un consejo general para este tipo de pregunta. */
  propia: boolean;
}

/** La pista de una pregunta antes de corregir: la suya si la trae y no dice la respuesta; si no, una general. */
export function pistaDe(ejercicio: Ejercicio, item: Item): Pista {
  const propia = item.explica?.regla.es.trim() ?? '';
  if (propia && !delataRespuesta(propia, item, comunesDe(ejercicio, item))) return { texto: propia, propia: true };
  return { texto: pistaGeneral(item, ejercicio), propia: false };
}

/** Consejos de la parte (de momento solo los hay del C1), sin los generales de la destreza. */
export function consejosAyudante(ejercicio: Ejercicio): ConsejoParte[] {
  return ejercicio.examen === 'c1' ? consejosDe(ejercicio.destreza, ejercicio.parte).filter((c) => c.parte !== 0) : [];
}

export interface FalloExplicado {
  ejercicio: Ejercicio;
  n: number;
  /** Lo que puso el alumno, como se ve en pantalla (vacío = sin contestar). */
  tuya: string;
  buena: string;
  /** Por qué falla justo lo que puso (o el fallo típico de la pregunta). */
  porQue: string;
  /** La regla para la próxima vez. */
  regla: string;
  /** Por qué la buena es la buena (o, en los ejercicios antiguos, la explicación entera). */
  correcto: string;
}

/** Después de corregir: cada pregunta fallada o sin contestar, con su explicación en partes. */
export function fallosExplicados(lista: Ejercicio[], respuestas: Record<string, Respuestas>): FalloExplicado[] {
  const fallos: FalloExplicado[] = [];
  for (const ejercicio of lista) {
    for (const c of corrigeEjercicio(ejercicio, respuestas[ejercicio.id] ?? {}).items) {
      if (!c.evaluable || c.correcto) continue;
      const item = c.item;
      const ex = item.explica;
      const elegida = item.tipo === 'opciones' && c.respuesta !== '' ? ex?.porOpcion?.[Number(c.respuesta)] : undefined;
      fallos.push({
        ejercicio,
        n: item.n,
        tuya: textoRespuesta(c, comunesDe(ejercicio, item)),
        buena: c.solucion,
        porQue: elegida?.es ?? ex?.error?.es ?? '',
        regla: ex?.regla.es ?? '',
        correcto: ex?.correcto.es ?? ('explicacion' in item ? item.explicacion ?? '' : ''),
      });
    }
  }
  return fallos;
}
