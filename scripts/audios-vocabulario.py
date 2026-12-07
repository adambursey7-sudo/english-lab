"""Audio de las palabras de src/vocabulario/listas/*.txt con edge-tts (voz británica) → public/vocab/<nombre>.mp3.

Solo graba lo que falta. Reutiliza lo ya grabado en otra carpeta con --reutilizar. Con `tts:` en la ficha, graba la
frase entera y recorta las palabras entre corchetes (row, tear, object to… se leen distinto según el significado).
Uso propio: la versión de venta no lleva estos audios.

Uso: python scripts/audios-vocabulario.py [--reutilizar C:/dev/english-lab-maleta/public/dicc/audio]
"""
import argparse
import asyncio
import glob
import os
import re
import shutil
import subprocess
import sys
import tempfile

import edge_tts

RAIZ = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SALIDA = os.path.join(RAIZ, 'public', 'vocab')
VOZ = 'en-GB-SoniaNeural'
QUITAR_SILENCIO = 'silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse'


def nombre(dice):
    return re.sub(r'[^a-z0-9]+', '-', dice.lower()).strip('-')


def fichas():
    vistas = {}
    for ruta in sorted(glob.glob(os.path.join(RAIZ, 'src', 'vocabulario', 'listas', '*.txt'))):
        for linea in open(ruta, encoding='utf-8'):
            campos = [c.strip() for c in linea.split('|')]
            if len(campos) < 5:
                continue
            extras = dict(e.split(':', 1) for e in campos[5].split(';') if ':' in e) if len(campos) > 5 else {}
            extras = {k.strip(): v.strip() for k, v in extras.items()}
            dice = extras.get('dice') or re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)', ' ', campos[0])).strip()
            vistas[nombre(dice)] = (dice, extras.get('tts'))
    return vistas


def ffmpeg(*args):
    r = subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *args], capture_output=True)
    if r.returncode:
        raise RuntimeError(r.stderr.decode(errors='ignore')[:300])


async def grabar(dice, tts, destino):
    corte = []
    with tempfile.TemporaryDirectory() as d:
        tmp = os.path.join(d, 'a.mp3')
        if tts:
            frase = tts.replace('[', '').replace(']', '')
            antes = len(tts[:tts.index('[')].split())
            dentro = len(re.search(r'\[(.+?)\]', tts).group(1).split())
            palabras = []
            with open(tmp, 'wb') as f:
                async for t in edge_tts.Communicate(frase, VOZ, rate='-10%', boundary='WordBoundary').stream():
                    if t['type'] == 'audio':
                        f.write(t['data'])
                    elif t['type'] == 'WordBoundary':
                        palabras.append(t)
            a, b = palabras[antes], palabras[antes + dentro - 1]
            print('  recorte:', ' '.join(p['text'] for p in palabras[antes:antes + dentro]))
            corte = ['-ss', str(a['offset'] / 1e7 - 0.02), '-to', str((b['offset'] + b['duration']) / 1e7 + 0.04)]
        else:
            await edge_tts.Communicate(dice, VOZ, rate='-5%').save(tmp)
        ffmpeg('-i', tmp, *corte, '-af', QUITAR_SILENCIO + ',afade=t=in:d=0.02', '-ac', '1', '-b:a', '32k', destino)


async def main():
    p = argparse.ArgumentParser()
    p.add_argument('--reutilizar')
    a = p.parse_args()
    os.makedirs(SALIDA, exist_ok=True)
    todas = fichas()
    copiadas = grabadas = 0
    fallos = []
    cola = []
    for n, (dice, tts) in todas.items():
        destino = os.path.join(SALIDA, n + '.mp3')
        if os.path.exists(destino) and os.path.getsize(destino) > 500:
            continue
        vieja = os.path.join(a.reutilizar, n + '.mp3') if a.reutilizar else ''
        if vieja and not tts and os.path.exists(vieja):
            shutil.copy(vieja, destino)
            copiadas += 1
        else:
            cola.append((dice, tts, destino))
    sem = asyncio.Semaphore(3)

    async def uno(dice, tts, destino):
        nonlocal grabadas
        async with sem:
            for intento in range(3):
                try:
                    await grabar(dice, tts, destino)
                    grabadas += 1
                    return
                except Exception as e:  # cortes de red: se reintenta
                    if os.path.exists(destino):
                        os.remove(destino)
                    if intento == 2:
                        fallos.append(f'{dice}: {e}')
                    await asyncio.sleep(2)

    await asyncio.gather(*(uno(*c) for c in cola))
    sobran = [x for x in os.listdir(SALIDA) if x[:-4] not in todas]
    print(f'{len(todas)} audios distintos: {copiadas} reutilizados, {grabadas} grabados. Sobran: {sobran}. Fallos: {fallos}')
    return 1 if fallos else 0


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    sys.exit(asyncio.run(main()))
