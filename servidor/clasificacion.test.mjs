import { describe, expect, it } from 'vitest';
import { BONO_DIA, TOPE_DIA, calcular, hechosDe, insigniasDe, puntosEntre, rachas, trimestreDe, vistaPara } from './clasificacion.mjs';

// Miércoles 16/12/2026 a las 18:00 (hora del PC). El lunes de esa semana es el 14.
const AHORA = new Date(2026, 11, 16, 18).getTime();
const en = (dia, hora = 12, mes = 11) => new Date(2026, mes, dia, hora).toISOString();
let n = 0;
const parte = (examen, aciertos, total = 10, extra = {}) => ({ ejercicio: `${examen}-e${extra.ej ?? 1}`, examen, destreza: extra.destreza ?? 'reading-use', aciertos, total });
const intento = (fecha, partes) => ({ id: `i${n++}`, fecha, partes });
const ronda = (fecha, aciertos, juego = 'ronda', total = 10) => ({ id: `r${n++}`, fecha, juego, aciertos, total });
const alumno = (id, { intentos = [], rondas = [], suyos = ['pau'] } = {}) => ({ id, nombre: id[0].toUpperCase() + id.slice(1), suyos: new Set(suyos), hechos: hechosDe(intentos, rondas) });
const EX = ['c1', 'pau'];

describe('puntos de la semana', () => {
  it('suma aciertos, el vocabulario hasta 60 al día y 10 por día con 5 preguntas o más', () => {
    const a = alumno('ana', { intentos: [intento(en(15), [parte('pau', 7)])], rondas: [ronda(en(15), 10), ...Array.from({ length: 7 }, () => ronda(en(16), 10))] });
    const p = puntosEntre(a.hechos, 'pau', a.suyos, new Date(2026, 11, 14).getTime(), AHORA + 1);
    expect(p.cat.reading).toBe(7);
    expect(p.cat.vocab).toBe(10 + TOPE_DIA);
    expect(p.dias).toBe(2);
    expect(p.puntos).toBe(7 + 70 + 2 * BONO_DIA);
  });
  it('el +10 del día solo cuenta las preguntas contestadas, no las que se entregan en blanco', () => {
    const vacio = alumno('ana', { intentos: [intento(en(15), [{ ...parte('pau', 0), vacias: 10 }])] });
    const casi = alumno('bea', { intentos: [intento(en(15), [{ ...parte('pau', 1), vacias: 6 }])] });
    const bien = alumno('cris', { intentos: [intento(en(15), [{ ...parte('pau', 2), vacias: 5 }])] });
    const desde = new Date(2026, 11, 14).getTime();
    expect(puntosEntre(vacio.hechos, 'pau', vacio.suyos, desde, AHORA + 1).puntos).toBe(0);
    expect(puntosEntre(casi.hechos, 'pau', casi.suyos, desde, AHORA + 1).puntos).toBe(1);
    expect(puntosEntre(bien.hechos, 'pau', bien.suyos, desde, AHORA + 1).puntos).toBe(2 + BONO_DIA);
  });
  it('de cada ejercicio cuenta la mejor vez, pero el porcentaje mira todas', () => {
    const a = alumno('ana', { intentos: [intento(en(15), [parte('pau', 3)]), intento(en(15, 13), [parte('pau', 9)])] });
    const p = puntosEntre(a.hechos, 'pau', a.suyos, new Date(2026, 11, 14).getTime(), AHORA + 1);
    expect(p.base).toBe(9);
    expect(p.aciertos / p.preguntas).toBe(12 / 20);
  });
  it('un día con menos de 5 preguntas no da el bono', () => {
    const a = alumno('ana', { rondas: [ronda(en(15), 3, 'ronda', 4)] });
    expect(puntosEntre(a.hechos, 'todo', a.suyos, new Date(2026, 11, 14).getTime(), AHORA + 1).puntos).toBe(3);
  });
  it('el vocabulario cuenta una vez en la general y en cada examen del alumno, no en los demás', () => {
    const a = alumno('ana', { rondas: [ronda(en(15), 8)], suyos: ['pau'] });
    const t = calcular([a], EX, AHORA).tablas;
    expect(t.todo.semana[0].puntos).toBe(8 + BONO_DIA);
    expect(t.pau.semana[0].puntos).toBe(8 + BONO_DIA);
    expect(t.c1.semana).toHaveLength(0);
  });
  it('writing y speaking (total 0) no cuentan', () => {
    expect(hechosDe([intento(en(15), [parte('c1', 0, 0, { destreza: 'writing' })])], [])).toHaveLength(0);
  });
});

