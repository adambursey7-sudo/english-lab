# Loop diccionario + historial + códigos (4/11/2026)

Encargo de Adam: (1) diccionario dentro de la app con la cuenta de Claude del PC, (2) historial por ejercicio con fondo verde/amarillo/rojo y recordatorio de errores por vez, por usuario y desde cero, (3) código de examen para que todos hagan el mismo y poder buscarlo, (4) después: más exámenes, más difíciles y más reales, vocabulario C1.

Decisiones: copia nueva desde `origin/master`; tramos 1–3 primero y el 4 (exámenes nuevos, con la fábrica de exámenes, que gasta cuota) cuando Adam lo pida.

## Tramos
1. **Historial y semáforo** — hecho. `historial.ts`, `InsigniaVez`, «Mis ejercicios», «Ver mis errores».
2. **Códigos** — hecho. `codigos.ts`, buscador, siguiente examen sin hacer, código en PDF.
3. **Diccionario** — hecho. Servidor + `Diccionario.tsx` + «Mis palabras».
4. **Banco más difícil y más real, vocabulario C1** — pendiente de que Adam lo pida.

## Comprobado
- `npm test` (190), `tsc`, `build`, `build:producto` + `test:producto`, `node scripts/probar-servidor.mjs` (incluye 9 pruebas del diccionario).
- Consulta real a Claude (haiku): ficha correcta en ~10 s.
- Recorrido en móvil de 390 px: códigos, tres vueltas del semáforo, diccionario con el PC encendido y apagado, Mis palabras, Ver mis errores, sin scroll horizontal ni errores de página.

## Pendiente
- Probar en el iPhone (seleccionar una palabra con el dedo y tocar «Buscar»).
- Reiniciar el servidor del PC (`servidor\arrancar.ps1`) cuando se una a master: sin eso el diccionario responde 404.
- `/code-review` y `/security-review` desde la carpeta del repo (la sesión no estaba en un repo).
- Merge a master y push (publica en Pages): decide Adam.

## Tramo 4 (4/11/2026): más exámenes
- C1 12–14 y PAU 12–14 generados con la fábrica (`scripts/tanda-2.sh`), con la guía del C1 más exigente (parte alta del nivel, vocabulario menos frecuente, distractores creíbles). Audios del listening hechos. Auditoría: 0 errores. El C1 12 necesitó relanzar sus partes 1 y 4 (la guía más dura hace fallar más veces la validación).
- Pendiente: subir la dificultad también del PAU; vocabulario C1 como práctica aparte.
