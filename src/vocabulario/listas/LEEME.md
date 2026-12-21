# Listas de vocabulario

Cada `.txt` es una lista y entra sola en la app: para añadir la unidad 1 basta con meter aquí `unidad-1.txt` y
ejecutar `python scripts/audios-vocabulario.py` (solo graba lo que falte).

- Cabecera: `# id:`, `# titulo:`, `# corto:` (lo que sale en el botón) y `# orden:`. Con `# aparte: si` la lista solo sale
  cuando se elige: no entra en «All» y sus palabras no son opciones falsas de las demás (los verbos irregulares).
  Con `# fila: everyday` el botón va en la fila «Everyday words» (sin la palabra «Everyday»); sin ella, en «Your course».
  En «All», la ronda saca primero las de «Your course» y las del nivel de su examen (`NIVELES_EXAMEN` en `registro.ts`).
- Una ficha por línea: `inglés | tipo | traducción | definición en inglés | frase de ejemplo | extras`.
  - tipo: `v`, `n`, `adj`, `adv`, `exp`, `pv` (phrasal verb) o `prep` (palabra + preposición).
  - En la traducción, lo primero (hasta la coma) es lo que sale en los juegos.
  - En la frase, lo que se tapa va entre corchetes, en la forma que tenga: `They [broke up]`, `Don't [put] it [off]`.
    En los de preposición, la preposición es la última palabra del último corchete.
  - extras (separados por `;`): `dice:` lo que se lee y se escribe si no es el inglés tal cual; `vale:` otras respuestas
    escritas que se aceptan; `x:` preposiciones que también serían correctas y no se pueden ofrecer como error;
    `tts:` frase de la que se recorta el audio (palabras que se leen distinto según el significado: row, tear…);
    `formas:` pasado y participio de un verbo irregular (`formas:forgave, forgiven`).
- Una palabra que ya está en otra lista: solo el inglés, sin nada más. Se guarda una vez y cuenta en las dos.
- `~ a, b, c`: familia de palabras. `= a, b, c`: se confunden o valen igual; nunca salen juntas como opciones.
- Las líneas `//` son comentarios.

## Listas «Everyday words» (`ngsl-*.txt`)

Las palabras salen de la New General Service List 1.2 (Browne, C., Culligan, B. y Phillips, J., 2013,
newgeneralservicelist.com), con licencia Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0). El nivel de cada
lista es aproximado, por su rango de frecuencia (A1 hasta el 500, A2 hasta el 1000, B1 hasta el 1800, B2 el resto).
Las traducciones, definiciones y frases de ejemplo están escritas para English Lab; estas listas se comparten con la
misma licencia.

## Lista «Academic words» (`nawl.txt`)

Las palabras salen de la New Academic Word List 1.2 (Browne, C., Culligan, B. y Phillips, J., 2013,
newgeneralservicelist.com), con licencia CC BY-SA 4.0. Está entera, también las de ciencias; solo se quedan fuera los
prefijos sueltos (anti, micro…), las gramaticales (whoever…) y las poco adecuadas para alumnos. Las traducciones,
definiciones y frases están escritas para English Lab y la lista se comparte con la misma licencia.

## Lista «Spoken words» (`ngsl-spoken.txt`)

Las palabras salen de la NGSL-Spoken 1.2 (Browne, C., Culligan, B. y Phillips, J., 2013, newgeneralservicelist.com),
licencia CC BY-SA 4.0. De sus 721 palabras, 560 ya estaban en las demás listas; aquí solo van las que faltaban y se
enseñan (pronombres compuestos, conectores, modales, números grandes) más unas expresiones de conversación. Fuera
quedan artículos, preposiciones y números sueltos (the, of, one…) y las poco adecuadas (bloody). Traducciones,
definiciones y frases escritas para English Lab; la lista se comparte con la misma licencia.

## Lista «Spoken phrasal verbs» (`phrasal-habla.txt`)

La elección de los phrasal verbs se parte de la lista PHaVE (Garnier, M. y Schmitt, N., 2015) solo como referencia de
frecuencia. Los sentidos, definiciones, traducciones y frases están escritos para English Lab, sin copiar de ningún
diccionario. Los verbos con preposición (look at, wait for…) van en la misma lista.

