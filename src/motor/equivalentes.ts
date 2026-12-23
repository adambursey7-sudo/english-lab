/**
 * Formas equivalentes de una respuesta escrita, para que el corrector acepte lo que también aceptaría Cambridge:
 * - contracciones y formas largas (don't = do not, I'd = I had / I would, can't = cannot = can not);
 * - números en cifra o en letra (seven = 7, two hundred and fifty = 250, 1,000 = 1000);
 * - ortografía británica o americana (colour = color, organise = organize, centre = center, travelled = traveled).
 * Recibe textos ya pasados por `normaliza` (minúsculas, comillas rectas).
 */

const LARGAS: Record<string, string[]> = {
  "won't": ['will not'], "can't": ['cannot'], "shan't": ['shall not'], "ain't": ['is not', 'are not', 'am not'],
  "let's": ['let us'], "i'm": ['i am'],
};
const PRONOMBRES = 'i|you|he|she|it|we|they|there|that|who|what|where|here|how|this';
const NUMEROS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11,
  twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const ESCALAS: Record<string, number> = { hundred: 100, thousand: 1000, million: 1000000 };

/** Ortografía británica → americana, palabra a palabra. */
const ORTOGRAFIA: [RegExp, string][] = [
  [/\b(col|fav|behavi|hon|lab|neighb|flav|hum|rum|harb|vap|arm|rig|vig|sav|endeav|clam|glam|od|hum)our(s|ed|ing|ite|ites|able|hood|hoods|less|ful)?\b/g, '$1or$2'],
  [/\b(cent|theat|met|lit|fib|somb|spect|calib|sab)re(s|d)?\b/g, '$1er$2'],
  [/\b(travel|cancel|label|model|fuel|signal|channel|level|quarrel|tunnel|marvel|counsel|dial|total|jewel)l(ed|ing|er|ers|or|ors|ous)\b/g, '$1$2'],
  [/\bsaviour(s)?\b/g, 'savior$1'], [/\bjudgement(s)?\b/g, 'judgment$1'], [/\btowards\b/g, 'toward'],
  [/\baeroplane(s)?\b/g, 'airplane$1'], [/\bmoustache(s)?\b/g, 'mustache$1'], [/\bcos(y|ier|iest|ily|iness)\b/g, 'coz$1'],
  [/\byoghurt(s)?\b/g, 'yogurt$1'], [/\benquir(e|ed|es|ing|y|ies)\b/g, 'inquir$1'], [/\barchaeolog(y|ist|ists|ical)\b/g, 'archeolog$1'],
  [/\bwhisky\b/g, 'whiskey'], [/\baxe\b/g, 'ax'],
  // Pasados en -t de los británicos: los dos valen en cualquier respuesta.
  [/\b(learn|dream|burn|spoil|leap)t\b/g, '$1ed'], [/\b(spel|spil)t\b/g, '$1led'],
  [/\b(catalog|dialog|monolog|prolog|analog)ue(s)?\b/g, '$1$2'],
  [/\b(licen|defen|offen|preten)ce(s)?\b/g, '$1se$2'],
  [/\b(organ|real|recogn|apolog|critic|special|emphas|memor|priorit|summar|categor|minim|maxim|modern|custom|personal|visual|standard|harmon|sympath|util|civil|global|social|final|symbol|optim|mobil|neutral|central|legal|normal|author|fertil|stabil|subsid|hospital|immun|monopol|patron|terror|tranquil|vandal|energ|jeopard|scrutin|agon|fantas|familiar|capital|commercial|ideal|industrial|natural|private|public|rational|revolution|sanit|steril|synchron|theor|urban|western|computer|human|digit|motor|pressur|equal|local|real)is(e|ed|es|ing|ation|ations|er|ers)\b/g, '$1iz$2'],
  [/\b(anal|paral|catal)ys(e|ed|es|ing)\b/g, '$1yz$2'],
  [/\bprogrammes?\b/g, 'program'], [/\bgrey(s|er|est|ish)?\b/g, 'gray$1'], [/\btyres?\b/g, 'tire'],
  [/\bcheques?\b/g, 'check'], [/\bjewellery\b/g, 'jewelry'], [/\bpyjamas\b/g, 'pajamas'],
  [/\baluminium\b/g, 'aluminum'], [/\benrol(s|ment)?\b/g, 'enroll$1'], [/\bfulfil(s|ment)?\b/g, 'fulfill$1'],
  [/\bskilful(ly)?\b/g, 'skillful$1'], [/\bwilful(ly)?\b/g, 'willful$1'], [/\bmould(s|y|ed|ing)?\b/g, 'mold$1'],
  [/\bsmoulder(s|ed|ing)?\b/g, 'smolder$1'], [/\bplough(s|ed|ing)?\b/g, 'plow$1'], [/\bmum(s)?\b/g, 'mom$1'],
];

