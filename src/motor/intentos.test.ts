import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ejerciciosDe } from '../banco';

vi.mock('./perfiles', () => ({
  credencialesActivas: () => ({ id: 'ana', pin: '1234' }),
  perfilActivo: () => ({ id: 'ana' }),
}));

import { encolarIntento, leerCola, montarIntento, nuevoId, subirPendientes, trasSubir, vaciasDe } from './intentos';
import { apuntarResultado, fichasDeEjercicios, leerHistorial } from './historial';
import { enviarAviso, enviarAvisoJuego, idAvisoJuego, estadoAviso, reintentarAvisos } from './avisos';

const memoria = new Map<string, string>();
let lleno = 0;
beforeEach(() => {
  memoria.clear();
  lleno = 0;
  (globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (k: string) => memoria.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (lleno > 0) { lleno--; throw new Error('QuotaExceededError'); }
      memoria.set(k, v);
    },
    removeItem: (k: string) => void memoria.delete(k),
  } as Storage;
});

const parte1 = ejerciciosDe('c1', 'reading-use').find((e) => e.parte === 1 && e.examenNumero === 1)!;
const writing = ejerciciosDe('c1', 'writing').find((e) => e.examenNumero === 1 && e.parte === 2)!;
const respuesta = (estado: number) => ({ status: estado }) as Response;

describe('el intento entero', () => {
  it('lleva la nota, el tiempo, lo que dejó sin contestar y todo lo que contestó', () => {
    const n = parte1.items.map((i) => i.n);
    const suyas = { [parte1.id]: { [n[0]]: '1', [n[1]]: '2', [n[2]]: '   ' } };
    const i = montarIntento([{ ejercicio: parte1, aciertos: 1, total: 8 }], suyas, { [parte1.id]: 312.4 }, new Date('2026-12-01T18:00:00Z'), 'abc12345');
    expect(i).toMatchObject({ id: 'abc12345', fecha: '2026-12-01T18:00:00.000Z', segundos: 312 });
    expect(i.partes[0]).toMatchObject({ ejercicio: parte1.id, examen: 'c1', destreza: 'reading-use', numero: 1, parte: 1, aciertos: 1, total: 8, vacias: 6, segundos: 312 });
    expect(i.partes[0].respuestas).toEqual({ [n[0]]: '1', [n[1]]: '2' });
  });
  it('en «elige una de tres» solo falta lo que había que hacer, y el texto del Writing va recortado', () => {
    expect(writing.elegir).toBe(1);
    expect(vaciasDe(writing, {})).toBe(1);
    const n = writing.items[0].n;
    expect(vaciasDe(writing, { [n]: 'My report' })).toBe(0);
    const i = montarIntento([{ ejercicio: writing, aciertos: 0, total: 0 }], { [writing.id]: { [n]: 'x'.repeat(9000) } });
    expect(i.partes[0].respuestas[n]).toHaveLength(6000);
    expect(i.partes[0].vacias).toBe(0);
  });
  it('cada intento tiene un identificador distinto, de letras y cifras', () => {
    expect(nuevoId()).toMatch(/^[a-f0-9]{24}$/);
    expect(nuevoId()).not.toBe(nuevoId());
  });
});

