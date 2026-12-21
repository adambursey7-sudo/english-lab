// Tema «Linking words»: elegir por el significado, elegir por la estructura (despite / although / however), unir dos frases
// y párrafos con huecos. Escrito para English Lab.
import type { Parrafo, Tema } from './temas';

const PARRAFOS: readonly Parrafo[] = [
  {
    titulo: 'Essay: mobile phones at school',
    texto: 'Many schools have banned mobile phones. ___, teachers say that students pay more attention in class. ___, some families are not happy with the rule, ___ they want to be able to call their children. ___ this problem, some schools now keep the phones in a box during lessons. ___, I think this is the fairest solution for everyone.',
    huecos: [
      { opciones: ['As a result', 'However', 'Otherwise', 'In spite of this'], regla: 'The second sentence is the result of the ban: as a result.' },
      { opciones: ['However', 'Whereas', 'Although', 'Because of'], regla: 'A new sentence with the opposite idea and a comma: however. Although would need two parts in one sentence.' },
      { opciones: ['because', 'because of', 'due to', 'owing to'], regla: 'because + subject + verb (they want). Because of and due to take a noun.' },
      { opciones: ['Because of', 'Because', 'Although', 'So that'], regla: 'because of + noun (this problem).' },
      { opciones: ['All in all', 'Firstly', 'For instance', 'Whereas'], regla: 'The last sentence gives the general idea: all in all.' },
    ],
  },
  {
    titulo: 'Email: a trip to La Palma',
    texto: 'Hi Sam! We finally went to La Palma last weekend. ___ the bad weather, we had a great time. We walked a lot, ___ my knee was hurting. On Sunday it was so foggy that we couldn’t go to the beach, ___ we visited a museum ___. You should come with us next time! Bring a warm jacket, ___ it gets cold at night.',
    huecos: [
      { opciones: ['Despite', 'Although', 'However', 'Because'], regla: 'despite + noun (the bad weather). Although needs a verb.' },
      { opciones: ['even though', 'in spite of', 'despite', 'so that'], regla: 'even though + subject + verb (my knee was hurting).' },
      { opciones: ['so', 'because', 'although', 'unless'], regla: 'so + result.' },
      { opciones: ['instead', 'instead of', 'however', 'unlike'], regla: 'instead goes alone at the end; instead of needs something after it.' },
      { opciones: ['in case', 'in order to', 'unless', 'so as to'], regla: 'in case + present: because it may happen.' },
    ],
  },
  {
    titulo: 'Article: learning to cook',
    texto: 'Learning to cook has many advantages. ___, it is much cheaper than eating out. ___, you know exactly what is in your food. You don’t need to be an expert: start with easy dishes, ___ omelettes or salads. ___ you can make four or five of them, try something harder. And don’t give up: you won’t improve ___ you make a few mistakes.',
    huecos: [
      { opciones: ['To begin with', 'In conclusion', 'As a result', 'On the contrary'], regla: 'The first reason in a list: to begin with.' },
      { opciones: ['In addition', 'However', 'Instead', 'Otherwise'], regla: 'Another advantage: in addition.' },
      { opciones: ['such as', 'for example of', 'as for', 'so as'], regla: 'such as + examples.' },
      { opciones: ['As soon as', 'By the time', 'Until', 'In case'], regla: 'as soon as = immediately after you can do it.' },
      { opciones: ['unless', 'if', 'as long as', 'whether'], regla: 'unless = if not: if you don’t make mistakes, you won’t improve.' },
    ],
  },
  {
    titulo: 'Essay: living in a village',
    texto: 'Is it better to live in a village or in a city? ___, villages are quiet and people know each other. ___, there are fewer jobs and hardly any buses. Young people often leave ___ find work, ___ older people usually prefer to stay. ___, both places have good and bad points, and it depends on what you need.',
    huecos: [
      { opciones: ['On the one hand', 'In contrast', 'As a result', 'Even so'], regla: 'The first of two views: on the one hand…' },
      { opciones: ['On the other hand', 'In other words', 'For this reason', 'For instance'], regla: '…and the second one: on the other hand.' },
      { opciones: ['in order to', 'so that', 'in case', 'because of'], regla: 'in order to + verb (find). So that needs a subject.' },
      { opciones: ['whereas', 'despite', 'so that', 'unless'], regla: 'whereas compares two groups: young people / older people.' },
      { opciones: ['To sum up', 'To begin with', 'For example', 'Otherwise'], regla: 'The last sentence, with the main idea: to sum up.' },
    ],
  },
  {
    titulo: 'Report: the school library',
    texto: 'The library is used by about sixty students a day. Most of them come ___ it is a quiet place to study. ___, the computers are very old and three of them do not work. ___, students often have to wait for a long time. We suggest buying five new computers ___ everyone can finish their work. The library could also open earlier, ___ a teacher is there.',
    huecos: [
      { opciones: ['because', 'due to', 'so that', 'therefore'], regla: 'because + subject + verb (it is).' },
      { opciones: ['Unfortunately', 'For example', 'As a result', 'In conclusion'], regla: 'It introduces something bad: unfortunately.' },
      { opciones: ['Consequently', 'Nevertheless', 'In contrast', 'Instead'], regla: 'Waiting is the result of the old computers: consequently.' },
      { opciones: ['so that', 'in order to', 'because of', 'so as to'], regla: 'so that + subject + can. In order to takes a verb.' },
      { opciones: ['provided that', 'in spite of', 'even though', 'as well as'], regla: 'provided that = only if.' },
    ],
  },
  {
    titulo: 'Review: a film',
    texto: 'I watched this film last night ___ my friends had recommended it. The story is quite simple. ___, the actors are so good that you never get bored. The music is wonderful ___, and it stays in your head for days. ___ the ending, I won’t say anything, but have some tissues ready. ___, it is the best film I’ve seen this year.',
    huecos: [
      { opciones: ['because', 'so', 'despite', 'so that'], regla: 'because + reason.' },
      { opciones: ['Nevertheless', 'Therefore', 'For this reason', 'In other words'], regla: 'A simple story, but good actors: nevertheless.' },
      { opciones: ['as well', 'as well as', 'furthermore', 'in addition to'], regla: 'as well goes alone at the end; as well as needs something after it.' },
      { opciones: ['As for', 'Unlike', 'Instead of', 'Owing to'], regla: 'as for = to change to another point (the ending).' },
      { opciones: ['In my opinion', 'On the contrary', 'Otherwise', 'In the meantime'], regla: 'Your own view: in my opinion.' },
    ],
  },
];

