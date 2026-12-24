// Singapur y Filipinas, sitios completos desde el 24/12/2026 (Adam: «pasa Singapur y Filipinas a sitio completo con juegos»).
// Sus voces son de Common Voice (CC0) y cada persona lee frases distintas: por eso no salen en «The same sentence» ni en
// «Odd one out», que necesitan la misma frase leída en todos los sitios. El resto de juegos, sí.
import type { Muestra, Sitio } from './datos';
import { muestraDeVoz, VOCES } from './voces';

const lee = (voz: string, n: number, quien: string, pista: string): Muestra => ({ ...muestraDeVoz(VOCES.find((v) => v.id === voz)!, n, quien), pista });

export const SITIOS_ASIA: Sitio[] = [
  {
    id: 'sgp', nombre: 'Singapore', acento: 'Singapore English (Singlish)', codigo: 'SGP', color: '#9d174d', lat: 1.35, lon: 103.8,
    famoso: 'Marina Bay, spotless streets and street food',
    intro: 'English is one of four official languages, with Malay, Mandarin and Tamil, and it’s the one everybody shares. With friends, people switch to Singlish, which mixes all of them.',
    sonidos: [
      { id: 'sgp-final', titulo: 'The last consonants are cut', explica: 'When a word ends in two consonants and the last one is “t” or “d”, it often disappears: cold → “col”, just → “jus”.', ejemplos: [
        { palabra: 'cold', suena: 'close to “coal”', trampas: ['close to “called”', 'close to “cooled”'] },
        { palabra: 'just', suena: 'jus (no “t”)', trampas: ['jut (no “s”)', 'just-uh (two beats)'] },
      ] },
      { id: 'sgp-th', titulo: '“th” becomes “t”, “d” or “f”', explica: 'At the start of a word it’s often “t” or “d”. At the end it’s often “f”.', ejemplos: [
        { palabra: 'three', suena: 'close to “tree”', trampas: ['close to “sree”', 'close to “zree”'] },
        { palabra: 'teeth', suena: 'close to “teef”', trampas: ['close to “tease”', 'close to “teach”'] },
      ] },
      { id: 'sgp-largas', titulo: 'Long and short vowels can be the same', explica: 'Pairs like “bit” and “beat”, or “pull” and “pool”, can sound the same, as they often do for Spanish speakers.', ejemplos: [
        { palabra: 'bit', suena: 'like “beat”', trampas: ['like “bet”', 'like “bat”'] },
        { palabra: 'pull', suena: 'like “pool”', trampas: ['like “pole”', 'like “pal”'] },
      ] },
      { id: 'sgp-ritmo', titulo: 'Every syllable counts', explica: 'The rhythm is quick and even, with no long and short beats. In Britain, some syllables almost disappear.', ejemplos: [
        { palabra: 'comfortable', suena: 'com-for-ta-ble (four even beats)', trampas: ['cumf-tuh-bl (three beats)', 'cumf-bl (two beats)'] },
      ] },
      { id: 'sgp-pura', titulo: 'Pure vowels in day and go', explica: 'The vowels in day and go usually stay still: “deh” and “goh”. They don’t move as they do in England.', ejemplos: [
        { palabra: 'go', suena: 'goh (one pure sound)', trampas: ['gow', 'goo'] },
      ] },
    ],
    gramatica: [
      { id: 'sgp-already', titulo: '“already” for things that are finished', explica: 'In Singlish the verb often doesn’t change. “Already” at the end tells you it has happened, as in Chinese.', ejemplos: [
        { local: 'He go home already.', estandar: 'He’s already gone home.', trampas: ['He’s going home soon.', 'He always goes home early.'] },
        { local: 'I eat already.', estandar: 'I’ve already eaten.', trampas: ['I’m going to eat now.', 'I always eat a lot.'] },
      ] },
      { id: 'sgp-can', titulo: '“Can” is a whole answer', explica: 'You can ask “Can or not?” and answer just “Can!” or “Cannot!”.', ejemplos: [
        { local: '“Six o’clock, can or not?”', estandar: 'Is six o’clock OK for you?', trampas: ['Is it six o’clock already?', 'Did you come at six o’clock?'] },
        { local: '“Can you help me?” “Can!”', estandar: '“Can you help me?” “Yes, of course!”', trampas: ['“Can you help me?” “Maybe later.”', '“Can you help me?” “Who, me?”'] },
      ] },
      { id: 'sgp-isit', titulo: '“…, is it?” for every question tag', explica: 'In standard English the tag changes: aren’t you?, doesn’t she? In Singlish, “is it?” never changes, and it’s often a real question.', ejemplos: [
        { local: 'You’re coming, is it?', estandar: 'So, are you coming?', trampas: ['Where are you coming from?', 'Why aren’t you coming?'] },
      ] },
      { id: 'sgp-be', titulo: 'No “is” or “are”', explica: 'In Singlish, people often leave out the verb “be” before an adjective.', ejemplos: [
        { local: 'This soup very nice.', estandar: 'This soup is very nice.', trampas: ['Is this soup very nice?', 'This soup isn’t very nice.'] },
      ] },
    ],
    palabras: [
      { palabra: '…lah', significa: 'a small word at the end that makes a sentence friendlier or stronger', es: 'coletilla, como «¡hombre!»', ejemplo: 'Don’t worry lah, it’s fine.' },
      { palabra: 'shiok', significa: 'really good, delicious', es: 'buenísimo', ejemplo: 'This chicken rice is so shiok!' },
      { palabra: 'chope', significa: 'to keep a seat, often with a packet of tissues', es: 'guardar sitio', ejemplo: 'Can you chope a table for us?' },
      { palabra: 'kiasu', significa: 'afraid of missing out or losing to others', es: 'que no quiere quedarse atrás', ejemplo: 'He came two hours early to be first. So kiasu!' },
      { palabra: 'makan', significa: 'to eat; food', es: 'comer; comida', ejemplo: 'I’m hungry. Let’s go makan!' },
      { palabra: 'kopi', significa: 'strong local coffee, usually with sweet condensed milk', es: 'café fuerte con leche condensada', ejemplo: 'Two cups of kopi, please.' },
      { palabra: 'hawker centre', significa: 'a big covered area with lots of cheap food stalls', es: 'recinto de puestos de comida', ejemplo: 'We had lunch at the hawker centre.' },
      { palabra: 'void deck', significa: 'the open space under a block of flats', es: 'planta baja abierta de un edificio', ejemplo: 'The children are playing at the void deck.' },
      { palabra: 'blur', significa: 'confused, not knowing what’s going on', es: 'despistado, empanado', ejemplo: 'Sorry, I didn’t sleep well. I’m very blur today.' },
      { palabra: 'alamak!', significa: 'oh no!', es: '¡madre mía!, ¡ay, no!', ejemplo: 'Alamak, I missed the bus!' },
      { palabra: 'HDB', significa: 'a flat built by the government (most people live in one)', es: 'piso de protección oficial', ejemplo: 'They live in an HDB near the park.' },
      { palabra: 'ang bao', significa: 'a red envelope with money inside, given as a present', es: 'sobre rojo con dinero', ejemplo: 'Grandma gave me an ang bao for Chinese New Year.', tambien: ['phl'] },
    ],
    frases: [
      { estandar: 'This is delicious!', local: 'Wah, so shiok!' },
      { estandar: 'Is that possible?', local: 'Can or not?' },
      { estandar: 'Keep a table for us.', local: 'Chope a table for us.' },
      { estandar: 'Oh no, I forgot my keys!', local: 'Alamak, I forgot my keys!' },
      { estandar: 'Let’s go and eat.', local: 'Let’s go makan.' },
      { estandar: 'He’s already gone home.', local: 'He go home already.' },
      { estandar: 'Relax, there’s no problem.', local: 'Relax lah, no problem.' },
    ],
    muestras: [
      lee('sgp-a', 201, 'A man with a Singaporean accent reading a sentence', 'Listen to the rhythm: are all the syllables more or less the same length?'),
      lee('sgp-b', 202, 'A woman with a Singaporean accent reading a sentence', 'Listen to the ends of the words: can you hear every last consonant?'),
      lee('sgp-c', 201, 'A young man with a Singaporean accent reading a sentence', 'Listen to “three”: is it closer to “tree”?'),
    ],
  },
  {
    id: 'phl', nombre: 'The Philippines', acento: 'Philippine English', codigo: 'PHL', color: '#0369a1', lat: 13.5, lon: 122,
    famoso: 'More than 7,000 islands and very colourful jeepneys',
    intro: 'English and Filipino are both official. The USA governed the islands for almost fifty years, so the English here is closer to American than to British. Before that they were Spanish, and hundreds of words still are!',
    sonidos: [
      { id: 'phl-f', titulo: '“f” and “p” can change places', explica: 'Most Philippine languages had no “f” of their own, so some people say “p” instead. Many others say a clear “f”.', ejemplos: [
        { palabra: 'family', suena: 'close to “pamily”', trampas: ['close to “vamily”', 'close to “thamily”'] },
        { palabra: 'coffee', suena: 'close to “coppee”', trampas: ['close to “covvee”', 'close to “cothee”'] },
      ] },
      { id: 'phl-v', titulo: '“v” sounds like “b”', explica: 'For some people very sounds like “bery”, just as in Spanish.', ejemplos: [
        { palabra: 'very', suena: 'close to “berry”', trampas: ['close to “wary”', 'close to “ferry”'] },
      ] },
      { id: 'phl-th', titulo: '“th” becomes “t” or “d”', explica: 'think can sound like “tink”, and that like “dat”.', ejemplos: [
        { palabra: 'think', suena: 'close to “tink”', trampas: ['close to “sink”', 'close to “fink”'] },
        { palabra: 'that', suena: 'close to “dat”', trampas: ['close to “zat”', 'close to “vat”'] },
      ] },
      { id: 'phl-r', titulo: 'You can hear every “r”', explica: 'As in the USA, the “r” in car and water is said.', ejemplos: [
        { palabra: 'car', suena: 'carr (you hear the r)', trampas: ['cah', 'cay'] },
      ] },
      { id: 'phl-i', titulo: '“ship” and “sheep” can be the same', explica: 'Many people use one “i” sound for both, as Spanish speakers often do.', ejemplos: [
        { palabra: 'ship', suena: 'like “sheep”', trampas: ['like “shop”', 'like “shape”'] },
      ] },
    ],
    gramatica: [
      { id: 'phl-open', titulo: 'You “open” and “close” the light', explica: 'Filipino uses the same verb for a door, a light or a TV, so many people “open” and “close” them in English too.', ejemplos: [
        { local: 'Open the light, please.', estandar: 'Turn on the light, please.', trampas: ['Clean the light, please.', 'Open the window, please.'] },
        { local: 'Close the TV.', estandar: 'Turn off the TV.', trampas: ['Sit near the TV.', 'Turn the TV down.'] },
      ] },
      { id: 'phl-ahead', titulo: '“I’ll go ahead” to say goodbye', explica: 'It’s the polite way to leave before other people. Elsewhere it means that you go in front, or that you start.', ejemplos: [
        { local: 'It’s late. I’ll go ahead.', estandar: 'It’s late. I’m leaving now. Bye!', trampas: ['It’s late. I’ll walk in front of you.', 'It’s late. Let’s start now.'] },
      ] },
      { id: 'phl-while', titulo: '“For a while” is very short', explica: 'On the phone, “For a while, please” asks you to wait a moment. In standard English, “for a while” is quite a long time.', ejemplos: [
        { local: 'For a while, please.', estandar: 'One moment, please.', trampas: ['Please come back another day.', 'You’ll have to wait for hours.'] },
      ] },
    ],
    palabras: [
      { palabra: 'CR', significa: 'a toilet, at home or in public (short for “comfort room”)', es: 'baño, aseo', ejemplo: 'Excuse me, where’s the CR?' },
      { palabra: 'gimmick', significa: 'a night out with friends (a bit old-fashioned now)', es: 'salida con amigos', ejemplo: 'We have a gimmick on Friday. Are you coming?' },
      { palabra: 'jeepney', significa: 'a long, painted jeep that works as a bus', es: 'jeep pintado que hace de guagua', ejemplo: 'We took a jeepney to the market.' },
      { palabra: 'merienda', significa: 'a snack in the morning or the afternoon (yes, the same word!)', es: 'merienda, también a media mañana', ejemplo: 'We had banana cake for merienda.' },
      { palabra: 'barkada', significa: 'your group of friends', es: 'pandilla', ejemplo: 'I’m going to the beach with my barkada.' },
      { palabra: 'kilig', significa: 'the butterflies you feel when something is romantic', es: 'mariposas en el estómago', ejemplo: 'When he took her hand, I felt so kilig!' },
      { palabra: 'pasalubong', significa: 'a present you bring home from a trip', es: 'regalo que se trae de un viaje', ejemplo: 'Dad brought pasalubong for everyone.' },
      { palabra: 'carnap', significa: 'to steal a car', es: 'robar un coche', ejemplo: 'They tried to carnap his new van.' },
      { palabra: 'balikbayan', significa: 'a Filipino who comes home after living abroad', es: 'filipino que vuelve del extranjero', ejemplo: 'My aunt is a balikbayan from Canada.' },
      { palabra: 'ref', significa: 'a fridge', es: 'nevera', ejemplo: 'Put the milk in the ref.' },
      { palabra: 'sari-sari store', significa: 'a tiny shop in somebody’s house', es: 'tiendita en una casa', ejemplo: 'Buy some eggs at the sari-sari store.' },
      { palabra: 'kuya', significa: 'older brother; also a polite way to speak to a man, like a driver or a seller', es: 'hermano mayor; trato amable a un hombre', ejemplo: 'Kuya, how much is this?' },
    ],
    frases: [
      { estandar: 'Where’s the toilet, please?', local: 'Where’s the CR, please?' },
      { estandar: 'Turn on the light, please.', local: 'Open the light, please.', tambien: ['sgp', 'can'] },
      { estandar: 'One moment, please.', local: 'For a while, please.' },
      { estandar: 'It’s late. I’m leaving now. Bye!', local: 'It’s late, guys. I’ll go ahead. Bye!' },
      { estandar: 'Put the juice in the fridge.', local: 'Put the juice in the ref.' },
      { estandar: 'I’m having dinner with my friends.', local: 'I’m having dinner with my barkada.' },
      { estandar: 'I’ll bring you a present from my trip.', local: 'I’ll bring you some pasalubong.' },
    ],
    muestras: [
      lee('phl-a', 201, 'A woman with a Filipino accent reading a sentence', 'Listen to the “r” in “other” and “interests”: can you hear it?'),
      lee('phl-b', 201, 'A man with a Filipino accent reading a sentence', 'Listen to the “th” in “They” and “the”: is it closer to a “d”?'),
      lee('phl-c', 201, 'A man with a Filipino accent reading a sentence', 'Listen to the rhythm: are all the syllables more or less the same length?'),
    ],
  },
];
