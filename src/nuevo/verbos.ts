// Verbos irregulares por familias que riman, para aprenderlos como una canción: grupos de seis, un estribillo que se dice
// con ritmo y un repaso espaciado. Sin React, para probarlo con vitest.
// Las formas con «/» son variantes válidas (was/were); la primera es la que se enseña.

import { barajar, type Azar } from '../vocabulario/motor';

export interface Verbo { inf: string; pasado: string; participio: string; es: string }

export interface GrupoVerbos {
  id: string;
  titulo: string;
  /** Qué tienen en común, en pocas palabras. */
  patron: string;
  /** El truco para recordarlos. */
  truco: string;
  /** El estribillo: cada línea es un compás de ocho tiempos. */
  estribillo: readonly string[];
  verbos: readonly Verbo[];
}

const v = (inf: string, pasado: string, participio: string, es: string): Verbo => ({ inf, pasado, participio, es });

export const GRUPOS: readonly GrupoVerbos[] = [
  {
    id: 'sing',
    titulo: 'I – A – U',
    patron: 'La vocal cambia: i, a, u.',
    truco: 'Sing, sang, sung: la boca se va abriendo y se cierra al final.',
    estribillo: ['Sing, sang, sung. Ring, rang, rung.', 'Drink, drank, drunk. Sink, sank, sunk.', 'Swim, swam, swum. Begin, began, begun.', 'I, A, U, I, A, U: it’s easy when you sing it too!'],
    verbos: [v('sing', 'sang', 'sung', 'cantar'), v('ring', 'rang', 'rung', 'sonar, llamar'), v('drink', 'drank', 'drunk', 'beber'), v('sink', 'sank', 'sunk', 'hundirse'), v('swim', 'swam', 'swum', 'nadar'), v('begin', 'began', 'begun', 'empezar')],
  },
  {
    id: 'cut',
    titulo: 'Cut, cut, cut',
    patron: 'Las tres formas son iguales.',
    truco: 'Nada que aprender: no cambian. Solo recuerda que son estos.',
    estribillo: ['Cut, cut, cut. Put, put, put.', 'Hit, hit, hit. Let, let, let.', 'Set, set, set. Shut, shut, shut.', 'Same, same, same: no change, no pain!'],
    verbos: [v('cut', 'cut', 'cut', 'cortar'), v('put', 'put', 'put', 'poner'), v('hit', 'hit', 'hit', 'golpear'), v('let', 'let', 'let', 'dejar, permitir'), v('set', 'set', 'set', 'colocar, fijar'), v('shut', 'shut', 'shut', 'cerrar')],
  },
  {
    id: 'ought',
    titulo: 'OUGHT and AUGHT',
    patron: 'Pasado y participio iguales, con «ought» o «aught».',
    truco: 'Se pronuncian igual: /ɔːt/. Piensa en «bought, thought, brought».',
    estribillo: ['Bring, brought, brought. Buy, bought, bought.', 'Think, thought, thought. Fight, fought, fought.', 'Catch, caught, caught. Teach, taught, taught.', 'Ought, ought, aught, aught: that’s the sound we’ve caught!'],
    verbos: [v('bring', 'brought', 'brought', 'traer'), v('buy', 'bought', 'bought', 'comprar'), v('think', 'thought', 'thought', 'pensar'), v('fight', 'fought', 'fought', 'luchar'), v('catch', 'caught', 'caught', 'atrapar'), v('teach', 'taught', 'taught', 'enseñar')],
  },
  {
    id: 'ept',
    titulo: 'EPT and ELT',
    patron: 'Vocal corta y una «t» al final; pasado y participio iguales.',
    truco: 'Cuando la vocal larga se acorta, llega la «t»: keep → kept, feel → felt.',
    estribillo: ['Keep, kept, kept. Sleep, slept, slept.', 'Sweep, swept, swept. Feel, felt, felt.', 'Leave, left, left. Mean, meant, meant.', 'Short, short, T! Short, short, T!'],
    verbos: [v('keep', 'kept', 'kept', 'guardar, mantener'), v('sleep', 'slept', 'slept', 'dormir'), v('sweep', 'swept', 'swept', 'barrer'), v('feel', 'felt', 'felt', 'sentir'), v('leave', 'left', 'left', 'dejar, irse'), v('mean', 'meant', 'meant', 'significar')],
  },
  {
    id: 'ew',
    titulo: 'EW and OWN',
    patron: 'Pasado en «ew» y participio en «own».',
    truco: 'Know, knew, known: una «n» al final del participio, como si «creciera» la palabra.',
    estribillo: ['Know, knew, known. Grow, grew, grown.', 'Throw, threw, thrown. Blow, blew, blown.', 'Fly, flew, flown. Draw, drew, drawn.', 'Ew, ew, own, own: now the pattern’s known!'],
    verbos: [v('know', 'knew', 'known', 'saber, conocer'), v('grow', 'grew', 'grown', 'crecer'), v('throw', 'threw', 'thrown', 'lanzar'), v('blow', 'blew', 'blown', 'soplar'), v('fly', 'flew', 'flown', 'volar'), v('draw', 'drew', 'drawn', 'dibujar')],
  },
  {
    id: 'oke',
    titulo: 'OKE and OKEN',
    patron: 'Pasado en «o» y participio en «o + en».',
    truco: 'El participio es el pasado con «-en»: spoke → spoken, broke → broken.',
    estribillo: ['Speak, spoke, spoken. Break, broke, broken.', 'Choose, chose, chosen. Steal, stole, stolen.', 'Wake, woke, woken. Freeze, froze, frozen.', 'O, O, O-N! Add an N and you’re free!'],
    verbos: [v('speak', 'spoke', 'spoken', 'hablar'), v('break', 'broke', 'broken', 'romper'), v('choose', 'chose', 'chosen', 'elegir'), v('steal', 'stole', 'stolen', 'robar'), v('wake', 'woke', 'woken', 'despertar'), v('freeze', 'froze', 'frozen', 'congelar')],
  },
  {
    id: 'ride',
    titulo: 'Ride, rode, ridden',
    patron: 'Pasado en «o» o «i» y participio en «-en».',
    truco: 'El participio acaba en «-en». Si la vocal suena corta, la consonante se dobla: ridden, written, hidden, bitten (pero driven, risen).',
    estribillo: ['Ride, rode, ridden. Write, wrote, written.', 'Drive, drove, driven. Rise, rose, risen.', 'Bite, bit, bitten. Hide, hid, hidden.', 'Add an E-N and sing it again!'],
    verbos: [v('ride', 'rode', 'ridden', 'montar'), v('write', 'wrote', 'written', 'escribir'), v('drive', 'drove', 'driven', 'conducir'), v('rise', 'rose', 'risen', 'subir, salir (el sol)'), v('bite', 'bit', 'bitten', 'morder'), v('hide', 'hid', 'hidden', 'esconder')],
  },
  {
    id: 'sold',
    titulo: 'Sold and told',
    patron: 'Pasado y participio iguales, con «d» o «t» al final.',
    truco: 'El pasado y el participio son gemelos: sell → sold, sold.',
    estribillo: ['Sell, sold, sold. Tell, told, told.', 'Hold, held, held. Find, found, found.', 'Build, built, built. Send, sent, sent.', 'Twins, twins, twins: the last two are twins!'],
    verbos: [v('sell', 'sold', 'sold', 'vender'), v('tell', 'told', 'told', 'decir, contar'), v('hold', 'held', 'held', 'sostener'), v('find', 'found', 'found', 'encontrar'), v('build', 'built', 'built', 'construir'), v('send', 'sent', 'sent', 'enviar')],
  },
  {
    id: 'en',
    titulo: 'Take, took, taken',
    patron: 'Tres formas distintas; el participio acaba en «-en».',
    truco: 'Aquí el participio siempre lleva «-en»: taken, given, eaten, fallen, seen, forgotten.',
    estribillo: ['Take, took, taken. Give, gave, given.', 'Eat, ate, eaten. Fall, fell, fallen.', 'See, saw, seen. Forget, forgot, forgotten.', 'En, en, en: that’s the end, my friend!'],
    verbos: [v('take', 'took', 'taken', 'tomar, llevar'), v('give', 'gave', 'given', 'dar'), v('eat', 'ate', 'eaten', 'comer'), v('fall', 'fell', 'fallen', 'caer'), v('see', 'saw', 'seen', 'ver'), v('forget', 'forgot', 'forgotten', 'olvidar')],
  },
  {
    id: 'said',
    titulo: 'Said, paid, read: sound traps',
    patron: 'Pasado y participio iguales, acabados en «d». Ojo a cómo suenan.',
    truco: 'Said se dice /sed/, no /seɪd/; heard, /hɜːd/; y read en pasado, /red/: se escribe igual que el infinitivo, pero suena distinto.',
    estribillo: ['Say, said, said. Pay, paid, paid.', 'Lay, laid, laid. Hear, heard, heard.', 'Lead, led, led. Read, read, read.', 'Read, read, red! Sounds like red in your head!'],
    verbos: [v('say', 'said', 'said', 'decir'), v('pay', 'paid', 'paid', 'pagar'), v('lay', 'laid', 'laid', 'poner, colocar'), v('hear', 'heard', 'heard', 'oír'), v('lead', 'led', 'led', 'dirigir, llevar'), v('read', 'read', 'read', 'leer')],
  },
  {
    id: 'trouble',
    titulo: 'The troublemakers',
    patron: 'Los más usados y los más rebeldes: no siguen ninguna regla.',
    truco: 'Aprenderlos uno a uno: son los que más salen en el examen.',
    estribillo: ['Be, was, been. Go, went, gone.', 'Do, did, done. Have, had, had.', 'Come, came, come. Run, ran, run.', 'Learn them all, they’re number one!'],
    verbos: [v('be', 'was/were', 'been', 'ser, estar'), v('go', 'went', 'gone', 'ir'), v('do', 'did', 'done', 'hacer'), v('have', 'had', 'had', 'tener, haber'), v('come', 'came', 'come', 'venir'), v('run', 'ran', 'run', 'correr')],
  },
];

