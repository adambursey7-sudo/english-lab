import { describe, expect, it } from 'vitest';
import { actividadSemana } from './actividad';

describe('actividadSemana', () => {
  it('da siete días acabando hoy y cuenta cada cosa en su día', () => {
    const ahora = new Date(2026, 11, 19, 12);
    const a = actividadSemana([{ fecha: new Date(2026, 11, 19, 9).toISOString() }, { fecha: new Date(2026, 11, 19, 10).toISOString() }, { fecha: new Date(2026, 11, 17, 9).toISOString() }, { fecha: new Date(2026, 11, 1).toISOString() }], { '2026-12-18': { bien: 3, total: 4 } }, ahora);
    expect(a).toHaveLength(7);
    expect(a[6]).toMatchObject({ dia: '2026-12-19', ejercicios: 2, hoy: true, letra: 'S' });
    expect(a[4]).toMatchObject({ dia: '2026-12-17', ejercicios: 1 });
    expect(a[5].palabras).toBe(4);
    expect(a.reduce((n, d) => n + d.ejercicios, 0)).toBe(3);
  });
});
