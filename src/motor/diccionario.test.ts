import { beforeEach, describe, expect, it } from 'vitest';
import { apuntarRepaso, estaGuardada, fraseConSolucion, paraRepasar, fraseDe, guardarPalabra, leerPalabras, borrarPalabra, limpiarPalabra } from './diccionario';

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

describe('diccionario: estudiar Mis palabras', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: almacenFalso(), configurable: true });
  });
  it('guardar otra vez conserva la nota del examen', () => {
    guardarPalabra({ palabra: 'grasped', contexto: 'She grasped it.', nota: 'Grasp = entender.' });
    guardarPalabra({ palabra: 'grasped', contexto: 'She grasped it.', ficha: { palabra: 'grasped', categoria: 'verb', traduccion: 'entendió', enContexto: '', definicion: '', ejemplo: '', ojo: '' } });
    const [p] = leerPalabras();
    expect(p.nota).toBe('Grasp = entender.');
    expect(p.ficha?.traduccion).toBe('entendió');
    expect(estaGuardada('Grasped', 'She grasped it.')).toBe(true);
  });
  it('el repaso deja fuera las sabidas y las que no tienen significado, y pone primero las menos repasadas', () => {
    guardarPalabra({ palabra: 'uno', contexto: 'a', nota: 'x' });
    guardarPalabra({ palabra: 'dos', contexto: 'b', nota: 'x' });
    guardarPalabra({ palabra: 'tres', contexto: 'c' });
    guardarPalabra({ palabra: 'cuatro', contexto: 'd', nota: 'x' });
    apuntarRepaso('uno', 'a', false, new Date('2026-12-01T10:00:00Z'));
    apuntarRepaso('cuatro', 'd', true);
    expect(paraRepasar(leerPalabras()).map((p) => p.palabra)).toEqual(['dos', 'uno']);
  });
  it('rellena el hueco de la respuesta y deja en blanco los demás', () => {
    const texto = 'Nobody had {{1}} the link. It was {{2}} by a doctor. Later {{3}} came.';
    expect(fraseConSolucion(texto, 2, 'noticed')).toBe('It was noticed by a doctor.');
    expect(fraseConSolucion(texto, 1, 'grasped')).toBe('Nobody had grasped the link.');
  });
});
