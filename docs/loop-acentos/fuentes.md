# Sala de acentos: fuentes de audio y licencias

Investigación del 23/12/2026. Solo vale audio de **gente real** del sitio, con licencia que deje **redistribuirlo dentro de una app que se puede vender**: CC0, dominio público, CC BY o CC BY-SA. Cualquier licencia con **NC** (no comercial) o **ND** queda fuera.

Las muestras bajadas están en `muestras/<acento>/` (mp3 mono, 96 kbps, todas por debajo de 300 KB). No se ha escuchado ninguna: la columna «¿se oye el acento?» se basa en el origen declarado del hablante y en la descripción del archivo.

## Resumen

| Acento | Grabaciones usables encontradas | Tipo | Licencias | Valoración |
|---|---|---|---|---|
| Nueva York | ~20 hablantes en Common Voice con etiqueta NY/Brooklyn (cientos de frases), 5 palabras NYC en Commons, decenas de «voces» de neoyorquinos en Commons | frases leídas, palabras, habla natural corta | CC0, CC BY-SA 4.0, dominio público (EE. UU.) | **Bien** |
| Birmingham | 7 «voces» de nacidos en Birmingham + Carl Chinn (entrevista) + 1-2 hablantes «Black Country» en Common Voice | habla natural corta, frases | CC BY-SA 3.0/4.0, CC BY 3.0, CC0 | **Justo** (pocos hablantes, ninguno de palabras sueltas verificadas) |
| Manchester | 3 hablantes «Mancunian» en Common Voice (unas 50 frases) + 9 «voces» de Gran Mánchester | frases, habla natural | CC0, CC BY 3.0/4.0, CC BY-SA | **Justo** |
| Dublín | 2 hablantes de Dublín en EdAcc (525 fragmentos de conversación real) + 1 hablante «South Dublin» en Common Voice (9 frases) + 1 voz (Donal MacIntyre) | conversación natural, frases | CC BY-SA 4.0, CC0, CC BY-SA 3.0 | **Bien** en calidad, pocos hablantes |
| Australia | Common Voice: 948 hablantes, 69.363 frases; Commons: ~18.000 palabras y expresiones (Commander Keane); 437 palabras en Lingua Libre; ~19 «voces» | de todo | CC0, CC BY-SA 4.0 | **Muy bien** |

Ningún acento se queda sin nada. Los más flojos son **Birmingham** y **Manchester**: hay material, pero son pocos hablantes y casi todo son famosos hablando 10-30 s de sí mismos.

## Fuentes descartadas (no se pueden redistribuir en una app de pago)

| Fuente | Motivo |
|---|---|
| IDEA (International Dialects of English Archive, dialectsarchive.com) | Solo uso personal y educativo; prohíbe redistribuir y el uso comercial sin permiso. |
| BBC Voices (encuesta de 2005, British Library) | Uso restringido de la British Library; no tiene licencia abierta. **Ojo:** los clips «BBC Radio 4» que la BBC donó a Commons con **CC BY 3.0** (proyecto de voces de Wikipedia) son otra cosa y sí valen. |
| British Library Sounds (Accents and Dialects, Survey of English Dialects, Millennium Memory Bank) | Escucha solo en línea o licencia restringida; nada de CC. |
| YouTube | Licencia estándar de YouTube: no se puede redistribuir. Solo valdría un vídeo marcado CC BY y ya revisado en Commons (caso de Carl Chinn y Ricky Hatton, abajo). |
| Forvo | Licencia CC BY-NC-SA en la web y API de pago: NC = no comercial. |
| Speech Accent Archive (George Mason University) | CC BY-NC-SA 4.0: NC = no comercial. |
| Wikitongues fuera de Commons | En su web y en Amara hay vídeos con CC BY-NC 4.0. Los que están en Commons son CC BY-SA 4.0 y sí valen, pero **ninguno de los 34 vídeos en inglés de Commons es de estas cinco ciudades** (casi todos se grabaron en la Wikimania 2018 de Ciudad del Cabo, o son de Yorkshire, Cumbria, Escocia, etc.). |
| Spoken Wikipedia | No se encontró ningún lector con origen comprobado en estas ciudades. Sería buscar a mano, uno por uno. |
| Common Voice, etiqueta genérica «Irish English» o «England English» | Sí son CC0, pero no dicen ciudad: no sirven para «Dublín» ni para «Mánchester» sin escucharlos antes. |

