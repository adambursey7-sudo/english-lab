// La sala de acentos (pedido de Adam del 22/12/2026: «sobre todo formas de decir las palabras, que tenga una gramática y
// la forma en que lo hacen»). Cinco sitios, cada uno con sus sonidos, su gramática, sus palabras, frases para pasar del
// inglés normal al de allí y grabaciones reales con licencia libre (fuentes y licencias en docs/loop-acentos/fuentes.md).
// Rasgos sacados de docs/loop-acentos/rasgos.md (Wells, Labov, Clark, Baranowski, Hickey, Cox y Palethorpe).
// Los «suena» son pistas para un alumno español, no transcripciones fonéticas.

import { SITIOS_ASIA } from './asia';
import { SITIOS_MAS } from './mas';
import { SITIOS_NUEVOS } from './nuevos';

export type SitioId = 'ny' | 'bir' | 'man' | 'dub' | 'aus' | 'edi' | 'bel' | 'new' | 'car' | 'can' | 'ind' | 'zaf' | 'nzl' | 'sgp' | 'phl';

export interface Ejemplo {
  palabra: string;
  /** Cómo suena allí, escrito para que se entienda. */
  suena: string;
  /** Dos maneras de decirla que NO son las de allí (para el juego de sonidos). */
  trampas: [string, string];
}

export interface Sonido {
  id: string;
  titulo: string;
  /** Qué pasa, en inglés fácil. */
  explica: string;
  ejemplos: Ejemplo[];
}

export interface EjemploGramatica {
  local: string;
  estandar: string;
  /** Dos significados que no son. */
  trampas: [string, string];
}

export interface RasgoGramatica {
  id: string;
  titulo: string;
  explica: string;
  ejemplos: EjemploGramatica[];
}

export interface Palabra {
  palabra: string;
  /** Qué significa, en inglés normal. */
  significa: string;
  es: string;
  ejemplo: string;
  /** Otros sitios donde también se dice (no sirve para «¿de dónde es?» contra ellos). */
  tambien?: SitioId[];
}

export interface Frase {
  estandar: string;
  local: string;
  tambien?: SitioId[];
}

export interface Muestra {
  id: string;
  /** Ruta dentro de public/. */
  archivo: string;
  quien: string;
  /** Lo que dice, si se sabe. */
  texto?: string;
  /** En qué fijarse. */
  pista: string;
  autor: string;
  licencia: string;
  enlace: string;
}

export interface Sitio {
  id: SitioId;
  nombre: string;
  /** Cómo llaman al acento. */
  acento: string;
  /** Tres letras para el sello. */
  codigo: string;
  color: string;
  /** Dónde va en el globo, en grados. */
  lat: number;
  lon: number;
  /** Por qué se conoce el sitio (una línea bajo el globo). */
  famoso: string;
  intro: string;
  sonidos: Sonido[];
  gramatica: RasgoGramatica[];
  palabras: Palabra[];
  frases: Frase[];
  muestras: Muestra[];
}

