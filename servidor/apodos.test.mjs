import { mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { archivoApodos, claveNombre, guardarApodos, idDeApodo, leerApodos, revisarApodo } from './apodos.mjs';

const REALES = new Map([['gabriela', ['Gabi', 'Gabriela', 'gabriela']], ['maria', ['María', 'maria']], ['maria-l', ['María L', 'maria-l']], ['adam', ['Adam', 'adam']]]);

describe('el nombre que elige un alumno', () => {
  it('vale uno normal, con tildes, cifras y espacios, y se guarda limpio', () => {
    expect(revisarApodo('  Zorro   Ártico 7 ', 'maria', REALES, {})).toEqual({ nombre: 'Zorro Ártico 7' });
    expect(revisarApodo('la_ñ.-x', 'maria', REALES, {})).toEqual({ nombre: 'la_ñ.-x' });
  });
  it('ni corto, ni largo, ni con símbolos o letras de otro alfabeto', () => {
    expect(revisarApodo('ab', 'maria', REALES, {})).toEqual({ motivo: 'corto' });
    expect(revisarApodo('. _ -', 'maria', REALES, {})).toEqual({ motivo: 'corto' });
    expect(revisarApodo('a'.repeat(17), 'maria', REALES, {})).toEqual({ motivo: 'largo' });
    expect(revisarApodo('<b>hola</b>', 'maria', REALES, {})).toEqual({ motivo: 'raro' });
    expect(revisarApodo('hola 😀', 'maria', REALES, {})).toEqual({ motivo: 'raro' });
    // «Аdam» con la A cirílica: parece Adam y no lo es.
    expect(revisarApodo('\u0410dam', 'maria', REALES, {})).toEqual({ motivo: 'raro' });
  });
  it('no puede ponerse el nombre de verdad de un compañero ni el del profesor, se escriba como se escriba', () => {
    expect(revisarApodo('gabriela', 'maria', REALES, {})).toEqual({ motivo: 'real' });
    expect(revisarApodo('G-A-B-I', 'maria', REALES, {})).toEqual({ motivo: 'real' });
    expect(revisarApodo('maría l', 'maria', REALES, {})).toEqual({ motivo: 'real' });
    expect(revisarApodo('ADAM', 'maria', REALES, {})).toEqual({ motivo: 'real' });
    expect(revisarApodo('Teacher', 'maria', REALES, {})).toEqual({ motivo: 'real' });
  });
  it('el suyo propio sí (el de ahora o el de antes)', () => {
    expect(revisarApodo('Gabriela', 'gabriela', REALES, {})).toEqual({ nombre: 'Gabriela' });
  });
  it('no puede repetir el que ya eligió otro, pero sí volver a mandar el suyo', () => {
    const apodos = { maria: { nombre: 'Zorro Ártico', fecha: '' }, gabriela: { vetado: true, fecha: '' } };
    expect(revisarApodo('zorro artico', 'gabriela', REALES, apodos)).toEqual({ motivo: 'cogido' });
    expect(revisarApodo('ZorroArtico', 'gabriela', REALES, apodos)).toEqual({ motivo: 'cogido' });
    expect(revisarApodo('Zorro Artico', 'maria', REALES, apodos)).toEqual({ nombre: 'Zorro Artico' });
  });
  it('se le encuentra por el nombre elegido al entrar, sin mirar tildes ni mayúsculas', () => {
    const apodos = { maria: { nombre: 'Zorro Ártico', fecha: '' }, gabriela: { vetado: true, fecha: '' } };
    expect(idDeApodo('zorro artico', apodos)).toBe('maria');
    expect(idDeApodo('zorro', apodos)).toBeUndefined();
    expect(idDeApodo('', apodos)).toBeUndefined();
    expect(claveNombre('Mª-ría_L')).toBe('mrial');
  });
});

describe('el archivo de nombres', () => {
  it('guarda y lee; sin archivo no hay ninguno', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'apodos-'));
    expect(leerApodos(raiz)).toEqual({});
    guardarApodos(raiz, { maria: { nombre: 'Zorro', fecha: '2026-12-22T10:00:00.000Z' }, gabriela: { vetado: true, fecha: '2026-12-22T10:00:00.000Z' } });
    expect(leerApodos(raiz)).toEqual({ maria: { nombre: 'Zorro', fecha: '2026-12-22T10:00:00.000Z' }, gabriela: { vetado: true, fecha: '2026-12-22T10:00:00.000Z' } });
  });
  it('lo que no tiene sentido se ignora, y un archivo roto se aparta sin pisarlo', () => {
    const raiz = mkdtempSync(join(tmpdir(), 'apodos-'));
    writeFileSync(archivoApodos(raiz), JSON.stringify({ maria: { nombre: 'x' }, '../fuera': { nombre: 'Zorro' }, gabriela: { nombre: 'Lince', fecha: 3 }, josito: 'hola' }));
    expect(leerApodos(raiz)).toEqual({ gabriela: { nombre: 'Lince', fecha: '' } });
    writeFileSync(archivoApodos(raiz), '{ roto');
    expect(leerApodos(raiz)).toEqual({});
    expect(readdirSync(raiz).some((f) => f.startsWith('apodos.json.roto-'))).toBe(true);
  });
});
