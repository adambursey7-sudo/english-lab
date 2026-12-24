import { describe, expect, it } from 'vitest';
import { arrastrar, GRADOS, LAT_MAX, leerMundo, proyectar, volar, type PaisCrudo, type Vista } from './bola';
import { SITIOS } from './datos';
import mundoCrudo from './mundo.json';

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
    const pais = { ny: 'USA', aus: 'AUS', dub: 'IRL', bel: 'N. Ireland', edi: 'Scotland', car: 'Wales', bir: 'England', man: 'England', new: 'England' };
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

  it('cada sitio tiene su color y su frase', () => {
    expect(new Set(SITIOS.map((s) => s.color)).size).toBe(SITIOS.length);
    for (const s of SITIOS) expect(s.famoso.length, s.nombre).toBeGreaterThan(10);
  });
});