## Cómo se buscó (para repetirlo)

- **Common Voice (Mozilla, CC0).** El dataset entero pesa más de 80 GB. Forma ligera:
  1. Bajar solo los metadatos de la versión 26 (`validated.tsv`, 600 MB de texto) del espejo `hamayawayuri/common-voice-26-en-text` en Hugging Face y filtrar la columna `accents` (texto libre que escribe el propio hablante) con palabras como Brooklyn, Mancunian, Black Country, Dublin, Sydney.
  2. Sacar el audio de cada frase concreta del espejo en parquet `fixie-ai/common_voice_17_0` (configuración `en`, partición `validated`) leyendo con peticiones parciales HTTP solo la columna `path` y luego solo la fila que interesa. Unos 15 minutos con 8 hilos, sin bajar el dataset.
  3. Los clips de la versión 26 que no están en la 17 hay que sacarlos de la descarga oficial de Mozilla (Mozilla Data Collective).
  - Ningún espejo de Hugging Face declara licencia propia: la licencia vale la de origen, **CC0**. Para el producto final conviene sacar los clips de la descarga oficial de Mozilla y guardar el nombre del archivo (`common_voice_en_<id>.mp3`). Las condiciones de Common Voice piden no intentar identificar a los hablantes.
- **EdAcc (Universidad de Edimburgo, CC BY-SA 4.0).** Conversaciones reales por videollamada entre amigos. Se filtró en `huggingface.co/datasets/edinburghcstr/edacc` con el servidor de datos (`datasets-server.huggingface.co/filter`, columna `raw_accent`). DOI 10.7488/DS/7914. Todos los participantes dieron permiso para publicar su voz.
- **Wikimedia Commons.** API con User-Agent `english-lab-research/0.1`. Categorías útiles: `Australian English pronunciation` (18.059 archivos), `Audio files of New York City English` (5), `Hiberno-English pronunciation` (2). La mejor vía para encontrar habla natural fue **Wikidata**: personas con «grabación de su voz» (propiedad P990) y lugar de nacimiento (P19) dentro de Birmingham, Gran Mánchester, Dublín, Nueva York o Australia (consulta SPARQL).
- **Lingua Libre.** 112.252 archivos en inglés de 400 hablantes. El origen se saca de la API `https://lingualibre.org//api/locutors/<id>` (el `speakerId` está en la ficha del archivo en Commons; el campo es `place_of_residence`, un elemento de Wikidata). Solo 185 de los 400 hablantes tienen ficha; ver la tabla al final.

---

## Nueva York

