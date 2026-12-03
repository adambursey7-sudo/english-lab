"""Busca citas de las explicaciones que no están en el texto, el audio ni las opciones del ejercicio.

Uso:  python scripts/citas-explicaciones.py [tipo número]   (sin argumentos revisa todo el banco generado)
Solo mira las citas en inglés de tres palabras o más que se presentan como dichas en el texto o el audio
(«says '...'», «the text: '...'», «mentions '...'»...), en las partes «correcto» y «porOpcion».
Los huecos {{n}} se rellenan con la respuesta. Se saltan los ejemplos de gramática («we say '...'»).
"""
import json
import re
import sys
from pathlib import Path

CARPETA = Path(__file__).resolve().parent.parent / 'src' / 'banco' / 'generados'
CITA = re.compile(r"(?<![\w])['‘“]((?:(?!['’”]\W|['’”]$).){8,}?)['’”](?![\w])")
AVISO = re.compile(r"(says|said|say|mentions?|mentioned|writes?|wrote|written|explains?|explained|tells?|told|adds?|"
                   r"added|admits?|admitted|text|speaker|writer|hear|heard|according|states?|calls?|called|describes?|"
                   r"reads?|recalls?|insists?|claims?|notes?|points out|puts it|answers?|replies|replied)"
                   r"\W{0,4}(\w+\W+){0,3}$", re.I)
GRAMATICA = re.compile(r"\b(we|you) say\b|\bnot (used|possible|a fixed|correct)|\bwrong\b|\bdoes not exist", re.I)


def normal(t):
    t = re.sub(r'\.\.\.|…', ' ', t).lower()
    t = t.replace('’', "'").replace('‘', "'").replace('“', '"').replace('”', '"')
    t = re.sub(r"[^a-z0-9' ]+", ' ', t)
    t = re.sub(r"(^| )'|'( |$)", ' ', t)  # comillas sueltas, no apóstrofos
    return re.sub(r'\s+', ' ', t).strip()


def textos(x, fuera=('explica', 'explicacion', 'modelo', 'criterios')):
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for y in x:
            yield from textos(y, fuera)
    elif isinstance(x, dict):
        for k, v in x.items():
            if k not in fuera:
                yield from textos(v, fuera)


def citas_en(x):
    if isinstance(x, dict):
        for k, v in x.items():
            if k == 'en' and isinstance(v, str):
                if GRAMATICA.search(v):
                    continue
                for m in CITA.finditer(v):
                    if AVISO.search(v[max(0, m.start() - 45):m.start()]):
                        yield m.group(1)
            else:
                yield from citas_en(v)
    elif isinstance(x, list):
        for y in x:
            yield from citas_en(y)


def revisar(ruta):
    datos = json.loads(ruta.read_text(encoding='utf8'))
    E = datos if isinstance(datos, list) else datos['ejercicios']
    fallos = []
    for e in E:
        if not any(k in e for k in ('texto', 'secciones', 'audio')):
            continue  # frases sueltas (transformaciones): no hay texto que citar
        crudo = ' | '.join(textos(e))
        crudo = re.sub(r'(\{\{\d+\}\}) \([A-Z]{3,}\)', r'\1', crudo)  # pista de word formation
        for it in e.get('items', []):
            if 'opciones' in it and isinstance(it.get('correcta'), int):
                r = it['opciones'][it['correcta']]
            elif it.get('correctas'):
                r = it['correctas'][0]
            else:
                continue
            if isinstance(r, str):
                crudo = crudo.replace('{{%s}}' % it.get('n'), r)
        fuente = normal(crudo)
        for it in e.get('items', []):
            ex = {k: v for k, v in (it.get('explica') or {}).items() if k in ('correcto', 'porOpcion')}
            for c in citas_en(ex):
                n = normal(c)
                if len(n.split()) < 3 or n in fuente:
                    continue
                trozos = [normal(p) for p in re.split(r'\.\.\.|…', c) if normal(p)]
                if len(trozos) > 1 and all(p in fuente for p in trozos):
                    continue  # cita con «…» en medio: basta con que esté cada trozo
                fallos.append((e['id'], it.get('n'), c))
    return fallos


def main():
    if len(sys.argv) == 3:
        rutas = [CARPETA / f'examen-{sys.argv[1]}-{sys.argv[2]}.json']
    else:
        rutas = sorted(CARPETA.glob('examen-*.json'))
    total = 0
    for r in rutas:
        for eid, n, c in revisar(r):
            total += 1
            print(f'{r.stem}  {eid}  {n}:  {c}')
    print(f'{total} citas sin encontrar')


if __name__ == '__main__':
    main()
