import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SITIOS } from './datos';
import { apuntarSello, JUEGOS_ACENTO, juegoDeRonda, leerSellos, montarPartida, POR_PARTIDA } from './motor';

beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
});

// Azar fijo para que las pruebas repitan siempre lo mismo.
const semilla = (n: number) => () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };

describe('datos de los acentos', () => {
  it('cinco sitios con todo lo que pidió Adam: sonidos, gramática, palabras y frases', () => {
    expect(SITIOS.map((s) => s.id)).toEqual(['ny', 'bir', 'man', 'dub', 'aus']);
    for (const s of SITIOS) {
      expect(s.sonidos.length, s.nombre).toBeGreaterThanOrEqual(4);
      expect(s.gramatica.length, s.nombre).toBeGreaterThanOrEqual(2);
      expect(s.palabras.length, s.nombre).toBeGreaterThanOrEqual(10);
      expect(s.frases.length, s.nombre).toBeGreaterThanOrEqual(6);
      expect(s.muestras.length, s.nombre).toBeGreaterThanOrEqual(3);
    }
  });

  it('ningún id repetido', () => {
    const ids = SITIOS.flatMap((s) => [...s.sonidos.map((x) => x.id), ...s.gramatica.map((x) => x.id), ...s.muestras.map((x) => x.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('las trampas nunca son la respuesta buena', () => {
    for (const s of SITIOS) {
      for (const son of s.sonidos) for (const e of son.ejemplos) expect(e.trampas, `${s.id} ${e.palabra}`).not.toContain(e.suena);
      for (const g of s.gramatica) for (const e of g.ejemplos) expect(e.trampas, e.local).not.toContain(e.estandar);
    }
  });

  it('cada grabación existe en public/ y lleva autor, licencia libre y enlace', () => {
    for (const m of SITIOS.flatMap((s) => s.muestras)) {
      expect(existsSync(`public/${m.archivo}`), m.archivo).toBe(true);
      expect(m.autor && m.enlace.startsWith('https://')).toBeTruthy();
      expect(m.licencia).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
    }
  });

  it('«también» solo nombra otros sitios que existen', () => {
    const ids = SITIOS.map((s) => s.id);
    for (const s of SITIOS) for (const x of [...s.palabras, ...s.frases]) for (const t of x.tambien ?? []) { expect(ids).toContain(t); expect(t).not.toBe(s.id); }
  });
});

describe('partidas', () => {
  const casos = JUEGOS_ACENTO.flatMap((j) => (j.mezcla ? [null] : [null, ...SITIOS.map((s) => s.id)]).map((sitio) => ({ juego: j.id, sitio })));

  it.each(casos)('$juego en $sitio: preguntas válidas, sin repetir', ({ juego, sitio }) => {
    for (let n = 1; n <= 20; n++) {
      const ps = montarPartida(juego, sitio, semilla(n));
      expect(ps.length).toBeGreaterThan(0);
      expect(ps.length).toBeLessThanOrEqual(POR_PARTIDA);
      expect(new Set(ps.map((p) => p.clave)).size).toBe(ps.length);
      for (const p of ps) {
        expect(p.opciones).toContain(p.buena);
        expect(p.opciones.length).toBeGreaterThanOrEqual(3);
        expect(new Set(p.opciones).size).toBe(p.opciones.length);
        if (sitio) expect(p.sitio).toBe(sitio);
      }
    }
  });

  it('«Who said it?» no pone de trampa un sitio donde también se dice', () => {
    for (let n = 1; n <= 50; n++) {
      for (const p of montarPartida('quien', null, semilla(n))) {
        if (p.enunciado.includes('our kid') || p.enunciado.includes('Our kid')) expect(p.opciones.filter((o) => o === 'Birmingham' || o === 'Manchester')).toHaveLength(1);
      }
    }
  });

  it('«Where’s this from?» siempre trae su grabación', () => {
    for (const p of montarPartida('donde', null, semilla(3))) expect(p.muestra?.archivo).toMatch(/^acentos\//);
  });

  it('el nombre para la clasificación cabe en 20 letras y no es de gramática', () => {
    for (const { juego, sitio } of casos) {
      const id = juegoDeRonda(juego, sitio);
      expect(id.length).toBeLessThanOrEqual(20);
      expect(id.startsWith('g-')).toBe(false);
    }
  });
});

describe('sellos', () => {
  it('se gana con el 80 % jugando en un sitio, una sola vez', () => {
    expect(apuntarSello('a', 'dub', 6, 8)).toEqual({ sellos: [], nuevo: false });
    expect(apuntarSello('a', 'dub', 7, 8)).toEqual({ sellos: ['dub'], nuevo: true });
    expect(apuntarSello('a', 'dub', 8, 8).nuevo).toBe(false);
    expect(apuntarSello('a', null, 8, 8).nuevo).toBe(false);
    apuntarSello('a', 'ny', 8, 8);
    expect(leerSellos('a')).toEqual(['ny', 'dub']);
    expect(leerSellos('b')).toEqual([]);
  });

  it('aguanta datos rotos', () => {
    localStorage.setItem('english-lab.acentos:a', '{roto');
    expect(leerSellos('a')).toEqual([]);
    localStorage.setItem('english-lab.acentos:a', '["dub","xx"]');
    expect(leerSellos('a')).toEqual(['dub']);
  });
});
