import { beforeEach, describe, expect, it, vi } from 'vitest';
import { VOCABULARIO as V, type Ficha } from './datos';
import { alternar, apuntar, APRENDIDA, DIAS_GUARDADOS, leerDias, leerTarjetas, podarDias, responder, rondaDelDia, sumarDias, type Dias, type Tarjetas } from './motor';
import { CIMA_TEIDE, deHoy, lunes, METROS_ACIERTO, NIVELES_EXAMEN, PARADAS, preferencia, registro, teide } from './registro';

const f = (id: string): Ficha => {
  const p = V.palabras.find((x) => x.id === id);
  if (!p) throw new Error(`no está «${id}»`);
  return p;
};
const semilla = (n: number) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const tarjeta = (caja: number, aciertos: number, fallos: number, extra: Partial<Tarjetas[string]> = {}) => ({ caja, proxima: '2026-12-16', ultima: '2026-12-15', aciertos, fallos, ...extra });

beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
});

describe('lo que se apunta de más (sin tocar lo de antes)', () => {
  it('la tarjeta guarda el día en que se vio y el día en que se aprendió', () => {
    let t = responder(undefined, true, '2026-12-01');
    expect(t.desde).toBe('2026-12-01');
    let n = 0;
    while (t.caja < APRENDIDA && n++ < 10) t = responder(t, true, t.proxima);
    expect(t.desde).toBe('2026-12-01');
    expect(t.aprendida).toBe(t.ultima);
    // Fallarla después no borra ni el día en que la vio ni el día en que la aprendió.
    const fallada = responder(t, false, '2027-03-01');
    expect(fallada).toMatchObject({ caja: 0, desde: '2026-12-01', aprendida: t.aprendida });
  });
  it('si la falla y la vuelve a aprender, cuenta en la semana nueva', () => {
    let t = responder(undefined, true, '2026-12-01');
    while (t.caja < APRENDIDA) t = responder(t, true, t.proxima);
    const primeraVez = t.aprendida!;
    t = responder(t, false, '2027-02-01');
    while (t.caja < APRENDIDA) t = responder(t, true, t.proxima);
    expect(t.aprendida).not.toBe(primeraVez);
    expect(t.aprendida).toBe(t.ultima);
  });
  it('una tarjeta de antes del cambio sigue igual y no se inventa el día en que se vio', () => {
    const vieja = { caja: 2, proxima: '2026-12-10', ultima: '2026-12-03', fallos: 1, aciertos: 2 };
    const r = responder(vieja, true, '2026-12-10');
    expect(r).toMatchObject({ caja: 3, fallos: 1, aciertos: 3 });
    expect(r.desde).toBeUndefined();
  });
  it('se conservan los campos que no conoce esta versión', () => {
    const otra = { ...tarjeta(1, 1, 0), nota: 'x' } as Tarjetas[string];
    expect(responder(otra, false, '2026-12-16')).toMatchObject({ nota: 'x' });
  });
  it('apuntar cuenta el día sin cambiar la clave de las tarjetas', () => {
    apuntar('a', 'aim for', true, '2026-12-16');
    apuntar('a', 'aim for', false, '2026-12-16');
    expect(leerDias('a')).toEqual({ '2026-12-16': { bien: 1, total: 2 } });
    expect(Object.keys(leerTarjetas('a'))).toEqual(['aim for']);
    expect(localStorage.getItem('english-lab.vocabulario:a')).toContain('aim for');
    expect(leerDias('b')).toEqual({});
  });
  it('lo guardado roto no rompe nada y los días viejos se olvidan', () => {
    localStorage.setItem('english-lab.vocabulario-dias:a', '{"2026-12-16":{"bien":"x"},"mal":{"bien":1,"total":1},"2026-12-15":{"bien":2,"total":3}}');
    expect(leerDias('a')).toEqual({ '2026-12-15': { bien: 2, total: 3 } });
    localStorage.setItem('english-lab.vocabulario-dias:a', '[1]');
    expect(leerDias('a')).toEqual({});
    const viejo = sumarDias('2026-12-16', -DIAS_GUARDADOS - 1);
    expect(Object.keys(podarDias({ [viejo]: { bien: 1, total: 1 }, '2026-12-16': { bien: 1, total: 1 } }, '2026-12-16'))).toEqual(['2026-12-16']);
  });
});

