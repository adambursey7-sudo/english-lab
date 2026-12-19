# English Lab: interfaz por secciones («Something new»)

Rama `loop/interfaz`, carpeta `C:\dev\english-lab-t-interfaz`, creada el 19/12/2026 desde `origin/master` (b0a4d9f). Estado: **plan, sin código**. Falta que Adam elija forma (ver «Decisiones»).

## Qué pide Adam
- Quitar de la pantalla de inicio los exámenes y los tipos de examen que salen sueltos abajo.
- Botones grandes **encima de la clasificación**: Exámenes, Juegos, My words, Something new.
- **Something new**: temas de gramática y use of English que explica Kate, con presentación bonita y ejercicios de prueba. Incluye verbos irregulares con rima/ritmo (como una canción) para que se queden por repetición.

## Cómo está hoy (`src/pantallas/Inicio.tsx`, 370 líneas)
Una sola columna larga: cabecera → «Hoy te toca» → fichas de examen → **Clasificación** → tarjeta Vocabulario (juegos, ronda, My words) → tarjeta Gramática → buscador de código → examen completo (con números y papeles) → «Elige qué practicar» → «Una parte suelta» → Consejos → Instalar. Lo de exámenes ocupa más de la mitad y empuja todo lo demás fuera de pantalla.

Piezas que ya existen y se reutilizan tal cual:
- `src/vocabulario/` (Clasificacion, Juegos, Pantalla con `QueAbrir`: ronda / juegos / My words).
- `src/gramatica/` (temas.ts con reglas, ejemplos y preguntas «elegir» y «reescribir»; 4+3 temas: condicionales, wish, relativos, modales…).
- `src/componentes/Ayudante.tsx` + `AvatarAyudante` (Kate y Luke en 3D).
- Rutas por hash en `App.tsx` (`rutaDe`).

## Plan de la pantalla nueva
Inicio = cabecera + «Hoy te toca» + **fila de 4 botones** + Clasificación. Nada de exámenes en el inicio: el botón **Exámenes** abre una pantalla propia (`#/examenes`) con todo lo que hoy cuelga abajo (fichas de examen, código, examen completo, destrezas, partes sueltas, consejos).

```
[ Hola, María · racha ]
[ Hoy te toca …       ]
[ Exámenes ][ Juegos  ]
[ My words ][ Something new ]
[ Clasificación …     ]
```

Rutas: `#/examenes`, `#/juegos` y `#/mywords` (atajos a lo que ya hay), `#/nuevo` (Something new) y `#/nuevo/<tema>`.

## Something new
1. **Portada**: tarjetas de tema con color, icono y barra de «visto / dominado»: Grammar, Use of English, Irregular verbs, Phrasal verbs, Word formation.
2. **Presentación de Kate** (3-5 diapositivas deslizables): regla en una frase, ejemplo con el hueco coloreado, error típico de hispanohablantes, truco para recordarlo. Kate habla en el bocadillo y puede leerlo en voz alta (voz del móvil, ya usada en el ayudante).
3. **Prueba rápida** (5 preguntas con el motor de `gramatica`: elegir y reescribir) y resultado con Kate. Suma puntos a la clasificación como la gramática actual.
4. **Repaso espaciado**: lo fallado vuelve a los 1, 3 y 7 días en «Hoy te toca».

### Verbos irregulares como canción
Investigación (ver fuentes): hay muchos materiales de **grupos que riman** (sing-sang-sung, ring-rang-rung; teach-taught, catch-caught; keep-kept, sleep-slept; cut-cut-cut), pero **casi no hay estudios que midan** que la canción o la rima funcione mejor que otros métodos. Lo respaldado de forma general es la práctica **repartida en el tiempo y en trozos pequeños**. Por eso el diseño:
- Grupos de 4-6 verbos por patrón (nunca los 100 de golpe), cada grupo con un **ritmo/estribillo de 8 tiempos** que Kate dice y los alumnos repiten (voz con edge-tts, como los audios del listening; música propia o sin música para no depender de licencias).
- Cada grupo tiene: ver (tarjeta que gira: infinitivo → past → participle), oír el estribillo, **tapar y decir** (micro opcional), 6 preguntas, y entra en el repaso espaciado.
- Pronunciación de `-ed` y de verbos engañosos (read/read/read, lead/led) con audio.
- Medalla por grupo dominado y avance «32/120 verbos».

## Mejoras que propongo (investigar y elegir)
1. **Barra de pestañas fija abajo** (Inicio · Exámenes · Juegos · Something new) en vez de solo botones: es lo que usan Duolingo y Babbel en sus rediseños; en el móvil se alcanza con el pulgar. Alternativa: solo los 4 botones del inicio.
2. **«Hoy te toca» mixto**: no solo el examen más flojo; también 1 verbo-grupo o 1 tema nuevo o 5 palabras de My words (una «misión diaria» de 10 minutos que alimenta la racha).
3. **Racha con perdón**: un día de gracia a la semana, para que una falta no hunda la motivación.
4. **Kate como guía en cada sección**: una frase distinta por pantalla (ya hay avatar y bocadillo).
5. **Modo profe**: Adam marca un tema «para esta semana» y les sale primero a todos (la tabla de notas ya existe).
6. **Un solo punto de entrada a lo pendiente** (borrador a medias + hoy te toca) para que el inicio no vuelva a crecer.
7. **Accesibilidad móvil**: botones de al menos 48 px, texto grande, sin depender del color solo.

## Decisiones que necesito de Adam
1. Forma de navegación: A) 4 botones en el inicio (lo que pidió); B) A + barra fija abajo; C) solo barra fija.
2. Alcance de la primera vuelta: solo reorganizar + Something new con verbos irregulares, o también phrasal verbs y word formation.
3. Verbos irregulares: ¿ritmo hablado por Kate (barato, sin licencias) o con música de fondo?
4. ¿Quién ve Something new? (todos los perfiles, como la gramática hoy, o solo los de `veVocabulario`).

## Tramos (cuando Adam apruebe)
0. Bocetos HTML de las 3 formas con capturas del móvil (norma de diseñar varias y elegir).
1. Reorganizar: inicio con 4 botones, pantalla Exámenes, rutas; tests y typecheck.
2. Something new: portada, presentación, prueba, 1 tema piloto (verbos irregulares grupo -ing).
3. Verbos irregulares completos (~12 grupos) + audios del estribillo.
4. Repaso espaciado y «Hoy te toca» mixto.
5. Revisión (`/code-review low`), probar en iPhone, publicar solo con el sí de Adam.

## Fuentes
- Grupos que riman: https://busyteacher.org/17357-irregular-verbs-mnemonic-rhyming-groups-colored.html
- Mnemotecnia en ESL (retención a corto plazo): https://ccsenet.org/journal/index.php/elt/article/view/0/52809
- Inicio como camino y pestañas fijas (Duolingo): https://blog.duolingo.com/core-tabs-redesign y https://blog.duolingo.com/new-duolingo-home-screen-design
- Babbel, interfaz nueva: https://support.babbel.com/hc/en-gb/articles/25075048448274--New-app-interface
