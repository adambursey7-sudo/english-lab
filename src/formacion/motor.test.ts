import { describe, expect, it } from 'vitest';
import { FAMILIAS } from './familias';
import { TEXTOS } from './frases';
import { acierta, buena, familiaEntera, fraseSuelta, ITEMS, itemsDeTexto, montar, opciones, pista, plural } from './motor';

const de = (r: string) => ITEMS.find((x) => x.correctas[0] === r)!;

describe('Familias', () => {
  it('sin raíces repetidas y sin una falsa que sea una forma de verdad de cualquier familia', () => {
    expect(new Set(FAMILIAS.map((f) => f.raiz)).size).toBe(FAMILIAS.length);
    const reales = new Set(FAMILIAS.flatMap((f) => f.formas.map((x) => x.dice)));
    for (const f of FAMILIAS) {
      for (const x of f.falsas) expect(reales.has(x), x).toBe(false);
      expect(new Set([...f.formas.map((x) => x.dice), ...f.falsas]).size, f.raiz).toBeGreaterThanOrEqual(4);
    }
  });
  it('al menos 150 con cuatro formas o más', () => {
    expect(FAMILIAS.filter((f) => new Set(f.formas.map((x) => x.dice)).size >= 4).length).toBeGreaterThanOrEqual(150);
  });
});

describe('Word formation', () => {
  it('cada frase: un hueco, la base cambia y cuatro opciones con una sola buena', () => {
    expect(new Set(ITEMS.map((x) => x.frase)).size).toBe(ITEMS.length);
    for (const x of ITEMS) {
      expect(x.frase.split('___'), x.frase).toHaveLength(2);
      expect(x.correctas.map((c) => c.toLowerCase()), x.frase).not.toContain(x.base.toLowerCase());
      for (let i = 0; i < 5; i++) {
        const o = opciones(x);
        expect(new Set(o).size, x.frase).toBe(4);
        expect(o.filter((y) => acierta(x, y)), x.frase).toEqual([buena(x)]);
      }
      // «a / an» no puede delatar la respuesta ni quedar mal con ella.
      const art = /\b(an?) ___/i.exec(x.frase)?.[1].toLowerCase();
      if (art && !/^(un[ai]|us|honest)/.test(x.correctas[0])) expect(/^[aeiou]/.test(x.correctas[0]) ? 'an' : 'a', x.frase).toBe(art);
    }
  });
  it('los textos: ocho huecos y los demás a la vista con su palabra', () => {
    for (const t of TEXTOS) {
      const xs = itemsDeTexto(t);
      expect(xs, t.titulo).toHaveLength(8);
      for (const x of xs) {
        expect(x.frase).not.toMatch(/[{}]/);
        expect(x.frase.split('___'), x.frase).toHaveLength(2);
        expect(x.correctas[0].toLowerCase()).not.toBe(x.base.toLowerCase());
        expect(fraseSuelta(x)).not.toMatch(/\(\d\)/);
      }
      expect(xs[0].frase).toContain(`(8) ${xs[7].base}`);
    }
  });
  it('de menos a más ayuda, sin repetir familia', () => {
    const p = montar('practica');
    expect(p.map((x) => x.ayuda)).toEqual([...Array(5).fill('elegir'), ...Array(3).fill('pista'), ...Array(2).fill('sola')]);
    expect(new Set(p.map((x) => x.item.familia.raiz)).size).toBe(10);
    expect(montar('solas')).toHaveLength(8);
    expect(montar('texto')).toHaveLength(8);
  });
  it('corrige: mayúsculas y ortografía americana sí; otra forma o sin el plural, no', () => {
    expect(acierta(de('behaviour'), ' Behavior ')).toBe(true);
    expect(acierta(de('hopefully'), 'hopefully')).toBe(true);
    expect(buena(de('hopefully'))).toBe('Hopefully');
    expect(acierta(de('decisions'), 'decision')).toBe(false);
    expect(acierta(de('decisions'), '')).toBe(false);
    expect(pista(de('decisions'))).toBe('You need a noun, in the plural.');
    expect(plural('activity')).toBe('activities');
    expect(familiaEntera(de('decision'))).toContain('decide (verb)');
  });
});
