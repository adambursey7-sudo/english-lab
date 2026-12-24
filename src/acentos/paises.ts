// Qué papel tiene el inglés en cada país y cuánta gente lo habla (los colores del globo), y los países con su propio inglés que van
// en corto: dibujo, claves y voz, sin juegos (los que sí los llevan, en mas.ts y asia.ts).
// Colores (Adam, 24/12/2026): rojo donde es la primera lengua, naranja donde es oficial junto a otras y, en el resto, azules según cuánta gente lo habla.
// Papeles: lista de países con el inglés como lengua oficial de Wikipedia (24/12/2026), con este criterio:
//   principal  = lo que habla la mayoría en su día a día (también donde lo de casa es un criollo de base inglesa);
//   oficial    = oficial junto a otras lenguas o segunda lengua del país;
//   comun      = no es oficial, pero se usa mucho en el trabajo, la universidad o el comercio;
//   extranjera = ni oficial ni de uso diario: se aprende en la escuela.
import type { Muestra } from './datos';

export type Papel = 'principal' | 'oficial' | 'comun' | 'extranjera';
export const PAPELES: Record<Papel, { titulo: string; frase: string; color?: string }> = {
  principal: { titulo: 'Main language', color: '#c81e2c', frase: 'Most people here speak English, or a creole that grew from it, every day.' },
  oficial: { titulo: 'Official, with other languages', color: '#f59a23', frase: 'English is an official language here, but many people speak another language at home.' },
  comun: { titulo: 'Not official, but common', frase: 'English isn’t official here, but people use it a lot at work or at university.' },
  extranjera: { titulo: 'Foreign language', frase: 'English isn’t an official language here. Most people who speak it learned it at school.' },
};

/** Tramos de población que dice hablar inglés, de menos a más: el color de los países donde no es oficial. Un solo azul, cada vez más oscuro (validado sobre el color del mar). */
export const TRAMOS = [
  { titulo: 'Under 10%', color: '#86b6ea' },
  { titulo: '10–29%', color: '#5a94db' },
  { titulo: '30–49%', color: '#3673c2' },
  { titulo: '50–79%', color: '#1c529e' },
  { titulo: '80% or more', color: '#0a2a5e' },
] as const;
export const SIN_DATO = { titulo: 'No reliable data', color: '#cbc5ba' } as const;

/**
 * Clave del mapa → tramo (índice de TRAMOS). Un país sin dato fiable no está, y sale en gris. Solo tramos, porque las cifras son
 * de años y preguntas distintas. Cifra y fuente de cada uno, y los descartados: docs/loop-acentos/hablantes.md.
 */
export const HABLAN: Record<string, number> = Object.fromEntries([
  'AFG BGD BRA CHL CHN COL CRI DZA ECU GTM MMR MWI NPL PER RUS SLV YEM',
  'AND ARG COK IND JPN KAZ KHM LKA LSO MAR MDG MEX MUS NAM PAN ROU RWA THA TUN TUR TZA URY ZMB',
  'ABW ASM BGR BRN BWA CHE CMR CZE EGY ESP FRA HRV HUN ISR ITA JOR LBN LCA LTU PAK POL PRI PRT SVK SWZ SYC TON UGA WSM',
  'AUT BEL BLZ DEU EST FSM GHA GRC HKG KIR KNA LUX LVA MNP MSR MYS NGA PHL PNG SGP SVN VUT ZAF',
  'AIA ATG AUS BHS BMU BRB CAN CYM CYP DMA DNK FIN FLK GRD GUM GUY IMN IRL ISL JAM JEY LBR MHL MLT NFK NLD NOR NRU NZL PLW SLE SWE TTO USA VCT VGB VIR',
].flatMap((t, i) => t.split(' ').map((c) => [c, i])).concat(['England', 'Scotland', 'Wales', 'N. Ireland'].map((c) => [c, 4])));

const lista = (papel: Papel, t: string): [string, { nombre: string; papel: Papel }][] =>
  t.split(';').map((x) => { const [clave, nombre] = x.trim().split('='); return [clave, { nombre, papel }]; });