const CV = 'https://commonvoice.mozilla.org/en/datasets';
const COMMONS = (f: string) => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f.replace(/ /g, '_'))}`;
const EDACC = 'https://groups.inf.ed.ac.uk/edacc/';

export const AVISO_GRAMATICA = 'This is how many locals talk. It’s real English, but it’s informal: in your exam, use the standard form.';

export const SITIOS: Sitio[] = [
  {
    id: 'ny', nombre: 'New York', acento: 'New York City English', codigo: 'NYC', color: '#1d4ed8', lat: 40.71, lon: -74.0,
    famoso: 'The Statue of Liberty, yellow taxis and bagels',
    intro: 'Eight million people, and an accent everyone knows from films. Older New Yorkers drop the “r”; younger ones often keep it. Lots of words come from Yiddish, Italian and Spanish.',
    sonidos: [
      { id: 'ny-r', titulo: 'No “r” after a vowel', explica: 'In the traditional accent, the “r” at the end of a word or before a consonant is not said. Many young New Yorkers say it again.', ejemplos: [
        { palabra: 'car', suena: 'cah', trampas: ['carr (strong r)', 'cay'] },
        { palabra: 'New York', suena: 'New Yawk', trampas: ['New Yeek', 'New Yorrk'] },
        { palabra: 'four', suena: 'faw-uh', trampas: ['forr', 'foe'] },
      ] },
      { id: 'ny-aw', titulo: 'The long “aw” in coffee and talk', explica: 'The vowel in coffee, talk, all and dog goes up and gets longer, almost “aw-uh”. It’s the most famous New York sound.', ejemplos: [
        { palabra: 'coffee', suena: 'caw-fee', trampas: ['cah-fee', 'coh-fee'] },
        { palabra: 'talk', suena: 'tawk', trampas: ['tahk', 'tok'] },
        { palabra: 'dog', suena: 'dawg', trampas: ['dahg', 'dug'] },
      ] },
      { id: 'ny-a', titulo: 'The short “a” splits', explica: 'In words like bad, man and cab, the “a” becomes long and high, almost “eh-uh”. But in bat or cap it stays short.', ejemplos: [
        { palabra: 'bad', suena: 'beh-uhd', trampas: ['bahd', 'bed'] },
        { palabra: 'man', suena: 'meh-uhn', trampas: ['mahn', 'mun'] },
      ] },
      { id: 'ny-th', titulo: '“th” becomes “d” or “t”', explica: 'In relaxed, street speech, “th” can sound like “d” (this) or “t” (three).', ejemplos: [
        { palabra: 'this', suena: 'dis', trampas: ['zis', 'fis'] },
        { palabra: 'three', suena: 'tree', trampas: ['free', 'sree'] },
        { palabra: 'them', suena: 'dem', trampas: ['vem', 'zem'] },
      ] },
    ],
    gramatica: [
      { id: 'ny-youse', titulo: '“Youse” or “you guys” for more than one person', explica: 'Standard English uses “you” for one person and for many. New Yorkers often make a plural: “you guys”, or “youse” in street speech.', ejemplos: [
        { local: 'Are youse coming tonight?', estandar: 'Are you (all) coming tonight?', trampas: ['Are you coming tonight, alone?', 'Is he coming tonight?'] },
        { local: 'What are you guys doing?', estandar: 'What are you (all) doing?', trampas: ['What are those men doing?', 'What is your friend doing?'] },
      ] },
      { id: 'ny-online', titulo: 'Standing “on line”', explica: 'Most Americans wait “in line” and the British “in a queue”. New Yorkers stand “on line”.', ejemplos: [
        { local: 'We were standing on line for an hour.', estandar: 'We were queuing for an hour.', trampas: ['We were on the internet for an hour.', 'We were standing on the street for an hour.'] },
      ] },
    ],
    palabras: [
      { palabra: 'bodega', significa: 'a small corner shop that stays open late', es: 'tienda de barrio', ejemplo: 'I’ll grab some milk at the bodega.' },
      { palabra: 'stoop', significa: 'the steps at the front door of a building', es: 'escalones de la entrada', ejemplo: 'We sat on the stoop all evening.', tambien: ['can', 'zaf'] },
      { palabra: 'hero', significa: 'a long sandwich', es: 'bocadillo largo', ejemplo: 'Can I get a turkey hero?' },
      { palabra: 'regular coffee', significa: 'coffee with milk and sugar', es: 'café con leche y azúcar', ejemplo: 'A regular coffee and a bagel, please.', tambien: ['can'] },
      { palabra: 'the city', significa: 'Manhattan (said by people from the other boroughs)', es: 'Manhattan', ejemplo: 'I’m taking the subway into the city tomorrow.' },
      { palabra: 'schlep', significa: 'to carry something heavy, or to make a long, tiring trip', es: 'cargar con algo, ir a cuestas', ejemplo: 'I had to schlep my bags up five floors.', tambien: ['can', 'zaf'] },
      { palabra: 'schmooze', significa: 'to chat with people so they like you', es: 'charlar para caer bien', ejemplo: 'He’s schmoozing with the boss again.', tambien: ['can'] },
      { palabra: 'bubkes', significa: 'nothing at all', es: 'nada de nada', ejemplo: 'I worked all day and got bubkes.' },
      { palabra: 'have a catch', significa: 'to throw a ball to each other', es: 'pasarse la pelota', ejemplo: 'Let’s go to the park and have a catch.' },
      { palabra: 'mad', significa: 'very, really (young people’s slang)', es: 'muy', ejemplo: 'That pizza was mad good.' },
      { palabra: 'fuhgeddaboudit', significa: 'forget about it; no way', es: 'olvídalo, ni lo pienses', ejemplo: 'Park here on a Saturday? Fuhgeddaboudit.' },
    ],
    frases: [
      { estandar: 'Forget about it.', local: 'Fuhgeddaboudit.' },
      { estandar: 'I was waiting in the queue.', local: 'I was standing on line.' },
      { estandar: 'A coffee with milk and sugar, please.', local: 'Lemme get a regular coffee.', tambien: ['can'] },
      { estandar: 'We sat on the front steps.', local: 'We sat on the stoop.', tambien: ['can', 'zaf'] },
      { estandar: 'I had to carry this bag all the way.', local: 'I had to schlep this bag all the way.', tambien: ['can', 'zaf'] },
      { estandar: 'That pizza was really good.', local: 'That pizza was mad good.' },
    ],
    muestras: [
      { id: 'ny-1', archivo: 'acentos/ny/ny-1.mp3', quien: 'A New Yorker reading a sentence', texto: 'But the same day Cathy comes into his life.', pista: 'Listen to “day” and the end of the sentence.', autor: 'Mozilla Common Voice (anonymous speaker, “New York City”)', licencia: 'CC0', enlace: CV },
      { id: 'ny-2', archivo: 'acentos/ny/ny-2.mp3', quien: 'Someone from Brooklyn', texto: 'Osugi was someone who envisioned a future.', pista: 'Listen to the long vowels and the “r” in “future”.', autor: 'Mozilla Common Voice (anonymous speaker, “Brooklyn”)', licencia: 'CC0', enlace: CV },
      { id: 'ny-3', archivo: 'acentos/ny/ny-3.mp3', quien: 'Someone with a mild Brooklyn accent', texto: 'Market days are Tuesdays, Fridays and Saturdays.', pista: 'Listen to “market” and “Saturdays”.', autor: 'Mozilla Common Voice (anonymous speaker, “mild Brooklyn accent”)', licencia: 'CC0', enlace: CV },
    ],
  },
  {
    id: 'bir', nombre: 'Birmingham', acento: 'Brummie', codigo: 'BHM', color: '#7c3f1d', lat: 52.48, lon: -1.9,
    famoso: 'The bronze bull, miles of canals and Peaky Blinders',
    intro: 'England’s second city, in the Midlands. People from Birmingham are “Brummies”. Their accent has a sing-song tune that goes up at the end, and its own words.',
    sonidos: [
      { id: 'bir-oi', titulo: '“i” sounds like “oi”', explica: 'The vowel in nice, line and my moves towards “oi”. It’s the clearest sign of a Brummie.', ejemplos: [
        { palabra: 'nice', suena: 'noice', trampas: ['nahs', 'nees'] },
        { palabra: 'line', suena: 'loin', trampas: ['lane', 'lean'] },
        { palabra: 'my', suena: 'moy', trampas: ['mah', 'may'] },
      ] },
      { id: 'bir-ai', titulo: '“ay” sounds like “eye”', explica: 'The vowel in day, late and rain starts more open, so it sounds a bit like “eye”.', ejemplos: [
        { palabra: 'day', suena: 'die', trampas: ['dee', 'doy'] },
        { palabra: 'late', suena: 'lite', trampas: ['let', 'loat'] },
        { palabra: 'rain', suena: 'rine', trampas: ['ran', 'reen'] },
      ] },
      { id: 'bir-u', titulo: '“bus” has the vowel of “push”', explica: 'Like all of the Midlands and the north of England, “u” in but, bus and love sounds like the “u” in put.', ejemplos: [
        { palabra: 'bus', suena: 'with the short vowel of “push”', trampas: ['bahs', 'bess'] },
        { palabra: 'love', suena: 'with the short vowel of “good”', trampas: ['lahv', 'lev'] },
      ] },
      { id: 'bir-ng', titulo: 'You can hear the “g” in “-ng”', explica: 'In singer or thing, Brummies say the “g” at the end: “sing-ger”, “thingg”.', ejemplos: [
        { palabra: 'singing', suena: 'sing-ging', trampas: ['sin-in', 'sing-ink'] },
        { palabra: 'thing', suena: 'thingg', trampas: ['fin', 'think'] },
      ] },
    ],
    gramatica: [
      { id: 'bir-us', titulo: '“Us” for “me”', explica: 'In everyday Brummie speech, “us” can mean “me”, especially after verbs like give or tell.', ejemplos: [
        { local: 'Give it us!', estandar: 'Give it to me!', trampas: ['Give it to them!', 'Let us give it!'] },
        { local: 'Tell us what happened.', estandar: 'Tell me what happened.', trampas: ['We will tell you what happened.', 'Tell them what happened.'] },
      ] },
      { id: 'bir-them', titulo: '“Them” for “those”', explica: '“Them” is used like “those” before a noun.', ejemplos: [
        { local: 'Look at them shoes!', estandar: 'Look at those shoes!', trampas: ['Look at their shoes!', 'They are looking at the shoes!'] },
      ] },
      { id: 'bir-neg', titulo: 'Two negatives', explica: 'In popular speech, two negatives make the sentence stronger, not positive.', ejemplos: [
        { local: 'I don’t want none.', estandar: 'I don’t want any.', trampas: ['I want some.', 'I don’t want just one.'] },
      ] },
      { id: 'bir-seen', titulo: '“I seen” and “I knowed”', explica: 'Some past forms are made regular or swapped: “I seen him” for “I saw him”, “I knowed” for “I knew”.', ejemplos: [
        { local: 'I seen him yesterday.', estandar: 'I saw him yesterday.', trampas: ['I see him every day.', 'I will see him tomorrow.'] },
        { local: 'I knowed it!', estandar: 'I knew it!', trampas: ['I don’t know it.', 'I want to know it.'] },
      ] },
    ],
    palabras: [
      { palabra: 'bab', significa: 'love, dear (a friendly way to talk to someone)', es: 'cariño', ejemplo: 'Alright, bab? What can I get you?' },
      { palabra: 'bostin', significa: 'brilliant, great', es: 'genial', ejemplo: 'That curry was bostin!' },
      { palabra: 'cob', significa: 'a bread roll', es: 'panecillo', ejemplo: 'I’ll have a cheese cob.' },
      { palabra: 'a cob on', significa: 'a bad mood', es: 'mal humor', ejemplo: 'Don’t talk to him, he’s got a cob on.', tambien: ['man', 'new'] },
      { palabra: 'island', significa: 'a roundabout (for cars)', es: 'rotonda', ejemplo: 'Turn left at the island.' },
      { palabra: 'babby', significa: 'baby', es: 'bebé', ejemplo: 'The babby’s asleep.' },
      { palabra: 'blart', significa: 'to cry', es: 'llorar', ejemplo: 'Stop blarting, it’s only a scratch.' },
      { palabra: 'mooch', significa: 'to walk around looking, especially at shops', es: 'dar una vuelta mirando', ejemplo: 'We had a mooch round the Bullring.' },
      { palabra: 'snap', significa: 'the food you take to work', es: 'la comida para el trabajo', ejemplo: 'I forgot my snap this morning.' },
      { palabra: 'yampy', significa: 'a bit crazy (said as a joke)', es: 'chiflado', ejemplo: 'You’re yampy, you are!' },
      { palabra: 'tara-a-bit', significa: 'goodbye, see you later', es: 'hasta luego', ejemplo: 'Tara-a-bit, see you Monday!' },
      { palabra: 'our kid', significa: 'my brother or sister', es: 'mi hermano o hermana', ejemplo: 'Our kid’s picking me up.', tambien: ['man'] },
    ],
    frases: [
      { estandar: 'See you later!', local: 'Tara-a-bit!' },
      { estandar: 'Turn left at the roundabout.', local: 'Turn left at the island.' },
      { estandar: 'He’s in a bad mood.', local: 'He’s got a cob on.', tambien: ['man', 'new'] },
      { estandar: 'That’s brilliant!', local: 'That’s bostin!' },
      { estandar: 'Give it to me.', local: 'Give it us.', tambien: ['man', 'new'] },
      { estandar: 'Are you OK, love?', local: 'Alright, bab?' },
      { estandar: 'Stop crying.', local: 'Stop blarting.' },
    ],
    muestras: [
      { id: 'bir-1', archivo: 'acentos/bir/bir-1.mp3', quien: 'Carl Chinn, historian of Birmingham, talking about its markets', texto: 'And it was because the traders were there, and there were now houses being built, and people were coming in to shop, that many of the smiths that were working, perhaps, in the little villages around Birmingham thought, ‘We’ll come into Birmingham.’ They were the ones that began manufacturing. So, from the very beginning, markets, trade, commerce and manufacturing have gone hand in hand.', pista: 'A strong Brummie accent: listen for “oi” in words with “i”, and the tune going up.', autor: 'guerrera247 (YouTube), on Wikimedia Commons', licencia: 'CC BY 3.0', enlace: COMMONS("Carl Chinn with Bernice Ellis on Birmingham's Markets.flac") },
      { id: 'bir-2', archivo: 'acentos/bir/bir-2.mp3', quien: 'Adil Ray, TV and radio presenter from Birmingham', texto: 'Hello, this is Adil Ray. I was born in 1974 in Birmingham, which I’m particularly proud of, very proud of Birmingham. And I guess I can call myself now an actor, writer, broadcaster, a bit of a blagger. And I kind of started this in about 1994. And all I’d say to you is you should do the same, and good luck.', pista: 'Listen to the vowels in “I” and “myself”. A “blagger” gets things by talking his way into them.', autor: 'Andy Mabbett, on Wikimedia Commons', licencia: 'CC BY-SA 3.0', enlace: COMMONS('Adil Ray voice.flac') },
      { id: 'bir-3', archivo: 'acentos/bir/bir-3.mp3', quien: 'Trevor Beattie, advertiser from Birmingham', texto: 'Hello, my name is Trevor Beattie. I was born in Birmingham. I’ve spent a hell of a long time in advertising and I’m going to space. And that’s all I care to say at the minute.', pista: 'Listen to the tune of each sentence.', autor: 'Andy Mabbett, on Wikimedia Commons', licencia: 'CC BY-SA 3.0', enlace: COMMONS('Trevor Beattie voice.flac') },
    ],
  },
  {
    id: 'man', nombre: 'Manchester', acento: 'Mancunian (Manc)', codigo: 'MAN', color: '#a16207', lat: 53.48, lon: -2.24,
    famoso: 'The worker bee, two big football clubs and Oasis',
    intro: 'A big city in the north-west of England, home of famous bands and football clubs. People from Manchester are “Mancunians”, or “Mancs”.',
    sonidos: [
      { id: 'man-u', titulo: '“luck” sounds like “look”', explica: 'As in all the north of England, there’s no difference between the vowels in put and but: luck sounds like look.', ejemplos: [
        { palabra: 'luck', suena: 'like “look”', trampas: ['like “lack”', 'like “lock”'] },
        { palabra: 'cup', suena: 'with the short vowel of “put”', trampas: ['cahp', 'cap'] },
      ] },
      { id: 'man-a', titulo: 'Short “a” in bath and dance', explica: 'In the south of England, bath and dance have a long “ah”. In Manchester they have the short “a” of cat.', ejemplos: [
        { palabra: 'bath', suena: 'with the “a” of “cat”', trampas: ['bahth (long)', 'beth'] },
        { palabra: 'dance', suena: 'with the “a” of “pants”', trampas: ['dahnce (long)', 'dence'] },
        { palabra: 'glass', suena: 'with the “a” of “gas”', trampas: ['glahss (long)', 'gloss'] },
      ] },
      { id: 'man-eh', titulo: 'Open “eh” at the end', explica: 'The last vowel in letter, water or Manchester is open, almost “eh”. It’s one of the most typical Manc sounds.', ejemplos: [
        { palabra: 'Manchester', suena: 'Manchest-eh', trampas: ['Manchest-urr', 'Manchest-ee'] },
        { palabra: 'letter', suena: 'le’-eh', trampas: ['ledder', 'lettah (long a)'] },
        { palabra: 'happy', suena: 'happ-eh', trampas: ['happ-ay', 'hap'] },
      ] },
      { id: 'man-t', titulo: 'The “t” disappears', explica: 'A “t” in the middle or at the end becomes a little stop in the throat (a glottal stop): water → “wa’-eh”.', ejemplos: [
        { palabra: 'water', suena: 'wa’-eh', trampas: ['wodder', 'wat-ter'] },
        { palabra: 'butter', suena: 'bu’-eh', trampas: ['budder', 'boot-ter'] },
      ] },
      { id: 'man-sh', titulo: '“Shtreet”', explica: 'Many young Mancs say “s” almost like “sh” before “tr”: street → “shtreet”. Also, young people often say “th” as “f”: three → “free”.', ejemplos: [
        { palabra: 'street', suena: 'shtreet', trampas: ['sutreet', 'streeth'] },
        { palabra: 'three', suena: 'free', trampas: ['tree', 'sree'] },
      ] },
    ],
    gramatica: [
      { id: 'man-me', titulo: '“Me” for “my”', explica: 'In relaxed speech, “my” often sounds like “me”. You hear it all over the north of England.', ejemplos: [
        { local: 'I’ve lost me keys.', estandar: 'I’ve lost my keys.', trampas: ['Someone has lost my keys.', 'I’ve lost the keys for you.'] },
        { local: 'Me mam’s cooking tea.', estandar: 'My mum’s making dinner.', trampas: ['I’m making tea for my mum.', 'My mum is drinking tea.'] },
      ] },
      { id: 'man-was', titulo: '“We was”', explica: 'In popular speech “was” goes with every person: “we was”, “you was”.', ejemplos: [
        { local: 'We was dead late.', estandar: 'We were very late.', trampas: ['We were dead.', 'We will be late.'] },
      ] },
      { id: 'man-dead', titulo: '“Dead” means “very”', explica: '“Dead” before an adjective means “very”. Nobody died!', ejemplos: [
        { local: 'That film was dead good.', estandar: 'That film was very good.', trampas: ['That film was about a death.', 'That film was boring.'] },
        { local: 'I’m dead busy today.', estandar: 'I’m very busy today.', trampas: ['I’m tired of being busy.', 'I’m not busy today.'] },
      ] },
      { id: 'man-owt', titulo: '“Owt” and “nowt”', explica: '“Owt” means anything and “nowt” means nothing. Both are typical of the north.', ejemplos: [
        { local: 'I know nowt about it.', estandar: 'I don’t know anything about it.', trampas: ['I know a lot about it.', 'I know it now.'] },
        { local: 'Do you want owt from the shop?', estandar: 'Do you want anything from the shop?', trampas: ['Do you want to go out to the shop?', 'Is the shop open?'] },
      ] },
    ],
    palabras: [
      { palabra: 'our kid', significa: 'my brother or sister; also a very close friend', es: 'mi hermano o hermana; un amigo íntimo', ejemplo: 'I’m going to the match with our kid.', tambien: ['bir'] },
      { palabra: 'mither', significa: 'to annoy someone, to keep asking', es: 'dar la lata', ejemplo: 'Stop mithering me, I’m busy!', tambien: ['bir'] },
      { palabra: 'ginnel', significa: 'a narrow path between houses', es: 'callejón', ejemplo: 'Take the ginnel, it’s quicker.' },
      { palabra: 'barm', significa: 'a soft bread roll', es: 'panecillo blando', ejemplo: 'A chip barm, please.' },
      { palabra: 'buzzin’', significa: 'really happy, excited', es: 'contentísimo', ejemplo: 'I passed! I’m buzzin’!', tambien: ['new', 'dub', 'bel'] },
      { palabra: 'sound', significa: 'a good, reliable person', es: 'buena persona, de fiar', ejemplo: 'He’s sound, you’ll like him.', tambien: ['dub', 'bel'] },
      { palabra: 'scran', significa: 'food', es: 'comida', ejemplo: 'I’m starving, let’s get some scran.', tambien: ['edi', 'new'] },
      { palabra: 'bobbins', significa: 'rubbish, no good', es: 'una porquería', ejemplo: 'That match was bobbins.' },
      { palabra: 'hangin’', significa: 'disgusting', es: 'asqueroso', ejemplo: 'This milk’s gone off, it’s hangin’.', tambien: ['dub', 'edi', 'car'] },
      { palabra: 'mint', significa: 'great, excellent', es: 'genial', ejemplo: 'Your new trainers are mint.', tambien: ['new', 'nzl'] },
      { palabra: 'gaff', significa: 'house, home', es: 'casa', ejemplo: 'Come round to my gaff later.', tambien: ['dub', 'bel'] },
    ],
    frases: [
      { estandar: 'My brother is coming.', local: 'Our kid’s coming.', tambien: ['bir'] },
      { estandar: 'Stop annoying me.', local: 'Stop mithering me.', tambien: ['bir'] },
      { estandar: 'That’s really good.', local: 'That’s dead good.', tambien: ['new', 'bel', 'edi'] },
      { estandar: 'I’m so happy!', local: 'I’m buzzin’!', tambien: ['new', 'dub', 'bel'] },
      { estandar: 'That’s disgusting.', local: 'That’s hangin’.', tambien: ['dub', 'edi', 'car'] },
      { estandar: 'I don’t know anything about it.', local: 'I know nowt about it.', tambien: ['new'] },
      { estandar: 'Let’s get some food.', local: 'Let’s get some scran.', tambien: ['edi', 'new'] },
    ],
    muestras: [
      { id: 'man-1', archivo: 'acentos/man/man-1.mp3', quien: 'A Mancunian reading a sentence', texto: 'South Africa has a long tradition of alternative culture.', pista: 'Listen to the “u” in “culture” (like “put”) and its open last vowel.', autor: 'Mozilla Common Voice (anonymous speaker, “Manchester, Mancunian”)', licencia: 'CC0', enlace: CV },
      { id: 'man-2', archivo: 'acentos/man/man-2.mp3', quien: 'Peter Hook, bass player of Joy Division and New Order, from Salford', texto: 'Yes, he was very, I mean, he was very well read, Ian, and also I think that when Bernard and I met him, I think we felt quite yobbish compared to him, but the thing was that he had a love for music and he actually educated us very well. I mean, it was Ian, when everybody said we sounded like the Doors, and Bernard and I went, ‘Who were the Doors? Never heard of him.’', pista: 'A strong Manc accent: listen to the “u” sounds and the open endings.', autor: 'BBC Radio 4 (donated to Wikimedia Commons)', licencia: 'CC BY 3.0', enlace: COMMONS('Peter Hook BBC Radio4 Great Lives 6 May 2008 b00b4wty.flac') },
      { id: 'man-3', archivo: 'acentos/man/man-3.mp3', quien: 'Andy Votel, DJ from Manchester', texto: 'Hello, my name is Andy Votel. I’m a graphic designer, record collector and DJ from Manchester and Finders Keepers Records.', pista: 'Listen to how the words end.', autor: 'Kippelboy, on Wikimedia Commons', licencia: 'CC BY 4.0', enlace: COMMONS('Andy Votel voice.ogg') },
    ],
  },
  {
    id: 'dub', nombre: 'Dublin', acento: 'Dublin English', codigo: 'DUB', color: '#15803d', lat: 53.35, lon: -6.26,
    famoso: 'Shamrocks, the Book of Kells and St Patrick’s Day',
    intro: 'The capital of Ireland. Irish English has grammar that comes from the Irish language, and Dubliners are famous for their humour and their words.',
    sonidos: [
      { id: 'dub-th', titulo: '“th” becomes “t” or “d”', explica: 'Dubliners often say “th” with the tongue behind the teeth, so it sounds like “t” or “d”. It’s the easiest Dublin clue.', ejemplos: [
        { palabra: 'three', suena: 'tree', trampas: ['free', 'sree'] },
        { palabra: 'think', suena: 'tink', trampas: ['fink', 'sink'] },
        { palabra: 'that', suena: 'dat', trampas: ['vat', 'zat'] },
      ] },
      { id: 'dub-t', titulo: 'A soft, hissy “t”', explica: 'A “t” between vowels or at the end becomes soft, almost a hiss or an “h”.', ejemplos: [
        { palabra: 'what', suena: 'wha’h (soft hiss at the end)', trampas: ['wod', 'whatt (strong t)'] },
        { palabra: 'city', suena: 'ci-hy (soft t)', trampas: ['siddy', 'sitty (strong t)'] },
      ] },
      { id: 'dub-u', titulo: '“Dublin” with the “u” of “book”', explica: 'In traditional Dublin speech, the “u” in but and Dublin sounds like the “u” in put. Younger, middle-class Dubliners often don’t do this.', ejemplos: [
        { palabra: 'Dublin', suena: 'with the “u” of “book”: “Doob-lin”', trampas: ['Dahb-lin', 'Deb-lin'] },
        { palabra: 'but', suena: 'rhymes with “put”', trampas: ['baht', 'bet'] },
      ] },
      { id: 'dub-split', titulo: 'Vowels split in two', explica: 'In the traditional accent, some long vowels break into two parts: clean → “clee-yan”.', ejemplos: [
        { palabra: 'clean', suena: 'clee-yan', trampas: ['clin', 'clane'] },
        { palabra: 'school', suena: 'scoo-wul', trampas: ['skull', 'skole'] },
      ] },
      { id: 'dub-end', titulo: 'Losing the last consonant', explica: 'Groups of consonants at the end get shorter: find → “fine”, last → “lass”.', ejemplos: [
        { palabra: 'find', suena: 'fine', trampas: ['fint', 'fand'] },
        { palabra: 'last', suena: 'lass', trampas: ['lost', 'lust'] },
      ] },
    ],
    gramatica: [
      { id: 'dub-after', titulo: '“I’m after eating” = I have just eaten', explica: '“Be + after + -ing” means something has JUST happened. It comes from the Irish language. It does NOT mean “later”!', ejemplos: [
        { local: 'I’m after eating.', estandar: 'I have just eaten.', trampas: ['I’m going to eat later.', 'I’ll eat after you.'] },
        { local: 'She’s after spending a grand on her phone.', estandar: 'She has just spent a thousand euros on her phone.', trampas: ['She will spend a thousand euros later.', 'She wants to spend a lot of money.'] },
        { local: 'You’re after paying six hundred euros for that!', estandar: 'You have just paid six hundred euros for that!', trampas: ['You will pay six hundred euros after.', 'You should pay six hundred euros.'] },
      ] },
      { id: 'dub-doesbe', titulo: '“Does be” for things that happen often', explica: 'In popular Dublin speech, “do be” shows a habit: something that happens again and again.', ejemplos: [
        { local: 'He does be working every Saturday.', estandar: 'He works every Saturday (as a habit).', trampas: ['He is working this Saturday.', 'He worked last Saturday.'] },
      ] },
      { id: 'dub-soitis', titulo: '“…so it is”', explica: 'In Ireland, especially in the north, people repeat the subject and verb at the end to make a sentence stronger. You hear it in Dublin too.', ejemplos: [
        { local: 'It’s freezing, so it is.', estandar: 'It’s really freezing.', trampas: ['So, is it freezing?', 'It was freezing, but not now.'] },
        { local: 'I told him, so I did.', estandar: 'I really did tell him.', trampas: ['So I told him what to do.', 'I didn’t tell him.'] },
      ] },
      { id: 'dub-amnt', titulo: '“Amn’t I?” and “ye”', explica: 'Irish English says “amn’t I?” instead of “aren’t I?”, and “ye” or “yous” for “you” (plural).', ejemplos: [
        { local: 'I’m invited too, amn’t I?', estandar: 'I’m invited too, aren’t I?', trampas: ['I’m not invited, am I?', 'Am I inviting you?'] },
        { local: 'Are ye coming out tonight?', estandar: 'Are you (all) coming out tonight?', trampas: ['Is he coming out tonight?', 'Did you come out last night?'] },
      ] },
    ],
    palabras: [
      { palabra: 'grand', significa: 'fine, OK', es: 'bien, vale', ejemplo: 'Don’t worry, I’m grand.', tambien: ['bel'] },
      { palabra: 'the craic', significa: 'fun, a good time, news', es: 'el buen rollo; las novedades', ejemplo: 'What’s the craic? Are you coming out?', tambien: ['bel'] },
      { palabra: 'gas', significa: 'very funny', es: 'gracioso', ejemplo: 'Your brother is gas!' },
      { palabra: 'deadly', significa: 'great, excellent', es: 'genial', ejemplo: 'The concert was deadly.' },
      { palabra: 'your man', significa: 'that man (the one we are talking about)', es: 'ese hombre', ejemplo: 'Your man at the bar keeps looking at us.', tambien: ['bel'] },
      { palabra: 'the jacks', significa: 'the toilet', es: 'el baño', ejemplo: 'Where’s the jacks?' },
      { palabra: 'press', significa: 'a kitchen cupboard', es: 'armario de cocina', ejemplo: 'The cups are in the press.', tambien: ['bel', 'edi'] },
      { palabra: 'yoke', significa: 'a thing, a gadget', es: 'cosa, chisme', ejemplo: 'Pass me that yoke there.', tambien: ['bel'] },
      { palabra: 'the messages', significa: 'the shopping', es: 'la compra', ejemplo: 'I have to do the messages.', tambien: ['edi', 'bel'] },
      { palabra: 'eejit', significa: 'a silly person (friendly)', es: 'tonto (cariñoso)', ejemplo: 'Ah, you eejit, you forgot your keys!', tambien: ['bel', 'edi'] },
      { palabra: 'giving out', significa: 'complaining, telling someone off', es: 'quejarse, echar la bronca', ejemplo: 'My mam was giving out to me for being late.', tambien: ['bel'] },
      { palabra: 'banjaxed', significa: 'broken, ruined', es: 'roto', ejemplo: 'My phone is banjaxed.', tambien: ['bel'] },
      { palabra: 'Story?', significa: 'Hi, how are things?', es: '¿qué tal?', ejemplo: 'Story, bud? Long time no see.' },
    ],
    frases: [
      { estandar: 'Don’t worry, I’m fine.', local: 'Ah, I’m grand.', tambien: ['bel'] },
      { estandar: 'How are things? What’s new?', local: 'What’s the craic?', tambien: ['bel'] },
      { estandar: 'I have just eaten.', local: 'I’m after eating.', tambien: ['bel'] },
      { estandar: 'That’s really funny.', local: 'That’s gas.' },
      { estandar: 'Where’s the toilet?', local: 'Where’s the jacks?' },
      { estandar: 'She was telling me off.', local: 'She was giving out to me.', tambien: ['bel'] },
      { estandar: 'It’s really freezing.', local: 'It’s freezing, so it is.', tambien: ['bel', 'edi'] },
    ],
    muestras: [
      { id: 'dub-1', archivo: 'acentos/dub/dub-1.mp3', quien: 'A Dubliner chatting with a friend', texto: '… my girlfriend’s after spending like over a grand on Candy Crush …', pista: 'Listen for “after spending” (= has just spent) and “a grand” (= a thousand).', autor: 'Edinburgh International Accents of English Corpus (EdAcc), University of Edinburgh (edited: one name silenced)', licencia: 'CC BY-SA 4.0', enlace: EDACC },
      { id: 'dub-2', archivo: 'acentos/dub/dub-2.mp3', quien: 'The same Dubliner', texto: '… you’ve after paying six hundred euros for that …', pista: 'Typical Irish grammar: “after paying” = has just paid.', autor: 'EdAcc, University of Edinburgh', licencia: 'CC BY-SA 4.0', enlace: EDACC },
      { id: 'dub-3', archivo: 'acentos/dub/dub-3.mp3', quien: 'Someone from south Dublin (a newer, softer accent)', texto: '… it is always like a Aldi next to a SuperValu to a Lidl …', pista: 'Compare: the newer Dublin accent is softer and says the “r” clearly.', autor: 'EdAcc, University of Edinburgh', licencia: 'CC BY-SA 4.0', enlace: EDACC },
    ],
  },
  {
    id: 'aus', nombre: 'Australia', acento: 'Australian English (Strine)', codigo: 'AUS', color: '#c2410c', lat: -33.87, lon: 151.21,
    famoso: 'The Sydney Opera House, kangaroos and surf',
    intro: 'A whole continent, but the accent is quite similar from Sydney to Perth. Australians love shortening words, and their sentences often go up at the end.',
    sonidos: [
      { id: 'aus-ai', titulo: '“day” sounds close to “die”', explica: 'The vowel in day, mate and today moves towards “eye”. To British ears, “today” can sound like “to die”.', ejemplos: [
        { palabra: 'mate', suena: 'mite', trampas: ['met', 'meet'] },
        { palabra: 'today', suena: 'to-die', trampas: ['to-dee', 'to-doy'] },
        { palabra: 'day', suena: 'dye', trampas: ['dee', 'deh'] },
      ] },
      { id: 'aus-d', titulo: '“t” between vowels sounds like a quick “d”', explica: 'Like in American English, a “t” between vowels becomes a quick “d”: water → “wor-da”. “Latter” and “ladder” sound the same.', ejemplos: [
        { palabra: 'water', suena: 'wor-da', trampas: ['wa’-eh', 'wat-ter'] },
        { palabra: 'better', suena: 'bedda', trampas: ['be’-eh', 'bet-ter'] },
        { palabra: 'a lot of', suena: 'a lodda', trampas: ['a lorra', 'a lot-tof'] },
      ] },
      { id: 'aus-r', titulo: 'No “r” at the end', explica: 'Like in England, the “r” after a vowel is not said: car → “cah”, here → “hee-uh”.', ejemplos: [
        { palabra: 'car', suena: 'cah', trampas: ['carr (strong r)', 'cay'] },
        { palabra: 'here', suena: 'hee-uh', trampas: ['heerr', 'hay'] },
      ] },
      { id: 'aus-tune', titulo: 'Statements that sound like questions', explica: 'Many Australians make their voice go up at the end of a normal sentence, as if asking a question. It means “are you following me?”, not “I’m not sure”.', ejemplos: [
        { palabra: 'We went to the beach.', suena: 'voice up at the end, but it’s not a question', trampas: ['voice down: it’s a complaint', 'it’s a real question'] },
      ] },
      { id: 'aus-ee', titulo: '“see” and “two” glide', explica: 'The vowels in see and two are not one pure sound: they glide, “suh-ee”, and the “oo” in two is said with the tongue more to the front.', ejemplos: [
        { palabra: 'see', suena: 'suh-ee', trampas: ['say', 'sih'] },
        { palabra: 'two', suena: 'tew (oo said at the front)', trampas: ['toe', 'tuh'] },
      ] },
    ],
    gramatica: [
      { id: 'aus-o', titulo: 'Shortening words with -o and -ie', explica: 'Australians shorten lots of words and add -o or -ie: afternoon → arvo, breakfast → brekkie, sunglasses → sunnies. It’s the most typical Aussie habit.', ejemplos: [
        { local: 'Let’s have brekkie at the servo.', estandar: 'Let’s have breakfast at the petrol station.', trampas: ['Let’s have a break at the service.', 'Let’s serve breakfast.'] },
        { local: 'See you this arvo.', estandar: 'See you this afternoon.', trampas: ['See you this evening at the barbecue.', 'See you tomorrow morning.'] },
        { local: 'Grab your sunnies.', estandar: 'Take your sunglasses.', trampas: ['Go out in the sun.', 'Take your Sunday clothes.'] },
      ] },
      { id: 'aus-but', titulo: '“…but” at the end of a sentence', explica: 'In parts of Australia, “but” at the end means “though” or “however”.', ejemplos: [
        { local: 'It was cold. Good fun, but.', estandar: 'It was cold. It was good fun, though.', trampas: ['It was cold, but it wasn’t fun.', 'It was cold and boring.'] },
      ] },
      { id: 'aus-eh', titulo: '“…eh?” to check', explica: '“Eh?” at the end asks the listener to agree, like “right?”.', ejemplos: [
        { local: 'Nice day, eh?', estandar: 'It’s a nice day, isn’t it?', trampas: ['What did you say?', 'Is it a nice day tomorrow?'] },
      ] },
      { id: 'aus-not', titulo: '“Not bad” = very good', explica: 'Australians often say something positive with a negative: “not bad” or “you’re not wrong” mean “very good” and “you’re totally right”.', ejemplos: [
        { local: 'That pie wasn’t bad at all.', estandar: 'That pie was really good.', trampas: ['That pie was a bit bad.', 'That pie was terrible.'] },
        { local: 'You’re not wrong!', estandar: 'You’re absolutely right!', trampas: ['You’re a bit wrong.', 'You’re not right.'] },
      ] },
    ],
    palabras: [
      { palabra: 'arvo', significa: 'afternoon', es: 'la tarde', ejemplo: 'See you this arvo, mate.', tambien: ['nzl'] },
      { palabra: 'brekkie', significa: 'breakfast', es: 'desayuno', ejemplo: 'Let’s grab some brekkie at the servo.', tambien: ['nzl'] },
      { palabra: 'servo', significa: 'petrol station', es: 'gasolinera', ejemplo: 'Pull in at the next servo.' },
      { palabra: 'barbie', significa: 'barbecue', es: 'barbacoa', ejemplo: 'Come over this arvo, we’re having a barbie.', tambien: ['nzl'] },
      { palabra: 'thongs', significa: 'flip-flops (in the UK and US it’s underwear!)', es: 'chanclas', ejemplo: 'Don’t forget your thongs for the beach.' },
      { palabra: 'doona', significa: 'a duvet', es: 'edredón nórdico', ejemplo: 'It’s cold, grab another doona.' },
      { palabra: 'ute', significa: 'a small truck with an open back', es: 'camioneta pick-up (con caja abierta)', ejemplo: 'Chuck the bikes in the back of the ute.', tambien: ['nzl'] },
      { palabra: 'smoko', significa: 'a short break at work', es: 'descanso del trabajo', ejemplo: 'Let’s finish this before smoko.', tambien: ['nzl'] },
      { palabra: 'hard yakka', significa: 'hard work', es: 'trabajo duro', ejemplo: 'Building that fence was hard yakka.', tambien: ['nzl'] },
      { palabra: 'fair dinkum', significa: 'real, true; also “really?”', es: 'auténtico; ¿en serio?', ejemplo: 'He’s a fair dinkum hero.', tambien: ['nzl'] },
      { palabra: 'no worries', significa: 'no problem, you’re welcome', es: 'no pasa nada; de nada', ejemplo: '“Thanks for the lift this arvo.” “No worries.”', tambien: ['nzl'] },
      { palabra: 'heaps', significa: 'a lot, very much', es: 'mucho', ejemplo: 'Thanks heaps for your help.', tambien: ['nzl'] },
    ],
    frases: [
      { estandar: 'See you this afternoon.', local: 'See you this arvo.', tambien: ['nzl'] },
      { estandar: 'No problem.', local: 'No dramas, mate.', tambien: ['nzl'] },
      { estandar: 'Thanks a lot.', local: 'Thanks heaps.', tambien: ['nzl'] },
      { estandar: 'Let’s have a barbecue this afternoon.', local: 'Let’s have a barbie this arvo.', tambien: ['nzl'] },
      { estandar: 'Everything will be fine.', local: 'She’ll be right.', tambien: ['nzl'] },
      { estandar: 'We stopped at the petrol station.', local: 'We stopped at the servo.' },
    ],
    muestras: [
      { id: 'aus-1', archivo: 'acentos/aus/aus-1.mp3', quien: 'Carmen Lawrence, politician from Western Australia', texto: 'Hello, my name is Carmen Lawrence. I’m a former politician, former Premier of Western Australia, a Minister in the Keating Government and now an academic at UWA. I was born in the Northern Wheatbelt of Western Australia and have spent most of my life here.', pista: 'Listen to the vowels in words with “a” and “ay”.', autor: 'Andy Mabbett, on Wikimedia Commons', licencia: 'CC BY-SA 4.0', enlace: COMMONS('Carmen Lawrence voice.flac') },
      { id: 'aus-2', archivo: 'acentos/aus/aus-2.mp3', quien: 'An Australian saying an old expression', texto: 'A few roos loose in the top paddock.', pista: '“Roos” = kangaroos. It means someone is a bit crazy.', autor: 'Commander Keane, on Wikimedia Commons', licencia: 'CC BY-SA 4.0', enlace: COMMONS('EN-AU ck1 a few roos loose in the top paddock.ogg') },
      { id: 'aus-3', archivo: 'acentos/aus/aus-3.mp3', quien: 'Alan Coates, from Sydney', texto: 'Hello, my name is Alan Coates. I come from Sydney, Australia. I’m a semi-retired medical oncologist and biostatistician with a particular interest in clinical trials in early breast cancer. As a retirement hobby, I ring church bells and I’ve developed quite an interest in birdwatching.', pista: 'He says where he comes from: listen to “Australia”.', autor: 'Wittylama, on Wikimedia Commons', licencia: 'CC BY-SA 4.0', enlace: COMMONS('Alan Coates voice.flac') },
    ],
  },
  ...SITIOS_NUEVOS,
  ...SITIOS_MAS,
  ...SITIOS_ASIA,
];

export const sitioPorId = (id: string): Sitio | undefined => SITIOS.find((s) => s.id === id);
