// Los temas de gramática: una explicación corta y sus preguntas. Elegidos por Adam el 16/12 (bocetos en
// docs/loop-vocabulario/bocetos/gramatica.html): «Pick the form» como juego principal y «Rewrite it» para escribir.
// En «elegir», la primera opción es la buena (la app las baraja) y «___» marca el hueco.
// En «reescribir», `correctas` lleva todas las respuestas que valen; la primera es la que se enseña.

import { CONECTORES } from './conectores';

export interface Elegir { tipo: 'elegir'; frase: string; opciones: readonly [string, string, string, string]; regla: string }
export interface Reescribir { tipo: 'reescribir'; frase: string; clave: string; inicio: string; fin: string; correctas: readonly string[]; regla: string }
export type PreguntaGramatica = Elegir | Reescribir;

/** Un texto con varios «___»; cada hueco, con su buena la primera. */
export interface Parrafo { titulo: string; texto: string; huecos: readonly Pick<Elegir, 'opciones' | 'regla'>[] }

export interface Tema {
  id: string;
  titulo: string;
  /** Una línea para la tarjeta del tema. */
  resumen: string;
  /** La regla, en pocas líneas. */
  reglas: readonly string[];
  ejemplos: readonly string[];
  preguntas: readonly PreguntaGramatica[];
  /** Los del juego «Fill the paragraph», si el tema lo tiene. */
  parrafos?: readonly Parrafo[];
}

const CONDICIONALES: Tema = {
  id: 'condicionales',
  titulo: 'Conditionals',
  resumen: 'Zero, first, second, third and mixed; unless, as long as, provided that.',
  reglas: [
    'Zero: if + present, present. Things that are always true.',
    'First: if + present, will + verb. A real possibility in the future. Never “will” after if.',
    'Second: if + past, would + verb. Something unreal now or unlikely. If I were you…',
    'Third: if + had + participle, would have + participle. A past that didn’t happen.',
    'Mixed: if + had + participle, would + verb (past cause, result now); or if + past, would have + participle (how things are, past result).',
    'Unless = if not. As long as / provided (that) = only if.',
  ],
  ejemplos: [
    'If it rains, we’ll stay at home.',
    'If she had studied, she would have passed.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: 'If you heat water to 100°C, it ___.', opciones: ['boils', 'would boil', 'would have boiled', 'had boiled'], regla: 'Zero conditional: if + present, present. It is always true.' },
    { tipo: 'elegir', frase: 'If it ___ tomorrow, we’ll cancel the picnic.', opciones: ['rains', 'will rain', 'would rain', 'rained'], regla: 'First conditional: if + present, will + verb. No “will” after if.' },
    { tipo: 'elegir', frase: 'If I ___ you, I would apologise to her.', opciones: ['were', 'am', 'would be', 'will be'], regla: 'Second conditional for advice: If I were you, I would…' },
    { tipo: 'elegir', frase: 'If she had left earlier, she ___ the train.', opciones: ['would have caught', 'would catch', 'will catch', 'had caught'], regla: 'Third conditional: if + had + participle, would have + participle.' },
    { tipo: 'elegir', frase: 'If we ___ more money, we would buy a bigger flat.', opciones: ['had', 'have', 'would have', 'will have'], regla: 'Second conditional: if + past, would + verb. Unreal now.' },
    { tipo: 'elegir', frase: 'I won’t go to the party unless you ___ too.', opciones: ['come', 'don’t come', 'will come', 'came'], regla: 'Unless = if not. Present after unless, and no second negative.' },
    { tipo: 'elegir', frase: 'You can borrow my car ___ you bring it back before eight.', opciones: ['as long as', 'unless', 'even if', 'in case'], regla: 'As long as / provided that = only if.' },
    { tipo: 'elegir', frase: 'If I had taken that job in London, I ___ there now.', opciones: ['would be living', 'would have lived', 'will live', 'had lived'], regla: 'Mixed conditional: a past cause (had taken) and a result now (would be).' },
    { tipo: 'elegir', frase: 'If he ___ so lazy, he would have finished the project last week.', opciones: ['weren’t', 'isn’t', 'won’t be', 'wouldn’t be'], regla: 'Mixed conditional: how he is in general (were), a past result (would have finished).' },
    { tipo: 'elegir', frase: 'What would you do if you ___ the lottery?', opciones: ['won', 'win', 'will win', 'would win'], regla: 'Second conditional: if + past, would + verb. Unlikely.' },
    { tipo: 'elegir', frase: 'If they ___ the instructions, they wouldn’t have broken the machine.', opciones: ['had followed', 'followed', 'would follow', 'have followed'], regla: 'Third conditional: if + had + participle for a past that didn’t happen.' },
    { tipo: 'elegir', frase: '___ you need any help, just give me a call.', opciones: ['Should', 'Would', 'Will', 'Had'], regla: 'Should you need… = If you need… (more formal, no “if”).' },
    { tipo: 'elegir', frase: 'I’ll lend you the book provided that you ___ it.', opciones: ['don’t lose', 'won’t lose', 'didn’t lose', 'wouldn’t lose'], regla: 'Provided that works like if: present for the future, no “will”.' },
    { tipo: 'elegir', frase: 'If you mix red and white, you ___ pink.', opciones: ['get', 'would get', 'got', 'will have got'], regla: 'Zero conditional: if + present, present. A general fact.' },
    { tipo: 'reescribir', frase: 'I didn’t study, so I failed the exam.', clave: 'HAD', inicio: 'If I', fin: ', I wouldn’t have failed the exam.', correctas: ['had studied', 'had studied more', 'had studied harder', 'had studied for it'], regla: 'Third conditional: if + had + participle.' },
    { tipo: 'reescribir', frase: 'You won’t pass unless you work harder.', clave: 'IF', inicio: 'You won’t pass', fin: 'harder.', correctas: ['if you don’t work', 'if you do not work'], regla: 'Unless = if not.' },
    { tipo: 'reescribir', frase: 'I don’t have a car, so I can’t drive you home.', clave: 'HAD', inicio: 'If I', fin: 'drive you home.', correctas: ['had a car, I could', 'had a car, I might', 'had a car, I would', 'had a car, I’d'], regla: 'Second conditional: if + past, could / would + verb.' },
    { tipo: 'reescribir', frase: 'Take an umbrella, or you’ll get wet.', clave: 'UNLESS', inicio: 'You’ll get wet', fin: 'an umbrella.', correctas: ['unless you take', 'unless you bring', 'unless you carry', 'unless you have'], regla: 'Unless = if not: unless you take = if you don’t take.' },
    { tipo: 'reescribir', frase: 'We didn’t go out because it was raining.', clave: 'IF', inicio: 'We would have gone out', fin: 'raining.', correctas: ['if it hadn’t been', 'if it had not been'], regla: 'Third conditional: if + hadn’t been, would have + participle.' },
    { tipo: 'reescribir', frase: 'You can stay here, but only if you keep quiet.', clave: 'LONG', inicio: 'You can stay here', fin: 'quiet.', correctas: ['as long as you keep', 'so long as you keep', 'as long as you stay', 'as long as you are', 'as long as you’re', 'as long as you remain'], regla: 'As long as = only if.' },
  ],
};

