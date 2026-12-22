// Para USAR los conectores: qué hace cada uno, su nivel aproximado, si es formal y qué lleva detrás (una frase, un nombre
// o -ing, una coma…). Las fichas (traducción, definición, frase) están en listas/conectores.txt; aquí, lo que allí no cabe.

export const FUNCIONES = {
  add: 'Add an idea', contrast: 'Contrast', cause: 'Give a reason', result: 'Give a result', purpose: 'Say what it is for', condition: 'Set a condition',
  example: 'Give an example', order: 'Put ideas in order', time: 'Say when', clarify: 'Explain or give your opinion', sum: 'Sum up',
} as const;
export type Funcion = keyof typeof FUNCIONES;

/** Qué va detrás. */
export const DETRAS = {
  frase: '+ subject + verb',
  nombre: '+ noun or -ing',
  coma: 'starts a new sentence, with a comma after it',
  verbo: '+ verb',
  dentro: 'goes inside or at the end of the sentence',
  dos: '+ subject + verb, a noun or -ing',
} as const;
export type Detras = keyof typeof DETRAS;

export interface Conector { id: string; hace: Funcion; nivel: 'A2' | 'B1' | 'B2' | 'C1'; formal: boolean; detras: Detras }

// «*» = formal. Orden: id | nivel | qué va detrás.
const TABLA: Record<Funcion, string> = {
  add: 'also|A2|dentro; as well|A2|dentro; besides|B1|coma; moreover*|B2|coma; furthermore*|B2|coma; in addition*|B1|coma; what\'s more|B2|coma; on top of that|B2|coma; apart from|B1|nombre; in addition to*|B2|nombre; as well as|B1|nombre; not only|B2|dentro; along with|B2|nombre; similarly*|B2|coma; likewise*|C1|coma',
  contrast: 'but|A2|frase; however|B1|coma; although|B1|frase; though|B1|frase; even though|B1|frase; despite|B1|nombre; in spite of|B1|nombre; whereas*|B2|frase; while|B1|frase; nevertheless*|B2|coma; nonetheless*|C1|coma; even so|B2|coma; on the one hand|B1|coma; on the other hand|B1|coma; in contrast*|B2|coma; on the contrary|B2|coma; unlike|B2|nombre; instead of|B1|nombre; rather than|B2|verbo; instead|B1|dentro',
  cause: 'because|A2|frase; because of|B1|nombre; since|B2|frase; due to*|B2|nombre; owing to*|C1|nombre; thanks to|B1|nombre; on account of*|C1|nombre',
  result: 'so|A2|frase; therefore*|B1|coma; as a result|B1|coma; as a consequence*|B2|coma; consequently*|B2|coma; thus*|C1|coma; hence*|C1|nombre; for this reason|B1|coma; that\'s why|B1|frase',
  purpose: 'so that|B1|frase; in order to|B1|verbo; so as to*|B2|verbo; in order that*|C1|frase; in case|B1|frase',
  condition: 'if|A2|frase; unless|B1|frase; as long as|B1|frase; provided that*|B2|frase; providing|B2|frase; on condition that*|C1|frase; even if|B1|frase; whether|B1|frase; otherwise|B1|coma',
  example: 'for example|A2|coma; for instance|B1|coma; such as|B1|nombre; in particular|B1|dentro; especially|B1|dentro; namely*|C1|nombre',
  order: 'first of all|A2|coma; firstly|B1|coma; secondly|B1|coma; thirdly|B1|coma; to begin with|B1|coma; lastly|B1|coma; finally|A2|coma; above all|B2|coma',
  time: 'when|A2|frase; before|A2|dos; after|A2|dos; after that|A2|coma; then|A2|dentro; as soon as|B1|frase; until|A2|dos; by the time|B1|frase; meanwhile|B1|coma; in the meantime|B2|coma; afterwards|B1|dentro; eventually|B1|coma; in the end|B1|coma; at first|B1|coma; at last|B1|dentro',
  clarify: 'in other words|B2|coma; that is to say*|B2|coma; in fact|B1|coma; as a matter of fact|B2|coma; actually|B1|coma; indeed*|B2|coma; in my opinion|A2|coma; in my view|B1|coma; from my point of view|B1|coma; as far as I\'m concerned|B2|coma; personally|B1|coma; according to|B1|nombre; as for|B2|nombre; regarding*|B2|nombre; with regard to*|B2|nombre; unfortunately|B1|coma; fortunately|B1|coma',
  sum: 'to sum up|B1|coma; in conclusion*|B1|coma; in short|B2|coma; all in all|B2|coma; on the whole|B2|coma; overall|B2|coma; in general|A2|coma; generally speaking|B2|coma',
};

export const CONECTORES: readonly Conector[] = import.meta.env.MODE === 'producto' ? [] : (Object.keys(TABLA) as Funcion[]).flatMap((hace) => TABLA[hace].split('; ').map((t) => {
  const [id, nivel, detras] = t.split('|');
  return { id: id.replace('*', ''), hace, nivel: nivel as Conector['nivel'], formal: id.endsWith('*'), detras: detras as Detras };
}));

const porId = new Map(CONECTORES.map((c) => [c.id, c]));
export const conector = (id: string) => porId.get(id);

/** «although: contrast · + subject + verb», para la respuesta de los juegos. */
export function usoConector(id: string): string | undefined {
  const c = porId.get(id);
  return c && `${FUNCIONES[c.hace]}${c.formal ? ' (formal)' : ''}: ${c.id} ${DETRAS[c.detras]}`;
}

// ---- «Use it in your writing»: tres conectores para el próximo writing ----

const clave = (perfilId: string) => `english-lab.conectores:${perfilId}`;
const ORDEN_NIVEL = ['A2', 'B1', 'B2', 'C1'];

/** Fáciles de usar mal en una redacción: se juegan, pero no se proponen. */
const NO_PROPONER = new Set(['on the contrary', 'on the one hand', 'namely', 'whether', 'hence']);

/** Tres de funciones distintas (contraste, causa o resultado, y añadir o resumir); ninguno de A2, que ya se usan solos. */
export function tresParaEscribir(nivelMaximo: Conector['nivel'], azar: () => number = Math.random): Conector[] {
  const tope = ORDEN_NIVEL.indexOf(nivelMaximo);
  const grupos: Funcion[][] = [['contrast'], ['result', 'cause', 'purpose'], ['add', 'example', 'sum']];
  return grupos.map((g) => {
    const hay = CONECTORES.filter((c) => g.includes(c.hace) && c.nivel !== 'A2' && !NO_PROPONER.has(c.id) && ORDEN_NIVEL.indexOf(c.nivel) <= tope);
    return hay[Math.floor(azar() * hay.length)];
  }).filter(Boolean);
}

export function guardarParaEscribir(perfilId: string, ids: string[]): void {
  try { localStorage.setItem(clave(perfilId), JSON.stringify(ids)); } catch { /* sin sitio: no pasa nada */ }
}

export function leerParaEscribir(perfilId: string): Conector[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(clave(perfilId)) ?? '[]');
    return Array.isArray(v) ? v.flatMap((id) => porId.get(String(id)) ?? []) : [];
  } catch { return []; }
}

/** ¿Está en el texto, como palabra entera? */
export function usado(id: string, texto: string): boolean {
  const limpio = (s: string) => ` ${s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z']+/g, ' ')} `;
  return limpio(texto).includes(limpio(id));
}
