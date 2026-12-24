import { describe, expect, it } from 'vitest';
import { arrastrar, GRADOS, LAT_MAX, leerMundo, paisEn, proyectar, volar, type PaisCrudo, type Vista } from './bola';
import { SITIOS } from './datos';
import mundoCrudo from './mundo.json';
import { existsSync } from 'node:fs';
import banderas from './banderas.json';
import { HABLAN, INGLES, PAISES_CORTOS, PAPELES, SIN_DATO, TRAMOS } from './paises';

const v: Vista = { lon: -4, lat: 54, escala: 3 };

describe('el globo de los acentos', () => {
  it('el centro de la vista cae en el centro y lo de detrás no se ve', () => {
    const p = proyectar(v, -4, 54);
    expect(Math.hypot(p.x, p.y)).toBeLessThan(1e-6);
    expect(p.delante).toBe(true);
    expect(proyectar(v, 176, -54).delante).toBe(false);
  });

  it('el este va a la derecha y el norte arriba', () => {
    expect(proyectar(v, 0, 54).x).toBeGreaterThan(0);
    expect(proyectar(v, -4, 57).y).toBeLessThan(0);
  });

  it('arrastrar sigue al dedo, da la vuelta al mundo y no pasa de los polos', () => {
    const p = proyectar(arrastrar({ lon: 0, lat: 0, escala: 5 }, 20, 10), 0, 0);
    expect(p.x).toBeCloseTo(20, 0);
    expect(p.y).toBeCloseTo(10, 0);
    expect(arrastrar({ lon: 179, lat: 0, escala: 1 }, -5, 0).lon).toBeCloseTo(-176);
    expect(arrastrar(v, 0, 9999).lat).toBe(LAT_MAX);
  });

  it('el vuelo sale de donde está, llega y va por el camino corto', () => {
    const a = { lon: 170, lat: 0, escala: 3 }, b = { lon: -170, lat: 10, escala: 40 };
    expect(volar(a, b, 0).lon).toBeCloseTo(170);
    expect(volar(a, b, 1)).toEqual(b);
    expect(Math.abs(volar(a, b, 0.5).lon)).toBeCloseTo(180);
  });

  it('cada sitio cae dentro de su país', () => {
    const mundo = leerMundo(mundoCrudo as unknown as PaisCrudo[]);
    const pais = { ny: 'USA', aus: 'AUS', dub: 'IRL', bel: 'N. Ireland', edi: 'Scotland', car: 'Wales', bir: 'England', man: 'England', new: 'England', can: 'CAN', ind: 'IND', zaf: 'ZAF', nzl: 'NZL', sgp: 'SGP', phl: 'PHL' };
    for (const s of SITIOS) {
      const vista = { lon: s.lon, lat: s.lat, escala: 1 };
      let mejor = 9, cual = '';
      // El país con la costa o el borde más cercano al sitio, o el que lo rodea.
      for (const p of mundo) for (const { puntos } of p.anillos) {
        let giro = 0;
        const ll: [number, number][] = [];
        for (let i = 0; i < puntos.length; i += 3) ll.push([Math.atan2(puntos[i], puntos[i + 2]) * GRADOS, Math.asin(puntos[i + 1]) * GRADOS]);
        ll.forEach(([x1, y1], i) => {
          const [x2, y2] = ll[(i + 1) % ll.length];
          if (y1 > s.lat !== y2 > s.lat && s.lon < ((x2 - x1) * (s.lat - y1)) / (y2 - y1) + x1) giro++;
          const q = proyectar(vista, x1, y1);
          if (q.delante && Math.hypot(q.x, q.y) < mejor && mejor > 0) { mejor = Math.hypot(q.x, q.y); cual = p.clave; }
        });
        if (giro % 2) { mejor = 0; cual = p.clave; }
      }
      expect(cual, s.nombre).toBe(pais[s.id]);
    }
  });

  it('tocar un punto da su país, también en el borde del mapa; el mar y los países sin datos, nada', () => {
    const mundo = leerMundo(mundoCrudo as unknown as PaisCrudo[]);
    const toca = (lon: number, lat: number, giro = 0) => {
      const vista = { lon: lon + giro, lat, escala: 6 };
      const p = proyectar(vista, lon, lat);
      return paisEn(mundo, vista, p.x, p.y, (c) => c in INGLES);
    };
    for (const giro of [0, 25, -25]) {
      expect(toca(-98, 39, giro)).toBe('USA');
      expect(toca(78, 22, giro)).toBe('IND');
      expect(toca(-1.5, 52.5, giro)).toBe('England');
      expect(toca(2.5, 47, giro)).toBe('FRA');
      expect(toca(-30, 30, giro)).toBeNull();
      expect(toca(100, 62, giro)).toBe('RUS');
      expect(toca(-66, 7, giro)).toBeNull();
      expect(toca(28.2, -29.6, giro)).toBe('LSO');
    }
    expect(toca(-15.5, 13.2)).toBe('GMB');
    expect(toca(-15, 15.5)).toBeNull();
    for (const s of PAISES_CORTOS) expect(toca(s.lon, s.lat), s.nombre).toBe(s.id.toUpperCase());
  });

  it('cada país con color existe en el mapa', () => {
    const claves = new Set((mundoCrudo as unknown as PaisCrudo[]).map((p) => p[0]));
    for (const [c, { nombre }] of Object.entries(INGLES)) { expect(claves.has(c), c).toBe(true); expect(nombre, c).toBeTruthy(); }
  });

  it('cada país con tramo existe en el mapa, se puede tocar y su tramo es uno de los cinco', () => {
    const claves = new Set((mundoCrudo as unknown as PaisCrudo[]).map((p) => p[0]));
    for (const [c, t] of Object.entries(HABLAN)) { expect(claves.has(c), c).toBe(true); expect(INGLES[c], c).toBeTruthy(); expect(TRAMOS[t], c).toBeTruthy(); }
    // Los que solo están por su cifra tienen cifra; y unos cuantos conocidos, en su sitio.
    for (const [c, { papel }] of Object.entries(INGLES)) if (papel === 'extranjera') expect(c in HABLAN, c).toBe(true);
    expect([HABLAN.SWE, HABLAN.NLD, HABLAN.DEU, HABLAN.ESP, HABLAN.IND, HABLAN.CHN]).toEqual([4, 4, 3, 2, 1, 0]);
    for (const c of ['VEN', 'IDN', 'GMB', 'ZWE', 'KEN', 'UKR', 'SLB']) expect(c in HABLAN, c).toBe(false);
    expect(new Set([...TRAMOS, SIN_DATO, PAPELES.principal, PAPELES.oficial].map((t) => t.color)).size).toBe(8);
    // Rojo y naranja van por papel; cada azul de la leyenda sale en algún país donde no es oficial.
    expect(PAPELES.comun.color ?? PAPELES.extranjera.color).toBeUndefined();
    expect(new Set(Object.entries(HABLAN).filter(([c]) => !PAPELES[INGLES[c].papel].color).map(([, t]) => t)).size).toBe(5);
  });

  it('cada país que se puede tocar tiene su bandera', () => {
    expect(Object.keys(banderas).sort()).toEqual(Object.keys(INGLES).sort());
    for (const [c, svg] of Object.entries(banderas)) expect(svg, c).toMatch(/^<svg [^>]*viewBox[\s\S]*<\/svg>$/);
  });

  it('los países en corto llevan sus claves y su voz, con licencia libre', () => {
    for (const p of PAISES_CORTOS) {
      expect(p.sonidos.length, p.nombre).toBeGreaterThanOrEqual(3);
      expect(p.gramatica.length, p.nombre).toBeGreaterThanOrEqual(2);
      expect(p.palabras.length, p.nombre).toBeGreaterThanOrEqual(5);
      expect(existsSync(`public/${p.muestra.archivo}`)).toBe(true);
      expect(p.muestra.licencia).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
      expect(p.muestra.texto, p.nombre).toBeTruthy();
    }
  });

  it('cada sitio tiene su color y su frase', () => {
    const colores = [...SITIOS, ...PAISES_CORTOS].map((s) => s.color);
    expect(new Set(colores).size).toBe(colores.length);
    for (const s of SITIOS) expect(s.famoso.length, s.nombre).toBeGreaterThan(10);
  });
});
