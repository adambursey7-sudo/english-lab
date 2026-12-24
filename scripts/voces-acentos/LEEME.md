Voces de la sala de acentos. Se ejecutan en este orden desde una carpeta temporal vacía donde esté `zipbase.py`:
1. `1-textos.py`: lee los textos de VCTK 0.92 sin bajar los 11 GB (pide trozos del zip oficial) → `frases.json`.
2. `2-preparar.py`: baja las frases elegidas, recorta, nivela a −16 LUFS y guarda en `public/acentos/voces/` → `voces.json`. Crear antes `vctk-clips/`.
3. `3-charlas.py`: conversaciones de Dublín (EdAcc) a `public/acentos/dub/`.
4. `4-comprobar.py 0|1|2`: transcribe cada tercio y avisa si un audio no dice su texto.
El servidor de Edimburgo a veces devuelve trozos corruptos: por eso se comprueba el CRC y se reintenta.
Descartados a mano después: car-a 92 y 113, new-a 92, man-a 41, man-b 66, edi-b 71 y charla-8257.

Tanda del 24/12 (mismos guiones, cambiando `H_` y `P`): can-a p303, can-b p363, ind-a p248, ind-b p251, ind-c p376, zaf-a p336, zaf-b p347, nzl-a p335 (no grabó la frase 9). Quitadas: ind-c 66 (muy corta), zaf-b 36 y nzl-a 68 (dicen «it's» / «I'm»).
`public/acentos/nga/nga-1.mp3`: OpenSLR 70 (CC BY-SA 4.0), en_ng_female.zip, ngf_07049_00351629570, con el mismo filtro de audio.

Voces de los países en corto (24/12), con el mismo filtro de audio que `2-preparar.py`:
- `jam-1`: EdAcc (CC BY-SA 4.0), split validation, fila 7487, hablante EDACC-C49-A («Jamaican»).
- `ken-1`: Common Voice (CC0), `common_voice_en_36802751.mp3`, «Kenyan English accent».
- `sgp-1`: Common Voice (CC0), `common_voice_en_27392706.mp3`, «Singaporean English».
- `phl-1`: Common Voice (CC0), `common_voice_en_28186498.mp3`, «Filipino».
Sin bajar nada grande: `datasets-server.huggingface.co/filter` sobre `fixie-ai/common_voice_17_0` (columna `accent`) y `edinburghcstr/edacc` (`raw_accent`) da la fila con su audio.
