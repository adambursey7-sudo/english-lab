// «Exam style»: textos cortos con la forma de cada parte del examen. Escritos de cero para English Lab.
// Cloze: {buena/mala/mala/mala #por qué}. Open cloze: {respuesta|otra que vale #por qué}. La conversación usa el formato del cloze.
// Transformaciones: frase | CLAVE | segunda frase con ___ | respuesta ~ otra que vale | por qué.

export type Examen = 'b1' | 'b2' | 'c1' | 'pau';
export interface Texto { titulo: string; texto: string }

export const CLOZE: Record<'b1' | 'b2' | 'c1', readonly Texto[]> = {
  b1: [
    { titulo: 'Learning to surf', texto: 'Last summer I {took/made/went/gave #take lessons} surfing lessons for the first time. I was a bit {nervous/boring/serious/careful #nervous = worried about something new} because I am not very good {at/in/on/for #good at + noun} sports. On the first day we didn’t even go into the water: we practised on the sand for an hour. Then the teacher said we were ready. I {fell/dropped/lost/threw #fall off: fall, fell, fallen} off the board about twenty times, {but/so/because/unless #but joins two opposite ideas} I didn’t give {up/away/off/out #give up = stop trying}. By the end of the week, I could stand up for ten seconds. It was the best feeling in the world!' },
    { titulo: 'The night market', texto: 'Every August there is a night market in my town. People come from all over the island to {buy/pay/spend/cost #buy something, but pay for something and spend money} fruit, cheese and clothes. My family has {had/made/done/been #have a stall = own one} a stall there for ten years, and I help my parents every evening. It’s hard work, because you have to {carry/wear/drive/grow #carry = take in your hands or arms} heavy boxes and stand for hours, but I enjoy {talking/to talk/talk/talked #enjoy + -ing} to the customers. Last year a man bought all our cheese! He said it was the best he had {ever/never/yet/already #the best… ever} tasted. It’s very late when we finish, {so/if/because/or #so gives the result} we go straight to bed.' },
  ],
  b2: [
    { titulo: 'The return of the night train', texto: 'Night trains were once a popular way to travel, but cheap flights almost {drove/held/took/set #drive someone out of business} them out of business. Today, however, they are making a {comeback/feedback/setback/drawback #make a comeback = become popular again}. Many travellers are {concerned/interested/keen/fond #concerned about; but interested in, keen on, fond of} about the effect of flying on the climate, and they are willing to {spend/last/keep/cost #spend time doing something} more time travelling. You fall asleep in one city and {wake/stand/rise/open #wake up = stop sleeping} up in another, {which/what/that/it #which refers to the whole idea before the comma} means you do not need to pay for a hotel. The beds are not very wide, and the noise can {keep/make/let/stay #keep someone awake} you awake. But {according/due/thanks/depending #according to = as someone says} to a recent survey, nine out of ten passengers would do it again.' },
    { titulo: 'Why we leave things for tomorrow', texto: 'You have an essay to hand {in/off/up/down #hand in = give to the teacher} tomorrow, but suddenly cleaning your room seems a wonderful idea. We all do this from {time/day/moment/hour #from time to time = sometimes} to time, and it has very {little/few/less/least #have little to do with = not be related to} to do with being lazy. Experts say that we avoid a task because it makes us {feel/to feel/feeling/felt #make someone + verb, without “to”} bad. The problem is that the relief does not {last/take/spend/keep #last = continue for some time} long, and the task is still there. So what can you do? First, {break/fall/turn/shut #break down = divide into parts} the work down into small steps. Then promise yourself to work for just five minutes. {Once/Until/Unless/Whereas #once = as soon as} you have started, going on is much easier. Finally, do not be too {hard/strong/heavy/difficult #be hard on someone = be too strict} on yourself: nobody is perfect.' },
  ],
  c1: [
    { titulo: 'The sound of silence', texto: 'True silence is surprisingly hard to {come/get/go/look #hard to come by = difficult to find} by. Even in the middle of a forest, the distant hum of a road is rarely out of {earshot/eyesight/sound/ear #out of earshot = too far away to hear}. Researchers have {drawn/pulled/taken/caught #draw attention to something} attention to the effects of noise on our health: people who live near airports are more {likely/probable/possible/capable #be likely to + verb} to suffer from high blood pressure. Small wonder, then, that some hotels now {charge/price/value/owe #charge a fortune = ask for a lot of money} a fortune for a weekend without phones or music. Not everyone enjoys it, {though/despite/whereas/unless #though can go at the end: = however}. Some guests find the quiet unsettling and leave before the weekend is {over/down/away/off #be over = have finished}. Those who stay, on the other {hand/side/part/way #on the other hand}, often book again.' },
    { titulo: 'How to say sorry', texto: 'Saying sorry is harder than it looks. A good apology {calls/looks/stands/goes #call for = need} for three things: honesty, good timing and no excuses. The word “but” usually does more {harm/wrong/hurt/evil #do more harm than good} than good, as it shifts the {blame/fault/guilt/charge #shift the blame onto someone} onto the other person. Timing {matters/minds/cares/concerns #matter = be important} too. Apologise too soon and you may come {across/along/round/down #come across as = seem} as insincere; wait too long and the friendship may be damaged beyond {repair/fix/mend/solving #beyond repair = impossible to repair}. Above all, do not {expect/wait/hope/look #expect someone to do something} the other person to forgive you on the {spot/place/point/minute #on the spot = immediately}. An apology is a gift, not a deal.' },
  ],
};

