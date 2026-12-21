// Vocabulario de 2.º de Bachillerato (solo PAU): lee las listas de `listas/*.txt` (formato en `listas/LEEME.md`).
// Añadir una unidad es meter otro .txt. En la versión de venta no hay listas: el minificador las quita del paquete.

export type TipoPalabra = 'v' | 'n' | 'adj' | 'adv' | 'exp' | 'pv' | 'prep';

export const NOMBRE_TIPO: Record<TipoPalabra, string> = {
  v: 'verbo', n: 'nombre', adj: 'adjetivo', adv: 'adverbio', exp: 'expresión', pv: 'phrasal verb', prep: 'con preposición',
};

export interface Ficha {
  /** El inglés tal como viene en la lista; identifica la palabra: «envy (n)», «discourage (someone) from». */
  id: string;
  tipo: TipoPalabra;
  es: string;
  def: string;
  /** Frase con lo que se tapa entre corchetes: «Don't [put] it [off]». */
  frase: string;
  /** Lo que se oye y se enseña como respuesta, sin «(n)» ni paréntesis. */
  dice: string;
  /** Otras formas escritas que también se aceptan. */
  vale: string[];
  /** Preposiciones (o verbo + partícula) que también serían correctas: nunca se ofrecen como error. */
  noOfrecer: string[];
  /** Frase de la que se recorta el audio (solo para grabarlo). */
  tts?: string;
  /** Verbos irregulares: [pasado, participio]; con «/» si valen dos («burnt/burned»). */
  formas?: [string, string];
  /** Listas en las que sale. */
  listas: string[];
}

/** «aparte» (cabecera `# aparte: si`): la lista solo sale cuando se elige; no entra en «All» (los verbos irregulares). */
export interface Lista {
  id: string; titulo: string; corto: string; orden: number; aparte: boolean;
  /** Fila de «Which words?»: «curso» (lo de clase) o «everyday» (cabecera `# fila: everyday`: la NGSL por niveles y la académica). */
  fila: 'curso' | 'everyday';
  palabras: Ficha[];
}

export interface Vocabulario {
  listas: Lista[];
  /** Todas, sin repetir. */
  palabras: Ficha[];
  /** Las de «All»: todas menos las que solo están en listas aparte. */
  general: Ficha[];
  familias: Ficha[][];
  /** Grupos de ids que nunca salen juntos como opciones. */
  confusos: string[][];
  errores: string[];
}

const TIPOS = Object.keys(NOMBRE_TIPO);

/** «envy (n)» → «envy»; «(be) late for» → «late for». */
export const sinParentesis = (s: string) => s.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();