/** Clave del mapa (mundo.json) → nombre y papel. Lo que no está aquí no se puede tocar. */
export const INGLES: Record<string, { nombre: string; papel: Papel }> = Object.fromEntries([
  ...lista('principal', 'England=England;Scotland=Scotland;Wales=Wales;N. Ireland=Northern Ireland;IRL=Ireland;USA=the United States;CAN=Canada;AUS=Australia;NZL=New Zealand;JAM=Jamaica;BHS=the Bahamas;BRB=Barbados;TTO=Trinidad and Tobago;GUY=Guyana;BLZ=Belize;ATG=Antigua and Barbuda;GRD=Grenada;KNA=Saint Kitts and Nevis;VCT=Saint Vincent and the Grenadines;BMU=Bermuda;CYM=the Cayman Islands;VIR=the US Virgin Islands;VGB=the British Virgin Islands;TCA=the Turks and Caicos Islands;AIA=Anguilla;MSR=Montserrat;FLK=the Falkland Islands;IMN=the Isle of Man;JEY=Jersey;GGY=Guernsey;SHN=Saint Helena;GUM=Guam;SXM=Sint Maarten;PCN=the Pitcairn Islands;NFK=Norfolk Island'),
  ...lista('oficial', 'IND=India;PAK=Pakistan;SGP=Singapore;PHL=the Philippines;HKG=Hong Kong;MLT=Malta;ZAF=South Africa;NGA=Nigeria;GHA=Ghana;KEN=Kenya;UGA=Uganda;TZA=Tanzania;RWA=Rwanda;BDI=Burundi;CMR=Cameroon;SLE=Sierra Leone;LBR=Liberia;GMB=the Gambia;ZMB=Zambia;ZWE=Zimbabwe;MWI=Malawi;BWA=Botswana;NAM=Namibia;LSO=Lesotho;SWZ=Eswatini;SDN=Sudan;SDS=South Sudan;SYC=Seychelles;DMA=Dominica;LCA=Saint Lucia;PRI=Puerto Rico;PNG=Papua New Guinea;FJI=Fiji;SLB=the Solomon Islands;VUT=Vanuatu;WSM=Samoa;ASM=American Samoa;TON=Tonga;KIR=Kiribati;TUV=Tuvalu;NRU=Nauru;PLW=Palau;FSM=Micronesia;MHL=the Marshall Islands;MNP=the Northern Mariana Islands;COK=the Cook Islands;NIU=Niue'),
  ...lista('comun', 'MYS=Malaysia;BRN=Brunei;LKA=Sri Lanka;BGD=Bangladesh;MUS=Mauritius;ARE=the United Arab Emirates'),
  ...lista('extranjera', 'BEL=Belgium;BGR=Bulgaria;CZE=the Czech Republic;DNK=Denmark;DEU=Germany;EST=Estonia;GRC=Greece;ESP=Spain;FRA=France;HRV=Croatia;ITA=Italy;CYP=Cyprus;LVA=Latvia;LTU=Lithuania;LUX=Luxembourg;HUN=Hungary;NLD=the Netherlands;AUT=Austria;POL=Poland;PRT=Portugal;ROU=Romania;SVN=Slovenia;SVK=Slovakia;FIN=Finland;SWE=Sweden;NOR=Norway;ISL=Iceland;CHE=Switzerland;AND=Andorra;RUS=Russia;TUR=Turkey;KAZ=Kazakhstan;ISR=Israel;JOR=Jordan;LBN=Lebanon;YEM=Yemen;EGY=Egypt;MAR=Morocco;DZA=Algeria;TUN=Tunisia;MDG=Madagascar;AFG=Afghanistan;NPL=Nepal;CHN=China;JPN=Japan;THA=Thailand;KHM=Cambodia;MMR=Myanmar;MEX=Mexico;GTM=Guatemala;SLV=El Salvador;CRI=Costa Rica;PAN=Panama;COL=Colombia;ECU=Ecuador;PER=Peru;BRA=Brazil;CHL=Chile;ARG=Argentina;URY=Uruguay;ABW=Aruba'),
]);

export type PaisId = 'jam' | 'nga' | 'ken';

export interface PaisCorto {
  id: PaisId;
  nombre: string;
  acento: string;
  color: string;
  lat: number;
  lon: number;
  famoso: string;
  intro: string;
  sonidos: { titulo: string; explica: string }[];
  gramatica: { local: string; estandar: string }[];
  palabras: { palabra: string; significa: string; es: string }[];
  muestra: Muestra;
}