export const ABIERTO: Record<'b1' | 'b2' | 'c1', readonly Texto[]> = {
  b1: [
    { titulo: 'My grandmother’s garden', texto: 'My grandmother has lived in the same house {for #for + a period of time} fifty years. Behind it there is {a|one #a + singular noun, the first time you mention it} small garden {where #where = in which, for places} she grows tomatoes, beans and flowers. She gets up {at|before|around|about|after|by #at + a time} six every morning to water the plants. In summer there are so {many #many + plural noun} tomatoes that she gives them {to #give something to someone} the neighbours. I love helping her, but I’m not as patient as she is.' },
    { titulo: 'Our trip to the volcano', texto: 'Last month our class went {on #go on a trip} a trip to a volcano. We {had|needed #have to = it is necessary; in the past, had to} to get up very early, because the bus left at seven. {When|As|Once #when = at the time that} we arrived, it was cold and windy, {so|and #so gives the result} the guide told us to put on our jackets. The volcano is much bigger {than #comparative + than} it looks in photos! We walked for two hours and had lunch at the top. I was very tired, but for me it was the best day {of|in #the best… of the year} the year.' },
  ],
  b2: [
    { titulo: 'The man who planted a forest', texto: 'When Tomás Vera retired, he did not want to spend his days in front {of #in front of} the television. {Instead|So #instead = in place of that}, he bought a bag of seeds and started planting trees {on|across|over|along #on a hill} the dry hill behind his village. At first people laughed {at #laugh at someone} him. They said that nothing {would|could|will|can #reported speech: will changes to would} ever grow there. Twenty years later, the hill is covered {with|in|by #covered with / in} trees, and birds that {had|have #past perfect passive: had not been seen} not been seen for decades have come back. Tomás, {who #who for people, after a comma} is now eighty-four, still walks up there every morning.' },
    { titulo: 'The good side of mistakes', texto: 'Nobody likes making mistakes, but they may be the best way {to #the best way to + verb} learn. In one study, students {were #passive: were asked} asked to guess the answers before reading a text. {Although|Though|While|Whilst #although + subject + verb} most of their guesses were wrong, they remembered more {than #more… than} the students {who|that #who / that for people} had only read it. It seems that the brain pays more attention {to #pay attention to} something that surprises it. So the next time you get an answer wrong, do not worry {about #worry about} it. Look {at|up|for #look at} the correct answer, think about why yours was different, and try again.' },
  ],
  c1: [
    { titulo: 'The longest walk', texto: 'It is not every day {that #it is not every day that…} you meet someone who has crossed a continent {on #on foot} foot. Irina Solberg did just that, and she did {so|it|that #do so = do what has just been said} without a phone or any real plan. What surprised her most was not the distance {but #not… but…} the kindness of strangers. {Had #had it not been for = if it hadn’t been for} it not been for a farmer who took her in during a storm, she would have given up in the first week. {Since|After #since + -ing, with the present perfect} returning home, she has written a book about the journey, {in #a book in which she describes…} which she describes every blister. “{No #no matter how = it doesn’t matter how} matter how tired you are,” she says, “there is always one more step in you.”' },
    { titulo: 'In praise of boredom', texto: 'There was a time {when #a time when} boredom was simply part of life. These days, we reach {for #reach for = put out your hand to take} our phones the moment we have {nothing|little #nothing to do} to do. Yet boredom has its uses. It gives the mind nothing to hold {on #hold on to = keep} to, so it begins to wander, and that is {how|when|where|why #that is how / when…} many of our best ideas are born. Children, {in #in particular} particular, need empty afternoons. {If|When|Whenever|Where #if + present, may} parents fill every hour of the day, they may be {doing|causing #do more harm than good} more harm than good.' },
  ],
};

