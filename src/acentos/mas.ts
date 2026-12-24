// Los cuatro países que se sumaron el 24/12/2026 (Adam: «mira dónde más el inglés es idioma principal o secundario»):
// Canadá, India, Sudáfrica y Nueva Zelanda. Son los que tienen gente en VCTK leyendo las mismas frases que los demás.
// Los otros países con su propio inglés, más cortos y sin juegos, están en paises.ts; Singapur y Filipinas, en asia.ts.
import type { Sitio } from './datos';
import { leidas } from './leidas';

export const SITIOS_MAS: Sitio[] = [
  {
    id: 'can', nombre: 'Canada', acento: 'Canadian English', codigo: 'CAN', color: '#b91c1c', lat: 55.5, lon: -102,
    famoso: 'Maple leaves, ice hockey and Niagara Falls',
    intro: 'English and French are both official here. Canadian English sounds very close to American English, but one or two vowels give Canadians away. The voices here are from Toronto and the province of Ontario.',
    sonidos: [
      { id: 'can-out', titulo: '“about” is the big clue', explica: 'Before “t”, “s” or “th”, the vowel in about, out and house starts like “uh”, not like “ah”. Americans joke that Canadians say “aboot”, but it isn’t really that.', ejemplos: [
        { palabra: 'about', suena: 'a-buh-oot', trampas: ['a-baht', 'a-bit'] },
        { palabra: 'house', suena: 'huh-oos', trampas: ['hahs', 'hoyse'] },
      ] },
      { id: 'can-r', titulo: 'You can hear every “r”', explica: 'Like most Americans, Canadians say the “r” at the end of a word and before a consonant.', ejemplos: [
        { palabra: 'car', suena: 'carr (you hear the r)', trampas: ['cah', 'cay'] },
        { palabra: 'store', suena: 'storr (you hear the r)', trampas: ['staw', 'stow'] },
      ] },
      { id: 'can-d', titulo: '“t” between vowels sounds like a quick “d”', explica: 'As in the USA, a “t” between two vowels becomes a quick “d”: water → “wah-der”.', ejemplos: [
        { palabra: 'water', suena: 'wah-der', trampas: ['wa’-eh', 'wor-tah'] },
        { palabra: 'better', suena: 'bedder', trampas: ['be’-eh', 'bet-tah'] },
      ] },
      { id: 'can-cot', titulo: '“cot” and “caught” are the same', explica: 'Most Canadians use one single vowel for pairs like cot and caught, or don and dawn. In England they’re different.', ejemplos: [
        { palabra: 'caught', suena: 'like “cot”', trampas: ['like “coat”', 'like “cat”'] },
        { palabra: 'dawn', suena: 'like “don”', trampas: ['like “done”', 'like “down”'] },
      ] },
    ],
    gramatica: [
      { id: 'can-eh', titulo: '“…, eh?” at the end', explica: 'The famous Canadian “eh?” asks the other person to agree, or checks that they’re listening.', ejemplos: [
        { local: 'Cold out there, eh?', estandar: 'It’s cold outside, isn’t it?', trampas: ['What did you say?', 'Is it going to be cold tomorrow?'] },
      ] },
      { id: 'can-done', titulo: '“I’m done my homework”', explica: 'Many Canadians say “be done” + a noun, with no “with”.', ejemplos: [
        { local: 'I’m done my homework.', estandar: 'I’ve finished my homework.', trampas: ['I’m doing my homework.', 'My homework was too long.'] },
        { local: 'Are you done your dinner?', estandar: 'Have you finished your dinner?', trampas: ['Are you making dinner?', 'Did you like your dinner?'] },
      ] },
      { id: 'can-aswell', titulo: '“As well,” at the start', explica: 'In Canada, “As well,” can open a sentence, like “Also,”. In Britain it goes at the end.', ejemplos: [
        { local: 'As well, we need some milk.', estandar: 'We also need some milk.', trampas: ['We need good milk.', 'We don’t need any milk.'] },
      ] },
    ],
    palabras: [
      { palabra: 'toque', significa: 'a warm woollen hat (it rhymes with “Luke”)', es: 'gorro de lana', ejemplo: 'Put your toque on, it’s snowing.' },
      { palabra: 'loonie', significa: 'a one-dollar coin (it has a bird called a loon on it)', es: 'moneda de un dólar', ejemplo: 'Do you have a loonie for the machine?' },
      { palabra: 'toonie', significa: 'a two-dollar coin', es: 'moneda de dos dólares', ejemplo: 'The bus fare is a toonie and a loonie.' },
      { palabra: 'double-double', significa: 'a coffee with two creams and two sugars', es: 'café con dos de nata y dos de azúcar', ejemplo: 'A double-double to go, please.' },
      { palabra: 'washroom', significa: 'a public toilet', es: 'baño público', ejemplo: 'Excuse me, where’s the washroom?', tambien: ['phl'] },
      { palabra: 'pencil crayon', significa: 'a coloured pencil', es: 'lápiz de color', ejemplo: 'Can I borrow your red pencil crayon?', tambien: ['man', 'bir', 'new'] },
      { palabra: 'keener', significa: 'a student who is too keen to please the teacher', es: 'empollón, pelota', ejemplo: 'She sits at the front. What a keener!' },
      { palabra: 'parkade', significa: 'a car park with several floors', es: 'aparcamiento de varias plantas', ejemplo: 'We left the car in the parkade.', tambien: ['zaf'] },
      { palabra: 'poutine', significa: 'chips with cheese and hot gravy', es: 'patatas fritas con queso y salsa', ejemplo: 'After the hockey game we had a poutine.' },
      { palabra: 'klick', significa: 'a kilometre', es: 'kilómetro', ejemplo: 'The lake is about ten klicks from here.', tambien: ['aus', 'nzl', 'ny'] },
      { palabra: 'give’r', significa: 'to do something with all your energy', es: 'darlo todo', ejemplo: 'Last game of the season, boys. Just give’r!' },
    ],
    frases: [
      { estandar: 'I’ve finished my homework.', local: 'I’m done my homework.' },
      { estandar: 'It’s a nice day, isn’t it?', local: 'Nice day, eh?', tambien: ['aus', 'nzl', 'edi', 'man', 'new'] },
      { estandar: 'A coffee with two creams and two sugars, please.', local: 'A double-double, please.' },
      { estandar: 'Where’s the public toilet?', local: 'Where’s the washroom?', tambien: ['phl'] },
      { estandar: 'Put on your woollen hat.', local: 'Put on your toque.' },
      { estandar: 'It costs three dollars.', local: 'It’s a toonie and a loonie.' },
    ],
    muestras: leidas('can', 'Someone from Canada reading a sentence', [20, 12, 13]),
  },
  {
    id: 'ind', nombre: 'India', acento: 'Indian English', codigo: 'IND', color: '#b45309', lat: 22.5, lon: 79,
    famoso: 'The Taj Mahal, cricket and Bollywood films',
    intro: 'English is official here next to Hindi, and people use it at university, at work and to talk to Indians who have a different first language. There are many Indian accents: it depends on the language people speak at home.',
    sonidos: [
      { id: 'ind-th', titulo: '“th” becomes a soft “t” or “d”', explica: 'Many Indian speakers say “th” with the tongue behind the teeth, with no air: a soft “t” in three, and a “d” like the Spanish one in this.', ejemplos: [
        { palabra: 'three', suena: 'close to “tree”', trampas: ['close to “free”', 'close to “sree”'] },
        { palabra: 'this', suena: 'close to “dis”', trampas: ['close to “zis”', 'close to “vis”'] },
      ] },
      { id: 'ind-v', titulo: '“v” and “w” can be the same', explica: 'Many Indian languages have one sound between “v” and “w”, so vest and west can sound the same.', ejemplos: [
        { palabra: 'west', suena: 'like “vest”', trampas: ['like “best”', 'like “guest”'] },
        { palabra: 'wine', suena: 'like “vine”', trampas: ['like “fine”', 'like “bine”'] },
      ] },
      { id: 'ind-p', titulo: 'No puff of air in “p”, “t” and “k”', explica: 'In England, pot starts with a puff of air. Many Indians say it without the puff, as in Spanish.', ejemplos: [
        { palabra: 'pot', suena: 'with a “p” like the Spanish one', trampas: ['with a “p” like “f”', 'without the “p”'] },
      ] },
      { id: 'ind-t', titulo: 'A “t” and a “d” with the tongue curled back', explica: 'For “t” and “d”, the tip of the tongue often touches further back in the mouth. It’s one of the easiest Indian sounds to recognise.', ejemplos: [
        { palabra: 'time', suena: 'with the tongue curled back for the “t”', trampas: ['with a “t” like “th”', 'with a “t” like “ch”'] },
        { palabra: 'doctor', suena: 'with the tongue curled back for the “d”', trampas: ['with a “d” like “th”', 'with a “d” like “y”'] },
      ] },
      { id: 'ind-pura', titulo: 'Pure vowels in day and go', explica: 'The vowels in day and go usually stay still, “deh” and “goh”. They don’t move as they do in England.', ejemplos: [
        { palabra: 'day', suena: 'deh (one pure sound)', trampas: ['die', 'doy'] },
        { palabra: 'go', suena: 'goh (one pure sound)', trampas: ['gow', 'goo'] },
      ] },
    ],
    gramatica: [
      { id: 'ind-ing', titulo: '“I’m knowing”, “I’m having”', explica: 'In everyday Indian English, some people use “-ing” with verbs that don’t normally take it, like know, have or want.', ejemplos: [
        { local: 'I am having two brothers.', estandar: 'I have two brothers.', trampas: ['I am with two brothers now.', 'I had two brothers.'] },
        { local: 'She is knowing the answer.', estandar: 'She knows the answer.', trampas: ['She is learning the answer.', 'She knew the answer.'] },
      ] },
      { id: 'ind-only', titulo: '“Only” to insist', explica: '“Only” at the end can make a word stronger. It doesn’t always mean “just”.', ejemplos: [
        { local: 'She is like that only.', estandar: 'That’s just how she is.', trampas: ['She is the only one like that.', 'She is lonely.'] },
      ] },
      { id: 'ind-no', titulo: '“…, no?” to check', explica: 'One tag works for every sentence: “no?” (or “isn’t it?”). It’s easy for you: it’s like “¿no?” in Spanish.', ejemplos: [
        { local: 'You are coming, no?', estandar: 'You’re coming, aren’t you?', trampas: ['You’re not coming.', 'Don’t come, please.'] },
      ] },
      { id: 'ind-double', titulo: 'Say it twice', explica: 'Saying a word twice makes it stronger or means “many”.', ejemplos: [
        { local: 'We had hot hot tea.', estandar: 'We had really hot tea.', trampas: ['We had two cups of tea.', 'The tea was too hot to drink.'] },
      ] },
    ],
    palabras: [
      { palabra: 'prepone', significa: 'to move something to an earlier time (the opposite of “postpone”)', es: 'adelantar (una cita)', ejemplo: 'Can we prepone the meeting to Monday?' },
      { palabra: 'lakh', significa: 'one hundred thousand (100,000)', es: 'cien mil', ejemplo: 'Two lakh people live in this town.' },
      { palabra: 'crore', significa: 'ten million (10,000,000)', es: 'diez millones', ejemplo: 'The film made fifty crore rupees.' },
      { palabra: 'out of station', significa: 'away from the town where you live or work', es: 'fuera de la ciudad', ejemplo: 'The doctor is out of station until Friday.', tambien: ['sgp'] },
      { palabra: 'cousin brother', significa: 'a male cousin', es: 'primo', ejemplo: 'My cousin brother lives in Delhi.', tambien: ['zaf'] },
      { palabra: 'tiffin', significa: 'a light meal, or the box you carry it in', es: 'comida ligera; fiambrera', ejemplo: 'What’s in your tiffin today?', tambien: ['sgp'] },
      { palabra: 'timepass', significa: 'something you do just to pass the time', es: 'pasatiempo, algo para matar el rato', ejemplo: 'The film was silly, but good timepass.' },
      { palabra: 'brinjal', significa: 'an aubergine', es: 'berenjena', ejemplo: 'Mum is making brinjal curry.', tambien: ['zaf', 'sgp'] },
      { palabra: 'pass out', significa: 'to finish school or university (elsewhere it means “to faint”!)', es: 'graduarse', ejemplo: 'She passed out of college last year.' },
      { palabra: 'auto', significa: 'a small taxi with three wheels', es: 'mototaxi de tres ruedas', ejemplo: 'Let’s take an auto to the station.' },
      { palabra: 'good name', significa: 'your name (a polite way to ask)', es: 'su nombre (muy educado)', ejemplo: 'What is your good name, please?' },
    ],
    frases: [
      { estandar: 'Can we have the meeting earlier?', local: 'Can we prepone the meeting?' },
      { estandar: 'What’s your name, please?', local: 'What is your good name, please?' },
      { estandar: 'He’s away this week.', local: 'He is out of station this week.', tambien: ['sgp'] },
      { estandar: 'That’s just how he is.', local: 'He is like that only.' },
      { estandar: 'I have a question.', local: 'I have a doubt.' },
      { estandar: 'It cost a hundred thousand rupees.', local: 'It cost one lakh rupees.' },
    ],
    muestras: leidas('ind', 'Someone from India reading a sentence', [5, 9, 17]),
  },
  {
    id: 'zaf', nombre: 'South Africa', acento: 'South African English', codigo: 'ZAF', color: '#854d0e', lat: -29.5, lon: 24.5,
    famoso: 'Table Mountain, lions and the protea flower',
    intro: 'South Africa has twelve official languages, and English is one of them. For most people it’s a second language, so there are several accents. The voices here are from Johannesburg and speak English as many people do at home there.',
    sonidos: [
      { id: 'zaf-a', titulo: '“bag” sounds close to “beg”', explica: 'The short “a” in bag, man and snack goes up, close to “e”.', ejemplos: [
        { palabra: 'bag', suena: 'close to “beg”', trampas: ['close to “bug”', 'close to “bog”'] },
        { palabra: 'man', suena: 'close to “men”', trampas: ['close to “moan”', 'close to “moon”'] },
      ] },
      { id: 'zaf-i', titulo: 'Two kinds of short “i”', explica: 'In kit, big or him, the “i” is normal. In sit, bin or dinner it moves to the middle of the mouth, close to “uh”.', ejemplos: [
        { palabra: 'sit', suena: 'close to “suht”', trampas: ['close to “sat”', 'close to “sheet”'] },
        { palabra: 'bin', suena: 'close to “buhn”', trampas: ['close to “ban”', 'close to “bean”'] },
      ] },
      { id: 'zaf-ai', titulo: 'A long, flat “i” in white', explica: 'The vowel in white, light and nice can be long and hardly move, almost “ah”.', ejemplos: [
        { palabra: 'light', suena: 'almost “laaht”', trampas: ['almost “loit”', 'almost “leet”'] },
        { palabra: 'nice', suena: 'almost “naahs”', trampas: ['almost “noice”', 'almost “niece”'] },
      ] },
      { id: 'zaf-r', titulo: 'No “r” at the end', explica: 'As in England, the “r” at the end of a word is not usually said.', ejemplos: [
        { palabra: 'store', suena: 'staw', trampas: ['storr (strong r)', 'stow'] },
        { palabra: 'car', suena: 'caw (far back in the mouth)', trampas: ['carr (strong r)', 'cay'] },
      ] },
    ],
    gramatica: [
      { id: 'zaf-justnow', titulo: '“Just now” is not now', explica: 'In South Africa, “just now” means “later, in a while”. “Now now” is sooner: “in a moment”.', ejemplos: [
        { local: 'I’ll do it just now.', estandar: 'I’ll do it later.', trampas: ['I’m doing it at this moment.', 'I did it a moment ago.'] },
        { local: 'I’m coming now now.', estandar: 'I’ll be there in a moment.', trampas: ['I’ll come tomorrow.', 'I came a long time ago.'] },
      ] },
      { id: 'zaf-isit', titulo: '“Is it?” for everything', explica: '“Is it?” means “really?”. It doesn’t change with the verb.', ejemplos: [
        { local: '“She’s moved to Durban.” “Is it?”', estandar: '“She’s moved to Durban.” “Really?”', trampas: ['“She’s moved to Durban.” “Where is it?”', '“She’s moved to Durban.” “No, she hasn’t.”'] },
      ] },
      { id: 'zaf-with', titulo: '“Are you coming with?”', explica: 'You can leave out “me” or “us” after “with”.', ejemplos: [
        { local: 'We’re going to the beach. Are you coming with?', estandar: 'We’re going to the beach. Are you coming with us?', trampas: ['We’re going to the beach. Who are you coming with?', 'We’re going to the beach. What are you bringing?'] },
      ] },
    ],
    palabras: [
      { palabra: 'braai', significa: 'a barbecue (it rhymes with “eye”)', es: 'barbacoa', ejemplo: 'Come round on Saturday, we’re having a braai.' },
      { palabra: 'robot', significa: 'a traffic light', es: 'semáforo', ejemplo: 'Turn left at the robot.' },
      { palabra: 'bakkie', significa: 'a small truck with an open back', es: 'camioneta', ejemplo: 'Put the wood in the back of the bakkie.' },
      { palabra: 'lekker', significa: 'great, nice, tasty', es: 'genial, rico', ejemplo: 'That was a lekker meal!' },
      { palabra: 'howzit?', significa: 'hello, how are you?', es: 'hola, ¿qué tal?', ejemplo: 'Howzit, my bru?' },
      { palabra: 'takkies', significa: 'trainers, sports shoes', es: 'zapatillas de deporte', ejemplo: 'You need takkies for PE.' },
      { palabra: 'biltong', significa: 'dried meat that people eat as a snack', es: 'carne seca', ejemplo: 'We bought some biltong for the journey.' },
      { palabra: 'shame!', significa: 'how sweet! or poor thing!', es: '¡qué mono!, ¡pobrecito!', ejemplo: 'Look at that puppy. Ag, shame!' },
      { palabra: 'eish!', significa: 'a word for surprise or annoyance', es: '¡uf!, ¡vaya!', ejemplo: 'Eish, the lights have gone out again!' },
      { palabra: 'koki', significa: 'a felt-tip pen', es: 'rotulador', ejemplo: 'Write your name with a black koki.' },
      { palabra: 'mealie', significa: 'corn on the cob', es: 'mazorca de maíz', ejemplo: 'They sell hot mealies in the street.' },
    ],
    frases: [
      { estandar: 'Turn right at the traffic light.', local: 'Turn right at the robot.' },
      { estandar: 'Hello, how are you, my friend?', local: 'Howzit, my bru?' },
      { estandar: 'Let’s have a barbecue.', local: 'Let’s have a braai.' },
      { estandar: 'I’ll do it later.', local: 'I’ll do it just now.', tambien: ['edi', 'bel'] },
      { estandar: 'This is delicious!', local: 'This is lekker!' },
      { estandar: 'I’ll be there in a moment.', local: 'I’m coming now now.' },
    ],
    muestras: leidas('zaf', 'Someone from South Africa reading a sentence', [5, 4, 7]),
  },
  {
    id: 'nzl', nombre: 'New Zealand', acento: 'New Zealand English (Kiwi)', codigo: 'NZL', color: '#4338ca', lat: -41.29, lon: 174.78,
    famoso: 'The kiwi bird, the All Blacks and The Lord of the Rings',
    intro: 'New Zealanders call themselves “Kiwis”. The accent is close to the Australian one, but a few vowels are different, and many everyday words come from Māori, the language of the first people here.',
    sonidos: [
      { id: 'nzl-i', titulo: '“fish and chips” → “fush and chups”', explica: 'This is how to tell a Kiwi from an Australian: the short “i” in fish, six and big moves to the middle, close to “uh”.', ejemplos: [
        { palabra: 'fish', suena: 'close to “fush”', trampas: ['close to “feesh”', 'close to “fash”'] },
        { palabra: 'six', suena: 'close to “sux”', trampas: ['close to “seeks”', 'close to “sacks”'] },
      ] },
      { id: 'nzl-e', titulo: '“pen” sounds close to “pin”', explica: 'The short “e” in pen, red and ten goes up, close to “i”.', ejemplos: [
        { palabra: 'pen', suena: 'close to “pin”', trampas: ['close to “pan”', 'close to “pun”'] },
        { palabra: 'ten', suena: 'close to “tin”', trampas: ['close to “tan”', 'close to “tonne”'] },
      ] },
      { id: 'nzl-a', titulo: '“bat” sounds close to “bet”', explica: 'The short “a” in bat and bag goes up too, close to “e”.', ejemplos: [
        { palabra: 'bat', suena: 'close to “bet”', trampas: ['close to “but”', 'close to “bot”'] },
        { palabra: 'bag', suena: 'close to “beg”', trampas: ['close to “bug”', 'close to “bog”'] },
      ] },
      { id: 'nzl-ear', titulo: '“beer” and “bear” are the same', explica: 'Many Kiwis, above all young people, say ear and air with the same vowel.', ejemplos: [
        { palabra: 'bear', suena: 'like “beer”', trampas: ['like “bar”', 'like “bore”'] },
      ] },
      { id: 'nzl-r', titulo: 'No “r” at the end', explica: 'As in Australia and most of England, the “r” at the end of a word is not said. It’s best known in the far south, where many people keep it.', ejemplos: [
        { palabra: 'store', suena: 'staw', trampas: ['storr (strong r)', 'stow'] },
      ] },
    ],
    gramatica: [
      { id: 'nzl-as', titulo: '“Sweet as!”', explica: 'Kiwis put “as” after an adjective to mean “very”, and they don’t finish the comparison.', ejemplos: [
        { local: 'That test was easy as.', estandar: 'That test was really easy.', trampas: ['That test was as easy as the last one.', 'That test wasn’t easy.'] },
        { local: 'It’s cold as out there.', estandar: 'It’s very cold outside.', trampas: ['It’s colder than yesterday.', 'It isn’t cold outside.'] },
      ] },
      { id: 'nzl-ay', titulo: '“…, eh?” at the end', explica: 'As in Canada and parts of Australia, “eh” asks the listener to agree. In New Zealand it’s often written “ay” or “aye”.', ejemplos: [
        { local: 'Good game, eh?', estandar: 'It was a good game, wasn’t it?', trampas: ['What game did you say?', 'Was it a good game? I didn’t see it.'] },
      ] },
      { id: 'nzl-yous', titulo: '“Yous” for more than one person', explica: 'Some people say “yous” when they talk to two or more people.', ejemplos: [
        { local: 'Are yous ready?', estandar: 'Are you (all) ready?', trampas: ['Are they ready?', 'Is he ready?'] },
      ] },
    ],
    palabras: [
      { palabra: 'jandals', significa: 'flip-flops', es: 'chanclas', ejemplo: 'I lost my jandals at the beach.' },
      { palabra: 'chilly bin', significa: 'a box that keeps food and drinks cold', es: 'nevera de playa', ejemplo: 'Put the drinks in the chilly bin.' },
      { palabra: 'dairy', significa: 'a small shop on the corner that sells a bit of everything', es: 'tienda de barrio', ejemplo: 'I’m going to the dairy for some bread.' },
      { palabra: 'togs', significa: 'swimming clothes', es: 'bañador', ejemplo: 'Bring your togs, we’re going to the pool.', tambien: ['aus', 'dub', 'bel'] },
      { palabra: 'tramping', significa: 'walking in the mountains, often for days', es: 'senderismo', ejemplo: 'We went tramping in the mountains for three days.' },
      { palabra: 'bach', significa: 'a small holiday house (say “batch”)', es: 'casita de vacaciones', ejemplo: 'We spent Christmas at the bach.' },
      { palabra: 'kia ora', significa: 'hello (from Māori)', es: 'hola', ejemplo: 'Kia ora, everyone! Welcome to our school.' },
      { palabra: 'kai', significa: 'food (from Māori)', es: 'comida', ejemplo: 'There’s plenty of kai on the table.' },
      { palabra: 'whānau', significa: 'the whole family (from Māori; the “wh” sounds like “f”)', es: 'toda la familia', ejemplo: 'All the whānau came to the wedding.' },
      { palabra: 'the wop-wops', significa: 'a place far away from everything', es: 'el quinto pino', ejemplo: 'Their farm is out in the wop-wops.' },
      { palabra: 'munted', significa: 'broken, destroyed', es: 'hecho polvo, roto', ejemplo: 'I dropped my phone and now it’s munted.', tambien: ['aus'] },
      { palabra: 'hokey-pokey', significa: 'vanilla ice cream with small pieces of toffee', es: 'helado de vainilla con caramelo', ejemplo: 'Two scoops of hokey-pokey, please.' },
    ],
    frases: [
      { estandar: 'Great, no problem!', local: 'Sweet as!', tambien: ['aus'] },
      { estandar: 'Hello, everyone!', local: 'Kia ora, everyone!' },
      { estandar: 'I left my flip-flops at the beach.', local: 'I left my jandals at the beach.' },
      { estandar: 'Get the milk from the corner shop.', local: 'Get the milk from the dairy.' },
      { estandar: 'They live miles from anywhere.', local: 'They live out in the wop-wops.' },
      { estandar: 'My bike is completely broken.', local: 'My bike’s munted.', tambien: ['aus'] },
    ],
    muestras: leidas('nzl', 'Someone from New Zealand reading a sentence', [3, 5, 10]),
  },
];
