// Revisión total (22/12): juegos con frases de las listas de cada día.
import { describe, expect, it } from 'vitest';
import { VOCABULARIO } from './datos';
import { aciertaEscrita, aciertaFormas, opcionesPhrasal, opcionesPreposicion, seConfunden } from './motor';

const p = (id: string) => VOCABULARIO.palabras.find((f) => f.id === id)!;
const semillas = Array.from({ length: 30 }, (_, s) => { let x = s + 1; return () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296); });

describe('juegos con frases', () => {
  it('«over» ya no sale como preposición falsa (cabía casi siempre)', () => {
    for (const f of VOCABULARIO.palabras.filter((q) => q.tipo === 'prep')) {
      const { buena, opciones } = opcionesPreposicion(f, semillas[0]);
      expect(opciones.filter((o) => o !== buena), f.id).not.toContain('over');
    }
  });

  it('en Build the phrasal verb no se puede montar el otro que también vale', () => {
    for (const [buena, otro] of [['drive away', 'drive off'], ['give out', 'give away'], ['keep on', 'keep up'], ['walk away', 'walk off']]) {
      for (const azar of semillas) {
        const { verbos, particulas } = opcionesPhrasal(p(buena), azar);
        const combos = verbos.flatMap((v) => particulas.map((x) => `${v} ${x}`));
        expect(combos, `${buena} / ${otro}`).not.toContain(otro);
      }
    }
  });

  it('los sinónimos de listas distintas no salen juntos', () => {
    for (const [a, b] of [['focus on', 'concentrate on'], ['take a risk', 'take a chance'], ['what a pity', 'what a shame']])
      expect(seConfunden(p(a), p(b)), `${a} / ${b}`).toBe(true);
  });
});

describe('lo que se escribe', () => {
  it('vale la ortografía americana, como en los exámenes', () => {
    for (const [id, us] of [['favourite', 'favorite'], ['neighbour', 'neighbor'], ['organise', 'organize'], ['theatre', 'theater'], ['grey', 'gray'], ['catalogue', 'catalog']])
      expect(aciertaEscrita(p(id), us), id).toBe(true);
  });
  it('mayúsculas, espacios, guiones y apóstrofos curvos no cuentan; lo que está mal sigue mal', () => {
    expect(aciertaEscrita(p('favourite'), '  FAVOURITE ')).toBe(true);
    expect(aciertaEscrita(p('favourite'), 'favourit')).toBe(false);
    expect(aciertaEscrita(p('favourite'), 'flavour')).toBe(false);
  });
  it('Three forms: valen las dos formas de los que tienen dos', () => {
    const q = VOCABULARIO.palabras.find((x) => x.formas?.[0].includes('/'))!;
    const [a, b] = q.formas![0].split('/');
    expect(aciertaFormas(q, a, q.formas![1].split('/')[0]).pasado && aciertaFormas(q, b, q.formas![1].split('/')[0]).pasado).toBe(true);
  });
});
