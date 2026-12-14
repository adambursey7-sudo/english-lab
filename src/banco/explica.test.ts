import { describe, expect, it } from 'vitest';
import { BANCO } from './index';
import { TIPOS_EVALUABLES, type Bilingue, type Item } from './tipos';

// Explicación en tres partes y dos lenguas (decisión de Adam, 30/11/2026). Mientras se convierten los ejercicios
// antiguos, solo se comprueba la forma de las que ya existen; los exámenes de EXIGIDOS tienen que tenerlas todas.
// Al cerrar el loop «Banco de 40», EXIGIDOS pasa a ser todo el banco de C1, B2, B1 y PAU.
const EXIGIDOS: [string, number][] = [['b2', 1], ['b2', 2], ['pau', 15], ['c1', 15], ['b1', 3], ['pau', 16], ['b2', 3], ['pau', 17], ['c1', 16], ['b1', 4], ['b2', 4], ['pau', 18], ['c1', 17], ['b1', 5], ['b2', 5], ['pau', 19], ['c1', 18], ['b1', 6], ['b2', 6], ['pau', 20], ['c1', 19], ['b1', 7], ['b2', 7], ['pau', 21], ['c1', 20], ['b1', 8], ['b2', 8], ['pau', 22], ['c1', 21], ['b1', 9], ['b2', 9], ['pau', 23], ['c1', 22], ['b1', 10], ['pau', 24], ['b2', 10], ['c1', 23], ['b1', 11], ['pau', 25], ['b2', 11], ['c1', 24], ['b1', 12], ['pau', 26], ['b2', 12], ['c1', 25], ['b1', 13], ['pau', 27], ['b2', 13], ['c1', 26], ['b1', 14], ['b2', 14], ['pau', 28], ['c1', 27], ['b1', 15], ['b2', 15], ['pau', 29], ['c1', 28], ['b1', 16], ['b2', 16], ['pau', 30], ['c1', 29], ['b1', 17], ['b2', 17], ['pau', 31], ['c1', 30], ['b1', 18], ['b2', 18], ['pau', 32], ['c1', 31], ['b1', 19], ['pau', 33], ['b2', 19], ['c1', 32], ['pau', 34], ['b1', 20], ['b2', 20], ['c1', 33], ['b1', 21], ['pau', 35], ['b2', 21], ['c1', 34], ['pau', 36], ['b1', 22], ['b2', 22], ['c1', 35]];

function esBilingue(b: Bilingue | null | undefined): boolean {
  return !!b && typeof b.en === 'string' && typeof b.es === 'string' && b.en.trim().length >= 12 && b.es.trim().length >= 12 && b.en.trim() !== b.es.trim();
}

function problemas(id: string, i: Item): string[] {
  const x = i.explica;
  if (!x) return [];
  const f: string[] = [];
  if (!esBilingue(x.regla)) f.push(`${id} #${i.n}: regla`);
  if (!esBilingue(x.correcto)) f.push(`${id} #${i.n}: correcto`);
  if (i.tipo === 'opciones') {
    if (!x.porOpcion || x.porOpcion.length !== i.opciones.length) f.push(`${id} #${i.n}: porOpcion necesita una entrada por opción`);
    else x.porOpcion.forEach((b, k) => {
      if (k === i.correcta ? b !== null : !esBilingue(b)) f.push(`${id} #${i.n}: porOpcion[${k}]`);
    });
  } else if (!esBilingue(x.error)) f.push(`${id} #${i.n}: error`);
  return f;
}

describe('explicaciones en tres partes', () => {
  it('las que existen tienen la forma correcta, en inglés y en español', () => {
    expect(BANCO.flatMap((e) => e.items.flatMap((i) => problemas(e.id, i)))).toEqual([]);
  });

  it.each(EXIGIDOS)('el examen %s %i las tiene en todas las preguntas que se corrigen solas', (examen, numero) => {
    const sin = BANCO.filter((e) => e.examen === examen && e.examenNumero === numero)
      .flatMap((e) => e.items.filter((i) => TIPOS_EVALUABLES.has(i.tipo) && !i.explica).map((i) => `${e.id} #${i.n}`));
    expect(sin).toEqual([]);
  });
});