const CAUSATIVAS: Tema = {
  id: 'causativas',
  titulo: 'Causatives',
  resumen: 'Have / get something done; have someone do, get someone to do.',
  reglas: [
    'have / get + thing + participle: someone else does it for you.',
    'It also works for bad experiences: She had her bag stolen.',
    'have + person + verb (no “to”); get + person + to + verb.',
    'The tense goes on have / get: I’m having my car repaired. I had it repaired.',
  ],
  ejemplos: [
    'I had my hair cut yesterday.',
    'I got my brother to help me.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: 'My car broke down, so I ___ at the garage yesterday.', opciones: ['had it repaired', 'had repaired it', 'have it repaired', 'had it repair'], regla: 'have + thing + participle: the mechanic repaired it, not me.' },
    { tipo: 'elegir', frase: 'I’m going to ___ before the wedding.', opciones: ['have my hair cut', 'get cut my hair', 'have my hair cutting', 'have my hair to cut'], regla: 'have + thing + participle: the hairdresser cuts it.' },
    { tipo: 'elegir', frase: 'She ___ while she was on holiday in Rome.', opciones: ['had her bag stolen', 'had stolen her bag', 'has her bag stole', 'had her bag steal'], regla: 'have + thing + participle also tells a bad experience.' },
    { tipo: 'elegir', frase: 'We’re ___ next week, so the kitchen will be a mess.', opciones: ['having the walls painted', 'having painted the walls', 'having the walls paint', 'having the walls to paint'], regla: 'The tense goes on have: we’re having + thing + participle.' },
    { tipo: 'elegir', frase: 'I got my brother ___ me with my homework.', opciones: ['to help', 'help', 'helped', 'that he helped'], regla: 'get + person + to + verb.' },
    { tipo: 'elegir', frase: 'The teacher had the students ___ the essay again.', opciones: ['write', 'to write', 'written', 'wrote'], regla: 'have + person + verb, without “to”.' },
    { tipo: 'elegir', frase: 'Your tooth still hurts? Have you ___ yet?', opciones: ['had it checked', 'had checked it', 'got checked it', 'had it check'], regla: 'have + thing + participle: the dentist checks it.' },
    { tipo: 'elegir', frase: 'These trousers are too long. I need to ___.', opciones: ['get them shortened', 'get shortened them', 'get them shorten', 'get them to shorten'], regla: 'get + thing + participle, like have.' },
    { tipo: 'elegir', frase: 'They ___ by a famous architect in 2019.', opciones: ['had their house designed', 'had designed their house', 'had their house design', 'have their house designed'], regla: 'have + thing + participle; “by” says who did it.' },
    { tipo: 'elegir', frase: 'When did you last ___?', opciones: ['have your eyes tested', 'have tested your eyes', 'have your eyes testing', 'had your eyes tested'], regla: 'After “did”, have in the base form: did you have + thing + participle.' },
    { tipo: 'elegir', frase: 'I can’t open this file. I’ll get the IT department ___ at it.', opciones: ['to look', 'look', 'looked', 'that looks'], regla: 'get + person + to + verb.' },
    { tipo: 'elegir', frase: 'Ana is ___ at the moment, so she’s using her sister’s laptop.', opciones: ['having her computer fixed', 'having fixed her computer', 'having her computer fix', 'having her computer to fix'], regla: 'The tense goes on have: is having + thing + participle.' },
    { tipo: 'reescribir', frase: 'A mechanic is checking my brakes.', clave: 'HAVING', inicio: 'I', fin: 'by a mechanic.', correctas: ['am having my brakes checked', '’m having my brakes checked'], regla: 'The tense goes on have: I am having + thing + participle.' },
    { tipo: 'reescribir', frase: 'Someone stole my phone on the bus.', clave: 'HAD', inicio: 'I', fin: 'on the bus.', correctas: ['had my phone stolen', 'had my mobile stolen', 'had my mobile phone stolen'], regla: 'have + thing + participle for a bad experience.' },
    { tipo: 'reescribir', frase: 'A professional photographer took our wedding photos.', clave: 'HAD', inicio: 'We', fin: 'by a professional photographer.', correctas: ['had our wedding photos taken', 'had our wedding pictures taken'], regla: 'have + thing + participle (take → taken).' },
    { tipo: 'reescribir', frase: 'I persuaded my sister to lend me her jacket.', clave: 'GOT', inicio: 'I', fin: 'me her jacket.', correctas: ['got my sister to lend'], regla: 'get + person + to + verb.' },
    { tipo: 'reescribir', frase: 'The hairdresser is going to dye my hair red.', clave: 'HAVE', inicio: 'I’m going to', fin: 'red.', correctas: ['have my hair dyed'], regla: 'have + thing + participle.' },
    { tipo: 'reescribir', frase: 'The manager made the waiter apologise to us.', clave: 'HAD', inicio: 'The manager', fin: 'to us.', correctas: ['had the waiter apologise', 'had the waiter say sorry', 'had the waiter apologize'], regla: 'have + person + verb, without “to”.' },
  ],
};