/** Pasa a cifra las series de números en letra: «two hundred and fifty» → «250», «forty-five» → «45». */
function cifras(texto: string): string {
  const t = texto.replace(/(\d),(\d{3})\b/g, '$1$2').replace(/\b([a-z]+)-([a-z]+)\b/g, (m, a: string, b: string) =>
    a in NUMEROS && b in NUMEROS ? `${a} ${b}` : m);
  const palabras = t.split(' ');
  const out: string[] = [];
  let i = 0;
  while (i < palabras.length) {
    const p = palabras[i];
    if (!(p in NUMEROS) && !(p in ESCALAS && out.length && /^\d+$/.test(out[out.length - 1]))) {
      out.push(p);
      i++;
      continue;
    }
    let total = 0;
    let actual = 0;
    let j = i;
    let usado = false;
    if (!(p in NUMEROS)) {
      actual = Number(out.pop());
    }
    while (j < palabras.length) {
      const w = palabras[j];
      if (w in NUMEROS) {
        actual += NUMEROS[w];
        usado = true;
      } else if (w in ESCALAS) {
        if (actual === 0) actual = 1;
        if (ESCALAS[w] === 100) actual *= 100;
        else {
          total += actual * ESCALAS[w];
          actual = 0;
        }
        usado = true;
      } else if (w === 'and' && usado && j + 1 < palabras.length && palabras[j + 1] in NUMEROS && /hundred|thousand|million/.test(palabras[j - 1] ?? '')) {
        // «two hundred and fifty»
      } else break;
      j++;
    }
    out.push(String(total + actual));
    i = j;
  }
  return out.join(' ');
}

function ortografia(texto: string): string {
  return ORTOGRAFIA.reduce((t, [re, por]) => t.replace(re, por), texto);
}

/** Todas las lecturas en forma larga de las contracciones (I'd → I had y I would). */
function largas(texto: string): string[] {
  let formas = [texto.replace(/\bcan not\b/g, 'cannot')];
  const expandir = (re: RegExp, opciones: (m: string, ...g: string[]) => string[]) => {
    formas = formas.flatMap((f) => {
      const trozos: string[][] = [];
      let ultimo = 0;
      const partes: string[] = [];
      f.replace(re, (m: string, ...rest: unknown[]) => {
        const pos = rest[rest.length - 2] as number;
        partes.push(f.slice(ultimo, pos));
        trozos.push(opciones(m, ...(rest.slice(0, -2) as string[])));
        ultimo = pos + m.length;
        return m;
      });
      if (!trozos.length) return [f];
      partes.push(f.slice(ultimo));
      let res = [partes[0]];
      trozos.forEach((ops, k) => {
        res = res.flatMap((r) => ops.map((o) => r + o + partes[k + 1]));
      });
      return res.slice(0, 16);
    });
  };
  expandir(/\b(won't|can't|shan't|ain't|let's|i'm)\b/g, (m) => LARGAS[m]);
  expandir(/\b([a-z]+)n't\b/g, (_m, v) => [`${v} not`]);
  expandir(/\b([a-z]+)'re\b/g, (_m, s) => [`${s} are`]);
  expandir(/\b([a-z]+)'ve\b/g, (_m, s) => [`${s} have`]);
  expandir(/\b([a-z]+)'ll\b/g, (_m, s) => [`${s} will`]);
  expandir(new RegExp(`\\b(${PRONOMBRES})'d\\b`, 'g'), (_m, s) => [`${s} had`, `${s} would`]);
  expandir(new RegExp(`\\b(${PRONOMBRES})'s\\b`, 'g'), (_m, s) => [`${s} is`, `${s} has`]);
  return formas;
}

/** Formas canónicas de una respuesta ya normalizada. Dos respuestas son la misma si comparten alguna. */
export function formasEquivalentes(texto: string): Set<string> {
  const base = ortografia(texto);
  return new Set(largas(base).map((f) => cifras(f).replace(/\s+/g, ' ').trim()));
}

/** Solo la ortografía británica o americana (para los juegos de escribir la palabra: «80» no vale por «eighty»). */
export function mismaOrtografia(dada: string, aceptada: string): boolean {
  return dada === aceptada || ortografia(dada) === ortografia(aceptada);
}

/** true si `dada` y `aceptada` (ya normalizadas) son la misma respuesta escrita de otra forma válida. */
export function mismaRespuesta(dada: string, aceptada: string): boolean {
  if (dada === aceptada) return true;
  const a = formasEquivalentes(dada);
  for (const f of formasEquivalentes(aceptada)) if (a.has(f)) return true;
  return false;
}