describe('la cola para subir al PC del profesor', () => {
  const uno = () => montarIntento([{ ejercicio: parte1, aciertos: 5, total: 8 }], {}, {}, new Date(), nuevoId());
  it('qué se hace según lo que conteste el servidor', () => {
    expect([201, 200].map(trasSubir)).toEqual(['hecho', 'hecho']);
    expect([400, 413].map(trasSubir)).toEqual(['descartar', 'descartar']);
    // Lo que les pasa a todos (sin conexión, PC apagado, PIN rechazado, demasiados envíos): parar y probar más tarde.
    expect([0, 401, 403, 429, 502, 503, 504].map(trasSubir)).toEqual(Array(7).fill('parar'));
    // El servidor falla con este intento en concreto: se deja para luego y se sigue con los demás.
    expect([500, 507, 404].map(trasSubir)).toEqual(Array(3).fill('saltar'));
  });
  it('sube del más viejo al más nuevo y vacía la cola', async () => {
    const [a, b] = [uno(), uno()];
    encolarIntento(a);
    encolarIntento(b);
    encolarIntento(a); // dos veces el mismo no lo duplica
    expect(leerCola().map((i) => i.id)).toEqual([b.id, a.id]);
    const enviados: string[] = [];
    const quedan = await subirPendientes((async (_url: unknown, init?: RequestInit) => {
      enviados.push((JSON.parse(String(init?.body)) as { id: string }).id);
      expect((init?.headers as Record<string, string>)['X-Alumno']).toBe('ana');
      return respuesta(201);
    }) as typeof fetch);
    expect(quedan).toBe(0);
    expect(enviados).toEqual([b.id, a.id]);
    expect(leerCola()).toEqual([]);
  });
  it('sin conexión o con el PC apagado no se pierde nada: se queda esperando', async () => {
    const [a, b] = [uno(), uno()];
    encolarIntento(a);
    encolarIntento(b);
    expect(await subirPendientes((async () => { throw new Error('sin red'); }) as unknown as typeof fetch)).toBe(2);
    expect(await subirPendientes((async () => respuesta(502)) as unknown as typeof fetch)).toBe(2);
    expect(await subirPendientes((async () => respuesta(429)) as unknown as typeof fetch)).toBe(2);
    // Vuelve la conexión: el primero ya estaba allí (200) y el segundo entra (201).
    let k = 0;
    expect(await subirPendientes((async () => respuesta(k++ === 0 ? 200 : 201)) as unknown as typeof fetch)).toBe(0);
  });
  it('si el servidor falla con un intento, ese espera y los demás suben', async () => {
    const [a, b, c] = [uno(), uno(), uno()];
    encolarIntento(a);
    encolarIntento(b);
    encolarIntento(c);
    const estados: Record<string, number> = { [a.id]: 500, [b.id]: 201, [c.id]: 201 };
    const quedan = await subirPendientes((async (_u: unknown, init?: RequestInit) => respuesta(estados[(JSON.parse(String(init?.body)) as { id: string }).id])) as typeof fetch);
    expect(quedan).toBe(1);
    expect(leerCola().map((i) => i.id)).toEqual([a.id]);
  });
  it('un intento que termina mientras otra subida está en marcha sube en la misma tanda', async () => {
    const [a, b] = [uno(), uno()];
    encolarIntento(a);
    const enviados: string[] = [];
    const lento = (async (_u: unknown, init?: RequestInit) => {
      const id = (JSON.parse(String(init?.body)) as { id: string }).id;
      // Mientras sube el primero, la alumna termina otro ejercicio.
      if (id === a.id) { encolarIntento(b); void subirPendientes(lento); }
      await Promise.resolve();
      enviados.push(id);
      return respuesta(201);
    }) as typeof fetch;
    expect(await subirPendientes(lento)).toBe(0);
    expect(enviados).toEqual([a.id, b.id]);
  });
  it('lo que el servidor no va a aceptar nunca se quita, para no atascar a los demás', async () => {
    const [a, b] = [uno(), uno()];
    encolarIntento(a);
    encolarIntento(b);
    let k = 0;
    expect(await subirPendientes((async () => respuesta(k++ === 0 ? 400 : 201)) as unknown as typeof fetch)).toBe(0);
  });
});

describe('el historial del móvil guarda lo contestado en todos los intentos', () => {
  it('cada intento conserva sus respuestas y se puede volver a ver', () => {
    apuntarResultado([{ id: parte1.id, aciertos: 3, total: 8, respuestas: { 1: '0' }, intento: 'a1', segundos: 100, vacias: 2 }], new Date('2026-12-01T10:00:00Z'), 'ana');
    apuntarResultado([{ id: parte1.id, aciertos: 6, total: 8, respuestas: { 1: '2' }, intento: 'a2', segundos: 90, vacias: 0 }], new Date('2026-12-02T10:00:00Z'), 'ana');
    const h = leerHistorial('ana');
    expect(h.map((r) => r.respuestas)).toEqual([{ 1: '0' }, { 1: '2' }]);
    expect(h[0]).toMatchObject({ intento: 'a1', segundos: 100, vacias: 2 });
    const [ficha] = fichasDeEjercicios(h, () => parte1);
    expect(ficha.revisables.map((x) => [x.vez, x.registro.aciertos])).toEqual([[1, 3], [2, 6]]);
  });
  it('con el móvil lleno se quita el detalle de lo más antiguo, pero no se pierde ningún intento', () => {
    for (let d = 1; d <= 4; d++) apuntarResultado([{ id: parte1.id, aciertos: d, total: 8, respuestas: { 1: String(d) } }], new Date(`2026-12-0${d}T10:00:00Z`), 'ana');
    lleno = 1;
    apuntarResultado([{ id: parte1.id, aciertos: 8, total: 8, respuestas: { 1: '9' } }], new Date('2026-12-05T10:00:00Z'), 'ana');
    const h = leerHistorial('ana');
    expect(h.map((r) => r.aciertos)).toEqual([1, 2, 3, 4, 8]);
    expect(h.map((r) => r.respuestas !== undefined)).toEqual([false, false, true, true, true]);
  });
});

