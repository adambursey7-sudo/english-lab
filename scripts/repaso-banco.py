"""Repaso rápido de todo el banco generado con lo aprendido en las revisiones a ciegas. Solo lista; no cambia nada.

Uso:  python scripts/repaso-banco.py [tipo número]
Avisa de:
- examinadores: más de un nombre de examinador en el Speaking de un examen («My name is…»);
- autor: explicaciones en inglés con «he or she» / «he/she» (casi nunca se sabe si quien escribe es chico o
  chica: mejor «the writer»). «El autor» genérico en español no se avisa.
- voces: solo dentro de una misma conversación (entre pausas largas), no entre clips sueltos.
"""
import json
import re
import sys
from pathlib import Path

CARPETA = Path(__file__).resolve().parent.parent / 'src' / 'banco' / 'generados'


def cadenas(x):
    if isinstance(x, str):
        yield x
    elif isinstance(x, list):
        for y in x:
            yield from cadenas(y)
    elif isinstance(x, dict):
        for y in x.values():
            yield from cadenas(y)


def revisar(ruta):
    datos = json.loads(ruta.read_text(encoding='utf8'))
    E = datos if isinstance(datos, list) else datos['ejercicios']
    avisos = []
    nombres = set()
    for e in E:
        if e.get('destreza') == 'speaking':
            for t in cadenas(e.get('items', [])):
                for m in re.finditer(r'[Mm]y name is ((?:Mr|Ms|Mrs|Dr|Miss)\.? [A-Z][a-z]+)', t):
                    nombres.add(m.group(1))
        if 'audio' in e:
            voz = {h.get('id'): h.get('voz') for h in e['audio'].get('hablantes', [])}
            # Trozos separados por pausas largas: en las partes de clips sueltos, repetir voz entre clips es normal.
            trozos, actual = [], []
            for g in e['audio'].get('guion', []):
                if 'pausa' in g and g['pausa'] >= 1500:
                    trozos.append(actual)
                    actual = []
                elif g.get('quien'):
                    actual.append(g['quien'])
            trozos.append(actual)
            for k, t in enumerate(trozos, 1):
                por_voz = {}
                for q in dict.fromkeys(t):
                    por_voz.setdefault(voz.get(q), []).append(q)
                for v, quien in por_voz.items():
                    if len(quien) > 1:
                        avisos.append(('voces', e['id'], f'trozo {k}, {v}: {", ".join(quien)}'))
        for it in e.get('items', []):
            for t in cadenas(it.get('explica') or {}):
                m = re.search(r'\b(he or she|He or she|he/she|she/he)\b', t)
                if m:
                    avisos.append(('autor', e['id'], f'{it.get("n")}: …{t[max(0, m.start() - 30):m.end() + 30]}…'))
    if len(nombres) > 1:
        avisos.append(('examinadores', ruta.stem, ', '.join(sorted(nombres))))
    return avisos


def main():
    rutas = [CARPETA / f'examen-{sys.argv[1]}-{sys.argv[2]}.json'] if len(sys.argv) == 3 else sorted(CARPETA.glob('examen-*.json'))
    cuenta = {}
    for r in rutas:
        for tipo, donde, que in revisar(r):
            cuenta[tipo] = cuenta.get(tipo, 0) + 1
            print(f'{tipo:13} {r.stem:14} {donde}  {que}')
    print('Total:', cuenta or 'nada')


if __name__ == '__main__':
    main()
