import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../motor/perfiles', () => ({ credencialesActivas: () => ({ id: 'ana', pin: '1234' }), perfilActivo: () => undefined }));
vi.mock('../config', () => ({ URL_SERVIDOR: 'http://prueba' }));

import { cerrarAbierta, clasificacionGuardada, conPuesto, guardarAbierta, leerColaRondas, lunesDe, pedirClasificacion, subirRondas, validarClasificacion } from './envio';

const guardado = new Map<string, string>();
beforeEach(() => {
  guardado.clear();
  vi.stubGlobal('localStorage', { getItem: (k: string) => guardado.get(k) ?? null, setItem: (k: string, v: string) => void guardado.set(k, v), removeItem: (k: string) => void guardado.delete(k) });
  vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('sin red'); }));
});
const contesta = (estado: number, datos: unknown = {}) => vi.fn(async () => new Response(JSON.stringify(datos), { status: estado })) as unknown as typeof fetch;

const apuntarRonda = (id: string, juego: string, aciertos: number, total: number) => {
  guardarAbierta(id, { id: `r${aciertos}${total}`, fecha: new Date().toISOString(), juego, aciertos, total });
  cerrarAbierta(id);
};

describe('rondas que esperan para subir', () => {
  it('sin red se quedan, y con red suben y salen de la cola', async () => {
    apuntarRonda('ana', 'ronda', 8, 10);
    await subirRondas();
    expect(leerColaRondas('ana')).toHaveLength(1);
    await subirRondas(contesta(201));
    expect(leerColaRondas('ana')).toHaveLength(0);
  });
  it('si el servidor aún no conoce la ruta (404), no se pierden', async () => {
    apuntarRonda('ana', 'ronda', 8, 10);
    await subirRondas();
    await subirRondas(contesta(404));
    expect(leerColaRondas('ana')).toHaveLength(1);
  });
});

/** Una tabla con la forma que manda el servidor (versión 2). */
const tablaV2 = (desde = lunesDe()) => {
  const fila = { nombre: 'Ana', puntos: 22, yo: true, dias: 1, acierto: 80, cambio: null, medallas: { oro: 0, plata: 0, bronce: 0 } };
  const t = { semana: [fila], porDestreza: { reading: [], listening: [], vocab: [{ nombre: 'Ana', puntos: 12, yo: true }], grammar: [] }, mejora: [], trimestre: [{ nombre: 'Ana', puntos: 22, yo: true, podios: 0 }], pasada: [] };
  return { version: 2, desde, hasta: desde, hoy: desde, trimestre: { nombre: 'Term 1', desde }, tablas: { todo: t, pau: t }, grupos: { pau: [{ nombre: 'Ana', puntos: 22, yo: true }] }, yo: { semanas: [{ desde, puntos: 22 }], racha: 1, mejorRacha: 1, insignias: [{ id: 'racha5', nombre: '5 days in a row', hecha: false, llevo: 1, meta: 5 }] } };
};

describe('clasificación', () => {
  it('la ronda que se quedó abierta al cerrar la app sube antes de pedir la tabla, una sola vez', async () => {
    guardarAbierta('ana', { id: 'abierta1', fecha: new Date().toISOString(), juego: 'ronda', aciertos: 3, total: 4 });
    guardarAbierta('ana', { id: 'abierta1', fecha: new Date().toISOString(), juego: 'ronda', aciertos: 4, total: 5 });
    const enviar = contesta(200, tablaV2());
    await pedirClasificacion(enviar);
    await pedirClasificacion(enviar);
    const subidas = vi.mocked(enviar).mock.calls.filter(([u]) => String(u).endsWith('/api/vocabulario'));
    expect(subidas).toHaveLength(1);
    expect(JSON.parse(String(subidas[0][1]?.body))).toMatchObject({ id: 'abierta1', aciertos: 4, total: 5 });
  });
  it('guarda la de esta semana y olvida la de la anterior', async () => {
    const tabla = tablaV2();
    expect(await pedirClasificacion(contesta(200, tabla))).toEqual(tabla);
    expect(clasificacionGuardada('ana')).toEqual(tabla);
    expect(clasificacionGuardada('ana', new Date(Date.now() + 7 * 86_400_000))).toBeNull();
  });
  it('rechaza lo que no tiene la forma esperada, también la tabla antigua', () => {
    const rota = tablaV2();
    rota.tablas.pau = { ...rota.tablas.pau, semana: [{ ...rota.tablas.pau.semana[0], cambio: 'x' as never }] };
    const sinInsignias = { ...tablaV2(), yo: { ...tablaV2().yo, insignias: [null] } };
    for (const x of [null, {}, { desde: 'x' }, { desde: 'x', grupos: { pau: [] } }, rota, sinInsignias]) expect(validarClasificacion(x)).toBeNull();
    expect(validarClasificacion(tablaV2())).not.toBeNull();
  });
  it('los empates comparten puesto', () => {
    const p = (puntos: number) => ({ nombre: 'x', puntos, yo: false });
    expect(conPuesto([p(9), p(5), p(5), p(1)]).map((x) => x.puesto)).toEqual([1, 2, 2, 4]);
  });
  it('la semana empieza el lunes, también mirada en domingo', () => {
    expect(lunesDe(new Date(2026, 11, 14))).toBe('2026-12-14');
    expect(lunesDe(new Date(2026, 11, 20, 23))).toBe('2026-12-14');
    expect(lunesDe(new Date(2027, 0, 1))).toBe('2026-12-28');
  });
});