export const CONECTORES: Tema = {
  id: 'conectores',
  titulo: 'Linking words',
  resumen: 'Although, despite, however, so that, unless… what they mean and what goes after them.',
  reglas: [
    'Although / even though / whereas / because + subject + verb: Although it was late, we stayed.',
    'Despite / in spite of / because of / due to + noun or -ing: Despite the rain, we went out.',
    'However / therefore / in addition start a new sentence, with a comma after them. Never join two sentences with just a comma.',
    'In order to / so as to + verb. So that + subject + can, could, will or would.',
    'Unless = if not. In case = because something may happen.',
    'Don’t use two for the same idea: “Although it rained, but we went out” is wrong.',
  ],
  ejemplos: [
    'Although he was tired, he kept running.',
    'He was tired. However, he kept running.',
  ],
  preguntas: [
    // Por la estructura
    { tipo: 'elegir', frase: '___ it was very cold, we swam in the sea.', opciones: ['Although', 'Despite', 'However', 'In spite of'], regla: 'although + subject + verb (it was).' },
    { tipo: 'elegir', frase: '___ the cold, we swam in the sea.', opciones: ['Despite', 'Although', 'Even though', 'However'], regla: 'despite + noun (the cold).' },
    { tipo: 'elegir', frase: 'It was very cold. ___, we swam in the sea.', opciones: ['However', 'Although', 'Despite', 'Whereas'], regla: 'A new sentence with a comma after the linking word: however.' },
    { tipo: 'elegir', frase: 'In spite of ___ no experience, she got the job.', opciones: ['having', 'she had', 'have', 'to have'], regla: 'in spite of + noun or -ing.' },
    { tipo: 'elegir', frase: 'The flight was cancelled ___ the strong wind.', opciones: ['because of', 'because', 'since', 'so'], regla: 'because of + noun. Because and since need a verb.' },
    { tipo: 'elegir', frase: 'I didn’t call you ___ my phone was broken.', opciones: ['because', 'because of', 'due to', 'owing to'], regla: 'because + subject + verb (my phone was).' },
    { tipo: 'elegir', frase: 'She is saving money ___ she can travel next summer.', opciones: ['so that', 'in order to', 'so as to', 'because of'], regla: 'so that + subject + can.' },
    { tipo: 'elegir', frase: 'He left early ___ avoid the traffic.', opciones: ['in order to', 'so that', 'in case', 'for'], regla: 'in order to + verb.' },
    { tipo: 'elegir', frase: 'Even though ___ hard, he failed the test.', opciones: ['he studied', 'studying', 'his studying', 'to study'], regla: 'even though + subject + verb.' },
    { tipo: 'elegir', frase: 'We stayed at home ___ going out.', opciones: ['instead of', 'instead', 'although', 'so that'], regla: 'instead of + -ing. Instead alone goes at the end.' },
    { tipo: 'elegir', frase: '___ being cheap, the restaurant is very good.', opciones: ['As well as', 'Moreover', 'As well', 'Also'], regla: 'as well as + -ing = and also.' },
    // Por el significado
    { tipo: 'elegir', frase: 'My brother loves football, ___ I can’t stand it.', opciones: ['whereas', 'because', 'so', 'unless'], regla: 'whereas compares two different people or things.' },
    { tipo: 'elegir', frase: 'You won’t get a ticket ___ you book today. They are almost sold out.', opciones: ['unless', 'if', 'in case', 'as long as'], regla: 'unless = if not: if you don’t book today.' },
    { tipo: 'elegir', frase: 'Take some water with you ___ you get thirsty.', opciones: ['in case', 'unless', 'even if', 'so that'], regla: 'in case = because it may happen.' },
    { tipo: 'elegir', frase: 'The shop was closed. ___, we had to order the food online.', opciones: ['Therefore', 'Nevertheless', 'Moreover', 'In contrast'], regla: 'The second sentence is the result: therefore.' },
    { tipo: 'elegir', frase: 'The flat is small and dark. ___, it is a long way from the centre.', opciones: ['Moreover', 'However', 'Therefore', 'Instead'], regla: 'Another negative point: moreover adds an idea.' },
    { tipo: 'elegir', frase: 'Some animals sleep in winter, ___ bears and hedgehogs.', opciones: ['such as', 'as well as', 'instead of', 'unlike'], regla: 'such as + examples: bears and hedgehogs do sleep in winter.' },
    { tipo: 'elegir', frase: 'Hurry up! ___, we’ll miss the start of the film.', opciones: ['Otherwise', 'Therefore', 'Meanwhile', 'Even so'], regla: 'otherwise = if not (if you don’t hurry up).' },
    { tipo: 'elegir', frase: 'You make the salad. ___, I’ll lay the table.', opciones: ['In the meantime', 'As a result', 'In other words', 'On the contrary'], regla: 'in the meantime = at the same time, while you do that.' },
    { tipo: 'elegir', frase: 'He’s bilingual. ___, he speaks two languages perfectly.', opciones: ['In other words', 'However', 'As a result of', 'On the other hand'], regla: 'in other words says the same thing more clearly.' },
    { tipo: 'elegir', frase: '“Are you bored?” “___, I’m having a great time!”', opciones: ['On the contrary', 'As a result', 'In addition', 'In contrast'], regla: 'on the contrary = no, the opposite is true. In contrast compares two different things.' },
    { tipo: 'elegir', frase: 'I’ll lend you my bike ___ you give it back tomorrow.', opciones: ['as long as', 'unless', 'even though', 'whereas'], regla: 'as long as = only if.' },
    // Unir dos frases
    { tipo: 'reescribir', frase: 'It was raining, but we went for a walk.', clave: 'DESPITE', inicio: 'We went for a walk', fin: 'rain.', correctas: ['despite the'], regla: 'despite + noun.' },
    { tipo: 'reescribir', frase: 'She was ill, but she went to work.', clave: 'ALTHOUGH', inicio: 'She went to work', fin: 'ill.', correctas: ['although she was', 'although she was feeling', 'although she felt'], regla: 'although + subject + verb.' },
    { tipo: 'reescribir', frase: 'The match was cancelled because it snowed.', clave: 'OF', inicio: 'The match was cancelled', fin: 'snow.', correctas: ['because of the', 'on account of the', 'because of'], regla: 'because of + noun.' },
    { tipo: 'reescribir', frase: 'He whispered. He didn’t want to wake the baby.', clave: 'SO', inicio: 'He whispered', fin: 'wake the baby.', correctas: ['so as not to', 'so that he wouldn’t', 'so he wouldn’t', 'so that he didn’t', 'so he didn’t', 'so that he would not', 'so that he did not', 'so he would not', 'so he did not'], regla: 'so as not to + verb, or so that + subject + wouldn’t.' },
    { tipo: 'reescribir', frase: 'If you don’t hurry, you’ll be late.', clave: 'UNLESS', inicio: 'You’ll be late', fin: '.', correctas: ['unless you hurry', 'unless you hurry up'], regla: 'unless = if not, so the verb is positive.' },
    { tipo: 'reescribir', frase: 'He had a map, but he got lost.', clave: 'SPITE', inicio: 'He got lost', fin: 'a map.', correctas: ['in spite of having', 'in spite of having had', 'in spite of his having'], regla: 'in spite of + -ing.' },
    { tipo: 'reescribir', frase: 'We didn’t take the car. We walked.', clave: 'INSTEAD', inicio: 'We walked', fin: 'the car.', correctas: ['instead of taking', 'instead of using', 'instead of driving'], regla: 'instead of + -ing.' },
    { tipo: 'reescribir', frase: 'I’ll write down the address because I might forget it.', clave: 'CASE', inicio: 'I’ll write down the address', fin: 'it.', correctas: ['in case I forget', 'just in case I forget', 'in case I should forget'], regla: 'in case + present, not “will” or “might”.' },
    { tipo: 'reescribir', frase: 'You can use my laptop, but only if you are careful.', clave: 'PROVIDED', inicio: 'You can use my laptop', fin: 'careful.', correctas: ['provided that you are', 'provided you are', 'provided that you’re', 'provided you’re'], regla: 'provided (that) = only if.' },
    { tipo: 'reescribir', frase: 'She speaks French and she also speaks Italian.', clave: 'WELL', inicio: 'She speaks Italian', fin: 'French.', correctas: ['as well as', 'as well as speaking'], regla: 'as well as + noun or -ing.' },
  ],
  parrafos: PARRAFOS,
};