export const TOTAL_VERBOS = GRUPOS.reduce((n, g) => n + g.verbos.length, 0);

export const grupoPorId = (id: string): GrupoVerbos | undefined => GRUPOS.find((g) => g.id === id);

/** Las formas válidas de una respuesta («was/were» → was, were). */
export const formas = (forma: string): string[] => forma.split('/').map((s) => s.trim().toLowerCase()).filter(Boolean);

const limpia = (t: string) => t.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ').trim();

/** Lo escrito vale si es una de las formas (sin mayúsculas ni espacios de más). */
export const acierta = (forma: string, escrito: string): boolean => {
  const dada = limpia(escrito);
  return dada !== '' && formas(forma).some((f) => limpia(f) === dada);
};

export type Forma = 'pasado' | 'participio';
export const NOMBRE_FORMA: Record<Forma, string> = { pasado: 'past simple', participio: 'past participle' };

export type Pregunta =
  | { tipo: 'elegir'; verbo: Verbo; forma: Forma; opciones: string[] }
  | { tipo: 'escribir'; verbo: Verbo; forma: Forma };

const EXISTEN = new Set(['waked']);

/** Las opciones: la buena, la forma regular que no existe (singed), el infinitivo y otra forma del mismo verbo o del grupo. */
export function opcionesDe(g: GrupoVerbos, vb: Verbo, forma: Forma, azar: Azar = Math.random): string[] {
  const buena = vb[forma].split('/')[0];
  const otra: Forma = forma === 'pasado' ? 'participio' : 'pasado';
  // «waked» también sale en algunos diccionarios: no se ofrece como forma inventada.
  const regular = vb.inf.endsWith('e') ? `${vb.inf}d` : vb.inf.endsWith('y') && !/[aeiou]y$/.test(vb.inf) ? `${vb.inf.slice(0, -1)}ied` : `${vb.inf}ed`;
  const candidatas = [vb.inf, ...(EXISTEN.has(regular) ? [] : [regular]), vb[otra].split('/')[0], ...barajar(g.verbos.filter((x) => x !== vb), azar).map((x) => x[forma].split('/')[0])];
  const opciones = [buena];
  for (const c of candidatas) {
    if (opciones.length >= 4) break;
    if (!opciones.includes(c) && !formas(buena).includes(c)) opciones.push(c);
  }
  return barajar(opciones, azar);
}

/** Seis preguntas, una por verbo: unas para elegir y otras para escribir, y las dos formas repartidas. */
export function montarPrueba(g: GrupoVerbos, azar: Azar = Math.random): Pregunta[] {
  return barajar(g.verbos, azar).map((verbo, k): Pregunta => {
    const forma: Forma = azar() < 0.5 ? 'pasado' : 'participio';
    // Si el pasado y el participio son iguales da igual cuál se pregunta: se pide el participio.
    const f: Forma = verbo.pasado === verbo.participio ? 'participio' : forma;
    return k % 2 === 0 ? { tipo: 'elegir', verbo, forma: f, opciones: opcionesDe(g, verbo, f, azar) } : { tipo: 'escribir', verbo, forma: f };
  });
}