## Lista «Spoken expressions» (`expresiones-habla.txt`)

Colocaciones (make, do, take, have, get…), expresiones de conversación y conectores hablados, más unas pocas palabras
sueltas de uso informal. Escritas para English Lab. Si la definición empieza por «informal:» o «formal:», es la pista de
cuándo se dice; sin etiqueta, vale en cualquier situación.

## Lista «Linking words» (`conectores.txt`)

Conectores por lo que hacen (añadir, contrastar, causa…). Escritos para English Lab; los que ya estaban en otra lista van
solo con el inglés. Cada uno tiene que estar también en `../conectores.ts`, con su función, su nivel, si es formal y qué
lleva detrás. Las opciones falsas de un conector salen de esta misma lista y «Four groups» los agrupa por función.

## Lista «Everyday words 3,001-3,500» (`frecuencia-3500.txt`)

El orden de las palabras sale de FrequencyWords (Hermit Dave, 2018), una lista de frecuencias hecha con los subtítulos de
OpenSubtitles; el contenido va con licencia CC BY-SA 4.0 (https://github.com/hermitdave/FrequencyWords). Como trae formas
sueltas («goes», «went»), se juntaron a mano en una sola palabra, y se quitaron nombres propios, tacos, interjecciones y
lo que ya estaba en otras listas. Las traducciones, definiciones y frases están escritas para English Lab y la lista se
comparte con la misma licencia (CC BY-SA 4.0).

## Lista «Everyday words 3,501-4,000» (`frecuencia-4000.txt`)

Continúa la anterior, con la misma fuente (FrequencyWords, Hermit Dave, 2018, CC BY-SA 4.0,
https://github.com/hermitdave/FrequencyWords) y el mismo tratamiento: formas juntadas a mano, sin nombres propios, tacos ni
lo que ya estaba en otras listas. Traducciones, definiciones y frases escritas para English Lab; la lista se comparte con la
misma licencia (CC BY-SA 4.0).

## Lista «Everyday words 4,001-4,500» (`frecuencia-4500.txt`)

Continúa la anterior, con la misma fuente (FrequencyWords, Hermit Dave, 2018, CC BY-SA 4.0,
https://github.com/hermitdave/FrequencyWords) y el mismo tratamiento: formas juntadas a mano, sin nombres propios, tacos ni
lo que ya estaba en otras listas. Traducciones, definiciones y frases escritas para English Lab; la lista se comparte con la
misma licencia (CC BY-SA 4.0).

## Lista «Everyday words 4,501-5,000» (`frecuencia-5000.txt`)

Continúa la anterior, con la misma fuente (FrequencyWords, Hermit Dave, 2018, CC BY-SA 4.0,
https://github.com/hermitdave/FrequencyWords) y el mismo tratamiento: formas juntadas a mano, sin nombres propios, tacos ni
lo que ya estaba en otras listas. A partir de aquí las candidatas se buscan más allá del puesto 9.000 de la fuente, porque
casi todo lo anterior eran nombres propios. Traducciones, definiciones y frases escritas para English Lab; la lista se comparte con la
misma licencia (CC BY-SA 4.0).

## Lista «Everyday words 5,001-5,500» (`frecuencia-5500.txt`)

Continúa la anterior, con la misma fuente (FrequencyWords, Hermit Dave, 2018, CC BY-SA 4.0,
https://github.com/hermitdave/FrequencyWords) y el mismo tratamiento: formas juntadas a mano, sin nombres propios, tacos ni
lo que ya estaba en otras listas. Traducciones, definiciones y frases escritas para English Lab; la lista se comparte con la
misma licencia (CC BY-SA 4.0).

## Lista «Everyday words 5,501-6,000» (`frecuencia-6000.txt`)

Continúa la anterior, con la misma fuente (FrequencyWords, Hermit Dave, 2018, CC BY-SA 4.0,
https://github.com/hermitdave/FrequencyWords) y el mismo tratamiento: formas juntadas a mano, sin nombres propios, tacos ni
lo que ya estaba en otras listas. Con esta se llega a la palabra 6.000. Traducciones, definiciones y frases escritas para
English Lab; la lista se comparte con la misma licencia (CC BY-SA 4.0).
