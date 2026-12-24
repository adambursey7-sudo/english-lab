"""Prepara src/acentos/mundo.json (el globo de «Accents») con los mapas de Natural Earth (dominio público).

1. Bajar ne_50m_admin_0_map_units.geojson de https://github.com/nvkelso/natural-earth-vector (carpeta geojson).
2. npx mapshaper ne_50m_admin_0_map_units.geojson \\
     -each "clave = ADM0_A3=='GBR' ? NAME : ADM0_A3, color = MAPCOLOR7" -dissolve clave copy-fields=color \\
     -simplify variable keep-shapes interval="['England','Scotland','Wales','N. Ireland','IRL'].includes(clave) ? 0 : ['FRA','BEL','NLD','LUX','DEU','DNK','NOR','SWE','ESP','PRT','CHE','ITA'].includes(clave) ? 5000 : 18000" \\
     -o simple.geojson
3. python scripts/globo/preparar.py simple.geojson src/acentos/mundo.json
Cada país: [clave, color, anillos]; cada anillo, centésimas de grado en diferencias (lon, lat, dlon, dlat...).
"""
import json, sys

CERCA = {'England', 'Scotland', 'Wales', 'N. Ireland', 'IRL'}

def area(r):
    return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2

def canarias(r):
    return -19 < r[0][0] < -13 and 27 < r[0][1] < 30

paises = []
for f in json.load(open(sys.argv[1], encoding='utf8'))['features']:
    g = f['geometry']
    if not g:
        continue
    clave = f['properties']['clave']
    polis = g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]
    mayor = max(area(p[0]) for p in polis)
    minima = 0.004 if clave in CERCA else 0.35
    anillos = []
    for p in polis:
        a = area(p[0])
        # Siempre queda la pieza mayor de cada país, y las Canarias.
        if a < minima and a < mayor and not canarias(p[0]):
            continue
        for r in p:
            pts = [(round(x * 100), round(y * 100)) for x, y in r[:-1]]
            pts = [q for i, q in enumerate(pts) if i == 0 or q != pts[i - 1]]
            if len(pts) < 3:
                continue
            plano, ax, ay = [], 0, 0
            for x, y in pts:
                plano += [x - ax, y - ay]
                ax, ay = x, y
            anillos.append(plano)
    if anillos:
        paises.append([clave, f['properties']['color'], anillos])
paises.sort(key=lambda p: p[0])
with open(sys.argv[2], 'w', encoding='utf8', newline='\n') as s:
    s.write(json.dumps(paises, separators=(',', ':')) + '\n')
print(len(paises), 'países', sum(len(a) // 2 for p in paises for a in p[2]), 'puntos')