| Título / enlace | Autor | Licencia | Duración / tamaño | ¿Se oye el acento? | Nota |
|---|---|---|---|---|---|
| **Muestra 1** · Common Voice `common_voice_en_32657825.mp3` «But the same day Cathy comes into his life.» → `muestras/nueva-york/nueva-york-1-cv-nyc.mp3` | Hablante anónimo de Common Voice (id 22fcfa876bbd), acento «New York City» | CC0 | 5,2 s | Probable (se declara de NYC) | Frase leída. Tiene 5 frases validadas. |
| **Muestra 2** · Common Voice `common_voice_en_35207972.mp3` «Osugi was someone who envisioned a future.» → `nueva-york-2-cv-brooklyn.mp3` | Anónimo (8dc03160ca31), acento «Brooklyn» | CC0 | 5,5 s | Probable | 3 frases validadas. |
| **Muestra 3** · Common Voice `common_voice_en_38634376.mp3` «Market days are Tuesdays, Fridays and Saturdays.» → `nueva-york-3-cv-brooklyn-suave.mp3` | Anónimo (76d881952ee5), «I have a mild Brooklyn accent» | CC0 | 7,3 s | Suave, según el propio hablante | 4 frases validadas. |
| Common Voice: más hablantes con etiqueta NY | «New York English» (78 frases, 2 hablantes), «New Yorker» (54), «slight Brooklyn Accent» (21), «New York City United States Accent» (10, sin validar) | CC0 | ~5 s por frase | Variable | Quitar «Upstate New York» y «New Jerseyan»: no son el acento de la ciudad. |
| [En-NYC-Manhattan.ogg](https://commons.wikimedia.org/wiki/File:En-NYC-Manhattan.ogg), [Staten Island](https://commons.wikimedia.org/wiki/File:En-NYC-Staten_Island.ogg), [Staten Island (contracted)](https://commons.wikimedia.org/wiki/File:En-NYC-Staten_Island_(contracted).ogg), [Thousand](https://commons.wikimedia.org/wiki/File:En-NYC-Thousand.ogg), [what](https://commons.wikimedia.org/wiki/File:En-NYC-what.ogg) | Inqvisitor | CC BY-SA 4.0 | 5 palabras, ~1,5 s | Sí (la ficha dice «New York City accent») | Muy útiles para un juego de palabras sueltas. No consta de dónde es el autor. |
| [Bernadette Meehan voice.mp3](https://commons.wikimedia.org/wiki/File:Bernadette_Meehan_voice.mp3) | Bernadette Meehan (nacida en el Bronx, directora de la Fundación Wikimedia) | CC BY-SA 4.0 | 10,5 s | Desconocido (puede ser suave) | Habla natural. |
| [Susan N. Herman voice (en).flac](https://commons.wikimedia.org/wiki/File:Susan_N._Herman_voice_(en).flac) | Andy Mabbett (graba a Susan Herman, nacida en Brooklyn) | CC BY-SA 4.0 | 13,2 s | Desconocido | Habla natural. |
| [Dave Winer voice.ogg](https://commons.wikimedia.org/wiki/File:Dave_Winer_voice.ogg) | Dave Winer (nacido en Brooklyn) | CC BY 3.0 | 6,2 s | Desconocido | |
| [Brewster Kahle - voice - en.flac](https://commons.wikimedia.org/wiki/File:Brewster_Kahle_-_voice_-_en.flac) | Vera de Kok (graba a Brewster Kahle, nacido en NYC) | CC0 | 19,4 s | Probablemente poco | |
| Discursos de políticos de NY en Commons (Bernie Sanders y Chuck Schumer, de Brooklyn) | Gobierno de EE. UU. | Dominio público, en principio (sin comprobar archivo por archivo) | De 1 a 20 min | Sí, el acento de Brooklyn de Sanders es muy conocido | Funcionaría, pero son **políticos**: para una app escolar es mejor evitarlos. |
| Lingua Libre: Snowwsquire (276 palabras), Mathmitch7 (239) | Ellos mismos | CC0 | palabras | Dudoso: su ficha dice «Nueva York» (el **estado**, no la ciudad) | Masohpotato (178 palabras, nombres del metro de NYC) no tiene ficha. Djpmccann (Manhattan) solo grabó 1 palabra. |

## Birmingham (Brummie)

| Título / enlace | Autor | Licencia | Duración / tamaño | ¿Se oye el acento? | Nota |
|---|---|---|---|---|---|
| **Muestra 1** · [Carl Chinn with Bernice Ellis on Birmingham's Markets.flac](https://commons.wikimedia.org/wiki/File:Carl_Chinn_with_Bernice_Ellis_on_Birmingham%27s_Markets.flac) → `birmingham-1-carl-chinn.mp3` (primeros 22 s) | «guerrera247» en YouTube, subido por HandsomeGum | CC BY 3.0 | 41 s (recortado a 22 s) | **Sí**: Carl Chinn es el historiador de Birmingham por excelencia, con acento brummie muy marcado | La mejor muestra. Viene de un vídeo de YouTube marcado CC BY: en Commons nadie ha hecho la revisión de licencia, pero el 23/12/2026 se comprobó en el propio vídeo (youtube.com/watch?v=7FPGknJ0_Ow): «Creative Commons Attribution license (reuse allowed)». |
| **Muestra 2** · [Adil Ray voice.flac](https://commons.wikimedia.org/wiki/File:Adil_Ray_voice.flac) → `birmingham-2-adil-ray.mp3` | Andy Mabbett (graba a Adil Ray, nacido en Birmingham) | CC BY-SA 3.0 | 23 s | Probable (presentador de la BBC de Birmingham; el acento brummie es parte de su personaje en *Citizen Khan*) | Grabado en la Birmingham City University. |
| **Muestra 3** · [Trevor Beattie voice.flac](https://commons.wikimedia.org/wiki/File:Trevor_Beattie_voice.flac) → `birmingham-3-trevor-beattie.mp3` | Andy Mabbett (graba a Trevor Beattie, nacido en Birmingham) | CC BY-SA 3.0 | 13,7 s | Probable | Publicista de Birmingham. |
| [Andy Mabbett voice.ogg](https://commons.wikimedia.org/wiki/File:Andy_Mabbett_voice.ogg) | Andy Mabbett (nacido en Birmingham) | CC BY-SA 3.0 | 10,4 s | Probable, suave | |
| [Chris Woakes voice.flac](https://commons.wikimedia.org/wiki/File:Chris_Woakes_voice.flac) | Andy Mabbett (graba a Chris Woakes, nacido en Birmingham) | CC BY-SA 4.0 | 7,5 s | Probable | Jugador de críquet. |
| [Ian Emes voice.flac](https://commons.wikimedia.org/wiki/File:Ian_Emes_voice.flac), [Xavier Mendik voice.flac](https://commons.wikimedia.org/wiki/File:Xavier_Mendik_voice.flac) | Andy Mabbett | CC BY-SA 3.0 / 4.0 | 10 s / 26 s | Desconocido | Nacidos en Birmingham. |
| [Jon Bounds voice.ogg](https://commons.wikimedia.org/wiki/File:Jon_Bounds_voice.ogg) | Jon Bounds (bloguero de Birmingham) | CC BY-SA 3.0 | 11,3 s | Probable | |
| [Frank skinner bbc radio4 desert island discs 13 06 2010.flac](https://commons.wikimedia.org/wiki/File:Frank_skinner_bbc_radio4_desert_island_discs_13_06_2010.flac) | BBC | Probablemente CC BY 3.0 como los demás clips de la BBC (sin comprobar) | clip corto | **Sí**, pero es del Black Country (West Bromwich), no de Birmingham | Útil como «primo» del brummie. |
| Common Voice `common_voice_en_39575904.mp3` y `..._39575900.mp3` (bajado aparte, no está en `muestras/`) | Anónimo (70db3f7271e0), «Black Country, west midlands» | CC0 | 5,7 s cada una | Probable (Black Country, no Birmingham) | 2 frases validadas y 3 sin validar. Otro hablante «Black Country» tiene 5 sin validar. Las demás etiquetas son «Midlands» en general, que no sirven. |
| [LL-Q1860 (eng)-Vealhurl-Brummie.wav](https://commons.wikimedia.org/wiki/File:LL-Q1860_(eng)-Vealhurl-Brummie.wav) | Vealhurl (Lingua Libre) | CC0 | 1 palabra | **No sirve**: es la palabra «Brummie» dicha por un británico de origen sin datos (el mismo usuario que «Wonderfool» en Wiktionary, sin ficha en Lingua Libre) | Vealhurl tiene 33.685 grabaciones, pero no hay ninguna prueba de que sea de Birmingham. |
| Lingua Libre: Infrish 2 (Staffordshire, 10 palabras), Ashby (Leicestershire, 227) | | CC0 | palabras | No: son condados vecinos | |

## Manchester (Mancunian)

| Título / enlace | Autor | Licencia | Duración / tamaño | ¿Se oye el acento? | Nota |
|---|---|---|---|---|---|
| **Muestra 1** · Common Voice `common_voice_en_38754812.mp3` «South Africa has a long tradition of alternative culture.» → `manchester-1-cv-mancunian.mp3` | Anónimo (e0d37c1eb0e2), «Manchester, Mancunian, British English» | CC0 | 4,6 s | Probable | La frase con más votos (48). Tiene 4 frases validadas (las otras 3 solo en la versión 26). |
| **Muestra 2** · [Peter Hook BBC Radio4 Great Lives 6 May 2008 b00b4wty.flac](https://commons.wikimedia.org/wiki/File:Peter_Hook_BBC_Radio4_Great_Lives_6_May_2008_b00b4wty.flac) → `manchester-2-peter-hook.mp3` (primeros 20 s) | BBC (donación a Commons) | CC BY 3.0 | 29 s (recortado a 20 s) | **Sí**: bajista de Joy Division y New Order, de Salford, acento muy marcado | Habla de Ian Curtis y The Doors. |
| **Muestra 3** · [Andy Votel voice.ogg](https://commons.wikimedia.org/wiki/File:Andy_Votel_voice.ogg) → `manchester-3-andy-votel.mp3` | Kippelboy (graba a Andy Votel, DJ nacido en Mánchester) | CC BY 4.0 | 8,5 s | Probable | |
| [Ricky Hatton on Anything Goes With James English.flac](https://commons.wikimedia.org/wiki/File:Ricky_Hatton_on_Anything_Goes_With_James_English.flac) | «Anything Goes With James English» (YouTube CC BY) | CC BY 3.0 | 36 s | **Sí** (boxeador de Stockport, acento muy marcado) | Habla de una derrota y de su autoestima: revisar el contenido antes de usarlo con alumnos. |
| [Graham Gouldman voice.flac](https://commons.wikimedia.org/wiki/File:Graham_Gouldman_voice.flac) | Andy Mabbett (graba a Graham Gouldman, de 10cc, nacido en Salford) | CC BY-SA 3.0 | 11,8 s | Probable | |
| Clips de Radio 4: Victoria Wood (Prestwich), Steve Coogan (Middleton), Jeanette Winterson (nacida en Mánchester pero criada en Accrington) | BBC | CC BY 3.0 (la de Winterson comprobada; las otras dos, sin comprobar) | 20-30 s | Wood y Coogan: sí; Winterson: más de Lancashire | Coogan imita voces a menudo; mejor escucharlo antes. |
| [Mike Sharples Voice.flac](https://commons.wikimedia.org/wiki/File:Mike_Sharples_Voice.flac), Diane Coyle (Bury) | Christianpayne / BBC | CC BY-SA 4.0 / CC BY 3.0 | 12 s / clip | Desconocido | |
| Common Voice, otros hablantes | «Mancunian, Speech Impediment» (5 frases): **descartado** para alumnos. «Mancunian, West Yorkshire» (45 frases, casi todas sin validar): acento mezclado. «Liverpool English, Lancashire English» (2.629 frases): es acento de Liverpool, no sirve. | CC0 | | | |
| Lingua Libre | No hay ningún hablante con ficha de Mánchester ni de Lancashire. | | | | |

## Dublín

| Título / enlace | Autor | Licencia | Duración / tamaño | ¿Se oye el acento? | Nota |
|---|---|---|---|---|---|
| **Muestra 1** · EdAcc, conversación EDACC-C50, hablante A («Irish/ Dublin»): «…my girlfriend's after spending like over a grand on Candy Crush» → `muestras/dublin/dublin-1-edacc.mp3` | Universidad de Edimburgo, corpus EdAcc | CC BY-SA 4.0 | 18,3 s | **Sí** (dublinés que se describe así; usa «after + -ing» y «a grand») | Conversación real. Se decía un nombre de pila en el segundo 8,7: silenciado el 23/12/2026 (indicado en el crédito). |
| **Muestra 2** · EdAcc C50-A: «…you've after paying six hundred euros for that» → `dublin-2-edacc.mp3` | EdAcc | CC BY-SA 4.0 | 5,3 s | Sí | Ejemplo perfecto del perfecto con *after*. |
| **Muestra 3** · EdAcc C50-B («South Dublin Irish»): «…it is always like a Aldi next to a SuperValu to a Lidl…» → `dublin-3-edacc.mp3` | EdAcc | CC BY-SA 4.0 | 9,6 s | Sí (sur de Dublín, acento más «nuevo») | Viene bien para comparar el Dublín tradicional con el nuevo. |
| EdAcc C50-A y C50-B, resto | EdAcc | CC BY-SA 4.0 | 263 + 262 fragmentos (unos 40 min en total) | Sí | Hay tacos y temas de armas en algunos fragmentos: filtrar por la transcripción. |
| Common Voice `common_voice_en_38117001.mp3` «Franklin Schaffner was the director.» (bajado aparte) | Anónimo (ef3d4ad80977), «South Dublin English» | CC0 | 3,9 s | Probable | 7 frases validadas y 2 sin validar. Es el único hablante de CV que dice Dublín. |
| [Donal MacIntyre voice.flac](https://commons.wikimedia.org/wiki/File:Donal_MacIntyre_voice.flac) | Andy Mabbett (graba a Donal MacIntyre, periodista nacido en Dublín) | CC BY-SA 3.0 | 22,5 s | Probable, suave (vive en Inglaterra) | |
| [En-ie-eejit.ogg](https://commons.wikimedia.org/wiki/File:En-ie-eejit.ogg) | Benklaasen | CC BY-SA 4.0 | 1 palabra | Irlandés; no consta la ciudad | |
| [En-ie-amn't.ogg](https://commons.wikimedia.org/wiki/File:En-ie-amn%27t.ogg) | HotDog6400 | CC BY-SA 2.0 | 1 palabra | Irlandés; no consta la ciudad | |
| Common Voice, «Irish English» | 266 hablantes, 11.204 frases | CC0 | | Irlandés, sin ciudad | Valen para «Irlanda» en general; no para Dublín sin escucharlos. |
| Lingua Libre | Ningún hablante con ficha en Irlanda. | | | | |

## Australia

| Título / enlace | Autor | Licencia | Duración / tamaño | ¿Se oye el acento? | Nota |
|---|---|---|---|---|---|
| **Muestra 1** · [Carmen Lawrence voice.flac](https://commons.wikimedia.org/wiki/File:Carmen_Lawrence_voice.flac) → `muestras/australia/australia-1-carmen-lawrence.mp3` | Andy Mabbett (graba a Carmen Lawrence, política de Australia Occidental) | CC BY-SA 4.0 | 15,4 s | Sí | Habla natural. |
| **Muestra 2** · [EN-AU ck1 a few roos loose in the top paddock.ogg](https://commons.wikimedia.org/wiki/File:EN-AU_ck1_a_few_roos_loose_in_the_top_paddock.ogg) → `australia-2-roos-top-paddock.mp3` | Commander Keane | CC BY-SA 4.0 | 2,6 s | Sí («Male, Australian accent») | Expresión australiana («le falta un tornillo»). |
| **Muestra 3** · [Alan Coates voice.flac](https://commons.wikimedia.org/wiki/File:Alan_Coates_voice.flac) → `australia-3-alan-coates.mp3` | Wittylama (graba a Alan Coates: «I come from Sydney Australia…») | CC BY-SA 4.0 | 23 s | Sí | Habla natural. |
| [Category:Australian English pronunciation](https://commons.wikimedia.org/wiki/Category:Australian_English_pronunciation) | Sobre todo Commander Keane (comprobado en muestras) | CC BY-SA 4.0 | 18.059 archivos (17.031 «En-au-…» y 1.006 «EN-AU ck1 …»); 1.171 son frases de 5 palabras o más | Sí | Enorme banco de palabras y expresiones («arvo», «across the ditch», «as game as Ned Kelly»…). Ideal para el juego. |
| [AuE vowel length sentence.ogg](https://commons.wikimedia.org/wiki/File:AuE_vowel_length_sentence.ogg) | Cassowary | CC BY-SA 3.0 | 11,2 s | Sí (frase hecha para enseñar las vocales largas australianas) | Didáctica, pero no consta el origen del hablante. |
| Common Voice, «Australian English» | 948 hablantes, 69.363 frases. Con más detalle: «General Australian» (20), «Sydney» (14, varón, cincuentena), «South Australia» (31) | CC0 | ~5 s | Sí | `common_voice_en_32667290.mp3` (Sydney) bajado aparte. |
| «Voces» en Commons | Kate Warner (Hobart), Cameron Neylon (Sídney), Anita Heiss (Sídney, empieza en wiradjuri), Tim Ambrose, Kevin Rudd, etc. | CC BY-SA 4.0 casi todas | 6-33 s | Sí | |
| Lingua Libre: Pvanp7 | Pvanp7 (ficha: Australia) | CC0 | 437 palabras | Probable | E.pickering (14), Yb1Yb1 (2), JetstreamHam (Sídney, 1), SecondBAR (1). |

---

## Lingua Libre: de dónde es cada hablante de inglés

400 hablantes y 112.252 archivos (`LL-Q1860 (eng)-…`). Solo 185 tienen ficha con lugar de residencia (**es dónde viven, no necesariamente de dónde son**). Los 215 restantes no tienen datos, entre ellos los tres que más graban: **Vealhurl** (33.685, británico según su categoría en Commons, sin región), **Wodencafe** (12.190) y **Grendelkhan** (4.903).

Hablantes con ficha y más de 100 palabras:

| Hablante | Palabras | Residencia (ficha) | Licencia de sus archivos |
|---|---|---|---|
| Flame, not lame | 16.997 | Milwaukee (EE. UU.) | CC0 |
| Naomi Persephone Amethyst / NaomiAmethyst | 2.806 + 576 | Carolina del Norte | CC BY-SA 4.0 |
| Neøn | 1.548 | EE. UU. | CC0 |
| Sapaa | 653 | Chicago | CC0 |
| TurtleMedicine | 606 | EE. UU. | CC0 |
| YassineChaouche | 559 | Argelia | CC BY 4.0 |
| **Pvanp7** | 437 | **Australia** | CC0 |
| Kasyap | 389 | Hyderabad (India) | CC0 |
| John Adams VI | 354 | EE. UU. | CC0 |
| ManjiroLL | 352 | Essonne (Francia) | CC0 |
| Status 401 | 332 | India | CC0 |
| VGPaleontologist | 323 | Austin | CC0 |
| Theboykisser | 321 | Países Bajos | CC BY 4.0 |
| Yangolin | 314 | EE. UU. | CC BY-SA 4.0 |
| CaulkyAlphabet | 303 | EE. UU. | CC0 |
| Lirazelf | 288 | Escocia | CC BY-SA 4.0 |
| I JethroBT | 287 | Pensilvania | CC BY-SA 4.0 |
| **Snowwsquire** | 276 | **Estado de Nueva York** | CC0 |
| Soundguys | 256 | Londres | CC0 |
| Robust Footman | 248 | Sudáfrica | CC0 |
| **Mathmitch7** | 239 | **Estado de Nueva York** | CC0 |
| Aquild | 233 | Noroeste del Pacífico | CC BY 4.0 |
| Ashby | 227 | Leicestershire | CC0 |
| Mlgc1998 | 188 | Quezon City (Filipinas) | CC BY-SA 4.0 |
| AnotherFriendlyHuman | 183 | EE. UU. | CC BY-SA 4.0 |
| Knabrupt | 154 | EE. UU. | CC BY-SA 4.0 |
| Gt59514 | 145 | Pensilvania | CC0 |
| Ov3for | 140 | Reino Unido | CC0 |
| SchwaSoup | 128 | Oeste de Massachusetts | CC0 |
| Umasoyee | 124 | Nigeria | CC0 |
| CandyKayak | 120 | Búfalo (NY) | CC0 |
| PinkberryMoloko | 120 | EE. UU. | CC0 |
| BigDom | 112 | Reino Unido | CC BY-SA 4.0 |

Otros con relación: Infrish 2 (Staffordshire, 10), Lajmmoore (Leeds, 37), Caged up raccoon (Newcastle, 1), Djpmccann (Manhattan, 1), Zbutie3.14 (Nueva Jersey, 6), E.pickering (Australia, 14), JetstreamHam (Sídney, 1). **No hay ningún hablante con ficha en Birmingham, Mánchester ni Dublín.**

La licencia va **archivo por archivo** (el campo de licencia de la ficha del hablante no siempre coincide con el del archivo): hay que leerla en la página de Commons de cada archivo antes de usarlo.

## Atribución en la app

- CC0 y dominio público: no hace falta citar, pero conviene guardar la fuente.
- CC BY / CC BY-SA: poner autor, título, licencia y enlace en la pantalla de créditos de la sala. Con **CC BY-SA**, si se edita el audio (recorte, mp3) el archivo editado también queda con CC BY-SA: hay que decirlo en los créditos. El código de la app no se ve afectado.
- Las «voces» de Commons son de **personas conocidas**: la licencia cubre la grabación, pero no conviene usar su nombre o su imagen para anunciar la app (derechos de imagen). En el juego basta con «hablante de Birmingham» y los créditos aparte.

## Voces que leen las mismas frases (desde el 23/12/2026)

CSTR VCTK Corpus 0.92, Universidad de Edimburgo (Yamagishi, Veaux y MacDonald, 2019), CC BY 4.0, doi 10.7488/ds/2645. Hablantes: Nueva York p297 p306; Birmingham p256; Mánchester p236 p244; Dublín p245 p288 p295 p340; Australia p326 (Sídney) p374; Edimburgo p262 p285; Belfast p238 p304; Newcastle p282 p286; Cardiff p253. Recortadas y niveladas (dicho en el crédito). Charlas de Dublín: EdAcc C50, CC BY-SA 4.0. Cómo se preparan: scripts/voces-acentos/LEEME.md.

## Jamaica, Kenia, Singapur y Filipinas (24/12)

| País | Lo que hay libre | Veredicto |
|---|---|---|
| Jamaica | EdAcc (CC BY-SA 4.0): 4 mujeres, 384 fragmentos de charla. En Common Voice solo «West Indies and Bermuda», que mezcla islas | **Bien** para charla; nadie lee frases comunes |
| Kenia | EdAcc: 1 hombre, 574 fragmentos. Common Voice (CC0): unos pocos hablantes que declaran «Kenyan» | **Justo** |
| Singapur | Common Voice (CC0): decenas de hablantes «Singaporean English», miles de frases. Commons: artículos leídos (Hason-LEK-SIN, CC BY-SA 4.0) y el National Speech Corpus (licencia abierta de Singapur, que no es CC) | **Muy bien** |
| Filipinas | Common Voice (CC0): decenas de hablantes «Filipino», miles de frases | **Muy bien** |

Piden cuenta en Hugging Face: `Reord-AI/kenya-philippines-twospeaker-english-dialogue` (CC BY 4.0, charlas de Kenia y Filipinas) y `cdli/kenyan_english_nonstandard_speech_v1.0` (habla con dificultades: no sirve). Descartados por no comerciales: AfriSpeech, AfricanVoices, Speech Accent Archive, IDEA. En Common Voice el origen lo declara la propia persona.
