// Los cuatro sitios que se sumaron el 23/12/2026 (idea «More places»): Edimburgo, Belfast, Newcastle y Cardiff.
// Rasgos conocidos y descritos en la bibliografía de docs/loop-acentos/rasgos.md. Sus voces son las de VCTK (voces.ts).
import type { Muestra, Sitio, SitioId } from './datos';
import { muestraDeVoz, vocesDe } from './voces';

/** Tres frases de las comunes, alternando las voces del sitio. */
function leidas(sitio: SitioId, quien: string, frases: [number, number, number]): Muestra[] {
  const voces = vocesDe(sitio);
  return frases.map((n, i) => muestraDeVoz(voces[i % voces.length], n, quien));
}

export const SITIOS_NUEVOS: Sitio[] = [
  {
    id: 'edi', nombre: 'Edinburgh', acento: 'Scottish English', codigo: 'EDI', color: '#7e22ce', lat: 55.95, lon: -3.19,
    famoso: 'The castle on the rock, bagpipes and a huge arts festival',
    intro: 'The capital of Scotland. People here speak English with a Scottish accent and mix in words from Scots, a sister language of English.',
    sonidos: [
      { id: 'edi-r', titulo: 'You can hear every “r”', explica: 'Unlike most of England, Scots say the “r” at the end of a word and before a consonant. Sometimes it’s a quick tap, like the “r” in the Spanish word “pero”.', ejemplos: [
        { palabra: 'car', suena: 'carr (you hear the r)', trampas: ['cah', 'cay'] },
        { palabra: 'girl', suena: 'girrl (you hear the r)', trampas: ['gell', 'goil'] },
      ] },
      { id: 'edi-oo', titulo: '“look” and “Luke” are the same', explica: 'In most accents, the vowels in good and food are different. In Scotland they’re the same: short, and said at the front of the mouth.', ejemplos: [
        { palabra: 'look', suena: 'like “Luke”', trampas: ['like “lock”', 'like “luck”'] },
        { palabra: 'pull', suena: 'like “pool”', trampas: ['like “pole”', 'like “pal”'] },
      ] },
      { id: 'edi-pura', titulo: 'Pure vowels in day and go', explica: 'In most of England, the vowels in day and go move while you say them. In Scotland they stay still: “deh”, “goh”.', ejemplos: [
        { palabra: 'day', suena: 'deh (one pure sound)', trampas: ['die', 'doy'] },
        { palabra: 'go', suena: 'goh (one pure sound)', trampas: ['gow', 'goo'] },
      ] },
      { id: 'edi-wh', titulo: '“wh” with a breath', explica: 'Many Scots, above all older people, say “wh” like “hw”. So which and witch sound different.', ejemplos: [
        { palabra: 'which', suena: 'hwitch', trampas: ['vitch', 'fitch'] },
        { palabra: 'white', suena: 'hwite', trampas: ['vite', 'fite'] },
      ] },
      { id: 'edi-ch', titulo: 'The “ch” in loch', explica: '“Loch” means lake. Its “ch” is like a soft Spanish “j”.', ejemplos: [
        { palabra: 'loch', suena: 'like “loj” in Spanish', trampas: ['lotch', 'losh'] },
      ] },
    ],
    gramatica: [
      { id: 'edi-needs', titulo: '“It needs washed”', explica: 'After “need”, Scots often use the past participle, with no “to be”.', ejemplos: [
        { local: 'The car needs washed.', estandar: 'The car needs to be washed.', trampas: ['The car has been washed.', 'I need to buy a new car.'] },
        { local: 'My hair needs cut.', estandar: 'My hair needs to be cut.', trampas: ['I have cut my hair.', 'I don’t need to cut my hair.'] },
      ] },
      { id: 'edi-nae', titulo: '“-nae” for “-n’t”', explica: 'In Scots, the negative ending is “-nae”: didnae, cannae, wasnae.', ejemplos: [
        { local: 'I cannae hear you.', estandar: 'I can’t hear you.', trampas: ['I can hear you.', 'I didn’t hear you.'] },
        { local: 'She didnae tell me.', estandar: 'She didn’t tell me.', trampas: ['She told me.', 'She doesn’t tell me.'] },
      ] },
      { id: 'edi-ing', titulo: '“I’m needing…”', explica: 'Scots use “-ing” with verbs that normally don’t have it, like need or want.', ejemplos: [
        { local: 'I’m needing a cup of tea.', estandar: 'I need a cup of tea.', trampas: ['I’m making a cup of tea.', 'I needed a cup of tea.'] },
      ] },
    ],
    palabras: [
      { palabra: 'wee', significa: 'small, little', es: 'pequeño', ejemplo: 'Would you like a wee biscuit?', tambien: ['bel'] },
      { palabra: 'aye', significa: 'yes', es: 'sí', ejemplo: 'Aye, that’s right.', tambien: ['bel', 'new', 'man'] },
      { palabra: 'ken', significa: 'to know', es: 'saber, conocer', ejemplo: 'I dinnae ken where he is.' },
      { palabra: 'bairn', significa: 'a child', es: 'niño, niña', ejemplo: 'The bairns are playing outside.', tambien: ['new'] },
      { palabra: 'dreich', significa: 'grey, wet and miserable (weather)', es: 'gris y lluvioso', ejemplo: 'What a dreich day!', tambien: ['bel'] },
      { palabra: 'barry', significa: 'great, excellent (Edinburgh slang)', es: 'genial', ejemplo: 'We had a barry time at the beach.' },
      { palabra: 'outwith', significa: 'outside, not in', es: 'fuera de', ejemplo: 'Please don’t call outwith office hours.' },
      { palabra: 'piece', significa: 'a sandwich', es: 'bocadillo', ejemplo: 'I’ve got a jam piece for my lunch.', tambien: ['bel'] },
      { palabra: 'glaikit', significa: 'silly, not paying attention', es: 'atontado', ejemplo: 'Don’t just stand there looking glaikit!', tambien: ['bel'] },
      { palabra: 'scunnered', significa: 'fed up', es: 'harto', ejemplo: 'I’m scunnered with this rain.', tambien: ['bel'] },
      { palabra: 'the messages', significa: 'the shopping', es: 'la compra', ejemplo: 'I’m away to get the messages.', tambien: ['dub', 'bel'] },
    ],
    frases: [
      { estandar: 'I don’t know.', local: 'I dinnae ken.' },
      { estandar: 'The windows need to be cleaned.', local: 'The windows need cleaned.', tambien: ['bel', 'new'] },
      { estandar: 'What horrible, wet weather!', local: 'It’s awfy dreich!' },
      { estandar: 'Yes, just a little one, please.', local: 'Aye, just a wee one.', tambien: ['bel'] },
      { estandar: 'I can’t do it.', local: 'I cannae do it.' },
      { estandar: 'Where do you live?', local: 'Where dae ye stay?' },
      { estandar: 'We had a great time.', local: 'We had a barry time.' },
    ],
    muestras: leidas('edi', 'Someone from Edinburgh reading a sentence', [2, 5, 9]),
  },
  {
    id: 'bel', nombre: 'Belfast', acento: 'Belfast English', codigo: 'BEL', color: '#0e7490', lat: 54.6, lon: -5.93,
    famoso: 'The Titanic was built here',
    intro: 'The capital of Northern Ireland. The accent mixes Irish and Scottish sounds, and its tune often goes up at the end of the sentence, even when it isn’t a question.',
    sonidos: [
      { id: 'bel-ow', titulo: '“now” is the big clue', explica: 'The vowel in now, house and about moves to the front of the mouth. To other people it sounds almost like “nigh” or “noy”.', ejemplos: [
        { palabra: 'now', suena: 'almost “nigh”', trampas: ['noo', 'naw'] },
        { palabra: 'house', suena: 'almost “hoyse”', trampas: ['hoose', 'hahs'] },
      ] },
      { id: 'bel-ay', titulo: 'Day and face split in two', explica: 'Before a consonant, the vowel in face or late breaks into two parts: “fee-us”, “lee-ut”.', ejemplos: [
        { palabra: 'face', suena: 'fee-us', trampas: ['fice', 'fass'] },
        { palabra: 'late', suena: 'lee-ut', trampas: ['lite', 'lat'] },
      ] },
      { id: 'bel-th', titulo: 'The “th” in mother disappears', explica: 'In everyday speech, the “th” between two vowels can disappear: mother → “mo’er”.', ejemplos: [
        { palabra: 'mother', suena: 'mo’er', trampas: ['mudder', 'muzzer'] },
        { palabra: 'another', suena: 'ano’er', trampas: ['anodder', 'anuzzer'] },
      ] },
      { id: 'bel-r', titulo: 'You can hear every “r”', explica: 'As in Scotland and the rest of Ireland, the “r” is said at the end of a word and before a consonant.', ejemplos: [
        { palabra: 'four', suena: 'forr (you hear the r)', trampas: ['faw', 'foe'] },
        { palabra: 'car', suena: 'carr (you hear the r)', trampas: ['cah', 'cay'] },
      ] },
      { id: 'bel-tune', titulo: 'The tune goes up', explica: 'In Belfast, normal sentences often go up at the end. It isn’t a question and the speaker isn’t unsure.', ejemplos: [
        { palabra: 'I live in Belfast.', suena: 'voice up at the end, but it’s not a question', trampas: ['voice down: it’s an order', 'it’s a real question'] },
      ] },
    ],
    gramatica: [
      { id: 'bel-whenever', titulo: '“Whenever” for “when”', explica: 'In Northern Ireland, “whenever” can talk about one single time in the past, not “every time”.', ejemplos: [
        { local: 'Whenever I was born, we lived in Belfast.', estandar: 'When I was born, we lived in Belfast.', trampas: ['We lived in Belfast until I was born.', 'I was never born in Belfast.'] },
        { local: 'Whenever I was five, we moved house.', estandar: 'When I was five, we moved house.', trampas: ['We moved house five times.', 'We move house every five years.'] },
      ] },
      { id: 'bel-yous', titulo: '“Yous” for more than one person', explica: 'Standard English has one “you”. In Belfast, “yous” is for two or more people.', ejemplos: [
        { local: 'Are yous coming?', estandar: 'Are you (all) coming?', trampas: ['Are you coming on your own?', 'Are they coming?'] },
      ] },
      { id: 'bel-soitis', titulo: '“…so it is”, “…so I am”', explica: 'People repeat the subject and the verb at the end to make a sentence stronger.', ejemplos: [
        { local: 'I’m starving, so I am.', estandar: 'I’m really hungry.', trampas: ['I’m hungry, so I’ll eat.', 'I’m not hungry any more.'] },
        { local: 'It’s cold, so it is.', estandar: 'It’s really cold.', trampas: ['It’s cold, so stay at home.', 'It was cold before.'] },
      ] },
      { id: 'bel-themmuns', titulo: '“Them ones” / “themmuns”', explica: '“Them ones”, often said “themmuns”, means “those people”.', ejemplos: [
        { local: 'Themmuns are always late.', estandar: 'Those people are always late.', trampas: ['The men are always late.', 'We are always late.'] },
      ] },
    ],
    palabras: [
      { palabra: 'What about ye?', significa: 'Hello, how are you?', es: 'hola, ¿qué tal?', ejemplo: 'What about ye, big lad?' },
      { palabra: 'dead on', significa: 'OK, fine; also “nice, friendly” (about a person)', es: 'vale; buena gente', ejemplo: 'Seven o’clock? Dead on, see you then.' },
      { palabra: 'wee', significa: 'small, little (they say it all the time!)', es: 'pequeño', ejemplo: 'Do you want a wee bag for that?', tambien: ['edi'] },
      { palabra: 'the craic', significa: 'fun, news', es: 'el buen rollo; las novedades', ejemplo: 'The craic was great last night.', tambien: ['dub'] },
      { palabra: 'scundered', significa: 'very embarrassed', es: 'muerto de vergüenza', ejemplo: 'I fell in front of everyone. I was scundered!' },
      { palabra: 'poke', significa: 'an ice cream cone', es: 'cucurucho de helado', ejemplo: 'It’s sunny, let’s get a poke.' },
      { palabra: 'Baltic', significa: 'very cold', es: 'helado, muy frío', ejemplo: 'Put your coat on, it’s Baltic!', tambien: ['edi', 'dub', 'new', 'man'] },
      { palabra: 'catch yourself on', significa: 'don’t be silly', es: 'no digas tonterías', ejemplo: 'Fifty pounds for that? Catch yourself on!', tambien: ['dub', 'edi'] },
      { palabra: 'wee buns', significa: 'very easy', es: 'pan comido', ejemplo: 'The exam was wee buns.' },
      { palabra: 'boggin’', significa: 'very dirty, disgusting', es: 'asqueroso', ejemplo: 'Your football boots are boggin’.', tambien: ['edi', 'man'] },
      { palabra: 'gutties', significa: 'trainers, sports shoes', es: 'zapatillas de deporte', ejemplo: 'Bring your gutties for PE.', tambien: ['edi'] },
    ],
    frases: [
      { estandar: 'Hello, how are you?', local: 'What about ye?' },
      { estandar: 'Don’t be silly!', local: 'Catch yourself on!', tambien: ['dub', 'edi'] },
      { estandar: 'That’s very easy.', local: 'That’s wee buns.' },
      { estandar: 'I was so embarrassed.', local: 'I was scundered.' },
      { estandar: 'When I was five, we moved house.', local: 'Whenever I was five, we moved house.' },
      { estandar: 'Yes, that’s fine.', local: 'Aye, dead on.' },
      { estandar: 'Let’s get an ice cream.', local: 'Let’s get a poke.' },
    ],
    muestras: leidas('bel', 'Someone from Belfast reading a sentence', [20, 5, 12]),
  },
  {
    id: 'new', nombre: 'Newcastle', acento: 'Geordie', codigo: 'NCL', color: '#33363b', lat: 54.97, lon: -1.61,
    famoso: 'The Tyne Bridge and black-and-white football shirts',
    intro: 'A city in the north-east of England, near Scotland. People from here are “Geordies”, and many British people say theirs is one of the friendliest accents.',
    sonidos: [
      { id: 'new-u', titulo: '“bus” has the vowel of “push”', explica: 'As in all the north of England, “u” in but, bus and love sounds like the “u” in put.', ejemplos: [
        { palabra: 'bus', suena: 'with the short vowel of “push”', trampas: ['bahs', 'bess'] },
        { palabra: 'love', suena: 'with the short vowel of “good”', trampas: ['lahv', 'lev'] },
      ] },
      { id: 'new-ay', titulo: 'A long, still “day” and a split “face”', explica: 'The vowel in day can be one long, pure sound. In the strongest accents, face splits in two: “fee-us”.', ejemplos: [
        { palabra: 'day', suena: 'dehh (long and still)', trampas: ['die', 'doy'] },
        { palabra: 'face', suena: 'fee-us (strong accent)', trampas: ['fice', 'fass'] },
      ] },
      { id: 'new-er', titulo: '“-er” ends in “ah”', explica: 'The last vowel in water or better is open, almost “ah”. The “r” is not said.', ejemplos: [
        { palabra: 'better', suena: 'bet-ah', trampas: ['bet-urr', 'bet-ee'] },
        { palabra: 'brother', suena: 'ends in “-ah”', trampas: ['ends in “-urr”', 'ends in “-ee”'] },
      ] },
      { id: 'new-oh', titulo: 'A long, still “oh”', explica: 'The vowel in go and home is long and doesn’t move.', ejemplos: [
        { palabra: 'go', suena: 'gohh (long and still)', trampas: ['gow', 'goo'] },
        { palabra: 'gold', suena: 'gohhld (long and still)', trampas: ['gowld', 'goold'] },
      ] },
      { id: 'new-toon', titulo: '“town” becomes “toon”', explica: 'In traditional Geordie, some words keep a very old vowel: town → “toon”, down → “doon”. Everyone calls the city centre “the Toon”.', ejemplos: [
        { palabra: 'town', suena: 'toon', trampas: ['tahn', 'tone'] },
        { palabra: 'down', suena: 'doon', trampas: ['dahn', 'done'] },
      ] },
    ],
    gramatica: [
      { id: 'new-us', titulo: '“Us” for “me”', explica: 'In everyday Geordie, “us” often means “me”.', ejemplos: [
        { local: 'Give us a hand.', estandar: 'Help me.', trampas: ['Help them.', 'We’ll help you.'] },
        { local: 'He phoned us last night.', estandar: 'He phoned me last night.', trampas: ['I phoned him last night.', 'He phones them every night.'] },
      ] },
      { id: 'new-divvent', titulo: '“Divvent” for “don’t”', explica: 'In traditional Geordie, “divvent” means “don’t”.', ejemplos: [
        { local: 'Divvent worry!', estandar: 'Don’t worry!', trampas: ['You should worry!', 'Did you worry?'] },
        { local: 'I divvent know.', estandar: 'I don’t know.', trampas: ['I didn’t know him.', 'I know it well.'] },
      ] },
      { id: 'new-wor', titulo: '“Wor” for “our”', explica: '“Wor” means “our”. People say it about their family: “wor lass” is “my wife” or “my girlfriend”.', ejemplos: [
        { local: 'That’s wor house.', estandar: 'That’s our house.', trampas: ['That’s their house.', 'That was a house.'] },
      ] },
      { id: 'new-yous', titulo: '“Yous” for more than one person', explica: '“Yous” is the plural of “you”.', ejemplos: [
        { local: 'What are yous doing?', estandar: 'What are you (all) doing?', trampas: ['What are they doing?', 'What is he doing?'] },
      ] },
    ],
    palabras: [
      { palabra: 'canny', significa: 'nice, good', es: 'majo, bueno', ejemplo: 'She’s a canny lass.' },
      { palabra: 'howay', significa: 'come on!', es: '¡venga!, ¡vamos!', ejemplo: 'Howay, we’re going to be late!' },
      { palabra: 'why aye', significa: 'yes, of course', es: 'claro que sí', ejemplo: '“Are you coming?” “Why aye!”' },
      { palabra: 'pet', significa: 'love, dear (a friendly way to talk to someone)', es: 'cariño', ejemplo: 'Are you all right, pet?', tambien: ['bel', 'dub', 'edi'] },
      { palabra: 'gan', significa: 'to go', es: 'ir', ejemplo: 'I’m gannin’ to the match.' },
      { palabra: 'the Toon', significa: 'the centre of Newcastle; also its football team', es: 'el centro de Newcastle; su equipo de fútbol', ejemplo: 'We’re off to the Toon on Saturday.' },
      { palabra: 'bairn', significa: 'a child', es: 'niño, niña', ejemplo: 'The bairn’s got a cold.', tambien: ['edi'] },
      { palabra: 'bait', significa: 'the food you take to work or school', es: 'la comida que te llevas', ejemplo: 'I left my bait on the bus.' },
      { palabra: 'clarty', significa: 'dirty, covered in mud', es: 'sucio, lleno de barro', ejemplo: 'Take off those clarty boots!', tambien: ['edi', 'bel'] },
      { palabra: 'netty', significa: 'the toilet', es: 'el baño', ejemplo: 'Where’s the netty?' },
      { palabra: 'stottie', significa: 'a big, flat, round loaf of bread', es: 'pan redondo y plano', ejemplo: 'I had a ham stottie for lunch.' },
    ],
    frases: [
      { estandar: 'Come on, let’s go!', local: 'Howay, let’s gan!' },
      { estandar: 'Yes, of course!', local: 'Why aye!' },
      { estandar: 'Don’t worry about it.', local: 'Divvent worry about it.' },
      { estandar: 'I’m going home.', local: 'I’m gannin’ hyem.' },
      { estandar: 'She’s really nice.', local: 'She’s dead canny.' },
      { estandar: 'Are you OK, love?', local: 'Are you all right, pet?', tambien: ['bel', 'dub', 'edi'] },
      { estandar: 'Where’s the toilet?', local: 'Where’s the netty?' },
    ],
    muestras: leidas('new', 'Someone from Newcastle reading a sentence', [3, 5, 10]),
  },
  {
    id: 'car', nombre: 'Cardiff', acento: 'Welsh English (Cardiff)', codigo: 'CDF', color: '#be123c', lat: 51.48, lon: -3.18,
    famoso: 'Daffodils, the red dragon and rugby',
    intro: 'The capital of Wales. Most people speak English, and about one in eight can speak Welsh too. Cardiff has its own accent, different from the famous sing-song accent of the Welsh Valleys.',
    sonidos: [
      { id: 'car-a', titulo: 'The Cardiff “ah”', explica: 'The long vowel in Cardiff, park and dark goes to the front of the mouth, close to a long “a” of “cat”.', ejemplos: [
        { palabra: 'park', suena: 'paaak (the “a” of “cat”, but long)', trampas: ['pork', 'parrk (strong r)'] },
        { palabra: 'dark', suena: 'daaak (the “a” of “cat”, but long)', trampas: ['dork', 'darrk (strong r)'] },
      ] },
      { id: 'car-r', titulo: 'No “r” at the end', explica: 'Like in most of England, the “r” at the end of a word is not said.', ejemplos: [
        { palabra: 'store', suena: 'staw', trampas: ['storr (strong r)', 'stow'] },
        { palabra: 'four', suena: 'faw', trampas: ['forr (strong r)', 'foe'] },
      ] },
      { id: 'car-t', titulo: 'A quick “t” between vowels', explica: 'A “t” between two vowels can be a quick tap, a bit like the “r” in the Spanish word “pero”: better → “be-ra”.', ejemplos: [
        { palabra: 'better', suena: 'be-ra (quick tap)', trampas: ['be’-eh', 'bet-ter (strong t)'] },
        { palabra: 'a lot of', suena: 'a lo-ra (quick tap)', trampas: ['a lo’-ah', 'a lot-tof (strong t)'] },
      ] },
      { id: 'car-oh', titulo: 'A tight “oh”', explica: 'The vowel in go and home moves, but less than in the south of England.', ejemplos: [
        { palabra: 'go', suena: 'goh (it moves very little)', trampas: ['gow', 'goo'] },
        { palabra: 'home', suena: 'hohm (it moves very little)', trampas: ['howm', 'hoom'] },
      ] },
    ],
    gramatica: [
      { id: 'car-to', titulo: '“Where to is it?”', explica: 'In South Wales, people add “to” when they ask where something is.', ejemplos: [
        { local: 'Where’s that to?', estandar: 'Where is that?', trampas: ['Where does that go?', 'Who is that for?'] },
        { local: 'Where are you to?', estandar: 'Where are you?', trampas: ['Where are you going?', 'Where are you from?'] },
      ] },
      { id: 'car-s', titulo: '“I likes”, “we goes”', explica: 'In popular Cardiff speech, the verb takes “-s” with every person.', ejemplos: [
        { local: 'I likes it here.', estandar: 'I like it here.', trampas: ['He likes it here.', 'I liked it here before.'] },
        { local: 'We goes there every week.', estandar: 'We go there every week.', trampas: ['She goes there every week.', 'We went there last week.'] },
      ] },
      { id: 'car-theres', titulo: '“There’s lovely!”', explica: 'In Wales, “there’s” + adjective means “how…!”.', ejemplos: [
        { local: 'There’s lovely you look!', estandar: 'You look really lovely!', trampas: ['There is a lovely person there.', 'You looked lovely there.'] },
      ] },
      { id: 'car-minute', titulo: '“Now in a minute”', explica: '“Now in a minute” doesn’t mean now. It means “soon”.', ejemplos: [
        { local: 'I’ll do it now in a minute.', estandar: 'I’ll do it soon.', trampas: ['I’m doing it at this moment.', 'I did it a minute ago.'] },
      ] },
    ],
    palabras: [
      { palabra: 'cwtch', significa: 'a warm hug (say it with the short vowel of “put”)', es: 'abrazo, achuchón', ejemplo: 'Come here and give me a cwtch.' },
      { palabra: 'tidy', significa: 'great, lovely, really good', es: 'genial', ejemplo: 'The food was tidy.' },
      { palabra: 'lush', significa: 'great, lovely, really good', es: 'precioso, buenísimo', ejemplo: 'That cake is lush!', tambien: ['new'] },
      { palabra: 'butt', significa: 'friend, mate', es: 'colega', ejemplo: 'All right, butt?' },
      { palabra: 'chopsy', significa: 'talking too much, or in a rude way', es: 'respondón, bocazas', ejemplo: 'Don’t get chopsy with me!' },
      { palabra: 'daps', significa: 'trainers, simple sports shoes', es: 'zapatillas de deporte', ejemplo: 'I forgot my daps for PE.' },
      { palabra: 'ach-y-fi', significa: 'yuck!', es: '¡qué asco!', ejemplo: 'Ach-y-fi! Don’t eat that!' },
      { palabra: 'mitch', significa: 'to miss school without permission', es: 'fugarse de clase, hacer pellas', ejemplo: 'They were mitching from school again.', tambien: ['dub', 'bel'] },
      { palabra: 'by there', significa: 'there', es: 'ahí', ejemplo: 'Put it down by there.' },
      { palabra: 'now in a minute', significa: 'soon, but not right now', es: 'ahora, dentro de un rato', ejemplo: 'I’ll be there now in a minute.' },
    ],
    frases: [
      { estandar: 'Where is that?', local: 'Where’s that to?' },
      { estandar: 'I’ll do it soon.', local: 'I’ll do it now in a minute.' },
      { estandar: 'Give me a hug.', local: 'Give us a cwtch.' },
      { estandar: 'That’s really nice.', local: 'That’s lush.', tambien: ['new'] },
      { estandar: 'That’s disgusting!', local: 'Ach-y-fi!' },
      { estandar: 'Put it there.', local: 'Put it by there.' },
      { estandar: 'I like chips.', local: 'I likes chips.' },
    ],
    muestras: leidas('car', 'Someone from Cardiff reading a sentence', [2, 7, 17]),
  },
];
