// Revisión total (22/12): en «Complete the sentence» se daban por malas respuestas buenas de conectores.
import { describe, expect, it } from 'vitest';
import { conector } from './conectores';
import { VOCABULARIO } from './datos';
import { opcionesFrase } from './formas';
import { normaliza, seConfunden } from './motor';

const fichas = VOCABULARIO.palabras.filter((p) => p.listas.includes('conectores'));
const porTexto = new Map(fichas.map((p) => [normaliza(p.dice), p]));
const suelto = (id: string) => ['coma', 'dentro'].includes(conector(id)?.detras ?? '');

describe('conectores en las frases', () => {
  it('uno que va con coma o dentro de la frase nunca tiene de falso otro que podría ir ahí', () => {
    for (const p of fichas.filter((q) => suelto(q.id))) {
      for (let s = 0; s < 15; s++) {
        let x = s + 1;
        const azar = () => ((x = (x * 1664525 + 1013904223) % 4294967296) / 4294967296);
        for (const o of opcionesFrase(p, azar)) {
          const q = porTexto.get(normaliza(o));
          if (q && q !== p) expect(['nombre', 'verbo'], `${p.id} → ${q.id}`).toContain(conector(q.id)?.detras);
          expect(['hence', 'namely']).not.toContain(q?.id);
        }
      }
    }
  });

  it('las parejas que valían las dos no salen juntas', () => {
    const p = (id: string) => fichas.find((f) => f.id === id)!;
    for (const [a, b] of [['so that', 'so'], ['provided that', 'when'], ['regarding', 'because of'], ['nevertheless', 'in the end'], ['after', 'instead of']])
      expect(seConfunden(p(a), p(b)), `${a} / ${b}`).toBe(true);
  });
});
