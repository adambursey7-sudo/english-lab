import type { Ejercicio, Examen, Item, Respuestas } from '../banco/tipos';
import { TIPOS_EVALUABLES, esCanarias } from '../banco/tipos';
import { mismaRespuesta } from './equivalentes';

/** Deja una respuesta escrita lista para comparar: minúsculas, sin espacios de más, sin puntuación de los extremos, comillas rectas. */
export function normaliza(texto: string): string {
  return texto
    // ´ y ` salen en el teclado español del ordenador al lado del apóstrofo; ʼ, en algunos móviles.
    .replace(/[‘’ʼ´`]/g, "'")
    .replace(/[“”]/g, '"')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["'(]+|["'),.;:!?]+$/g, '')
    .trim();
}

export interface ItemCorregido {
  item: Item;
  /** Lo que escribió el alumno, tal cual (vacío si no contestó). */
  respuesta: string;
  /** La respuesta buena para mostrar (la primera aceptada, o el modelo). */
  solucion: string;
  correcto: boolean;
  /** false en redacción y speaking: no se corrige sola, se manda a Adam. */
  evaluable: boolean;
}

export function solucionDe(item: Item, comunes: string[] = []): string {
  switch (item.tipo) {
    case 'opciones':
      return item.opciones[item.correcta] ?? '';
    case 'emparejar':
      return `${letra(item.correcta)} ${comunes[item.correcta] ?? ''}`.trim();
    case 'palabra':
    case 'transformacion':
      return item.correctas[0] ?? '';
    case 'verdaderoFalso':
      return `${item.correcta ? 'TRUE' : 'FALSE'} — “${item.pruebas[0] ?? ''}”`;
    case 'redaccion':
      return item.modelo;
    case 'hablar':
      return item.modelo ?? '';
  }
}

/** Separa una respuesta de verdadero/falso en las dos partes: la palabra y la prueba copiada. */
const sinComas = (t: string) => t.replace(/,/g, '').replace(/\s+/g, ' ').trim();

/** Las palabras de un trozo de texto, sin comillas ni signos (el punto de «5.8» se queda). */
const palabrasDe = (t: string) => normaliza(t).replace(/["(),;:!?]/g, ' ').replace(/(?<!\d)\.|\.(?!\d)/g, ' ').split(/\s+/).filter(Boolean);

/**
 * PAU 1: la prueba copiada vale si es un trozo de la prueba aceptada (de 6 palabras o más, o de 4 si es al menos la mitad),
 * o si la contiene sin añadir mucho más (como mucho 15 palabras). Así vale «almost closed the station» aunque la
 * prueba guardada sea «the headteacher almost closed the station», como lo corregiría un profesor.
 */
const DECISIVAS = /^(not|no|never|none|nobody|nothing|nowhere|neither|nor|only|without|hardly|barely|rarely|seldom|cannot|\w+n't)$/;

export function pruebaQueVale(copiada: string, aceptada: string): boolean {
  const c = palabrasDe(copiada), a = palabrasDe(aceptada);
  if (!c.length || !a.length) return false;
  const cs = ` ${c.join(' ')} `, as = ` ${a.join(' ')} `;
  // Un trozo que deja fuera la palabra que decide (not, never, only…) no prueba nada: «… are» sin «not available».
  const decide = a.filter((w) => DECISIVAS.test(w));
  if (as.includes(cs) && decide.some((w) => !c.includes(w))) return false;
  if (as.includes(cs)) return c.length >= 6 || (c.length >= 4 && c.length * 2 >= a.length);
  if (cs.includes(as)) return c.length <= a.length + 15;
  return false;
}

export function partesVerdaderoFalso(respuesta: string): { valor: boolean | null; prueba: string } {
  const [primera = '', ...resto] = respuesta.split('\n');
  const palabra = primera.trim().toUpperCase();
  const valor = palabra === 'TRUE' ? true : palabra === 'FALSE' ? false : null;
  return { valor, prueba: resto.join('\n').trim() };
}

export function corrigeItem(item: Item, respuesta: string | undefined, comunes: string[] = []): ItemCorregido {
  const dada = respuesta ?? '';
  const evaluable = TIPOS_EVALUABLES.has(item.tipo);
  let correcto = false;
  switch (item.tipo) {
    case 'opciones':
    case 'emparejar':
      correcto = dada !== '' && Number(dada) === item.correcta;
      break;
    case 'palabra': {
      const limpia = normaliza(dada);
      const cabe = item.maxPalabras === undefined || cuentaPalabras(limpia) <= item.maxPalabras;
      correcto = limpia !== '' && cabe && item.correctas.some((c) => mismaRespuesta(limpia, normaliza(c)) || mismaRespuesta(sinComas(limpia), sinComas(normaliza(c))));
      break;
    }
    case 'transformacion': {
      const limpia = normaliza(dada);
      correcto = limpia !== '' && item.correctas.some((c) => mismaRespuesta(limpia, normaliza(c)));
      break;
    }
    case 'verdaderoFalso': {
      const { valor, prueba } = partesVerdaderoFalso(dada);
      const limpia = normaliza(prueba);
      correcto = valor === item.correcta && limpia !== '' && item.pruebas.some((p) => normaliza(p) === limpia || pruebaQueVale(prueba, p));
      break;
    }
    case 'redaccion':
    case 'hablar':
      correcto = false;
  }
  return { item, respuesta: dada, solucion: solucionDe(item, comunes), correcto, evaluable };
}

export interface EjercicioCorregido {
  ejercicio: Ejercicio;
  items: ItemCorregido[];
  aciertos: number;
  /** Items que se corrigen solos. */
  total: number;
  /** Items de texto libre contestados, pendientes de que los corrija Adam. */
  pendientes: number;
}

/** La lista de la que elige un item `emparejar`: la suya (`listas[lista]`) o la común del ejercicio. */
export function comunesDe(ejercicio: Pick<Ejercicio, 'opcionesComunes' | 'listas'>, item: Item): string[] {
  if (item.tipo === 'emparejar' && item.lista !== undefined) return ejercicio.listas?.[item.lista]?.opciones ?? [];
  return ejercicio.opcionesComunes ?? [];
}

export function corrigeEjercicio(ejercicio: Ejercicio, respuestas: Respuestas): EjercicioCorregido {
  const items = ejercicio.items.map((item) => corrigeItem(item, respuestas[item.n], comunesDe(ejercicio, item)));
  const evaluables = items.filter((i) => i.evaluable);
  return {
    ejercicio,
    items,
    aciertos: evaluables.filter((i) => i.correcto).length,
    total: evaluables.length,
    pendientes: items.filter((i) => !i.evaluable && i.respuesta.trim() !== '').length,
  };
}

/** Lo que el alumno ve en la opción elegida (letra y texto), o vacío si no eligió. */
export function textoRespuesta(c: ItemCorregido, comunes: string[] = []): string {
  if (c.item.tipo === 'opciones' || c.item.tipo === 'emparejar') {
    const i = Number(c.respuesta);
    if (c.respuesta === '' || Number.isNaN(i)) return '';
    const lista = c.item.tipo === 'opciones' ? c.item.opciones : comunes;
    return `${letra(i)} ${lista[i] ?? ''}`.trim();
  }
  if (c.item.tipo === 'verdaderoFalso') {
    const { valor, prueba } = partesVerdaderoFalso(c.respuesta);
    return valor === null ? '' : `${valor ? 'TRUE' : 'FALSE'}${prueba ? ` — “${prueba}”` : ''}`;
  }
  return c.respuesta;
}

/** Otras respuestas aceptadas además de la primera (para enseñar «también: …»). */
export function alternativasDe(item: Item): string[] {
  if (item.tipo === 'palabra' || item.tipo === 'transformacion') return item.correctas.slice(1);
  if (item.tipo === 'verdaderoFalso') return item.pruebas.slice(1);
  return [];
}

export function letra(indice: number): string {
  return String.fromCharCode(65 + indice);
}

/** Cuenta palabras de una transformación (las contracciones cuentan como dos, como en Cambridge). */
export function cuentaPalabras(texto: string): number {
  const limpia = normaliza(texto);
  if (!limpia) return 0;
  return limpia.split(' ').reduce((n, p) => n + (/\w'\w/.test(p) ? 2 : 1), 0);
}

/** Palabras de una redacción (como las cuenta un corrector: trozos separados por espacios). */
export function palabrasRedaccion(texto: string): number {
  const limpia = texto.trim();
  return limpia === '' ? 0 : limpia.split(/\s+/).length;
}

/** Viñeta de Kate según la nota sobre 10 (los dibujos de Adam): 1 «WTF are you doing?» (hasta 3), 2 «You must be joking» (3–4), 3 «You can do better» (5–6), 4 «Not bad, but not very good» (7–8), 5 «At least you listen to me!» (9–10). */
export type Vineta = 1 | 2 | 3 | 4 | 5;

export const FRASES_VINETA: Record<Vineta, string> = {
  1: 'WTF are you doing?',
  2: 'You must be joking',
  3: 'You can do better',
  4: 'Not bad, but not very good',
  5: 'At least you listen to me!',
};

export function vinetaDe(porcentaje: number): Vineta {
  const nota = porcentaje / 10;
  if (nota >= 9) return 5;
  if (nota >= 7) return 4;
  if (nota >= 5) return 3;
  if (nota > 3) return 2;
  return 1;
}

/** Nota «como en el examen» a partir del porcentaje de lo que se corrige solo: banda estimada de Cambridge (B1, B2, C1) o nota sobre 10 en la PAU. */
export function bandaDe(examen: Examen, porcentaje: number): { etiqueta: string; detalle: string } {
  if (examen === 'pau') {
    const nota = Math.round(porcentaje / 10 * 10) / 10;
    const texto = nota.toFixed(1).replace('.', ',');
    return { etiqueta: `${texto} sobre 10`, detalle: nota >= 5 ? 'Aprobado en lo que se corrige solo; el diálogo, las situaciones y la redacción los puntúa Adam.' : 'Por debajo del 5 en lo que se corrige solo; repasa las explicaciones.' };
  }
  if (esCanarias(examen)) {
    const nota = Math.round(porcentaje / 10 * 10) / 10;
    const texto = nota.toFixed(1).replace('.', ',');
    return { etiqueta: `${texto} sobre 10`, detalle: nota >= 5 ? 'Aprobada esta actividad (cada una debe sacar 5 o más y la media, 6,5). La escritura y la mediación las puntúa Adam.' : 'Por debajo del 5: en el examen real cada actividad debe llegar a 5. Repasa las explicaciones.' };
  }
  if (examen === 'b1') {
    if (porcentaje >= 80) return { etiqueta: 'Pass with Distinction', detalle: 'Estimación: con esto en el examen de verdad estarías ya en nivel B2.' };
    if (porcentaje >= 70) return { etiqueta: 'Pass with Merit', detalle: 'Estimación: aprobado holgado del B1.' };
    if (porcentaje >= 60) return { etiqueta: 'Pass', detalle: 'Estimación: justo el aprobado del B1.' };
    if (porcentaje >= 45) return { etiqueta: 'Nivel A2', detalle: 'Estimación: no llega al B1, pero certificaría A2.' };
    return { etiqueta: 'Por debajo de A2', detalle: 'Estimación: todavía lejos del aprobado; repasa cada explicación.' };
  }
  if (examen === 'b2') {
    if (porcentaje >= 80) return { etiqueta: 'Grade A', detalle: 'Estimación: con esto en el examen de verdad estarías ya en nivel C1.' };
    if (porcentaje >= 70) return { etiqueta: 'Grade B', detalle: 'Estimación: aprobado holgado del B2.' };
    if (porcentaje >= 60) return { etiqueta: 'Grade C', detalle: 'Estimación: justo el aprobado del B2.' };
    if (porcentaje >= 45) return { etiqueta: 'Nivel B1', detalle: 'Estimación: no llega al B2, pero certificaría B1.' };
    return { etiqueta: 'Por debajo de B1', detalle: 'Estimación: todavía lejos del aprobado; repasa cada explicación.' };
  }
  if (porcentaje >= 80) return { etiqueta: 'Grade A', detalle: 'Estimación: con esto en el examen de verdad serías nivel C2.' };
  if (porcentaje >= 70) return { etiqueta: 'Grade B', detalle: 'Estimación: aprobado holgado del C1.' };
  if (porcentaje >= 60) return { etiqueta: 'Grade C', detalle: 'Estimación: justo el aprobado del C1.' };
  if (porcentaje >= 45) return { etiqueta: 'Nivel B2', detalle: 'Estimación: no llega al C1, pero certificaría B2.' };
  return { etiqueta: 'Por debajo de B2', detalle: 'Estimación: todavía lejos del aprobado; repasa cada explicación.' };
}
