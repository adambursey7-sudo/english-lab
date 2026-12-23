Voces de la sala de acentos. Se ejecutan en este orden desde una carpeta temporal vacía donde esté `zipbase.py`:
1. `1-textos.py`: lee los textos de VCTK 0.92 sin bajar los 11 GB (pide trozos del zip oficial) → `frases.json`.
2. `2-preparar.py`: baja las frases elegidas, recorta, nivela a −16 LUFS y guarda en `public/acentos/voces/` → `voces.json`. Crear antes `vctk-clips/`.
3. `3-charlas.py`: conversaciones de Dublín (EdAcc) a `public/acentos/dub/`.
4. `4-comprobar.py 0|1|2`: transcribe cada tercio y avisa si un audio no dice su texto.
El servidor de Edimburgo a veces devuelve trozos corruptos: por eso se comprueba el CRC y se reintenta.
Descartados a mano después: car-a 92 y 113, new-a 92, man-a 41, man-b 66, edi-b 71 y charla-8257.