export function leerListas(textos: string[]): Vocabulario {
  const fichas = new Map<string, Ficha>();
  const errores: string[] = [];
  const crudas: (Omit<Lista, 'palabras'> & { ids: string[] })[] = [];
  const familias: string[][] = [];
  const confusos: string[][] = [];
  for (const texto of textos) {
    const cab: Record<string, string> = {};
    const ids: string[] = [];
    for (const cruda of texto.split(/\r?\n/)) {
      const linea = cruda.trim();
      if (!linea || linea.startsWith('//')) continue;
      const cabecera = /^#\s*(\w+):\s*(.+)$/.exec(linea);
      if (cabecera) { cab[cabecera[1]] = cabecera[2]; continue; }
      if (linea.startsWith('~ ')) { familias.push(linea.slice(2).split(',').map((s) => s.trim())); continue; }
      if (linea.startsWith('= ')) { confusos.push(linea.slice(2).split(',').map((s) => s.trim())); continue; }
      const [id, tipo, es, def, frase, extras] = linea.split('|').map((s) => s.trim());
      if (ids.includes(id)) errores.push(`«${id}» está dos veces en ${cab.id}`);
      else ids.push(id);
      const ex: Record<string, string> = {};
      for (const e of (extras ?? '').split(';')) {
        const k = e.indexOf(':');
        if (k > 0) ex[e.slice(0, k).trim()] = e.slice(k + 1).trim();
      }
      const lista = (v?: string) => (v ? v.split(',').map((s) => s.trim()) : []);
      const formas = lista(ex.formas);
      if (ex.formas !== undefined && (formas.length !== 2 || formas.some((f) => !f))) { errores.push(`formas mal escritas: ${linea}`); continue; }
      const dos = formas.length === 2 ? (formas as [string, string]) : undefined;
      // Solo el inglés: está entera en otra lista. Si la ficha ya se leyó, vale la primera; solo se le añaden las formas
      // del verbo (forgive y quit ya estaban en las unidades: así no cambia la palabra ni el progreso guardado).
      if (tipo === undefined || fichas.has(id)) {
        const ya = fichas.get(id);
        if (ya && dos && !ya.formas) ya.formas = dos;
        continue;
      }
      if (!es || !def || !frase || !TIPOS.includes(tipo)) { errores.push(`ficha incompleta: ${linea}`); continue; }
      fichas.set(id, { id, tipo: tipo as TipoPalabra, es, def, frase, dice: ex.dice ?? sinParentesis(id), vale: lista(ex.vale), noOfrecer: lista(ex.x), tts: ex.tts, formas: dos, listas: [] });
    }
    crudas.push({ id: cab.id ?? '', titulo: cab.titulo ?? '', corto: cab.corto ?? cab.titulo ?? '', orden: Number(cab.orden ?? 99), aparte: /^s[ií]$/i.test(cab.aparte ?? ''), fila: cab.fila === 'everyday' ? 'everyday' : 'curso', ids });
  }
  crudas.sort((a, b) => a.orden - b.orden);
  const busca = (id: string, donde: string) => {
    const f = fichas.get(id);
    if (!f) errores.push(`«${id}» no tiene ficha (${donde})`);
    return f;
  };
  const hay = (f: Ficha | undefined): f is Ficha => f !== undefined;
  const listas = crudas.map(({ ids, ...l }) => ({ ...l, palabras: ids.map((id) => busca(id, l.id)).filter(hay) }));
  for (const l of listas) for (const p of l.palabras) p.listas.push(l.id);
  for (const g of confusos) for (const id of g) busca(id, 'grupo =');
  return {
    listas,
    palabras: [...new Set(listas.flatMap((l) => l.palabras))],
    general: [...new Set(listas.filter((l) => !l.aparte).flatMap((l) => l.palabras))],
    familias: familias.map((g) => g.map((id) => busca(id, 'familia ~')).filter(hay)),
    confusos,
    errores,
  };
}

const TEXTOS: Record<string, string> = import.meta.env.MODE === 'producto' ? {} : import.meta.glob<string>('./listas/*.txt', { eager: true, query: '?raw', import: 'default' });

export const VOCABULARIO = leerListas(Object.values(TEXTOS));

/** Nombre del mp3: el mismo cálculo que `scripts/audios-vocabulario.py`. Va por id: «envy (n)» y «envy (v)» comparten grabación. */
export const nombreAudio = (p: Pick<Ficha, 'dice'>) => p.dice.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Las palabras entre las que se buscan opciones falsas para `p`: las de la lista aparte que se está jugando (forgive en
 * los verbos irregulares saca otros verbos), las de «All» o, si solo está en una lista aparte, las de esa lista. */
export function vecinas(p: Ficha, v: Vocabulario = VOCABULARIO, enJuego?: Lista): Ficha[] {
  if (enJuego?.aparte && enJuego.palabras.includes(p)) return enJuego.palabras;
  // Un conector se elige entre conectores (however / therefore / for example), no entre palabras sueltas.
  const enlaces = p.listas.includes('conectores') && v.listas.find((l) => l.id === 'conectores');
  if (enlaces) return enlaces.palabras;
  if (v.general.includes(p)) return v.general;
  return [...new Set(v.listas.filter((l) => p.listas.includes(l.id)).flatMap((l) => l.palabras))];
}