const PASIVA: Tema = {
  id: 'pasiva',
  titulo: 'The passive',
  resumen: 'Every tense with be + participle; it is said that… / he is said to…',
  reglas: [
    'be + participle. The tense goes on be: is built, was built, is being built, has been built, will be built.',
    'Add “by …” only when it matters who did it.',
    'With modals: must be done, can be seen, should be finished.',
    'Reporting verbs: It is said that he is rich → He is said to be rich.',
    'For a past action: He is believed to have left.',
  ],
  ejemplos: [
    'The bridge was built in 1890.',
    'The castle is said to be haunted.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: 'This church ___ in the 12th century.', opciones: ['was built', 'built', 'has been built', 'is built'], regla: 'Past simple passive: was / were + participle. A finished time in the past.' },
    { tipo: 'elegir', frase: 'The road is closed because it ___ at the moment.', opciones: ['is being repaired', 'is repaired', 'has repaired', 'is repairing'], regla: 'Present continuous passive: is being + participle.' },
    { tipo: 'elegir', frase: 'All the tickets ___ already. We’re too late!', opciones: ['have been sold', 'have sold', 'were selling', 'had sold'], regla: 'Present perfect passive: have been + participle.' },
    { tipo: 'elegir', frase: 'The results ___ next Friday.', opciones: ['will be published', 'will publish', 'are publishing', 'will been published'], regla: 'Future passive: will be + participle.' },
    { tipo: 'elegir', frase: 'The homework must ___ by Monday.', opciones: ['be handed in', 'hand in', 'be hand in', 'have handed in'], regla: 'Modal passive: must be + participle.' },
    { tipo: 'elegir', frase: 'English ___ all over the world.', opciones: ['is spoken', 'speaks', 'is speaking', 'has spoke'], regla: 'Present simple passive: is / are + participle.' },
    { tipo: 'elegir', frase: 'The thief ___ by the police yet.', opciones: ['hasn’t been caught', 'hasn’t caught', 'wasn’t caught', 'isn’t caught'], regla: '“Yet” goes with the present perfect: hasn’t been + participle.' },
    { tipo: 'elegir', frase: 'It ___ that the company will close next year.', opciones: ['is said', 'says', 'is saying', 'has said'], regla: 'It is said / believed / thought that…' },
    { tipo: 'elegir', frase: 'The singer is believed ___ the country last night.', opciones: ['to have left', 'to leave', 'leaving', 'that she left'], regla: 'For a past action: is believed to have + participle.' },
    { tipo: 'elegir', frase: 'He is thought ___ one of the richest men in Spain.', opciones: ['to be', 'being', 'that is', 'be'], regla: 'He is thought / said / believed to be…' },
    { tipo: 'elegir', frase: 'When we got to the hotel, our room ___ yet.', opciones: ['hadn’t been cleaned', 'hadn’t cleaned', 'wasn’t cleaning', 'hasn’t been cleaned'], regla: 'Past perfect passive: had been + participle (before another past action).' },
    { tipo: 'elegir', frase: 'I don’t like ___ what to do.', opciones: ['being told', 'telling', 'be told', 'told'], regla: 'After like / hate / enjoy: being + participle.' },
    { tipo: 'elegir', frase: 'The new hospital ___ by the King next month.', opciones: ['is going to be opened', 'is going to open', 'is opening', 'will open'], regla: '“By the King” tells you it is passive: is going to be + participle.' },
    { tipo: 'elegir', frase: 'My bike ___ while I was in the supermarket.', opciones: ['was stolen', 'stole', 'has been stealing', 'was stealing'], regla: 'Past simple passive: was + participle.' },
    { tipo: 'reescribir', frase: 'They built this bridge in 1890.', clave: 'WAS', inicio: 'This bridge', fin: 'in 1890.', correctas: ['was built', 'was constructed'], regla: 'Past simple passive: was + participle.' },
    { tipo: 'reescribir', frase: 'People say that the castle is haunted.', clave: 'SAID', inicio: 'The castle', fin: 'haunted.', correctas: ['is said to be'], regla: 'People say that X is… → X is said to be…' },
    { tipo: 'reescribir', frase: 'Someone has broken the window.', clave: 'BEEN', inicio: 'The window', fin: '.', correctas: ['has been broken', 'has been broken by someone', '’s been broken'], regla: 'Present perfect passive: has been + participle.' },
    { tipo: 'reescribir', frase: 'They are repairing my laptop.', clave: 'BEING', inicio: 'My laptop', fin: '.', correctas: ['is being repaired', 'is being fixed', '’s being repaired', '’s being fixed'], regla: 'Present continuous passive: is being + participle.' },
    { tipo: 'reescribir', frase: 'Police believe that the man escaped through the window.', clave: 'BELIEVED', inicio: 'The man', fin: 'through the window.', correctas: ['is believed to have escaped'], regla: 'A past action: is believed to have + participle.' },
    { tipo: 'reescribir', frase: 'You must switch off your phones during the exam.', clave: 'BE', inicio: 'Phones', fin: 'during the exam.', correctas: ['must be switched off', 'have to be switched off', 'must be turned off', 'have to be turned off'], regla: 'Modal passive: must be + participle.' },
  ],
};

