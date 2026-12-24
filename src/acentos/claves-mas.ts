// En qué fijarse en cada frase común para los cuatro países de mas.ts (se unen a COMUNES en voces.ts).
// Nueva Zelanda no lleva la 9: su única voz no la grabó.
type Clave = [palabra: string, nota: string];
export const CLAVES_MAS: Record<number, { can: Clave; ind: Clave; zaf: Clave; nzl?: Clave }> = {
  2: { can: ['store', 'The “r” in “her” and “store” is said clearly.'], ind: ['things', '“Things” can start with a soft “t”.'], zaf: ['store', 'There’s no “r” at the end of “store”.'], nzl: ['bring', 'The “i” in “bring” and “things” can sound close to “uh”.'] },
  3: { can: ['Bob', 'The “o” in “Bob” is open, like “ah”.'], ind: ['thick', '“Thick” can start with a soft “t”.'], zaf: ['slabs', 'The “a” in “slabs” and “snack” can sound close to “e”.'], nzl: ['Six', '“Six” can sound close to “sux”.'] },
  4: { can: ['for', 'The “r” in “for” is said.'], ind: ['plastic', 'The “p” in “plastic” has little or no puff of air.'], zaf: ['for', 'There’s no “r” at the end of “for”.'], nzl: ['big', '“Big” can sound close to “bug”.'] },
  5: { can: ['her', 'The “r” in “her” is said.'], ind: ['three', '“Three” can sound close to “tree”.'], zaf: ['bags', '“Bags” can sound close to “begs”.'], nzl: ['red', '“Red” can sound close to “rid”, and “bags” to “begs”.'] },
  7: { can: ['beautiful', 'The “t” in “beautiful” is a quick “d”.'], ind: ['division', 'Listen to the “v” in “division”: is it closer to a “w”?'], zaf: ['white', '“White light” can be long and flat, almost “waaht laaht”.'], nzl: ['division', 'The “i” in “division” can sound close to “uh”.'] },
  9: { can: ['according', 'The “r” in “according” is said.'], ind: ['pot', 'The “p” in “pot” has little or no puff of air.'], zaf: ['according', 'The “r” in “according” is not said.'] },
  10: { can: ['ever', 'The “r” in “ever” is said.'], ind: ['People', 'The “p” in “people” has little or no puff of air.'], zaf: ['finds', 'The vowel in “finds” can be long and flat, almost “fahnds”.'], nzl: ['it', '“It” can sound close to “ut”.'] },
  12: { can: ['Throughout', 'The “-out” is the famous Canadian sound: it starts like “uh”.'], ind: ['Throughout', '“Throughout” can start with a soft “t”.'], zaf: ['various', 'Listen to the “r” in “various”.'], nzl: ['centuries', 'The first “e” in “centuries” can sound close to “i”.'] },
  13: { can: ['without', 'The “-out” is the famous Canadian sound: it starts like “uh”.'], ind: ['without', 'The “th” in “without” can sound close to “d”.'], zaf: ['accepted', 'The “a” in “accepted” can sound close to “e”.'], nzl: ['accepted', 'The first “e” in “accepted” can sound close to “i”.'] },
  17: { can: ['Others', 'You can hear the “r” in “others”.'], ind: ['Others', 'The “th” in “others” can sound close to “d”.'], zaf: ['tried', 'The vowel in “tried” can be long and flat, almost “trahd”.'], nzl: ['physically', 'The “i” in “physically” can sound close to “uh”.'] },
  20: { can: ['about', '“About” is the famous Canadian word: it starts like “a-buh”.'], ind: ['rainbow', 'Listen to the pure vowels in “rainbow”.'], zaf: ['formed', 'There’s no “r” in “formed”.'], nzl: ['Many', 'The “e” sound in “many” goes up, close to “i”.'] },
};
