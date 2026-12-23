import { describe, expect, it } from 'vitest';
import { formasEquivalentes, mismaRespuesta, mismaOrtografia } from './equivalentes';

describe('mismaRespuesta', () => {
  it('acepta contracciones y formas largas en los dos sentidos', () => {
    expect(mismaRespuesta("don't", 'do not')).toBe(true);
    expect(mismaRespuesta('wish i had not ordered', "wish i hadn't ordered")).toBe(true);
    expect(mismaRespuesta("wish i'd not ordered", 'wish i had not ordered')).toBe(true);
    expect(mismaRespuesta("i'd rather", 'i would rather')).toBe(true);
    expect(mismaRespuesta("won't", 'will not')).toBe(true);
    expect(mismaRespuesta("can't", 'cannot')).toBe(true);
    expect(mismaRespuesta('can not', 'cannot')).toBe(true);
    expect(mismaRespuesta("it's been", 'it has been')).toBe(true);
    expect(mismaRespuesta("they're", 'they are')).toBe(true);
  });

  it('acepta números en cifra o en letra', () => {
    expect(mismaRespuesta('7', 'seven')).toBe(true);
    expect(mismaRespuesta('12 degrees', 'twelve degrees')).toBe(true);
    expect(mismaRespuesta('45', 'forty-five')).toBe(true);
    expect(mismaRespuesta('250', 'two hundred and fifty')).toBe(true);
    expect(mismaRespuesta('500 euros', 'five hundred euros')).toBe(true);
    expect(mismaRespuesta('1,000', 'one thousand')).toBe(true);
    expect(mismaRespuesta('1000', 'a thousand')).toBe(false);
  });

  it('acepta la ortografía americana y la británica', () => {
    expect(mismaRespuesta('color', 'colour')).toBe(true);
    expect(mismaRespuesta('favorite', 'favourite')).toBe(true);
    expect(mismaRespuesta('organized', 'organised')).toBe(true);
    expect(mismaRespuesta('visitor center', 'visitor centre')).toBe(true);
    expect(mismaRespuesta('traveled', 'travelled')).toBe(true);
    expect(mismaRespuesta('dialog', 'dialogue')).toBe(true);
    expect(mismaRespuesta('analyze', 'analyse')).toBe(true);
    expect(mismaRespuesta('judgment', 'judgement')).toBe(true);
    expect(mismaRespuesta('toward', 'towards')).toBe(true);
    expect(mismaRespuesta('cozy', 'cosy')).toBe(true);
    expect(mismaRespuesta('inquiry', 'enquiry')).toBe(true);
    expect(mismaRespuesta('marvelous', 'marvellous')).toBe(true);
    expect(mismaRespuesta('counselor', 'counsellor')).toBe(true);
    expect(mismaRespuesta('learned', 'learnt')).toBe(true);
    expect(mismaRespuesta('spelled', 'spelt')).toBe(true);
    // Palabras distintas, no ortografías: no se dan por iguales.
    expect(mismaRespuesta('story', 'storey')).toBe(false);
    expect(mismaRespuesta('draft', 'draught')).toBe(false);
    expect(mismaRespuesta('curb', 'kerb')).toBe(false);
  });

  it('no confunde palabras distintas', () => {
    expect(mismaRespuesta('promised', 'promized')).toBe(false);
    expect(mismaRespuesta('its', "it's")).toBe(false);
    expect(mismaRespuesta('surprise', 'surprize')).toBe(false);
    expect(mismaRespuesta('one', 'won')).toBe(false);
    expect(mismaRespuesta('do', 'do not')).toBe(false);
    expect(mismaRespuesta('hour', 'hor')).toBe(false);
    expect(mismaRespuesta("john's", 'john is')).toBe(false);
    expect(mismaRespuesta('someone', 'some 1')).toBe(false);
  });

  it('deja igual lo que no tiene nada que cambiar', () => {
    expect([...formasEquivalentes('patience')]).toEqual(['patience']);
  });
});

describe('mismaOrtografia (juegos de escribir la palabra)', () => {
  it('vale la ortografía británica o americana, pero no cifras ni contracciones', () => {
    expect(mismaOrtografia('favorite', 'favourite')).toBe(true);
    expect(mismaOrtografia('80', 'eighty')).toBe(false);
    expect(mismaOrtografia('cannot', "can't")).toBe(false);
  });
});