export const PAISES_CORTOS: PaisCorto[] = [
  {
    id: 'jam', nombre: 'Jamaica', acento: 'Jamaican English and Patois', color: '#3f6212', lat: 18.1, lon: -77.3,
    famoso: 'Reggae, Bob Marley and Usain Bolt',
    intro: 'English is the official language, but at home most people speak Jamaican Patois. It grew from English and West African languages, and many linguists call it a language of its own.',
    sonidos: [
      { titulo: '“th” becomes “t” or “d”', explica: 'three → “tree”, that → “dat”' },
      { titulo: '“little” becomes “likkle”', explica: 'In Patois, “-ttle” sounds like “-kkle”: bottle → “bokkle”.' },
      { titulo: 'A “y” between “c” or “g” and “a”', explica: 'can’t → “cyaan”, garden → “gyaaden”' },
    ],
    gramatica: [
      { local: 'Mi a go home.', estandar: 'I’m going home.' },
      { local: 'Di book dem deh pon di table.', estandar: 'The books are on the table.' },
    ],
    palabras: [
      { palabra: 'Wah gwaan?', significa: 'What’s going on? Hello!', es: '¿qué pasa?' },
      { palabra: 'irie', significa: 'good, feeling great', es: 'genial, a gusto' },
      { palabra: 'pickney', significa: 'a child', es: 'niño, niña' },
      { palabra: 'nyam', significa: 'to eat', es: 'comer' },
      { palabra: 'likkle more', significa: 'see you later', es: 'hasta luego' },
    ],
    muestra: { id: 'jam-1', archivo: 'acentos/jam/jam-1.mp3', quien: 'A Jamaican woman chatting with a friend', texto: 'I loved going to the river. That’s one thing that I miss about Jamaica, the rivers. Like, I can’t wait to come back home.', pista: '', autor: 'Edinburgh International Accents of English Corpus (EdAcc), University of Edinburgh, trimmed', licencia: 'CC BY-SA 4.0', enlace: 'https://doi.org/10.7488/ds/7914' },
  },
  {
    id: 'nga', nombre: 'Nigeria', acento: 'Nigerian English', color: '#166534', lat: 9.1, lon: 8,
    famoso: 'Afrobeats, jollof rice and the Nollywood film industry',
    intro: 'English is the official language of more than 200 million people who speak about 500 other languages. Many also use Nigerian Pidgin, a mix of English and local languages, to talk to each other.',
    sonidos: [
      { titulo: '“ship” and “sheep” are the same', explica: 'There’s one “i” sound for both, as in Spanish.' },
      { titulo: '“th” becomes “t” or “d”', explica: 'think → “tink”, them → “dem”. It changes from one region to another.' },
      { titulo: 'Every syllable counts', explica: 'Syllables are more equal than in British English, so the rhythm is steadier.' },
    ],
    gramatica: [
      { local: 'I’m coming.', estandar: 'I’ll be right back. (They say it when they leave!)' },
      { local: 'Well done!', estandar: 'Hello! (To someone who is working.)' },
    ],
    palabras: [
      { palabra: 'next tomorrow', significa: 'the day after tomorrow', es: 'pasado mañana' },
      { palabra: 'wahala', significa: 'trouble, problems', es: 'lío, problemas' },
      { palabra: 'abeg', significa: 'please; oh, come on!', es: 'por favor; ¡anda ya!' },
      { palabra: 'danfo', significa: 'a yellow minibus in Lagos', es: 'minibús amarillo' },
      { palabra: 'okada', significa: 'a motorbike taxi', es: 'mototaxi' },
    ],
    muestra: { id: 'nga-1', archivo: 'acentos/nga/nga-1.mp3', quien: 'Someone from Nigeria reading a sentence', texto: 'I like cooking my jollof rice in the oven.', pista: '', autor: 'Google, crowdsourced Nigerian English speech (OpenSLR 70), trimmed', licencia: 'CC BY-SA 4.0', enlace: 'https://www.openslr.org/70/' },
  },
  {
    id: 'ken', nombre: 'Kenya', acento: 'Kenyan English', color: '#7c2d12', lat: 0.3, lon: 37.9,
    famoso: 'Safaris, the Maasai and the best long-distance runners',
    intro: 'English and Swahili are both official. Lessons at school are mostly in English, and young people in Nairobi also speak Sheng, a mix of Swahili, English and other languages.',
    sonidos: [
      { titulo: 'Pure vowels, as in Swahili', explica: 'Swahili has five vowels, like Spanish, so “ship” and “sheep” can sound the same.' },
      { titulo: 'No “r” at the end', explica: 'As in England, the “r” in car or teacher is not usually said.' },
      { titulo: 'Every syllable counts', explica: 'Small words like “to” or “of” are said clearly. They don’t disappear.' },
    ],
    gramatica: [
      { local: 'You are coming, isn’t it?', estandar: 'You’re coming, aren’t you?' },
      { local: 'Me, I like tea.', estandar: 'I like tea. (“Me” makes “I” stronger.)' },
    ],
    palabras: [
      { palabra: 'matatu', significa: 'a colourful minibus with loud music', es: 'minibús de colores' },
      { palabra: 'sukuma wiki', significa: 'a green vegetable like kale', es: 'col rizada' },
      { palabra: 'shamba', significa: 'a farm or a piece of land', es: 'huerta, finca' },
      { palabra: 'pole', significa: 'sorry (from Swahili; say “poh-leh”)', es: 'lo siento' },
      { palabra: 'chai', significa: 'tea with milk', es: 'té con leche' },
    ],
    muestra: { id: 'ken-1', archivo: 'acentos/ken/ken-1.mp3', quien: 'A Kenyan woman reading a sentence', texto: 'They have five sons and three grandchildren.', pista: '', autor: 'Mozilla Common Voice, volunteer speaker', licencia: 'CC0', enlace: 'https://commonvoice.mozilla.org/en/datasets' },
  },
];

export const paisCortoPorId = (id: string) => PAISES_CORTOS.find((p) => p.id === id);
