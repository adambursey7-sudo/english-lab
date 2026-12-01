import { beforeEach, describe, expect, it } from 'vitest';
import { NOTAS, activarSonidos, empiezaGrabacion, hayQueCallar, sonidosActivos } from './sonidos';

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
const docCon = (medios: { paused: boolean }[]) => ({ querySelectorAll: () => medios }) as unknown as Document;

describe('sonidos', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', { value: almacenFalso(), configurable: true });
  });

  it('vienen encendidos y el interruptor se recuerda', () => {
    expect(sonidosActivos()).toBe(true);
    activarSonidos(false);
    expect(sonidosActivos()).toBe(false);
    activarSonidos(true);
    expect(sonidosActivos()).toBe(true);
  });

  it('se callan con un audio sonando o mientras se graba', () => {
    expect(hayQueCallar(docCon([{ paused: true }]))).toBe(false);
    expect(hayQueCallar(docCon([{ paused: false }]))).toBe(true);
    const fin1 = empiezaGrabacion();
    const fin2 = empiezaGrabacion();
    expect(hayQueCallar(docCon([]))).toBe(true);
    fin1();
    fin1();
    expect(hayQueCallar(docCon([]))).toBe(true);
    fin2();
    expect(hayQueCallar(docCon([]))).toBe(false);
  });

  it('ningún sonido baja de tono (no suenan a fallo) y todos duran menos de un segundo', () => {
    for (const notas of Object.values(NOTAS)) {
      const tonos = notas.map(([f]) => f);
      expect(tonos).toEqual([...tonos].sort((a, b) => a - b));
      expect(Math.max(...notas.map(([, inicio, dura]) => inicio + dura))).toBeLessThan(1);
    }
  });
});