describe('hoy y el Teide', () => {
  it('las semanas empiezan en lunes', () => {
    expect(lunes('2026-12-16')).toBe('2026-12-14'); // miércoles
    expect(lunes('2026-12-14')).toBe('2026-12-14');
    expect(lunes('2026-12-20')).toBe('2026-12-14'); // domingo
    expect(lunes('2027-01-01')).toBe('2026-12-28'); // cambia el año
  });
  it('hoy: aciertos de hoy, hasta diez', () => {
    expect(deHoy({}, '2026-12-16')).toBe(0);
    expect(deHoy({ '2026-12-16': { bien: 6, total: 9 } }, '2026-12-16')).toBe(6);
    expect(deHoy({ '2026-12-16': { bien: 31, total: 40 } }, '2026-12-16')).toBe(10);
    expect(deHoy({ '2026-12-15': { bien: 8, total: 9 } }, '2026-12-16')).toBe(0);
  });
  it('cada acierto de la semana sube 25 m; el lunes se vuelve a la costa', () => {
    const dias: Dias = { '2026-12-14': { bien: 40, total: 50 }, '2026-12-16': { bien: 48, total: 60 }, '2026-12-11': { bien: 99, total: 99 } };
    const t = teide(dias, '2026-12-16');
    expect(t.metros).toBe(88 * METROS_ACIERTO);
    expect(t.parada.nombre).toBe('El Portillo');
    expect(t.siguiente?.nombre).toBe('Montaña Blanca');
    expect(teide(dias, '2026-12-21').metros).toBe(0);
    expect(teide(dias, '2026-12-21').parada.nombre).toBe('Puerto de la Cruz');
  });
  it('la cima son 3.715 m, no se pasa de ahí y se cuentan las semanas con cima', () => {
    const cima = Math.ceil(CIMA_TEIDE / METROS_ACIERTO);
    const dias: Dias = { '2026-12-01': { bien: cima, total: cima }, '2026-12-08': { bien: cima - 1, total: cima }, '2026-12-15': { bien: 500, total: 500 } };
    const t = teide(dias, '2026-12-16');
    expect(t).toMatchObject({ metros: CIMA_TEIDE, faltan: 0, cimas: 2, siguiente: undefined });
    expect(t.parada.nombre).toBe('Teide summit');
    expect(teide({}, '2026-12-16')).toMatchObject({ metros: 0, faltan: cima, cimas: 0 });
  });
  it('las paradas van subiendo hasta la cima', () => {
    for (let i = 1; i < PARADAS.length; i++) expect(PARADAS[i].metros).toBeGreaterThan(PARADAS[i - 1].metros);
    expect(PARADAS.at(-1)!.metros).toBe(3715);
  });
});