describe('la tabla', () => {
  const ana = alumno('ana', { intentos: [intento(en(14), [parte('pau', 5)]), intento(en(16), [parte('pau', 9, 10, { ej: 2 })])] });
  const luis = alumno('luis', { intentos: [intento(en(15), [parte('pau', 8, 10, { ej: 3, destreza: 'listening' })])] });
  const todo = calcular([ana, luis], EX, AHORA);
  it('ordena por puntos y dice cuánto ha cambiado el puesto desde ayer', () => {
    const s = todo.tablas.pau.semana;
    expect(s.map((p) => p.nombre)).toEqual(['Ana', 'Luis']);
    // Ayer: Luis 8+10, Ana 5+10. Hoy Ana sube.
    expect(s[0].cambio).toBe(1);
    expect(s[1].cambio).toBe(-1);
  });
  it('separa por destreza', () => {
    expect(todo.tablas.pau.porDestreza.listening.map((p) => p.nombre)).toEqual(['Luis']);
    expect(todo.tablas.pau.porDestreza.reading[0].puntos).toBe(14);
  });
  it('el lunes no hay flechas', () => {
    const lunes = calcular([ana], EX, new Date(2026, 11, 14, 20).getTime());
    expect(lunes.tablas.pau.semana[0].cambio).toBeNull();
  });
  it('lo que ve cada uno no lleva ids y marca «yo»', () => {
    const v = vistaPara(todo, 'luis', luis.hechos, luis.suyos, AHORA);
    expect(JSON.stringify(v.tablas)).not.toContain('"id"');
    expect(JSON.stringify(v)).not.toMatch(/"(ana|luis)"/);
    expect(v.tablas.pau.semana.find((p) => p.yo).nombre).toBe('Luis');
    expect(v.grupos.pau).toEqual([{ nombre: 'Ana', puntos: 34, yo: false }, { nombre: 'Luis', puntos: 18, yo: true }]);
  });
});

describe('semanas cerradas', () => {
  // Pablo gana la semana del 7; Ana, la del 30/11.
  const pablo = alumno('pablo', { intentos: [intento(en(8), [parte('pau', 9)]), intento(en(1), [parte('pau', 2, 10, { ej: 5 })])] });
  const ana = alumno('ana', { intentos: [intento(en(9), [parte('pau', 4)]), intento(en(1), [parte('pau', 8, 10, { ej: 6 })]), intento(en(16), [parte('pau', 6)])] });
  const todo = calcular([pablo, ana], EX, AHORA);
  it('guarda los tres primeros de la semana pasada y reparte medallas', () => {
    expect(todo.tablas.pau.pasada.map((p) => [p.nombre, p.puesto])).toEqual([['Pablo', 1], ['Ana', 2]]);
    expect(todo.medallas.get('ana')).toEqual({ oro: 1, plata: 1, bronce: 0 });
  });
  it('el trimestre suma todas las semanas desde septiembre', () => {
    const t = todo.tablas.todo.trimestre;
    expect(t.find((p) => p.nombre === 'Ana').puntos).toBe(4 + 8 + 6 + 3 * BONO_DIA);
    expect(trimestreDe(AHORA).nombre).toMatch(/^Term 1/);
    expect(trimestreDe(new Date(2027, 1, 3).getTime()).nombre).toMatch(/^Term 2/);
  });
  it('«most improved» compara con las tres semanas anteriores a esta altura de la semana', () => {
    // A miércoles a las 18:00, Ana llevaba 18 la semana del 30/11, 14 la del 7 y 0 la del 23/11: media 11. Ahora, 16.
    // Pablo no ha hecho nada esta semana: no sale con un −100 %.
    expect(todo.tablas.todo.mejora.map((p) => [p.nombre, p.antes, p.ahora, p.mejora])).toEqual([['Ana', 11, 16, 45]]);
    const fuerte = alumno('eva', { rondas: [ronda(en(23, 12, 10), 10), ronda(en(30, 12, 10), 10), ronda(en(7), 10), ronda(en(14), 10), ronda(en(15), 10)] });
    const m = calcular([fuerte], EX, AHORA).tablas.todo.mejora[0];
    expect(m).toMatchObject({ antes: 20, ahora: 40, mejora: 100 });
  });
});

describe('insignias', () => {
  it('cuenta las rachas de días seguidos', () => {
    const h = hechosDe([], [ronda(en(13), 1), ronda(en(14), 1), ronda(en(15), 1), ronda(en(10), 1)]);
    expect(rachas(h, AHORA)).toEqual({ actual: 3, mejor: 3 });
    expect(rachas(h, new Date(2026, 11, 18).getTime()).actual).toBe(0);
  });
  it('dice cuánto le falta de cada una', () => {
    const h = hechosDe([intento(en(15), [parte('pau', 5), parte('pau', 5, 10, { ej: 2 }), parte('pau', 5, 10, { ej: 3 }), parte('pau', 5, 10, { ej: 4 })])], [ronda(en(15), 4, 'g-pasiva')]);
    const { insignias } = insigniasDe(h, { oro: 0, plata: 1, bronce: 0 }, AHORA);
    const de = (id) => insignias.find((i) => i.id === id);
    expect(de('examen').hecha).toBe(true);
    expect(de('aciertos100')).toMatchObject({ hecha: false, llevo: 24, meta: 100 });
    expect(de('gramatica').llevo).toBe(1);
    expect(de('podio').hecha).toBe(true);
    expect(de('oro').hecha).toBe(false);
  });
});
