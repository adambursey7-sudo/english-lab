// «Real talk»: gente de verdad hablando y una pregunta de comprensión como las del examen. Las de Dublín son conversaciones
// de EdAcc (Universidad de Edimburgo, CC BY-SA 4.0), elegidas sin tacos ni nombres; las demás, las grabaciones de «Listen».
import type { Muestra } from './datos';

const EDACC = { autor: 'EdAcc, University of Edinburgh', licencia: 'CC BY-SA 4.0', enlace: 'https://groups.inf.ed.ac.uk/edacc/' };
const charla = (n: number, quien: string, texto: string, pista: string): Muestra => ({ id: `charla-${n}`, archivo: `acentos/dub/charla-${n}.mp3`, quien, texto, pista, ...EDACC });

/** Conversaciones que no salen en «Listen». */
export const CHARLAS: Muestra[] = [
  charla(7984, 'A Dubliner talking to a friend', 'I was in Anfield once and, in the gift shop, they have like a little book in there that you can buy, and it’s all the chants that Liverpool use at their games.', 'Anfield is Liverpool’s football stadium. A “chant” is a song that fans sing.'),
  charla(8078, 'A Dubliner talking to a friend', 'So like green and blue are like the same thing. It’s just like the one word for like both.', '“Like” is a filler here: it doesn’t mean anything. Take it out and the sentence is easy.'),
  charla(8165, 'A Dubliner talking to a friend', 'My favourite one from the Eurovision was Moldova, but mainly just because they decided to go with a violin, a guitar, rapping and an accordion. Now what can get better than that?', 'He says “the Eurovision”. Many people just say “Eurovision”, without “the”.'),
  charla(7956, 'A Dubliner talking to a friend', 'Remember there was that little girl in that room? She had a really thick Scottish accent. It was pretty funny.', 'A “thick” accent is a very strong accent.'),
  charla(7993, 'Someone from south Dublin', 'I was looking at the Ryanair website today and I kinda realised how cheap flights can be if you book them well in advance. I was kinda thinking like, I technically could go anywhere in the world.', '“Well in advance” = a long time before. “Kinda” = kind of.'),
  charla(8196, 'Someone from south Dublin', 'I remember we had to go for a fishing lesson once, and they were like, oh, we have none left, but it should be grand anyway, just go and do it, go fish.', '“It should be grand” = it will be fine. “They were like” = they said.'),
  charla(8172, 'Someone from south Dublin', 'Yeah, we should get into street performing. You know those guys who are like statues, but then, if you give a coin, they just do a dance for you?', '“Get into” something = start doing it.'),
];

export interface PreguntaCharla { muestra: string; pregunta: string; buena: string; malas: [string, string] }

export const PREGUNTAS_CHARLA: PreguntaCharla[] = [
  { muestra: 'charla-7984', pregunta: 'What can you buy in the gift shop?', buena: 'a book with the fans’ songs', malas: ['tickets for a match', 'a book about the players’ lives'] },
  { muestra: 'charla-8078', pregunta: 'What is he talking about?', buena: 'a language with one word for two colours', malas: ['a person who can’t see any colours', 'the colours of two football teams'] },
  { muestra: 'charla-8165', pregunta: 'Why did he like the song from Moldova?', buena: 'It mixed very different things.', malas: ['The singer had a beautiful voice.', 'It was slow and serious.'] },
  { muestra: 'charla-7956', pregunta: 'What did he notice about the girl?', buena: 'her strong accent', malas: ['her clothes', 'her jokes'] },
  { muestra: 'charla-7993', pregunta: 'What did he realise today?', buena: 'You save money if you book early.', malas: ['Flights are cheaper at the last minute.', 'The website wasn’t working.'] },
  { muestra: 'charla-8196', pregunta: 'What happened with the fishing lesson?', buena: 'There were none left, so they were told to just go and fish.', malas: ['They caught a lot of fish.', 'They were late and missed it.'] },
  { muestra: 'charla-8172', pregunta: 'What do the performers do when you give them a coin?', buena: 'They dance.', malas: ['They sing a song.', 'They say thank you and leave.'] },
  { muestra: 'dub-1', pregunta: 'How much money did the girlfriend spend?', buena: 'more than a thousand', malas: ['about a hundred', 'nothing: the game was free'] },
  { muestra: 'dub-3', pregunta: 'What does he say about supermarkets?', buena: 'You often find them next to each other.', malas: ['They are closing in his city.', 'They all have the same prices.'] },
  { muestra: 'bir-1', pregunta: 'Why did the smiths come to Birmingham?', buena: 'There were traders and shoppers there.', malas: ['There was a new school for them.', 'Their villages had no water.'] },
  { muestra: 'bir-2', pregunta: 'How does he feel about Birmingham?', buena: 'proud', malas: ['bored', 'worried'] },
  { muestra: 'bir-3', pregunta: 'What does he say he’s going to do?', buena: 'travel to space', malas: ['leave Birmingham', 'write a book about advertising'] },
  { muestra: 'man-2', pregunta: 'What did Ian know a lot about?', buena: 'books and music', malas: ['doors and houses', 'football and boxing'] },
  { muestra: 'man-3', pregunta: 'What does he collect?', buena: 'records', malas: ['stamps', 'old posters'] },
  { muestra: 'aus-1', pregunta: 'Where has she lived for most of her life?', buena: 'in Western Australia', malas: ['in Sydney', 'in England'] },
  { muestra: 'aus-3', pregunta: 'What does he do in his free time?', buena: 'He rings church bells and watches birds.', malas: ['He plays the piano and paints.', 'He teaches young doctors.'] },
];
