import { describe, expect, it } from 'vitest';
import { ejerciciosDe } from '../banco';
import type { Registro } from './historial';
import type { NotaProfe } from './notas';
import { REGLA, claseDeNota, colorDeNota, corteDe, estadoExamen, indexar, marcaEjercicio, marcaGrupo, numerosDe, partesDeExamen, textoIntentos, type Regla } from './marcas';

const reading1 = ejerciciosDe('c1', 'reading-use').filter((e) => e.examenNumero === 1);
const parte1 = reading1.find((e) => e.parte === 1)!;
const writing1 = ejerciciosDe('c1', 'writing').find((e) => e.examenNumero === 1 && e.parte === 1)!;
const intento = (id: string, aciertos: number, total: number, dia = 20): Registro => ({ id, fecha: `2026-11-${dia}T10:00:00.000Z`, aciertos, total });

describe('el color sale del resultado, no del número de veces', () => {
  it('verde solo si no hay ni un fallo; amarillo desde el corte; rojo por debajo', () => {
    expect(colorDeNota({ aciertos: 8, total: 8 }, 'c1')).toBe('verde');
    expect(colorDeNota({ aciertos: 55, total: 56 }, 'c1')).toBe('amarillo');
    expect(colorDeNota({ aciertos: 5, total: 8 }, 'c1')).toBe('amarillo');
    expect(colorDeNota({ aciertos: 4, total: 8 }, 'c1')).toBe('rojo');
    expect(colorDeNota({ aciertos: 0, total: 8 }, 'c1')).toBe('rojo');
    expect(claseDeNota({ aciertos: 5, total: 8 }, 'c1')).toBe('regular');
  });
  it('el corte es el aprobado de cada examen, o el número que se ponga en la regla', () => {
    expect(corteDe('c1')).toBe(60);
    expect(corteDe('b1')).toBe(60);
    expect(corteDe('pau')).toBe(50);
    expect(colorDeNota({ aciertos: 5, total: 10 }, 'pau')).toBe('amarillo');
    expect(colorDeNota({ aciertos: 5, total: 10 }, 'c1')).toBe('rojo');
    expect(colorDeNota({ aciertos: 5, total: 10 }, 'c1', { ...REGLA, corte: 50 })).toBe('amarillo');
  });
  it('sin hacer es rojo y lo dice con palabras', () => {
    expect(marcaEjercicio([], parte1)).toEqual({ color: 'rojo', texto: 'Sin hacer', hecho: false, intentos: 0 });
  });
  it('tres intentos no lo ponen rojo: manda la nota', () => {
    const tres = [intento(parte1.id, 4, 8, 20), intento(parte1.id, 6, 8, 21), intento(parte1.id, 8, 8, 22)];
    const m = marcaEjercicio(tres, parte1);
    expect(m.color).toBe('verde');
    expect(m.texto).toBe('8 de 8');
    expect(m.intentos).toBe(3);
    expect(textoIntentos(m.intentos)).toBe('3 intentos');
    expect(textoIntentos(1)).toBe('1 intento');
  });
  it('con «mejor» manda el mejor intento y se dice cómo fue el último; con «ultimo», el último', () => {
    const baja = [intento(parte1.id, 8, 8, 20), intento(parte1.id, 3, 8, 21)];
    const mejor = marcaEjercicio(baja, parte1, [], { ...REGLA, cuenta: 'mejor' });
    expect(mejor.color).toBe('verde');
    expect(mejor.ultima).toEqual({ aciertos: 3, total: 8 });
    const ultimo = marcaEjercicio(baja, parte1, [], { ...REGLA, cuenta: 'ultimo' });
    expect(ultimo.color).toBe('rojo');
    expect(ultimo.texto).toBe('3 de 8');
    expect(ultimo.ultima).toBeUndefined();
  });
});

