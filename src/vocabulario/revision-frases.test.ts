// Revisión total (22/12): juegos con frases de las listas de cada día.
import { describe, expect, it } from 'vitest';
import { VOCABULARIO } from './datos';
import { opcionesPhrasal, opcionesPreposicion, seConfunden } from './motor';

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