const ESTILO_INDIRECTO: Tema = {
  id: 'estilo-indirecto',
  titulo: 'Reported speech',
  resumen: 'Tenses go back; questions, orders and verbs like suggest, deny, warn.',
  reglas: [
    'The tense usually goes back: present → past, past and present perfect → past perfect, will → would, can → could. If it is still true, it can stay: She said she lives in Madrid.',
    'Time and place change: tomorrow → the next day, yesterday → the day before, ago → before, here → there.',
    'Questions: normal word order, no do / did. Yes / no questions with if or whether.',
    'Orders: tell / ask + person + (not) to + verb.',
    'suggest + -ing (or that we should…), deny + -ing, warn + person + (not) to, offer / refuse / promise + to.',
  ],
  ejemplos: [
    '“Where do you live?” → He asked me where I lived.',
    '“Don’t touch it.” → She told me not to touch it.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: '“I’m very tired,” said Laura. → Laura said that she ___ very tired.', opciones: ['was', 'were', 'has been', 'will be'], regla: 'Present → past: am / is → was.' },
    { tipo: 'elegir', frase: '“We will call you tomorrow.” → They said they ___ me the next day.', opciones: ['would call', 'will call', 'called', 'are calling'], regla: 'will → would.' },
    { tipo: 'elegir', frase: '“Where do you live?” → He asked me where ___.', opciones: ['I lived', 'did I live', 'do I live', 'lived I'], regla: 'Reported questions: normal word order and no do / did.' },
    { tipo: 'elegir', frase: '“Are you coming to the party?” → She asked me ___ to the party.', opciones: ['if I was coming', 'was I coming', 'if was I coming', 'that I was coming'], regla: 'Yes / no questions: if or whether + normal word order.' },
    { tipo: 'elegir', frase: '“Don’t touch the oven!” → My mum told me ___ the oven.', opciones: ['not to touch', 'don’t touch', 'to not touching', 'not touch'], regla: 'Orders: tell + person + not to + verb.' },
    { tipo: 'elegir', frase: '“Let’s go to the cinema.” → Pedro ___ to the cinema.', opciones: ['suggested going', 'suggested to go', 'suggested us to go', 'said us to go'], regla: 'suggest + -ing (or suggest that we should go). Never suggest + to.' },
    { tipo: 'elegir', frase: '“I didn’t break the vase.” → Tom denied ___ the vase.', opciones: ['breaking', 'to break', 'that break', 'break'], regla: 'deny + -ing.' },
    { tipo: 'elegir', frase: '“I have finished my essay.” → She said she ___ her essay.', opciones: ['had finished', 'has finished', 'have finished', 'was finishing'], regla: 'Present perfect → past perfect: had + participle.' },
    { tipo: 'elegir', frase: '“I can’t swim.” → He told us he ___ swim.', opciones: ['couldn’t', 'mightn’t', 'not could', 'wasn’t'], regla: 'can → could.' },
    { tipo: 'elegir', frase: '“Be careful with the dog.” → The farmer warned us ___ careful with the dog.', opciones: ['to be', 'being', 'that be', 'be'], regla: 'warn + person + to + verb.' },
    { tipo: 'elegir', frase: '“What time does the train leave?” → I asked ___.', opciones: ['what time the train left', 'what time did the train leave', 'what time left the train', 'the train what time left'], regla: 'Wh- questions: question word + normal word order, no did.' },
    { tipo: 'elegir', frase: '“I’ll help you with the boxes.” → My neighbour ___ me with the boxes.', opciones: ['offered to help', 'offered helping', 'offered me helping', 'suggested to help'], regla: 'offer + to + verb.' },
    { tipo: 'elegir', frase: '“I saw him two days ago.” → She said she had seen him two days ___.', opciones: ['before', 'since', 'after', 'yet'], regla: 'ago → before.' },
    { tipo: 'elegir', frase: '“I’ll see you tomorrow,” he said on Monday. → On Friday I remembered he had said he would see me ___.', opciones: ['the next day', 'tomorrow', 'yesterday', 'the day before'], regla: 'tomorrow → the next day / the following day.' },
    { tipo: 'reescribir', frase: '“Are you tired?” Ana asked me.', clave: 'IF', inicio: 'Ana asked me', fin: 'tired.', correctas: ['if I was', 'if I were'], regla: 'Yes / no questions: if + normal word order, and the tense goes back.' },
    { tipo: 'reescribir', frase: '“Don’t be late,” the teacher said to us.', clave: 'TOLD', inicio: 'The teacher', fin: 'late.', correctas: ['told us not to be'], regla: 'Orders: tell + person + not to + verb.' },
    { tipo: 'reescribir', frase: '“Let’s eat out tonight,” said Marta.', clave: 'SUGGESTED', inicio: 'Marta', fin: 'out that night.', correctas: ['suggested eating', 'suggested that we ate', 'suggested we ate', 'suggested that they ate', 'suggested they ate', 'suggested that we eat', 'suggested that we should eat', 'suggested we eat', 'suggested we should eat', 'suggested that they eat', 'suggested that they should eat', 'suggested they eat', 'suggested they should eat'], regla: 'suggest + -ing, or suggest (that) we should + verb.' },
    { tipo: 'reescribir', frase: '“I didn’t take the money,” said the boy.', clave: 'DENIED', inicio: 'The boy', fin: 'the money.', correctas: ['denied taking', 'denied stealing', 'denied having stolen', 'denied that he took', 'denied he took', 'denied having taken', 'denied that he had taken', 'denied he had taken'], regla: 'deny + -ing (or deny that + past perfect).' },
    { tipo: 'reescribir', frase: '“Where did you buy that jacket?” she asked me.', clave: 'WHERE', inicio: 'She asked me', fin: 'that jacket.', correctas: ['where I had bought', 'where I bought'], regla: 'Question word + normal word order; past simple → past perfect.' },
    { tipo: 'reescribir', frase: '“I won’t lend you my car,” my dad said.', clave: 'REFUSED', inicio: 'My dad', fin: 'me his car.', correctas: ['refused to lend'], regla: 'refuse + to + verb.' },
  ],
};

