# Loop «Accents»: sala de acentos de English Lab

Pedido de Adam (nota de voz del 22/12/2026): en la parte de juegos, una sala de «native speaking», es decir, de cómo habla la gente de distintos sitios, con juegos divertidos, para que los alumnos tengan claros los acentos. Que se haga bien. Se empieza con 5 acentos: **Nueva York, Birmingham, Manchester, Dublín y Australia**.

- Carpeta: `C:\dev\english-lab-t-acentos`, rama `loop/acentos`, sacada de master f4a03df0 (node_modules enlazado a `english-lab-t-vocabulario`).
- Al terminar: unir `origin/master` a la rama, pruebas, y unir a master (pedido de Adam: «cuando hayamos terminado lo unes»). Ojo: el loop de revisión total (`english-lab-t-mejoras`) también publica en master.
- **Audio (decisión de Adam, 23/12):** grabaciones REALES de gente de cada sitio con licencia libre que permita usarlas en la app (CC0, CC BY o CC BY-SA, con crédito). Si no hay buenas de un acento, probar una IA de voz a la que se le pide el acento y pasarle muestras a Adam para que elija. Las voces edge-tts `en-IE` (Connor, Emily) y `en-AU` (Natasha, William) sí tienen acento real de Irlanda y Australia y pueden servir de apoyo; para Nueva York, Birmingham y Manchester NO hay voz de edge-tts (sonarían a americano o británico estándar).
- Nada de esto entra en la versión de venta salvo que Adam lo diga (como el vocabulario).

## Vueltas

0. **Investigar y bocetos.** Rasgos de cada acento (sonidos, palabras y expresiones propias, gramática local), con fuentes fiables. Buscar grabaciones reales con licencia libre: Wikimedia Commons, Lingua Libre, Mozilla Common Voice (CC0, con etiqueta de acento), archivos universitarios con licencia abierta. Descartar lo que no se pueda redistribuir (IDEA, BBC, YouTube). Tabla en `docs/loop-acentos/fuentes.md` con enlace, licencia, autor y duración. Página de bocetos (`docs/loop-acentos/bocetos/sala.html`) con 3 o 4 formas de sala y de juegos, ventajas e inconvenientes, y muestras de audio de cada acento para que Adam elija.
1. **Contenido.** Ficha por acento en `src/acentos/` (rasgos explicados en español y fáciles, unas 30 palabras o expresiones con significado y ejemplo, frases en estándar y en local). Lectura por un revisor independiente para no meter tópicos ni errores. Si hay diálogos o frases escritas por nosotros: skill `guiones`.
2. **Audio.** Recortar y nivelar (ffmpeg, −16 LUFS) los fragmentos elegidos en `public/acentos/`, sin precaché en la PWA; créditos y licencias en `docs/loop-acentos/LICENCIAS.md` y en la propia sala.
3. **Sala y juegos** según lo que elija Adam en los bocetos. Ideas de partida: «Where's this from?» (oír y adivinar el sitio), «What do they mean?» (expresión local → significado), «Say it like a local» (frase normal → cómo la dicen allí), mapa de acentos. Botón en la sala de juegos; puntos como el vocabulario (`a-<acento>`, mismo tope).
4. **Probar.** `npm test`, `npm run typecheck`, `npm run build`, `npm run test:producto`; recorrido a 390 px con Playwright y capturas.
5. **Cerrar.** `/code-review low`, poner al día `CLAUDE.md`, unir `origin/master` y unir a master.

## Registro
- 23/12: carpeta y rama creadas; decisión del audio tomada. Toca la vuelta 0.
- 23/12, vuelta 0 (en marcha): página de bocetos hecha (`docs/loop-acentos/bocetos/sala.html`: formas A mapa, B viaje con sellos, C un tipo más en la sala, D radio; juegos 1-6; recomendación A+sellos y juegos 1, 2, 3, 5, 6). Búsqueda de grabaciones y rasgos en curso (`fuentes.md`, `rasgos.md`, `muestras/`). Lingua Libre tiene al menos un hablante de Birmingham.
- 23/12, vuelta 0 TERMINADA: `fuentes.md` (licencias; descartados IDEA, BBC Voices, Forvo, Speech Accent Archive por no comerciales), `rasgos.md` (pronunciación, palabras y gramática con fuentes académicas) y 15 muestras (3 por sitio) puestas en la página de bocetos. Australia y Nueva York con mucho material (Common Voice CC0, Commons); Dublín, conversaciones reales del corpus EdAcc (CC BY-SA 4.0; filtrar tacos y nombres); Birmingham y Manchester flojos (voces de famosos en Commons). El «Brummie» de Lingua Libre NO sirve. Antes de publicar: revisar licencia de Carl Chinn y Ricky Hatton en Commons, sacar Common Voice de la descarga oficial, créditos CC BY-SA. **Esperando a Adam:** forma de la sala, juegos y veredicto de cada muestra.
