// Familias de palabras: lo que un alumno tiene que saber sacar de cada raíz, y las formas falsas que pondría por error.
// Las usa «Word families» (vocabulario) y «Word formation». Escritas para English Lab.
// Las falsas (tras el último «|») no existen en inglés: comprobadas con scripts/comprobar-familias.mjs contra una lista de 370.000 palabras.

export type Clase = 'v' | 'n' | 'per' | 'adj' | 'neg' | 'adv';
export const NOMBRE_CLASE: Record<Clase, string> = { v: 'a verb', n: 'a noun', per: 'a noun for a person', adj: 'an adjective', neg: 'a negative adjective', adv: 'an adverb' };
export interface Familia { raiz: string; formas: { dice: string; clase: Clase }[]; falsas: string[] }

// raíz | verbo | nombre | persona | adjetivo | contrario | adverbio | falsas
const TABLA = `
absorb | absorb | absorption | - | absorbent | - | - | absorbation, absorbment
accelerate | accelerate | acceleration | - | - | - | - | accelerement, acceleratation, acceleratness, accelerance
accept | accept | acceptance | - | acceptable | unacceptable | acceptably | acceptment, inaccept
accident | - | accident | - | accidental | - | accidentally | accidentful, accidentous
accurate | - | accuracy | - | accurate | inaccurate | accurately | accuratement, accuration, inaccuratly
achieve | achieve | achievement | achiever | achievable | - | - | achievation, achievance
act | act | action, activity | actor | active | inactive | actively | actment, actation, inactivement
add | add | addition | - | additional | - | additionally | addment, addful
admire | admire | admiration | admirer | admirable | - | admirably | admirement, admiraction
advance | advance | advancement | - | advanced | - | - | advancation, advancely
advise | advise | advice | adviser | advisable | inadvisable | - | advisation
agree | agree | agreement | - | agreeable | disagreeable | agreeably | unagree
allocate | allocate | allocation | - | - | - | - | allocatement, allocance, allocateness, allocament
amaze | amaze | amazement | - | amazing | - | amazingly | amazation
ambition | - | ambition | - | ambitious | unambitious | ambitiously | ambitionful
analyse | analyse | analysis | analyst | analytical | - | - | analysement
anger | - | anger | - | angry | - | angrily | angerful, angerness
anxious | - | anxiety | - | anxious | - | anxiously | anxiosity, anxiful
apologise | apologise | apology | - | apologetic | unapologetic | apologetically | apologisement, apologiful
appear | appear | appearance | - | apparent | - | apparently | appearment, appearation
apply | apply | application | applicant | applicable | - | - | applycation, applicment, applyance
arrive | arrive | arrival | - | - | - | - | arrivation, arrivement, arriveness
art | - | art | artist | artistic | - | artistically | artician
attach | attach | attachment | - | attached | unattached | - | attachation, attachness
attend | attend | attendance | attendant | attentive | inattentive | attentively | attendation
attract | attract | attraction | - | attractive | unattractive | attractively | attractment, inattractive
aware | - | awareness | - | aware | unaware | - | awareity, inaware
beauty | - | beauty | - | beautiful | - | beautifully | beautyness, beautyful
behave | behave | behaviour | - | behavioural | - | - | behavement, behavation
believe | believe | belief | believer | believable | unbelievable | believably, unbelievably | believement, inbelievable
benefit | benefit | benefit | beneficiary | beneficial | - | beneficially | benefitful, benefitment
biology | - | biology | biologist | biological | - | biologically | biologician
bore | bore | boredom | - | boring, bored | - | - | boreness, borement
brave | - | bravery | - | brave | - | bravely | bravity, braveful
breathe | breathe | breath | - | breathless | - | breathlessly | breathment, breathation
capital | - | capitalism | capitalist | capital | - | - | capitalment, capitalful, capitalation
care | care | care | carer | careful | careless | carefully, carelessly | carement
change | change | change | - | changeable | unchanged | - | changation, changeness
child | - | childhood | child | childish | - | childishly | childful
choose | choose | choice | - | - | - | - | choosement, choosation, choicement
circulate | circulate | circulation | - | circular | - | - | circulatement, circulance
classify | classify | classification | - | classified | unclassified | - | classifyment, classifation
collect | collect | collection | collector | collective | - | collectively | collectment, collectation
comfort | comfort | comfort | - | comfortable | uncomfortable | comfortably | comfortness, incomfortable
commit | commit | commitment | - | committed | - | - | commitation, commitness
communicate | communicate | communication | communicator | communicative | uncommunicative | - | communicatement, communicance
compare | compare | comparison | - | comparable | incomparable | comparatively | comparement
compete | compete | competition | competitor | competitive | uncompetitive | competitively | competement, competation
complain | complain | complaint | - | - | - | - | complainment, complaination, complainance
complete | complete | completion | - | complete | incomplete | completely | completation, incompletment, completful
conclude | conclude | conclusion | - | conclusive | inconclusive | conclusively | concludement, conclusement
confident | - | confidence | - | confident | - | confidently | confidentity, confidentment, confidention
confuse | confuse | confusion | - | confusing, confused | - | confusingly | confusement, confusation
congratulate | congratulate | congratulations | - | congratulatory | - | - | congratulament, congratulance
connect | connect | connection | - | connected | disconnected | - | connectment, connectation, unconnectment
construct | construct | construction | constructor | constructive | - | constructively | constructment, constructance
contradict | contradict | contradiction | - | contradictory | - | - | contradictment, contradictful
contribute | contribute | contribution | contributor | - | - | - | contributement, contributance
converge | converge | convergence | - | convergent | - | - | convergation, converganment, convergeness
correlate | correlate | correlation | - | correlated | - | - | correlatement, correlance
courage | encourage | courage, encouragement | - | courageous | - | courageously | encouragation, courageful
crash | crash | crash | - | - | - | - | crashment, crashation, crashness
create | create | creation, creativity | creator | creative | uncreative | creatively | createment, creatation
critic | criticise | criticism | critic | critical | uncritical | critically | criticment, criticness
culture | - | culture | - | cultural | - | culturally | cultureful, culturation, culturement, cultureness
curious | - | curiosity | - | curious | - | curiously | curiousity, curioustion
danger | endanger | danger | - | dangerous, endangered | - | dangerously | dangerness
decide | decide | decision | - | decisive | indecisive, undecided | decisively | decidation, decideness, decidness
delay | delay | delay | - | delayed | - | - | delayment, delayation, delayance
deliver | deliver | delivery | - | - | - | - | deliverment, deliveration, delivership
depend | depend | dependence | - | dependent, dependable | independent | independently | dependment, dependation, dependness
describe | describe | description | - | descriptive | indescribable | descriptively | describement, describtion
despair | despair | despair, desperation | - | desperate | - | desperately | despairment
destroy | destroy | destruction | destroyer | destructive | - | destructively | destroyment, destroyation
develop | develop | development | developer | developed, developing | undeveloped | - | developation, developance
diagnose | diagnose | diagnosis | - | diagnostic | undiagnosed | - | diagnosement, diagnosation
differ | differ | difference | - | different | - | differently | differation, differment
difficult | - | difficulty | - | difficult | - | - | difficultment, difficultity, difficultation, difficulment
direct | direct | direction | director | direct | indirect | directly | directment, directful, directation
disappoint | disappoint | disappointment | - | disappointing, disappointed | - | disappointingly | disappointion, disappointance
discover | discover | discovery | discoverer | - | undiscovered | - | discoveration
discuss | discuss | discussion | - | - | - | - | discussation, discussance, discussness, discusstion
distinguish | distinguish | distinction | - | distinct, distinctive | indistinct | distinctly | distinguition, distinguishion
draft | draft | draft | - | - | - | - | draftment, draftation, draftness
economy | economise | economy, economics | economist | economic, economical | uneconomical | economically | economician, economyist
educate | educate | education | educator | educational | uneducated | educationally | educament, educatement
effect | - | effect, effectiveness | - | effective | ineffective | effectively | effectment
efficient | - | efficiency | - | efficient | inefficient | efficiently | efficientness, efficienty
elastic | - | elasticity | - | elastic | inelastic | elastically | elasticment, elasticful, elastication
electric | - | electricity | electrician | electric, electrical | - | electrically | electricness, electricment
emotion | - | emotion | - | emotional | unemotional | emotionally | emotionful, emotioness
employ | employ | employment | employer, employee | employable | unemployed | - | employation, employance
enjoy | enjoy | enjoyment | - | enjoyable | - | enjoyably | enjoyation, enjoyful
enthusiasm | - | enthusiasm | enthusiast | enthusiastic | unenthusiastic | enthusiastically | enthusiasment, enthusiastful
environment | - | environment | environmentalist | environmental | - | environmentally | environmentful, environmentic
envy | envy | envy | - | envious, enviable | unenviable | enviously | envyness, envyful
ethic | - | ethics | - | ethical | unethical | ethically | ethicness, ethicment, ethicful
evaluate | evaluate | evaluation | evaluator | - | - | - | evaluament, evaluatement, evaluance
examine | examine | examination | examiner | - | - | - | examinement, examinance, examinition
excite | excite | excitement | - | exciting, excited | unexciting | excitedly | exciteness
exhibit | exhibit | exhibition | exhibitor | - | - | - | exhibitment, exhibitation, exhibitance
expect | expect | expectation | - | expected | unexpected | unexpectedly | expectment
expense | - | expense | - | expensive | inexpensive | expensively | expensiveful, expensement
explain | explain | explanation | - | explanatory | unexplained | - | explaination, explainment
explicit | - | explicitness | - | explicit | implicit | explicitly | explicitment, explicitation
explore | explore | exploration | explorer | - | unexplored | - | explorance
fail | fail | failure | - | - | - | - | failment, failation, failness
fame | - | fame | - | famous | infamous | famously | fameness, famosity
finite | - | infinity | - | finite | infinite | infinitely | finitment, finitness, finiteful
fluent | - | fluency | - | fluent | - | fluently | fluentcy, fluentment
forgive | forgive | forgiveness | - | forgiving | unforgiving, unforgivable | - | forgivement, forgivation
free | free | freedom | - | free | - | freely | freement, freeity
friend | befriend | friendship, friendliness | friend | friendly | unfriendly | - | friendness, friendful
generous | - | generosity | - | generous | - | generously | generousity, generousment
gentle | - | gentleness | - | gentle | - | gently | gentlement, gentlity
grow | grow | growth | grower | growing | - | - | growment, growation
happy | - | happiness | - | happy | unhappy | happily, unhappily | happyness, happity
health | - | health | - | healthy | unhealthy | healthily | healthyness, healthment
help | help | help, helpfulness | helper | helpful | unhelpful, helpless | helpfully | helpment, helpation
honest | - | honesty | - | honest | dishonest | honestly | honestity, honestment, honestful
hope | hope | hope, hopelessness | - | hopeful | hopeless | hopefully, hopelessly | hopement, hopeation
idea | idealise | ideal | idealist | ideal | - | ideally | idealment, idealful
imagine | imagine | imagination | - | imaginative, imaginary | unimaginable | imaginatively | imaginement, imaginition
immediate | - | immediacy | - | immediate | - | immediately | immediatement, immediateful, immediatness, immediation
imply | imply | implication | - | implicit | - | implicitly | implyment, implycation
important | - | importance | - | important | unimportant | importantly | inimportant, importanty
impress | impress | impression | - | impressive | unimpressive | impressively | impressation, inimpressive
improve | improve | improvement | - | improved | - | - | improvation, improvance
incredible | - | credibility | - | credible | incredible | incredibly | incrediblement, incrediblely
independent | - | independence | - | independent | dependent | independently | independentness, independment
industry | industrialise | industry, industrialisation | industrialist | industrial | - | industrially | industryful, industrialment
inform | inform | information | informant | informative | uninformed | - | informament, informance
inject | inject | injection | - | - | - | - | injectment, injectation, injectance
injure | injure | injury | - | injured | uninjured | - | injurement, injuration
inspire | inspire | inspiration | - | inspirational, inspiring | uninspired | - | inspirement, inspirance
intelligent | - | intelligence | - | intelligent | unintelligent | intelligently | intelligentness, inintelligent
invent | invent | invention | inventor | inventive | uninventive | - | inventment, inventation
invite | invite | invitation | - | inviting | uninvited | - | invitance, invition
invest | invest | investment | investor | - | - | - | investation, investance
knock | knock | knock | - | - | - | - | knockment, knockation, knockness
know | know | knowledge | - | knowledgeable | unknown | knowingly | knowment, knowation
lazy | - | laziness | - | lazy | - | lazily | lazyness, lazity
legal | legalise | legality | - | legal | illegal | legally, illegally | legalment, legalful, inlegal
like | like | likelihood, likeness | - | likely, likeable | unlikely | - | likement, likelyness, likelyhood
linguist | - | linguistics | linguist | linguistic | - | linguistically | linguisticness, linguistment
logic | - | logic | - | logical | illogical | logically | logicment, logicful, inlogical
lonely | - | loneliness | - | lonely, alone | - | - | lonelyness, lonelity, lonelyment
long | lengthen | length | - | long, lengthy | - | - | longity, longment, lenghty
luck | - | luck | - | lucky | unlucky | luckily, unluckily | luckness, inlucky
manage | manage | management | manager | manageable | unmanageable | - | manageation, manageful
marry | marry | marriage | - | married | unmarried | - | marryage, marryment
migrate | migrate | migration, immigration | migrant, immigrant | migratory | - | - | migratement, migrance
motive | motivate | motivation | - | motivated, motivational | unmotivated, demotivated | - | motivement, motivatement
music | - | music | musician | musical | unmusical | musically | musicment, musicist
nation | nationalise | nation, nationality | nationalist | national, international | - | nationally, internationally | nationalment, nationness
nature | - | nature | naturalist | natural | unnatural | naturally | naturement, natureness, naturation
necessary | necessitate | necessity | - | necessary | unnecessary | necessarily, unnecessarily | necessarity, innecessary
negotiate | negotiate | negotiation | negotiator | negotiable | non-negotiable | - | negotiatement, negotiament
obey | obey | obedience | - | obedient | disobedient | obediently | obeyment, obeyful
occupy | occupy | occupation | occupant | occupied | unoccupied | - | occupyment, occupyation
offend | offend | offence | offender | offensive | inoffensive | offensively | offendment, offendation
operate | operate | operation | operator | operational | - | - | operatement, operament
organise | organise | organisation | organiser | organised | disorganised | - | organisement, inorganised
part | - | part | - | partial | impartial | partially, partly | partialment, partness, partful
patient | - | patience | patient | patient | impatient | patiently, impatiently | patiention, patientful, inpatiently
peace | - | peace | - | peaceful | - | peacefully | peacement, peacity
perform | perform | performance | performer | - | - | - | performment, performness, performancy
person | personalise | person, personality | person | personal | impersonal | personally | personment, inpersonal
persuade | persuade | persuasion | - | persuasive | unpersuasive | persuasively | persuadement, persuation
philosophy | - | philosophy | philosopher | philosophical | - | philosophically | philosophician, philosophyful
plan | plan | plan | planner | planned | unplanned | - | planment, planness, plannation
please | please | pleasure | - | pleasant, pleased | unpleasant | pleasantly | pleasation, inpleasant
poem | - | poem, poetry | poet | poetic | - | poetically | poemful, poetment, poetness
polite | - | politeness | - | polite | impolite | politely | politement, politity, inpolite
politics | - | politics | politician | political | - | politically | politicalist, politicment
poor | - | poverty | - | poor | - | poorly | poority, poorment, povertyness
popular | popularise | popularity | - | popular | unpopular | popularly | inpopular, popularment
possible | - | possibility | - | possible | impossible | possibly, impossibly | possiblity, inpossible
power | empower | power | - | powerful | powerless | powerfully | powerment, powerity
practice | practise | practice | practitioner | practical | impractical | practically | practicement, unpracticalment
predict | predict | prediction | predictor | predictable | unpredictable | predictably | predictment, inpredictable
prefer | prefer | preference | - | preferable | - | preferably | preferation, prefermence
prepare | prepare | preparation | - | prepared | unprepared | - | preparance
prevent | prevent | prevention | - | preventive, preventable | unpreventable | - | preventment, preventance
produce | produce | production, productivity | producer | productive | unproductive | productively | produceful, producation
profession | - | profession | professional | professional | unprofessional | professionally | professionment, inprofessional
prompt | prompt | promptness | - | prompt | - | promptly | promptment, promptation, prompticity
protect | protect | protection | protector | protective | unprotected | protectively | protectation, protectance
proud | - | pride | - | proud | - | proudly | proudment, proudity, pridement
prove | prove | proof | - | proven | unproven | - | provation, proveness
psychology | - | psychology | psychologist | psychological | - | psychologically | psychologician, psychologyful
public | publish, publicise | publication, publicity | publisher | public | unpublished | publicly | publishation, publicment
punctual | - | punctuality | - | punctual | unpunctual | punctually | punctualment, inpunctual
punish | punish | punishment | - | punishable | unpunished | - | punishation, punishance
qualify | qualify | qualification | - | qualified | unqualified, disqualified | - | qualifyment, qualifation
rapid | - | rapidity | - | rapid | - | rapidly | rapidment, rapidful, rapidation
react | react | reaction | - | reactive | unreactive | - | reactment, reactation
real | realise | reality, realisation | realist | real, realistic | unreal, unrealistic | really, realistically | realment, inreal
reason | reason | reason | - | reasonable | unreasonable | reasonably | reasonment, inreasonable
recent | - | - | - | recent | - | recently | recentment, recentful, recentation, recentity
recognise | recognise | recognition | - | recognisable | unrecognisable | recognisably | recognisement, recognision
recommend | recommend | recommendation | - | recommended | - | - | recommendment, recommendance, recommention
recruit | recruit | recruitment | recruit, recruiter | - | - | - | recruitation, recruitance, recruition
reduce | reduce | reduction | - | reduced | irreducible | - | reducation, reduceful
relate | relate | relation, relationship | relative | related | unrelated | relatively | relatement, relatance, inrelated
relax | relax | relaxation | - | relaxing, relaxed | - | - | relaxment, relaxance, relaxity
rely | rely | reliance, reliability | - | reliable | unreliable | reliably | relyment, relyable, inreliable
religion | - | religion | - | religious | irreligious | religiously | religionful, religiment, inreligious
remark | remark | remark | - | remarkable | unremarkable | remarkably | remarkment, remarkation, remarkful
replicate | replicate | replication, replica | - | - | - | - | replicament, replicatement, replicance
respect | respect | respect | - | respectful, respectable | disrespectful | respectfully | respectment, respectation, inrespectful
responsible | - | responsibility | - | responsible | irresponsible | responsibly | responsiblement, inresponsible, responsability
reward | reward | reward | - | rewarding | unrewarding | - | rewardment, rewardation, rewardance
rush | rush | rush | - | rushed | unrushed | - | rushation, rushness, rushance
sad | sadden | sadness | - | sad | - | sadly | sadment, sadity, sadful
safe | save | safety | - | safe | unsafe | safely | safement, insafe, safeful
satisfy | satisfy | satisfaction | - | satisfied, satisfactory | dissatisfied, unsatisfactory | satisfactorily | satisfyment, satisfication, insatisfied
science | - | science | scientist | scientific | unscientific | scientifically | sciencist, sciencement, sciencer
secure | secure | security | - | secure | insecure | securely | securation, securment
sense | sense | sense, sensitivity | - | sensible, sensitive | insensitive, senseless | sensibly | sensement, sensiblement, senseation
serious | - | seriousness | - | serious | - | seriously | seriousity, seriousment, seriousful
short | shorten | shortage | - | short | - | shortly | shortment, shortity, shortation
sign | sign | signature, sign | - | significant | insignificant | significantly | signment, signament, signness, signful
similar | - | similarity | - | similar | dissimilar | similarly | similarment, insimilar, similarance
simulate | simulate | simulation | - | simulated | - | - | simulatement, simulament, simulatation
solve | solve | solution | - | solvable | unsolved | - | solvance, solvution
strong | strengthen | strength | - | strong | - | strongly | strongment, strongity, strenghten, strongth
study | study | study | student | studious | - | studiously | studyment, studyance, studient
succeed | succeed | success | successor | successful | unsuccessful | successfully, unsuccessfully | succeedment, successment, succeedation, successness, successation
suggest | suggest | suggestion | - | suggestive | - | - | suggestation, suggestance
suit | suit | suitability | - | suitable | unsuitable | suitably | suitment, suitation, suitness, suitful
surprise | surprise | surprise | - | surprising, surprised | unsurprising | surprisingly | surprisation, surpriseful, surprisance
survive | survive | survival | survivor | surviving | - | - | survivement, survivation
syntax | - | syntax | - | syntactic | - | syntactically | syntaxful, syntaxic, syntaxment, syntaxation
teach | teach | teaching | teacher | teachable | - | - | teachation, teachance
thought | think | thought | thinker | thoughtful | thoughtless, unthinkable | thoughtfully | thinkment, thoughtment, thinkation
tradition | - | tradition | traditionalist | traditional | untraditional | traditionally | traditionful, traditionment
treat | treat | treatment | - | treatable | untreated | - | treatation, treatance, treatness
true | - | truth | - | true, truthful | untrue, untruthful | truly | trueity, truement, intrue
use | use | use, usefulness | user | useful | useless | usefully | usement, useness, usefulment
value | value | value | - | valuable | worthless | - | valuement, valueful, valuance
vary | vary | variety, variation | - | various, varied | invariable | invariably | varyment, varyation, varyful
violent | - | violence | - | violent | non-violent | violently | violentity, violentment, violentful, violentation
visible | - | visibility, vision | - | visible, visual | invisible | visibly | visiblement, visiblity, visibleful, visiblation
warm | warm | warmth | - | warm | - | warmly | warmment, warmity, warmation
weak | weaken | weakness | - | weak | - | weakly | weakment, weakity, weakth
wide | widen | width | - | wide, widespread | - | widely | widity, widement, wideth
wise | - | wisdom | - | wise | unwise | wisely, unwisely | wisement, wisity, inwise
work | work | work | worker | workable | unworkable | - | workment, workation, workance
young | - | youth | youngster | young, youthful | - | - | youngment, youngity, youngdom
`;

const lista = (s: string) => s.split(',').map((x) => x.trim()).filter((x) => x && x !== '-');
const CLASES: Clase[] = ['v', 'n', 'per', 'adj', 'neg', 'adv'];

export const FAMILIAS: readonly Familia[] = import.meta.env.MODE === 'producto' ? [] : TABLA.trim().split('\n').map((l) => {
  const [raiz, ...celdas] = l.split('|').map((s) => s.trim());
  return { raiz, formas: CLASES.flatMap((clase, i) => lista(celdas[i]).map((dice) => ({ dice, clase }))), falsas: lista(celdas[6]) };
});