// Wish, relativos y modales: pedidos por Adam el 16/12, después de los cuatro primeros.

const WISH: Tema = {
  id: 'wish',
  titulo: 'Wish and if only',
  resumen: 'Wishes and regrets; would rather, it’s time.',
  reglas: [
    'wish / if only + past: you want the present to be different. I wish I had more time. I wish I were taller.',
    'wish / if only + had + participle: a regret about the past. I wish I hadn’t said that.',
    'wish + someone + would: you want someone (or something) to change. Not about yourself: never “I wish I would”.',
    'wish + could: an ability you don’t have. I wish I could swim.',
    'would rather + base verb (same person); would rather + another person + past: I’d rather you didn’t smoke.',
    'It’s (high) time + person + past: It’s time we went home.',
  ],
  ejemplos: [
    'I wish I had studied harder.',
    'I wish you would stop shouting.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: 'I don’t have a car. I wish I ___ one.', opciones: ['had', 'have', 'would have', 'will have'], regla: 'wish + past for the present: I wish I had…' },
    { tipo: 'elegir', frase: 'I failed the exam. I wish I ___ harder.', opciones: ['had studied', 'studied', 'would study', 'have studied'], regla: 'A regret about the past: wish + had + participle.' },
    { tipo: 'elegir', frase: 'My neighbour plays loud music every night. I wish he ___ it down.', opciones: ['would turn', 'turns', 'has turned', 'is turning'], regla: 'wish + someone + would: you want another person to change.' },
    { tipo: 'elegir', frase: 'I wish I ___ taller. I could play basketball better.', opciones: ['were', 'am', 'would be', 'will be'], regla: 'wish + past for the present. With be, “were” for every person.' },
    { tipo: 'elegir', frase: 'If only I ___ that email! Now my boss is angry.', opciones: ['hadn’t sent', 'didn’t send', 'wouldn’t send', 'haven’t sent'], regla: 'If only + had + participle: a regret about the past.' },
    { tipo: 'elegir', frase: 'I wish I ___ speak Chinese. It would help me at work.', opciones: ['could', 'can', 'will', 'would'], regla: 'wish + could for an ability you don’t have.' },
    { tipo: 'elegir', frase: 'It’s been raining all week. I wish it ___.', opciones: ['would stop', 'stops', 'will stop', 'has stopped'], regla: 'wish + would: you want something to change.' },
    { tipo: 'elegir', frase: 'You’re 25! It’s high time you ___ a job.', opciones: ['got', 'will get', 'have got', 'getting'], regla: 'It’s (high) time + person + past.' },
    { tipo: 'elegir', frase: 'I’d rather you ___ smoke in the house.', opciones: ['didn’t', 'won’t', 'wouldn’t', 'not to'], regla: 'would rather + another person + past.' },
    { tipo: 'elegir', frase: 'She wishes she ___ to the party last night, but she was ill.', opciones: ['had gone', 'went', 'would go', 'has gone'], regla: 'A regret about the past: wish + had + participle.' },
    { tipo: 'elegir', frase: 'I wish you ___ leaving your clothes on the floor!', opciones: ['would stop', 'stop', 'will stop', 'are stopping'], regla: 'wish + someone + would: a habit of someone else that annoys you.' },
    { tipo: 'elegir', frase: 'Do you ever wish you ___ in a big city instead of a village?', opciones: ['lived', 'live', 'will live', 'would live'], regla: 'wish + past for the present. Same person: never “you wish you would”.' },
    { tipo: 'elegir', frase: 'If only we ___ more time! The exam starts in five minutes.', opciones: ['had', 'have', 'will have', 'would have'], regla: 'If only + past for the present.' },
    { tipo: 'elegir', frase: 'I wish I ___ to him like that yesterday. Now he won’t speak to me.', opciones: ['hadn’t spoken', 'didn’t speak', 'wouldn’t speak', 'haven’t spoken'], regla: 'A regret about the past: wish + hadn’t + participle.' },
    { tipo: 'elegir', frase: 'I’d rather ___ at home tonight, if you don’t mind.', opciones: ['stay', 'to stay', 'stayed', 'staying'], regla: 'would rather + base verb when it is the same person.' },
    { tipo: 'reescribir', frase: 'I’m sorry I didn’t go to your party.', clave: 'WISH', inicio: 'I', fin: 'to your party.', correctas: ['wish I had gone', 'wish I had been', 'wish I’d been', 'wish I had come', 'wish I’d come', 'wish I’d gone'], regla: 'A regret about the past: wish + had + participle.' },
    { tipo: 'reescribir', frase: 'It’s a pity I can’t drive.', clave: 'ONLY', inicio: 'If', fin: 'drive.', correctas: ['only I could', 'only I were able to', 'only I was able to', 'only I knew how to'], regla: 'If only + could for an ability you don’t have.' },
    { tipo: 'reescribir', frase: 'My brother keeps taking my things. It’s so annoying.', clave: 'WOULD', inicio: 'I wish my brother', fin: 'taking my things.', correctas: ['would stop', 'would quit'], regla: 'wish + someone + would: you want another person to change.' },
    { tipo: 'reescribir', frase: 'It’s late: you should go to bed now.', clave: 'TIME', inicio: 'It’s', fin: 'to bed.', correctas: ['time you went', 'about time you went', 'time that you went', 'high time that you went', 'time to go', 'high time you went', 'time for you to go'], regla: 'It’s (high) time + person + past.' },
    { tipo: 'reescribir', frase: 'I’d prefer you not to tell anyone.', clave: 'RATHER', inicio: 'I’d', fin: 'anyone.', correctas: ['rather you didn’t tell', 'rather you did not tell'], regla: 'would rather + another person + past.' },
    { tipo: 'reescribir', frase: 'I regret not taking that job.', clave: 'WISH', inicio: 'I', fin: 'that job.', correctas: ['wish I had taken', 'wish I had accepted', 'wish I’d accepted', 'wish I’d taken'], regla: 'A regret about the past: wish + had + participle.' },
  ],
};