/** Palabras que se pueden escribir en cada examen, contando la clave. */
export const LIMITE = { b2: [2, 5], c1: [3, 6] } as const;

const B2 = `
I haven’t seen Marta for two years. | LAST | The ___ Marta was two years ago. | last time I saw ~ last time that I saw | I haven’t… for… = the last time I… was… ago.
It was such a boring film that we left. | SO | The film ___ we left. | was so boring that ~ was so boring | such a + adjective + noun; so + adjective.
They are building a new hospital in the town. | BEING | A new hospital ___ in the town. | is being built | Present continuous passive: is being + participle.
I didn’t study more, and now I’m sorry about it. | WISH | I ___ more. | wish I had studied ~ wish that I had studied ~ wish I’d studied | wish + had + participle for the past.
“Did you lock the door?” my mother asked me. | IF | My mother asked me ___ the door. | if I had locked ~ if I’d locked ~ if I locked | Reported questions: if + subject + verb, one tense back.
It’s possible that Luis forgot the meeting. | MIGHT | Luis ___ the meeting. | might have forgotten ~ might have forgotten about | might have + participle: maybe, in the past.
I’ve never eaten such good bread. | BEST | This is ___ ever eaten. | the best bread I have ~ the best bread I’ve ~ the best bread that I’ve | the best… I’ve ever…
You don’t need to bring any food. | NECESSARY | It ___ to bring any food. | isn’t necessary ~ is not necessary ~ isn’t necessary for you ~ is not necessary for you | don’t need to = it isn’t necessary to.
She started learning Japanese three years ago. | BEEN | She ___ Japanese for three years. | has been learning ~ has been studying | has been + -ing for an action that continues.
We couldn’t play tennis because of the rain. | PREVENTED | The rain ___ tennis. | prevented us from playing ~ prevented us playing | prevent someone from + -ing.
“Let’s go to the beach,” said Ana. | SUGGESTED | Ana ___ to the beach. | suggested going ~ suggested that we go ~ suggested we go ~ suggested that we should go ~ suggested we should go ~ suggested that we went ~ suggested we went | suggest + -ing, never “suggest to go”.
The hairdresser is going to cut my hair tomorrow. | HAVE | I’m going ___ tomorrow. | to have my hair cut | have something done.
Nobody in the class is taller than Pablo. | TALLEST | Pablo is ___ the class. | the tallest person in ~ the tallest student in ~ the tallest in ~ the tallest boy in ~ the tallest pupil in ~ the tallest one in | the tallest… in the class.
I prefer walking to driving. | RATHER | I ___ than drive. | would rather walk ~ ’d rather walk ~ would rather go walking | would rather + verb + than + verb.
`;
const C1 = `
I had only just arrived when the phone rang. | SOONER | No ___ the phone rang. | sooner had I arrived than | No sooner + had + subject + participle + than.
I’m sure it wasn’t Elena who called. | HAVE | It ___ Elena who called. | can’t have been ~ cannot have been ~ can not have been ~ couldn’t have been ~ could not have been | can’t have + participle: you are sure it didn’t happen.
She didn’t realise her mistake until much later. | ONLY | It ___ that she realised her mistake. | was only much later | It was only… that…
They say that he is living abroad. | SAID | He ___ abroad. | is said to be living ~ is said to live | Reporting passive: is said to + be + -ing.
I’d prefer you not to smoke here. | RATHER | I ___ smoke here. | would rather you didn’t ~ would rather you did not ~ ’d rather you didn’t ~ ’d rather you did not ~ would rather you not ~ ’d rather you not ~ would rather that you didn’t ~ would rather that you did not | would rather + person + past.
The manager succeeded in calming everyone down. | MANAGED | The manager ___ everyone down. | managed to calm | succeed in + -ing = manage to + verb.
If you hadn’t helped us, we would have failed. | BUT | We ___ your help. | would have failed but for ~ would’ve failed but for ~ ’d have failed but for | but for = if it hadn’t been for.
His first novel made him famous. | THAT | It ___ made him famous. | was his first novel that | It was… that… gives emphasis.
We really should leave now. | TIME | It’s ___. | high time we left ~ about time we left ~ time we were leaving ~ high time we were leaving ~ time that we left ~ high time that we left ~ time we left ~ time for us to leave ~ high time for us to leave | It’s (high) time + subject + past.
There’s no point in complaining about it. | WORTH | It ___ about it. | isn’t worth complaining ~ is not worth complaining ~ ’s not worth complaining | worth + -ing.
Getting up early still feels strange to me. | USED | I’m ___ up early. | not used to getting ~ still not used to getting ~ not yet used to getting | It still feels strange, so you are NOT used to it yet: be (not) used to + -ing.
Although he was tired, he finished the race. | SPITE | He finished the race ___ tired. | in spite of being ~ in spite of feeling ~ in spite of having been ~ in spite of his being ~ in spite of him being | in spite of + -ing.
We couldn’t leave because of the storm. | MADE | The storm ___ for us to leave. | made it impossible | make it + adjective + for someone to.
People think that the painting was stolen in 1980. | THOUGHT | The painting ___ stolen in 1980. | is thought to have been | is thought to have + participle for the past.
`;
export const CLAVES = { b2: B2, c1: C1 } as const;