describe('Writing y Speaking (no se corrigen solos)', () => {
  const hecho = [intento(writing1.id, 0, 0)];
  it('hecho y sin nota del profe: el color que diga la regla, con sus palabras', () => {
    expect(marcaEjercicio(hecho, writing1).texto).toMatch(/^Hecho, falta la nota de /);
    for (const libre of ['amarillo', 'verde', 'gris'] as const) expect(marcaEjercicio(hecho, writing1, [], { ...REGLA, libre }).color).toBe(libre);
    expect(marcaEjercicio([], writing1).color).toBe('rojo');
  });
  it('con nota del profe para ese examen y esa parte, el color es el de la nota', () => {
    const nota = (n: number, parte?: number): NotaProfe => ({ fecha: '2026-11-25', examen: 'c1', destreza: 'writing', nota: n, numero: 1, parte });
    expect(marcaEjercicio(hecho, writing1, [nota(9.5, 1)]).color).toBe('verde');
    expect(marcaEjercicio(hecho, writing1, [nota(7)]).color).toBe('amarillo');
    expect(marcaEjercicio(hecho, writing1, [nota(7)]).texto).toMatch(/: 7 de 10$/);
    expect(marcaEjercicio(hecho, writing1, [nota(4, 1)]).color).toBe('rojo');
    // Una nota de otra parte o de otro examen no cuenta.
    expect(marcaEjercicio(hecho, writing1, [nota(9.5, 2)]).texto).toMatch(/^Hecho/);
    expect(marcaEjercicio(hecho, writing1, [{ ...nota(9.5, 1), numero: 2 }]).texto).toMatch(/^Hecho/);
  });
});

describe('el examen entero y cada papel', () => {
  const regla: Regla = REGLA;
  it('nada hecho: rojo «Sin hacer»', () => {
    const e = estadoExamen(indexar([]), 'c1', 1);
    expect(e.marca.color).toBe('rojo');
    expect(e.marca.texto).toBe('Sin hacer');
    expect(e.papeles.map((p) => p.destreza)).toEqual(['reading-use', 'writing', 'listening', 'speaking']);
    expect(e.papeles[0].partes).toHaveLength(8);
    expect(e.papeles.every((p) => p.marca.color === 'rojo')).toBe(true);
  });
  it('una parte suelta no da el examen por hecho: amarillo «1 de 8 partes hechas»', () => {
    const e = estadoExamen(indexar([intento(parte1.id, 8, 8)]), 'c1', 1);
    const papel = e.papeles[0];
    expect(papel.marca.color).toBe('amarillo');
    expect(papel.marca.texto).toBe('1 de 8 partes hechas');
    expect(papel.marca.veces).toBe(0);
    expect(papel.partes[0].marca.color).toBe('verde');
    expect(papel.partes[1].marca.texto).toBe('Sin hacer');
    expect(e.marca.color).toBe('amarillo');
  });
  it('el papel entero: la nota sumada, y verde solo si todas las partes están perfectas', () => {
    const todo = (aciertosDe: (total: number) => number) => reading1.map((ej) => {
      const total = ej.items.length;
      return intento(ej.id, aciertosDe(total), total);
    });
    const perfecto = estadoExamen(indexar(todo((t) => t)), 'c1', 1).papeles[0].marca;
    expect(perfecto.color).toBe('verde');
    expect(perfecto.texto).toBe(`${perfecto.total} de ${perfecto.total}`);
    expect(perfecto.veces).toBe(1);
    const casi = estadoExamen(indexar(todo((t) => t - 1)), 'c1', 1).papeles[0].marca;
    expect(casi.color).toBe('amarillo');
    const mal = estadoExamen(indexar(todo(() => 1)), 'c1', 1).papeles[0].marca;
    expect(mal.color).toBe('rojo');
    const dosVeces = estadoExamen(indexar([...todo((t) => t), ...todo(() => 1)]), 'c1', 1).papeles[0].marca;
    expect(dosVeces.veces).toBe(2);
  });
  it('un grupo sin nada que se corrija solo', () => {
    const libre = { color: 'amarillo' as const, texto: 'Hecho', hecho: true, intentos: 1 };
    expect(marcaGrupo([libre, libre], 'c1', regla)).toMatchObject({ color: 'amarillo', texto: 'Hecho', veces: 1 });
    expect(marcaGrupo([{ ...libre, color: 'verde' }, { ...libre, color: 'verde' }], 'c1', regla).color).toBe('verde');
    expect(marcaGrupo([{ ...libre, color: 'gris' }], 'c1', regla).color).toBe('gris');
  });
  it('todo examen numerado tiene sus partes y la PAU es un solo papel', () => {
    expect(numerosDe('c1')[0]).toBe(1);
    expect(partesDeExamen('c1', 1).length).toBeGreaterThanOrEqual(18);
    expect(estadoExamen(indexar([]), 'pau', 1).papeles).toHaveLength(1);
    expect(partesDeExamen('c1', 9999)).toEqual([]);
  });
});
