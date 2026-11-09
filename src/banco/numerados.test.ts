import { describe, expect, it } from 'vitest';
import { ejerciciosDe } from './index';
import { DESTREZAS_DE, EXAMENES } from './tipos';

/**
 * Un examen con código (C1-003) tiene que ser siempre el mismo para todos los alumnos: todas sus partes tienen que estar
 * en el banco con ese número. Si falta una, `montarExamenNumero` la rellenaría al azar y dos alumnos harían exámenes distintos.
 */
describe('exámenes numerados completos', () => {
  for (const examen of EXAMENES) {
    for (const destreza of DESTREZAS_DE[examen]) {
      const todos = ejerciciosDe(examen, destreza);
      const partes = [...new Set(todos.map((e) => e.parte))].sort((a, b) => a - b);
      const numeros = [...new Set(todos.map((e) => e.examenNumero).filter((n): n is number => n !== undefined))].sort((a, b) => a - b);
      for (const n of numeros) {
        it(`${examen} ${destreza} examen ${n}: están todas las partes`, () => {
          const tiene = new Set(todos.filter((e) => e.examenNumero === n).map((e) => e.parte));
          expect(partes.filter((p) => !tiene.has(p)), `faltan partes en ${examen}/${destreza}/${n}`).toEqual([]);
        });
      }
    }
  }
});
