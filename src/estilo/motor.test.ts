import { describe, expect, it } from 'vitest';
import { acierta, buena, cuantas, fraseSuelta, JUEGOS_EXAMEN, montar, ordenExamenes, pasosDeClave, pasosDePau, pasosDeTexto, type Paso } from './motor';
import { ABIERTO, CLOZE, CONVERSACIONES, LIMITE, PAU, type Examen } from './textos';

const NIVELES = ['b1', 'b2', 'c1'] as const;
const HUECOS = { b1: 6, b2: 8, c1: 8 };

describe('Exam style', () => {
  it('cloze y conversación: los huecos del examen, cuatro opciones y una sola buena', () => {
    const textos = [...NIVELES.flatMap((e) => CLOZE[e].map((x) => [x, HUECOS[e]] as const)), ...CONVERSACIONES.map((x) => [x, 5] as const)];
    for (const [t, n] of textos) {
      const pasos = pasosDeTexto(t, 'elegir');
      expect(pasos, t.titulo).toHaveLength(n);
      for (const p of pasos) {
        if (p.tipo !== 'elegir') throw new Error();
        expect(new Set(p.opciones.map((o) => o.toLowerCase())).size, p.correctas[0]).toBe(4);
        expect(p.opciones.filter((o) => acierta(p, o)), p.correctas[0]).toEqual(p.correctas);
        expect(p.frase.split('___'), p.frase).toHaveLength(2);
        expect(p.frase).not.toMatch(/[{}#]/);
      }
    }
  });

  it('open cloze: una sola palabra en cada hueco', () => {
    for (const e of NIVELES) for (const t of ABIERTO[e]) {
      const pasos = pasosDeTexto(t, 'escribir');
      expect(pasos, t.titulo).toHaveLength(HUECOS[e]);
      for (const p of pasos) {
        if (p.tipo !== 'escribir') throw new Error();
        for (const c of p.correctas) expect(cuantas(c), c).toBe(1);
        expect(p.frase).not.toMatch(/[{}#|]/);
      }
    }
  });

  it('transformaciones: cada respuesta lleva la clave y respeta el límite de palabras', () => {
    for (const e of ['b2', 'c1'] as const) {
      const pasos = pasosDeClave(e);
      expect(pasos.length).toBeGreaterThanOrEqual(12);
      for (const p of pasos) {
        if (p.tipo !== 'escribir') throw new Error();
        expect(p.frase.split('___'), p.frase).toHaveLength(2);
        for (const c of p.correctas) {
          expect(c.toLowerCase().split(' '), c).toContain(p.clave!.toLowerCase());
          expect(cuantas(c), c).toBeGreaterThanOrEqual(LIMITE[e][0]);
          expect(cuantas(c), c).toBeLessThanOrEqual(LIMITE[e][1]);
        }
      }
    }
  });

  it('PAU: la palabra está tal cual en el texto, una sola vez, y la prueba existe', () => {
    for (const t of PAU) {
      const todo = t.frases.join(' ').toLowerCase();
      for (const [, ws] of t.palabras) for (const w of ws.split('~').map((x) => x.trim())) expect(todo.split(w).length - 1, w).toBe(1);
      for (const [, , pr] of t.verdades) for (const n of pr) expect(t.frases[n]).toBeTruthy();
      const pasos = pasosDePau(t);
      for (const p of pasos) if (p.tipo === 'escribir') expect(acierta(p, p.correctas[p.correctas.length - 1])).toBe(true);
      expect(pasos.map((p) => p.tipo)).toEqual(['verdad', 'verdad', 'verdad', 'escribir', 'escribir', 'escribir']);
      expect(pasos.filter((p) => p.tipo === 'verdad' && p.verdadera)).toHaveLength(1);
    }
    const v = pasosDePau(PAU[0]).find((p): p is Extract<Paso, { tipo: 'verdad' }> => p.tipo === 'verdad' && p.verdadera)!;
    expect(acierta(v, 'true:7')).toBe(true);
    expect(acierta(v, 'true:2')).toBe(false);
    expect(acierta(v, 'false:7')).toBe(false);
  });

  it('corrige contracciones y mayúsculas, y rechaza los errores típicos', () => {
    const c = (k: string, e: 'b2' | 'c1' = 'b2') => pasosDeClave(e).find((p) => p.tipo === 'escribir' && p.clave === k)!;
    expect(acierta(c('WISH'), "wish I'd studied")).toBe(true);
    expect(acierta(c('WISH'), 'wish I studied')).toBe(false);
    expect(acierta(c('NECESSARY'), 'is not necessary')).toBe(true);
    expect(acierta(c('SUGGESTED'), 'suggested to go')).toBe(false);
    expect(acierta(c('RATHER', 'c1'), "'d rather you didn't")).toBe(true);
    expect(buena(pasosDeTexto(ABIERTO.b2[0], 'escribir')[1])).toBe('Instead');
  });

  it('cada juego de cada examen se puede montar y el del alumno va primero', () => {
    for (const e of Object.keys(JUEGOS_EXAMEN) as Examen[]) for (const j of JUEGOS_EXAMEN[e]) {
      if (j.id === 'formacion') continue;
      const pasos = montar(e, j.id);
      expect(pasos.length, `${e} ${j.id}`).toBeGreaterThanOrEqual(5);
      for (const p of pasos) expect(fraseSuelta(p).length, fraseSuelta(p)).toBeLessThan(400);
    }
    expect(ordenExamenes({ examen: 'pau' })).toEqual(['pau', 'b1', 'b2', 'c1']);
    expect(ordenExamenes({ examen: 'b2can', examenes: ['b2can', 'b2'] })[0]).toBe('b2');
  });
});
