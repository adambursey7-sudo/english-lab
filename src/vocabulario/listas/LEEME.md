# Listas de vocabulario

Cada `.txt` es una lista y entra sola en la app: para añadir la unidad 1 basta con meter aquí `unidad-1.txt` y
ejecutar `python scripts/audios-vocabulario.py` (solo graba lo que falte).

- Cabecera: `# id:`, `# titulo:`, `# corto:` (lo que sale en el botón) y `# orden:`. Con `# aparte: si` la lista solo sale
  cuando se elige: no entra en «All» y sus palabras no son opciones falsas de las demás (los verbos irregulares).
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
