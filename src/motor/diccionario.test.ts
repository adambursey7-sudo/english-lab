import { beforeEach, describe, expect, it } from 'vitest';
import { fraseDe, guardarPalabra, leerPalabras, borrarPalabra, limpiarPalabra } from './diccionario';

function almacenFalso(): Storage {
  const datos = new Map<string, string>();
  return {
    get length() { return datos.size; },
    clear: () => datos.clear(),
    getItem: (k) => datos.get(k) ?? null,
    key: (i) => [...datos.keys()][i] ?? null,
    removeItem: (k) => void datos.delete(k),
    setItem: (k, v) => void datos.set(k, String(v)),
  };
}

describe('diccionario: palabras y frases', () => {
  it('limpia la palabra: letras, apóstrofo y guion; hasta tres palabras', () => {
    expect(limpiarPalabra('  reluctant, ')).toBe('reluctant');
    expect(limpiarPalabra('give up')).toBe('give up');
    expect(limpiarPalabra('well-known')).toBe('well-known');
    expect(limpiarPalabra("don't")).toBe("don't");
    expect(limpiarPalabra('one two three four')).toBe('');
    expect(limpiarPalabra('1234')).toBe('');
    expect(limpiarPalabra('')).toBe('');
  });
  it('saca la frase donde aparece la palabra', () => {
    const p = 'The town was quiet. She was reluctant to leave the party so early. Nobody noticed.';
    expect(fraseDe(p, 'reluctant')).toBe('She was reluctant to leave the party so early.');
    expect(fraseDe(p, 'Nobody')).toBe('Nobody noticed.');
    expect(fraseDe(p, 'zzz')).toBe(p);
    expect(fraseDe('x'.repeat(900), 'x').length).toBeLessThanOrEqual(400);
  });
});

describe('diccionario: Mis palabras', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: almacenFalso(), configurable: true });
  });
  const ficha = { palabra: 'reluctant', categoria: 'adjetivo', traduccion: 'reacio', enContexto: 'x', definicion: 'y', ejemplo: 'z', ojo: '' };
  it('guarda, actualiza sin duplicar y borra', () => {
    guardarPalabra({ palabra: 'Reluctant', contexto: 'a' });
    expect(leerPalabras()).toHaveLength(1);
    guardarPalabra({ palabra: 'reluctant', contexto: 'a', ficha });
    expect(leerPalabras()).toHaveLength(1);
    expect(leerPalabras()[0].ficha?.traduccion).toBe('reacio');
    guardarPalabra({ palabra: 'reluctant', contexto: 'b', ficha });
    expect(leerPalabras()).toHaveLength(2);
    borrarPalabra('RELUCTANT', 'a');
    expect(leerPalabras()).toHaveLength(1);
  });
});
