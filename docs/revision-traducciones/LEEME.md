# Revisión de las traducciones del vocabulario

Las revisiones de antes miraban la forma (cuatro opciones, que haya respuesta) y no el significado. Desde el 22/12/2026
hay dos capas:

## 1. Automática, en cada publicación

`src/vocabulario/traducciones.test.ts` va dentro de `npm test`, que GitHub pasa antes de publicar (`.github/workflows/pages.yml`):
si falla, no se publica. Comprueba que ninguna pregunta pida una palabra concreta cuando otra se traduce igual:

- The climb, Beat the clock y Listen and choose: ninguna opción falsa se traduce igual que la buena.
- Match up y Memory: en una ronda no hay dos con la misma traducción.
- True or false: una carta «falsa» nunca lleva un significado que la palabra sí tiene.
- Guess the word: si otra palabra se traduce igual, sale la definición como pista (sin la palabra).
- Word rain: vale cualquiera de las que se traducen igual (con Enter, también si puede seguir otra: break / break up).

`node scripts/traducciones-compartidas.mjs --lista` enseña los grupos (unos 860 el 22/12; es normal que los haya).

## 2. Lectura del significado, al añadir o cambiar palabras

Un script no sabe si «delusion = ilusión» está mal. Al añadir una lista o muchas palabras:

1. `node scripts/exportar-traducciones.mjs <carpeta> [tandas]` saca las fichas (inglés | tipo | traducción | definición | frase).
2. Un revisor que no sepa lo que se busca lee las tandas enteras y marca MAL, RARA o DUDA con su propuesta
   (el encargo usado está en `encargo-revisor.txt`). Con palabras nuevas, basta con las nuevas.
3. Se decide caso a caso en un archivo `cambios-AAAA-MM-DD.txt` (`inglés | traducción nueva | motivo`) y se aplica con
   `node scripts/aplicar-traducciones.mjs <archivo>`, que solo cambia la columna de la traducción.
4. En las listas de clase (`unidad-*`, `phrasal-verbs`, `preposiciones`) se respeta la traducción del profesor y solo se completa.

Nunca se cambia el inglés de una ficha publicada: es lo que identifica la palabra y el progreso de cada alumno.

## Historial

- 22/12/2026: 7.546 fichas leídas en 6 tandas; 86 corregidas (`cambios-22-12.txt`, lista legible en `CAMBIOS-TRADUCCIONES.txt`).
