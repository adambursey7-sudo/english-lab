import { describe, expect, it } from 'vitest';
import { apuntarPrueba, aRepasar, dominados, sumaDias } from './repaso';
import { GRUPOS, acierta, montarPrueba, opcionesDe } from './verbos';

const azarFijo = () => 0.3;

describe('verbos irregulares', () => {
  it('ids únicos, seis verbos y cuatro líneas de estribillo por familia', () => {
    expect(new Set(GRUPOS.map((g) => g.id)).size).toBe(GRUPOS.length);
    for (const g of GRUPOS) { expect(g.verbos).toHaveLength(6); expect(g.estribillo).toHaveLength(4); }
  });
  it('ningún verbo repetido en todo el banco', () => {
    const todos = GRUPOS.flatMap((g) => g.verbos.map((v) => v.inf));
    expect(new Set(todos).size).toBe(todos.length);
  });
  it('el estribillo nombra todos los verbos de la familia', () => {
    for (const g of GRUPOS) {
      const texto = g.estribillo.join(' ').toLowerCase();
      for (const v of g.verbos) expect(texto, `${g.id}:${v.inf}`).toContain(v.inf);
    }
  });
  it('acepta variantes y contracciones sin mayúsculas', () => {
    expect(acierta('was/were', ' Were ')).toBe(true);
    expect(acierta('sang', 'sung')).toBe(false);
    expect(acierta('sang', '')).toBe(false);
  });
  it('las opciones traen la buena una sola vez y sin repetidas', () => {
    for (const g of GRUPOS) for (const v of g.verbos) for (const f of ['pasado', 'participio'] as const) {
      const o = opcionesDe(g, v, f, azarFijo);
      expect(o).toHaveLength(4);
      expect(new Set(o).size).toBe(4);
      expect(o.filter((x) => acierta(v[f], x))).toHaveLength(1);
    }
  });
  it('la prueba tiene una pregunta por verbo, mezclando elegir y escribir', () => {
    const p = montarPrueba(GRUPOS[0], azarFijo);
    expect(p).toHaveLength(6);
    expect(p.some((x) => x.tipo === 'elegir') && p.some((x) => x.tipo === 'escribir')).toBe(true);
  });
});

describe('repaso espaciado', () => {
  it('suma días cruzando el fin de mes', () => { expect(sumaDias('2026-12-30', 3)).toBe('2027-01-02'); });
  it('una prueba perfecta sube de caja y se aleja; una fallada vuelve mañana', () => {
    let r = apuntarPrueba({}, 'sing', 6, 6, '2026-12-19');
    expect(r.sing.proxima).toBe('2026-12-20');
    r = apuntarPrueba(r, 'sing', 6, 6, '2026-12-20');
    expect(r.sing).toMatchObject({ caja: 1, proxima: '2026-12-23' });
    r = apuntarPrueba(r, 'sing', 4, 6, '2026-12-23');
    expect(r.sing).toMatchObject({ caja: 0, proxima: '2026-12-24', mejor: 6 });
  });
  it('toca repasar lo vencido, lo más atrasado primero', () => {
    const r = { a: { caja: 1, proxima: '2026-12-18', mejor: 6 }, b: { caja: 1, proxima: '2026-12-17', mejor: 6 }, c: { caja: 1, proxima: '2026-12-25', mejor: 6 } };
    expect(aRepasar(r, '2026-12-19')).toEqual(['b', 'a']);
    expect(dominados({ x: { caja: 3, proxima: '', mejor: 6 }, y: r.a })).toBe(1);
  });
});
