// Un alumno que juega meses: con las 7.500 palabras tarda, así que va aparte de `motor.test.ts` y repartido en tres
// archivos (vitest los pasa a la vez).
import { describe, expect, it } from 'vitest';
import { VOCABULARIO as V, type Ficha } from './datos';
import { JUEGOS, palabrasDeRonda, responder, sumarDias, type Tarjetas } from './motor';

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
  it('con todo mezclado y todos los juegos salen todas', { timeout: 240_000 }, () => {
    const r = jugar(JUEGOS, V.palabras, 1);
    console.log(`Simulación: ${r.vistas} de ${V.palabras.length} palabras en ${r.rondas} rondas`);
    expect(r.vistas).toBe(V.palabras.length);
    // Con 395 palabras bastaban menos de 300 rondas: el tope crece con las listas.
    expect(r.rondas).toBeLessThan(Math.max(300, V.palabras.length * 0.75));
  });
  it('también con un solo juego de los cuatro primeros', { timeout: 240_000 }, () => {
    for (const j of JUEGOS.slice(0, 4)) expect(jugar([j], V.palabras, 2).vistas, j.id).toBe(V.palabras.length);
  });
});
