import { describe, expect, it } from 'vitest';
import { codigoEjercicio, codigoExamen, leerCodigo } from './codigos';
import { ejerciciosDe } from '../banco';

describe('códigos de examen', () => {
  it('el código lleva el prefijo del examen y tres cifras', () => {
    expect(codigoExamen('c1', 3)).toBe('C1-003');
    expect(codigoExamen('pau', 12)).toBe('PAU-012');
    expect(codigoExamen('b2can', 1)).toBe('B2C-001');
  });
  it('se lee de varias maneras', () => {
    expect(leerCodigo('C1-003')).toEqual({ examen: 'c1', numero: 3 });
    expect(leerCodigo(' c1 3 ')).toEqual({ examen: 'c1', numero: 3 });
    expect(leerCodigo('pau7')).toEqual({ examen: 'pau', numero: 7 });
    expect(leerCodigo('b1c-2')).toEqual({ examen: 'b1can', numero: 2 });
    expect(leerCodigo('b1 2')).toEqual({ examen: 'b1', numero: 2 });
    expect(leerCodigo('4', 'c1')).toEqual({ examen: 'c1', numero: 4 });
  });
  it('lo que no se entiende da undefined', () => {
    expect(leerCodigo('')).toBeUndefined();
    expect(leerCodigo('hola')).toBeUndefined();
    expect(leerCodigo('4')).toBeUndefined();
    expect(leerCodigo('c1-0')).toBeUndefined();
    expect(leerCodigo('c1-abc')).toBeUndefined();
  });
  it('ida y vuelta', () => {
    expect(leerCodigo(codigoExamen('b2can', 5))).toEqual({ examen: 'b2can', numero: 5 });
  });
  it('un ejercicio de examen numerado enseña el código', () => {
    const e = ejerciciosDe('c1', 'reading-use').find((x) => x.examenNumero === 1 && x.parte === 1)!;
    expect(codigoEjercicio(e)).toMatch(/^C1-001 · /);
  });
});