export interface TextoPau {
  titulo: string;
  /** Una por elemento: la prueba se marca tocando la frase. */
  frases: readonly string[];
  /** [afirmación, ¿verdadera?, frase o frases que lo demuestran]. */
  verdades: readonly (readonly [string, boolean, readonly number[]])[];
  /** [definición, palabra o expresión tal cual está en el texto ~ otras formas que se aceptan]. La primera sale en la explicación. */
  palabras: readonly (readonly [string, string])[];
}

export const PAU: readonly TextoPau[] = [
  {
    titulo: 'The library on wheels',
    frases: [
      'Three years ago, the village of Arbeja lost its only library because there was no money to repair the roof.',
      'Carla Medina, a retired bus driver, decided to do something about it.',
      'She bought an old school bus, took out the seats and filled it with more than two thousand books.',
      'Every Thursday she drives it to a different village and stays there until sunset.',
      'At first, hardly anyone came.',
      'Now there is often a queue, and some children even wait in the rain.',
      'Borrowing a book is free, although people can leave some coins for petrol.',
      'Carla says she has never been so busy in her life, and that she has no plans to stop.',
    ],
    verdades: [
      ['The library in Arbeja closed because few people used it.', false, [0]],
      ['People have to pay if they want to take a book home.', false, [6]],
      ['The bus was popular from the very beginning.', false, [4]],
      ['Carla wants to go on with the project.', true, [7]],
    ],
    palabras: [['no longer working because of your age', 'retired'], ['almost nobody', 'hardly anyone'], ['a line of people who are waiting', 'queue ~ a queue'], ['the time when the sun goes down', 'sunset']],
  },
  {
    titulo: 'A later start',
    frases: [
      'A secondary school in the north has changed its timetable so that lessons begin at ten instead of eight.',
      'The head teacher, Noa Brandt, had noticed that many students were falling asleep at their desks.',
      'Several doctors supported her idea, since teenagers need about nine hours of sleep.',
      'Some parents were against the change because they start work early and could not take their children to school.',
      'To solve this, the school now opens its doors at half past seven and offers a free breakfast.',
      'After one year, marks have improved in almost every subject.',
      'The only complaint comes from the sports clubs, which now have to train in the dark.',
      'Other schools in the area are planning to do the same next September.',
    ],
    verdades: [
      ['All the parents liked the new timetable.', false, [3]],
      ['Students get better results now.', true, [5]],
      ['Families have to pay for the breakfast.', false, [4]],
      ['No other school is interested in the idea.', false, [7]],
    ],
    palabras: [['seen or become aware of', 'noticed ~ had noticed'], ['young people between thirteen and nineteen', 'teenagers'], ['agreed with and helped', 'supported'], ['become better', 'improved ~ have improved']],
  },
  {
    titulo: 'Shoes from the sea',
    frases: [
      'Two brothers from a fishing village have found an unusual use for the plastic that ends up on their beach: they turn it into shoes.',
      'The idea was born when the younger one, Ilias, cut his foot on a broken bottle.',
      'Since then, they have collected more than six tonnes of rubbish with the help of their neighbours.',
      'The plastic is washed, cut into tiny pieces and melted in a small workshop behind their house.',
      'Each pair takes about three hours to make and costs forty euros.',
      'A large company offered to buy the business last year, but the brothers refused.',
      'They would rather stay small and employ people from the village.',
      'Part of the money they make is used to clean other beaches on the coast.',
    ],
    verdades: [
      ['The brothers collected all the rubbish on their own.', false, [2]],
      ['They sold their business to a large company.', false, [5]],
      ['They spend some of their earnings on keeping the coast clean.', true, [7]],
      ['The shoes are made in a big factory in the city.', false, [3]],
    ],
    palabras: [['not common', 'unusual'], ['very small', 'tiny'], ['said no', 'refused'], ['things that people throw away', 'rubbish']],
  },
];