describe('avisos de error que no llegaron', () => {
  it('un aviso de juego lleva la pregunta con su hueco, las opciones y lo contestado, y un id que admite el servidor', async () => {
    const real = globalThis.fetch;
    let cuerpo = { ejercicio: '', comentario: '', respuesta: '' };
    try {
      globalThis.fetch = (async (_: string, o: { body: string }) => { cuerpo = JSON.parse(o.body); return { ok: true }; }) as unknown as typeof fetch;
      const id = idAvisoJuego('completar', 'get / have got (someone’s) café');
      expect(id).toMatch(/^[a-z0-9-]{1,80}$/);
      const largo = 'Most of the visitors who came to the town last summer said that the food ';
      const a = idAvisoJuego('examen-cloze', `${largo} ___ was good (5)`), b = idAvisoJuego('examen-cloze', `${largo} (4) was ___`);
      expect(a).not.toBe(b);
      expect(a).toMatch(/^[a-z0-9-]{1,80}$/);
      expect(await enviarAvisoJuego(id, { pregunta: 'A dog [approached] us', opciones: ['approached', 'ate'], buena: 'approached', respuesta: 'ate' }, 'otro', 'raro')).toBe(true);
      expect(cuerpo).toMatchObject({ ejercicio: id, respuesta: 'ate', comentario: 'raro · Pregunta: A dog (hueco) us · Opciones: approached, ate · Da por buena: approached' });
      expect(estadoAviso(id, 1)).toBe('llegado');
    } finally {
      globalThis.fetch = real;
    }
  });
  it('un aviso sin enviar no se da por enviado y se reintenta', async () => {
    const real = globalThis.fetch;
    try {
      globalThis.fetch = (async () => { throw new Error('PC apagado'); }) as unknown as typeof fetch;
      expect(estadoAviso(parte1.id, 3)).toBe('nuevo');
      expect(await enviarAviso(parte1, 3, 'respuesta-mal', 'La B vale', 'B')).toBe(false);
      expect(estadoAviso(parte1.id, 3)).toBe('pendiente');
      expect(await reintentarAvisos()).toBe(1);
      globalThis.fetch = (async () => ({ ok: true })) as unknown as typeof fetch;
      expect(await reintentarAvisos()).toBe(0);
      expect(estadoAviso(parte1.id, 3)).toBe('llegado');
      // En un móvil compartido, el aviso pendiente de otra alumna no sale con la cuenta de quien entra después.
      const deOtra = { ejercicio: parte1.id, n: 5, numero: 1, parte: 1, motivo: 'otro', comentario: '', respuesta: '', fecha: '2026-12-01T10:00:00.000Z', enviado: false, alumno: 'maria' };
      localStorage.setItem('english-lab:avisos:v1', JSON.stringify([...JSON.parse(localStorage.getItem('english-lab:avisos:v1') ?? '[]'), deOtra]));
      let llamadas = 0;
      globalThis.fetch = (async () => { llamadas++; return { ok: true }; }) as unknown as typeof fetch;
      expect(await reintentarAvisos()).toBe(0);
      expect(llamadas).toBe(0);
      expect(estadoAviso(parte1.id, 5)).toBe('nuevo');
      expect((JSON.parse(localStorage.getItem('english-lab:avisos:v1') ?? '[]') as { alumno: string; enviado: boolean }[]).find((x) => x.alumno === 'maria')?.enviado).toBe(false);
    } finally {
      globalThis.fetch = real;
    }
  });
});
