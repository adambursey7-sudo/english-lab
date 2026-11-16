import { describe, expect, it } from 'vitest';
import { resultadoDe, textoFalloEnvio } from './servidor';

describe('envíos al servidor', () => {
  it('distingue qué ha pasado según la respuesta', () => {
    expect(resultadoDe(200)).toBe('enviado');
    expect(resultadoDe(401)).toBe('sin-acceso');
    expect(resultadoDe(429)).toBe('saturado');
    expect(resultadoDe(413)).toBe('demasiado-grande');
    expect(resultadoDe(500)).toBe('sin-servidor');
  });
  it('los textos dicen qué hacer y no llevan jerga', () => {
    for (const r of ['sin-servidor', 'sin-acceso', 'saturado', 'demasiado-grande'] as const) {
      for (const que of ['texto', 'grabacion'] as const) {
        const t = textoFalloEnvio(r, 'Adam', que);
        expect(t.length).toBeGreaterThan(20);
        expect(t).not.toMatch(/servidor|error|\b[45]\d\d\b|fetch|red\b/i);
      }
    }
  });
});