export const CONVERSACIONES: readonly Texto[] = [
  { titulo: 'Planning a birthday party', texto: 'Your friend: Hi! Are you free on Saturday? It’s my sister’s birthday.\nYou: {Yes, I am. What are you planning?/Yes, she is. What are you planning?/Yes, I did. What do you plan?/Yes, I have. What is planning? #Are you…? Yes, I am.}\nYour friend: A surprise party at the beach, with music and lots of food.\nYou: Sounds great! {What time does it start?/What time it starts?/What time did it start?/How long does it start? #The answer is “At six”: what time + does + subject + verb.}\nYour friend: At six, but come at five if you can help me.\nYou: Of course. {Do you want me to bring anything?/Do you want that I bring anything?/Do you like me to bring anything?/Want you me to bring anything? #want someone to do something}\nYour friend: Yes, please! Some drinks would be perfect.\nYou: No problem. {How many people are coming?/How much people are coming?/How many people is coming?/How many people they are coming? #people is plural: how many people are…}\nYour friend: About fifteen.\nYou: {And how do we get there?/And how we get there?/And how long do we get there?/And how do we get to there? #The answer is “By bus”: how + do + subject + verb. Get there, without “to”.}\nYour friend: By bus. The number 4 stops right next to the beach.' },
  { titulo: 'A lost backpack', texto: 'Assistant: Good morning. How can I help you?\nYou: Good morning. {I’ve lost my backpack./I’ve missed my backpack./I lose my backpack./My backpack has lost. #lose = not find something; miss = not catch a bus, or feel sad without someone}\nAssistant: I’m sorry to hear that. When did you last have it?\nYou: {I had it on the bus this morning./I have had it on the bus since this morning./I have it on the bus this morning./I was had it on the bus this morning. #When did…? asks about the past: past simple.}\nAssistant: I see. Can you describe it?\nYou: {It’s blue, with a white zip./It’s blue, with a zip white./It likes blue, with a white zip./He is blue, with a white zip. #The adjective goes before the noun; use “it” for things.}\nAssistant: And what was inside?\nYou: {My books and some money./My books and any money./My book and a money./There was my books and money. #some in positive sentences; money has no plural and no “a”}\nAssistant: Let me look… Yes, I think this is yours.\nYou: Thank you so much! {Do I have to sign anything?/Must I to sign anything?/Have I sign anything?/Do I must sign anything? #do + subject + have to + verb}\nAssistant: Just here, please.' },
];
