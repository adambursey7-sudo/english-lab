// Un alumno que juega meses: con las 7.500 palabras tarda, así que va aparte de `motor.test.ts` y repartido en tres
// archivos (vitest los pasa a la vez).
import { describe, expect, it } from 'vitest';
import { VOCABULARIO as V, type Ficha } from './datos';
import { JUEGOS, palabrasDeRonda, responder, rondaDelDia, sirve, sumarDias, type Tarjetas } from './motor';

const semilla = (n: number) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };

describe('simulación de un alumno', () => {
  const jugar = (juegos: typeof JUEGOS, palabras: Ficha[], n: number) => {
    const azar = semilla(n);
    const t: Tarjetas = {};
    let hoy = '2026-12-07';
    let rondas = 0;
    while (palabras.some((p) => !t[p.id]) && rondas < Math.max(2000, palabras.length * 1.5)) {
      const j = juegos[Math.floor(azar() * juegos.length)];
      // Del contrarreloj solo da tiempo a unas 15; falla una de cada cuatro y juega seis rondas al día.
      for (const p of palabrasDeRonda(j.id, palabras, t, hoy, azar).slice(0, 15)) t[p.id] = responder(t[p.id], azar() > 0.25, hoy);
      if (++rondas % 6 === 0) hoy = sumarDias(hoy, 1);
    }
    return { vistas: palabras.filter((p) => t[p.id]).length, rondas };
  };
  it('en los tres de un solo tipo de palabra salen todas las que pueden', { timeout: 240_000 }, () => {
    for (const j of JUEGOS.slice(8)) {
      const suyas = V.palabras.filter((p) => sirve(j.id, p));
      expect(jugar([j], suyas, 4).vistas, j.id).toBe(suyas.length);
    }
  });
  it('con rondas diarias acaban saliendo todas', { timeout: 240_000 }, () => {
    let t: Tarjetas = {};
    let hoy = '2026-12-14';
    let dias = 0;
    // Al menos cinco nuevas al día: el tope crece con las listas.
    while (Object.keys(t).length < V.palabras.length && dias < V.palabras.length / 5 + 10) {
      for (const { p } of rondaDelDia(V.palabras, t, hoy)) t = { ...t, [p.id]: responder(t[p.id], true, hoy) };
      hoy = sumarDias(hoy, 1);
      dias++;
    }
    expect(Object.keys(t)).toHaveLength(V.palabras.length);
  });
});
