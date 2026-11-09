import { describe, expect, it } from 'vitest';
import { BANCO } from '../banco';
import { densidadLarga, solapamiento, validarEjercicio } from './validar';

describe('validador', () => {
  it('no hay dos ejercicios con el mismo id en el banco', () => {
    const ids = BANCO.map((e) => e.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it('todo el banco actual pasa (el banco es la vara de medir)', () => {
    for (const e of BANCO) {
      const otros = BANCO.filter((x) => x.id !== e.id).flatMap((x) => [x.texto ?? '', ...(x.secciones?.map((s) => s.texto) ?? [])]);
      const clave = `${e.examen}/${e.destreza}/${e.parte}`;
      if (clave.includes('speaking')) continue;
      if (e.id.startsWith('g-')) continue; // los de examenes-lab traen su propio validador (formato propio, no el de la fábrica antigua)
      expect(validarEjercicio(e, otros), e.id).toEqual([]);
    }
  }, 60000); // el banco ya tiene decenas de examenes: compara cada uno con todos los demas

  it('rechaza un texto demasiado corto, con pocas preguntas y vocabulario simple', () => {
    const base = BANCO.find((e) => e.id === 'c1-rue-2-names')!;
    const malo = { ...base, texto: 'The cat is on the mat. It is a big cat. {{1}} {{2}}', items: base.items.slice(0, 2) };
    const f = validarEjercicio(malo).join(' ');
    expect(f).toContain('Debe tener 8 preguntas');
    expect(f).toContain('palabras');
  });

  it('detecta un texto copiado de otro', () => {
    const base = BANCO.find((e) => e.id === 'c1-rue-5-ferry-home-2')!;
    expect(solapamiento(base, [base.texto!])).toBeGreaterThan(0.9);
    expect(validarEjercicio(base, [base.texto!]).join(' ')).toContain('Repite frases');
  });

  it('mide palabras largas', () => {
    expect(densidadLarga('cat dog sun')).toBe(0);
    expect(densidadLarga('extraordinary circumstances')).toBe(1);
  });
});