describe('«All»: lo de clase y lo de su nivel primero', () => {
  it('cada examen tiene listas de su nivel que existen', () => {
    for (const ids of Object.values(NIVELES_EXAMEN)) for (const id of ids) expect(V.listas.some((l) => l.id === id), id).toBe(true);
  });
  it('las listas nuevas van en la fila «Everyday words» y las de clase en la suya', () => {
    expect(V.listas.filter((l) => l.fila === 'everyday').map((l) => l.id).sort()).toEqual(['conectores', 'expresiones-habla', 'frecuencia-3500', 'frecuencia-4000', 'frecuencia-4500', 'frecuencia-5000', 'frecuencia-5500', 'frecuencia-6000', 'nawl', 'ngsl-a1', 'ngsl-a2', 'ngsl-b1', 'ngsl-b2', 'ngsl-spoken', 'phrasal-habla']);
    expect(V.listas.find((l) => l.id === 'unidad-6')!.fila).toBe('curso');
  });
  it('una PAU: clase = 0, B2 o B1 = 1, A1 = 2', () => {
    const pr = preferencia({ examen: 'pau' }, V.listas);
    expect(pr(f('aim for'))).toBe(0);
    const soloEn = (id: string) => V.palabras.find((p) => p.listas.length === 1 && p.listas[0] === id)!;
    expect(pr(soloEn('ngsl-b2'))).toBe(1);
    expect(pr(soloEn('ngsl-b1'))).toBe(1);
    expect(pr(soloEn('ngsl-a1'))).toBe(2);
    expect(pr(soloEn('nawl'))).toBe(2);
    // Quien prepara varios exámenes tiene los niveles de todos.
    expect(preferencia({ examen: 'b1', examenes: ['b1', 'c1'] }, V.listas)(soloEn('nawl'))).toBe(1);
  });
  it('alternar: una de clase y una de su nivel mientras queden, luego las demás', () => {
    const [a, b, c, d, e] = V.palabras;
    const nivel = new Map([[a, 2], [b, 0], [c, 1], [d, 0], [e, 1]] as [Ficha, 0 | 1 | 2][]);
    expect(alternar([a, b, c, d, e], (p) => nivel.get(p)!)).toEqual([b, c, d, e, a]);
  });
  it('en la ronda de «All», las nuevas son de clase y de su nivel', () => {
    const pr = preferencia({ examen: 'pau' }, V.listas);
    for (let n = 1; n <= 20; n++) {
      const r = rondaDelDia(V.general, {}, '2026-12-16', semilla(n), pr);
      expect(r.map((x) => pr(x.p)).every((v) => v < 2), `semilla ${n}`).toBe(true);
      expect(r.filter((x) => pr(x.p) === 0).length).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('«My words»', () => {
  const hoy = '2026-12-16';
  it('sin nada jugado, todo vacío', () => {
    const r = registro(V.palabras, V.listas, {}, hoy);
    expect(r).toMatchObject({ vistas: 0, aprendidas: 0, paraHoy: [], dificiles: [], aLaPrimera: [], porTipo: [], porLista: [], porSemana: [] });
  });
  it('reparte cada palabra en su sitio', () => {
    const t: Tarjetas = {
      'aim for': tarjeta(0, 1, 4, { proxima: '2026-12-15' }),
      'put off': tarjeta(1, 0, 2, { proxima: '2026-12-20' }),
      'injury': tarjeta(3, 4, 0, { proxima: '2026-12-20' }),
      'vast': tarjeta(APRENDIDA, 6, 1, { aprendida: '2026-12-15' }),
      'breathe': tarjeta(APRENDIDA, 5, 0, { aprendida: '2026-12-08' }),
      'temporary': tarjeta(APRENDIDA, 3, 0),
      'salary': tarjeta(1, 1, 0, { proxima: '2026-12-16' }),
    };
    for (const id of Object.keys(t)) f(id);
    const r = registro(V.palabras, V.listas, t, hoy);
    expect(r.vistas).toBe(7);
    expect(r.aprendidas).toBe(3);
    expect(r.paraHoy.map((p) => p.id)).toEqual(['aim for', 'salary']);
    expect(r.dificiles.map((x) => [x.p.id, x.fallos])).toEqual([['aim for', 4], ['put off', 2], ['vast', 1]]);
    expect(r.aLaPrimera.map((p) => p.id)).toEqual(['breathe', 'injury', 'temporary']);
    expect(r.porSemana).toEqual([{ lunes: '2026-12-14', palabras: [f('vast')] }, { lunes: '2026-12-07', palabras: [f('breathe')] }]);
    expect(r.aprendidasSinDia).toBe(1);
    const pv = r.porTipo.find((x) => x.id === 'pv')!;
    expect(pv).toMatchObject({ titulo: 'Phrasal verbs', palabras: 1, aciertos: 0, respuestas: 2, porcentaje: 0 });
    expect(r.porTipo.at(-1)!.porcentaje).toBeLessThanOrEqual(r.porTipo[0].porcentaje);
    expect(r.porLista.some((l) => l.id === 'phrasal-verbs')).toBe(true);
  });
  it('las difíciles son ocho como mucho', () => {
    const t: Tarjetas = Object.fromEntries(V.palabras.slice(0, 30).map((p, i) => [p.id, tarjeta(0, 0, i + 1)]));
    const r = registro(V.palabras, V.listas, t, hoy);
    expect(r.dificiles).toHaveLength(8);
    expect(r.dificiles[0].fallos).toBe(30);
  });
});