const RELATIVOS: Tema = {
  id: 'relativos',
  titulo: 'Relative clauses',
  resumen: 'who, which, whose, where, when; with and without commas.',
  reglas: [
    'who for people, which for things, whose for possession, where for places, when for times, why after “the reason”.',
    'Without commas (defining): the information is needed. You can use that, and leave out the pronoun when it is the object: the film (that) we saw.',
    'With commas (non-defining): extra information. Never that, and never leave the pronoun out.',
    'which after a comma can refer to the whole sentence: He passed, which surprised everyone.',
    'what = the thing that: What I need is a holiday.',
    'Prepositions: the house (which) I grew up in, or more formal, the house in which I grew up; to whom.',
  ],
  ejemplos: [
    'The woman who lives next door is a doctor.',
    'My sister, who lives in Madrid, is coming tomorrow.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: 'The woman ___ lives next door is a nurse.', opciones: ['who', 'which', 'whose', 'where'], regla: 'who for people.' },
    { tipo: 'elegir', frase: 'That’s the boy ___ father is a famous chef.', opciones: ['whose', 'who', 'who’s', 'which'], regla: 'whose for possession: his father → whose father.' },
    { tipo: 'elegir', frase: 'This is the village ___ my grandparents were born.', opciones: ['where', 'which', 'when', 'who'], regla: 'where for places (= in which).' },
    { tipo: 'elegir', frase: 'I’ll never forget the day ___ I met your mother.', opciones: ['when', 'where', 'which', 'whose'], regla: 'when for times.' },
    { tipo: 'elegir', frase: 'My laptop, ___ I bought last year, has already broken.', opciones: ['which', 'that', 'what', 'who'], regla: 'With commas: which, never that.' },
    { tipo: 'elegir', frase: 'Madrid, ___ is the capital of Spain, has more than three million people.', opciones: ['which', 'that', 'where', 'what'], regla: 'With commas: which for things, never that.' },
    { tipo: 'elegir', frase: 'He failed the exam, ___ surprised everyone.', opciones: ['which', 'that', 'what', 'who'], regla: 'which after a comma for the whole sentence.' },
    { tipo: 'elegir', frase: '___ I need now is a long holiday.', opciones: ['What', 'That', 'Which', 'Who'], regla: 'what = the thing that.' },
    { tipo: 'elegir', frase: 'The film ___ last night was really boring.', opciones: ['we saw', 'what we saw', 'we saw it', 'which we saw it'], regla: 'Without commas you can leave out the pronoun when it is the object. Never repeat “it”.' },
    { tipo: 'elegir', frase: 'This is the house ___ I grew up.', opciones: ['in which', 'which', 'in that', 'where in'], regla: 'Preposition + which (formal) = where. Never “in that”.' },
    { tipo: 'elegir', frase: 'My brother, ___ you met at my party, is getting married.', opciones: ['who', 'that', 'which', 'whose'], regla: 'With commas: who for people, never that.' },
    { tipo: 'elegir', frase: 'The person to ___ I spoke was very helpful.', opciones: ['whom', 'who', 'that', 'which'], regla: 'After a preposition, whom for people.' },
    { tipo: 'elegir', frase: 'Is there a shop near here ___ sells stamps?', opciones: ['that', 'where', 'what', 'who'], regla: 'that (or which) for things, without commas. The shop is the subject: not where.' },
    { tipo: 'elegir', frase: 'The reason ___ I called is to invite you to dinner.', opciones: ['why', 'which', 'what', 'where'], regla: 'the reason why.' },
    { tipo: 'reescribir', frase: 'I met a girl. Her brother plays for Real Madrid.', clave: 'WHOSE', inicio: 'I met a girl', fin: 'plays for Real Madrid.', correctas: ['whose brother'], regla: 'whose for possession: her brother → whose brother.' },
    { tipo: 'reescribir', frase: 'That’s the hotel. We stayed there last summer.', clave: 'WHERE', inicio: 'That’s the hotel', fin: 'last summer.', correctas: ['where we stayed'], regla: 'where for places.' },
    { tipo: 'reescribir', frase: 'My aunt is a doctor. She lives in Paris.', clave: 'WHO', inicio: 'My aunt,', fin: 'in Paris, is a doctor.', correctas: ['who lives'], regla: 'With commas: who for people, never that.' },
    { tipo: 'reescribir', frase: 'She didn’t call me, and that made me angry.', clave: 'WHICH', inicio: 'She didn’t call me,', fin: 'me angry.', correctas: ['which made'], regla: 'which after a comma for the whole sentence.' },
    { tipo: 'reescribir', frase: 'I want some peace and quiet.', clave: 'WHAT', inicio: 'Some peace and quiet is', fin: '.', correctas: ['what I want', 'what I would like', 'what I’d like', 'what I need'], regla: 'what = the thing that.' },
    { tipo: 'reescribir', frase: 'I spoke to a man. He was very kind.', clave: 'WHOM', inicio: 'The man to', fin: 'was very kind.', correctas: ['whom I spoke', 'whom I talked', 'whom I was speaking', 'whom I was talking'], regla: 'After a preposition, whom for people.' },
  ],
};

