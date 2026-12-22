import { describe, expect, it } from 'vitest';
import { JUEGOS } from './motor';
import { FORMA, SECCIONES } from './secciones';

describe('Secciones de juegos', () => {
  it('cada juego está en una sola sección y tiene forma', () => {
    const todos = SECCIONES.flatMap((s) => s.juegos);
    expect(new Set(todos).size).toBe(todos.length);
    expect([...todos].sort()).toEqual(JUEGOS.map((j) => j.id).sort());
    for (const j of JUEGOS) expect(FORMA[j.id], j.id).toBeDefined();
  });
  it('los colores de las secciones son oscuros para la letra blanca', () => {
    for (const s of SECCIONES) {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(s.color.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      const luz = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      expect(1.05 / (luz + 0.05), s.id).toBeGreaterThanOrEqual(4.5);
    }
  });
});