const MODALES: Tema = {
  id: 'modales',
  titulo: 'Modal verbs',
  resumen: 'Obligation, advice and deduction; must have, can’t have, should have.',
  reglas: [
    'must / have to: it is necessary. mustn’t: it is not allowed. don’t have to / needn’t: it is not necessary.',
    'should / ought to: advice. should have + participle: it was a good idea, but you didn’t do it.',
    'Deduction now: must (sure it is true), can’t (sure it isn’t), might / may / could (maybe).',
    'Deduction about the past: must have, can’t have / couldn’t have, might have + participle.',
    'could: general ability in the past. For one success: managed to / was able to.',
    'needn’t have + participle: you did it, but it wasn’t necessary.',
  ],
  ejemplos: [
    'You mustn’t use your phone in the exam.',
    'She must have forgotten about the meeting.',
  ],
  preguntas: [
    { tipo: 'elegir', frase: 'You ___ use your phone during the exam. It’s forbidden.', opciones: ['mustn’t', 'don’t have to', 'needn’t', 'shouldn’t have'], regla: 'mustn’t: it is not allowed.' },
    { tipo: 'elegir', frase: 'Tomorrow is Sunday, so I ___ get up early.', opciones: ['don’t have to', 'mustn’t', 'can’t', 'shouldn’t have'], regla: 'don’t have to: it is not necessary.' },
    { tipo: 'elegir', frase: 'He’s been working all day. He ___ be exhausted.', opciones: ['must', 'can’t', 'mustn’t', 'should have'], regla: 'Deduction: must when you are sure it is true.' },
    { tipo: 'elegir', frase: 'That ___ be Laura. She’s in London this week.', opciones: ['can’t', 'must', 'mustn’t', 'has to'], regla: 'Deduction: can’t when you are sure it isn’t true. Never mustn’t.' },
    { tipo: 'elegir', frase: 'You look ill. You ___ see a doctor.', opciones: ['should', 'mustn’t', 'can’t', 'needn’t'], regla: 'should for advice.' },
    { tipo: 'elegir', frase: 'I failed. I ___ studied more.', opciones: ['should have', 'must have', 'can’t have', 'might'], regla: 'should have + participle: a good idea that you didn’t follow.' },
    { tipo: 'elegir', frase: 'She didn’t answer the phone. She ___ been asleep.', opciones: ['might have', 'could', 'can’t be', 'must'], regla: 'Maybe, in the past: might have + participle.' },
    { tipo: 'elegir', frase: 'The streets are wet. It ___ rained last night.', opciones: ['must have', 'can’t have', 'should have', 'must'], regla: 'Sure about the past: must have + participle.' },
    { tipo: 'elegir', frase: 'He ___ stolen the money. He was with me all evening.', opciones: ['can’t have', 'must have', 'should have', 'mustn’t have'], regla: 'Sure it didn’t happen: can’t have + participle.' },
    { tipo: 'elegir', frase: 'The fire spread quickly, but everyone ___ escape.', opciones: ['managed to', 'could', 'can', 'might'], regla: 'One success in the past: managed to / was able to, not could.' },
    { tipo: 'elegir', frase: 'You ___ have bought bread. We already had some.', opciones: ['needn’t', 'mustn’t', 'don’t need', 'didn’t'], regla: 'needn’t have + participle: you did it, but it wasn’t necessary.' },
    { tipo: 'elegir', frase: 'When I was five, I ___ swim.', opciones: ['could', 'must', 'was able', 'managed'], regla: 'could: general ability in the past.' },
    { tipo: 'elegir', frase: 'In my school we ___ wear a uniform. It’s the rule.', opciones: ['have to', 'mustn’t', 'don’t have to', 'should have'], regla: 'have to: a rule, it is necessary.' },
    { tipo: 'elegir', frase: 'I’m not sure where Tom is. He ___ be at the gym.', opciones: ['might', 'must', 'can’t', 'should have'], regla: 'might / may / could when you are not sure.' },
    { tipo: 'elegir', frase: 'You ___ to apologise. It wasn’t your fault.', opciones: ['don’t need', 'mustn’t', 'needn’t', 'shouldn’t'], regla: 'don’t need to + verb = it is not necessary. needn’t goes without “to”.' },
    { tipo: 'reescribir', frase: 'I’m sure she forgot about the meeting.', clave: 'MUST', inicio: 'She', fin: 'about the meeting.', correctas: ['must have forgotten'], regla: 'Sure about the past: must have + participle.' },
    { tipo: 'reescribir', frase: 'It’s impossible that he saw us. It was too dark.', clave: 'HAVE', inicio: 'He', fin: 'us. It was too dark.', correctas: ['can’t have seen', 'cannot have seen', 'couldn’t have seen', 'could not have seen'], regla: 'Sure it didn’t happen: can’t / couldn’t have + participle.' },
    { tipo: 'reescribir', frase: 'It was a mistake to shout at him, but you did.', clave: 'HAVE', inicio: 'You', fin: 'at him.', correctas: ['shouldn’t have shouted', 'should not have shouted', 'ought not to have shouted', 'shouldn’t have yelled', 'should not have yelled'], regla: 'shouldn’t have + participle: a criticism of the past.' },
    { tipo: 'reescribir', frase: 'It isn’t necessary to wear a tie.', clave: 'HAVE', inicio: 'You', fin: 'wear a tie.', correctas: ['don’t have to', 'do not have to'], regla: 'don’t have to: it is not necessary.' },
    { tipo: 'reescribir', frase: 'Perhaps they missed the bus.', clave: 'MIGHT', inicio: 'They', fin: 'the bus.', correctas: ['might have missed'], regla: 'Maybe, in the past: might have + participle.' },
    { tipo: 'reescribir', frase: 'It is forbidden to take photos in the museum.', clave: 'ALLOWED', inicio: 'You', fin: 'take photos in the museum.', correctas: ['aren’t allowed to', 'are not allowed to', '’re not allowed to'], regla: 'not allowed to = mustn’t.' },
  ],
};

/** En la versión de venta no hay gramática (como el vocabulario). */
export const TEMAS: readonly Tema[] = import.meta.env.MODE === 'producto' ? [] : [CONDICIONALES, CAUSATIVAS, PASIVA, ESTILO_INDIRECTO, WISH, RELATIVOS, MODALES, CONECTORES];
