import { describe, expect, it } from 'vitest';
import { BANCO } from '../banco';
import type { Ejercicio, Item } from '../banco/tipos';
import { comunesDe } from './corregir';
import { consejosAyudante, daPistas, delataRespuesta, fallosExplicados, pistaDe, queHayQueHacer } from './ayudante';

const regla = (es: string) => ({ regla: { en: '', es }, correcto: { en: '', es: 'La buena y por qué.' } });
const ejercicio = (items: Item[], mas: Partial<Ejercicio> = {}): Ejercicio =>
  ({ id: 'prueba', examen: 'b2', destreza: 'reading-use', parte: 1, nombreParte: 'Prueba', instrucciones: '', minutos: 10, items, ...mas }) as Ejercicio;

describe('ayudante: cuándo da pistas', () => {
  it('solo al practicar una parte suelta', () => {
    expect(daPistas(1)).toBe(true);
    expect(daPistas(8)).toBe(false);
  });
});

describe('ayudante: la pista no dice la respuesta', () => {
  it('da la pista propia cuando no nombra la respuesta', () => {
    const item: Item = { tipo: 'palabra', n: 1, correctas: ['had'], explicacion: '', explica: regla('Se usa «wish» + past perfect para lamentar algo que no ocurrió.') };
    expect(pistaDe(ejercicio([item]), item)).toEqual({ texto: 'Se usa «wish» + past perfect para lamentar algo que no ocurrió.', propia: true });
  });

  it('si la pista propia nombra la palabra buena, da un consejo general', () => {
    const item: Item = { tipo: 'palabra', n: 1, correctas: ['so'], explicacion: '', explica: regla('Se usa «so + adjetivo + that» para un resultado.') };
    const pista = pistaDe(ejercicio([item]), item);
    expect(pista.propia).toBe(false);
    expect(delataRespuesta(pista.texto, item)).toBe(false);
  });

  it('reconoce la respuesta aunque cambien las mayúsculas o esté entre comillas, pero no dentro de otra palabra', () => {
    const item: Item = { tipo: 'palabra', n: 1, raiz: 'DANGER', correctas: ['dangerous'], explicacion: '' };
    expect(delataRespuesta('Sustantivo + -ous (danger → Dangerous).', item)).toBe(true);
    expect(delataRespuesta('Forma «dangerous».', item)).toBe(true);
    expect(delataRespuesta('No es «dangerously»: aquí hace falta un adjetivo.', item)).toBe(false);
  });

  it('en las de opciones mira el texto de la opción buena', () => {
    const item: Item = { tipo: 'opciones', n: 1, opciones: ['make', 'do', 'take'], correcta: 1, explicacion: '' };
    expect(delataRespuesta('La expresión es «do your best».', item)).toBe(true);
    expect(delataRespuesta('Piensa en qué verbo va con «your best».', item)).toBe(false);
  });

  it('en las de emparejar no deja pasar la letra buena', () => {
    const item: Item = { tipo: 'emparejar', n: 1, correcta: 2, explicacion: '' };
    expect(delataRespuesta('El párrafo C retoma «this discovery».', item, ['uno', 'dos', 'tres'])).toBe(true);
    expect(delataRespuesta('Busca qué párrafo retoma «this discovery».', item, ['uno', 'dos', 'tres'])).toBe(false);
  });

  it('en verdadero o falso no dice cuál es', () => {
    const item: Item = { tipo: 'verdaderoFalso', n: 1, afirmacion: 'x', correcta: false, pruebas: ['she never went back'], explicacion: '' };
    expect(delataRespuesta('Es falsa porque el texto dice lo contrario.', item)).toBe(true);
    expect(delataRespuesta('Busca qué hizo después de irse.', item)).toBe(false);
  });

  it('en todo el banco, ninguna pista nombra la respuesta y todas dicen algo', () => {
    let preguntas = 0;
    for (const e of BANCO) {
      for (const item of e.items) {
        const pista = pistaDe(e, item);
        preguntas += 1;
        expect(pista.texto.length, `${e.id} ${item.n}`).toBeGreaterThan(20);
        if (pista.propia) expect(delataRespuesta(pista.texto, item, comunesDe(e, item)), `${e.id} ${item.n}`).toBe(false);
      }
    }
    expect(preguntas).toBeGreaterThan(1000);
  });
});

describe('ayudante: qué hay que hacer y consejos', () => {
  it('explica cada tipo de pregunta una sola vez y añade el tiempo', () => {
    const items: Item[] = [
      { tipo: 'transformacion', n: 1, frase: 'a', clave: 'B', inicio: '', fin: '', correctas: ['x y z'], explicacion: '' },
      { tipo: 'transformacion', n: 2, frase: 'a', clave: 'B', inicio: '', fin: '', correctas: ['x y z'], explicacion: '' },
    ];
    const lineas = queHayQueHacer(ejercicio(items));
    expect(lineas).toHaveLength(2);
    expect(lineas[0]).toContain('3 a 6 palabras');
    expect(lineas[1]).toBe('Tiempo orientativo: 10 minutos.');
  });

  it('todo ejercicio del banco tiene algo que decir', () => {
    for (const e of BANCO) expect(queHayQueHacer(e).length, e.id).toBeGreaterThan(0);
  });

  it('los consejos son los de la parte (solo C1), sin los generales', () => {
    const c1 = BANCO.find((e) => e.examen === 'c1' && e.destreza === 'reading-use' && e.parte === 4);
    expect(c1 && consejosAyudante(c1).map((c) => c.parte)).toEqual([4]);
    const pau = BANCO.find((e) => e.examen === 'pau');
    expect(pau && consejosAyudante(pau)).toEqual([]);
  });
});

describe('ayudante: explicar los fallos después de corregir', () => {
  const opciones: Item = {
    tipo: 'opciones', n: 1, opciones: ['make', 'do', 'take'], correcta: 1, explicacion: 'Texto antiguo.',
    explica: { regla: { en: '', es: 'Regla.' }, correcto: { en: '', es: 'Porque sí.' }, porOpcion: [{ en: '', es: '«make» es fabricar.' }, null, { en: '', es: '«take» es coger.' }] },
  };
  const antigua: Item = { tipo: 'palabra', n: 2, correctas: ['of'], explicacion: 'Explicación de las de antes.' };
  const bien: Item = { tipo: 'palabra', n: 3, correctas: ['in'], explicacion: '' };
  const e = ejercicio([opciones, antigua, bien]);

  it('explica la opción que eligió el alumno, no una cualquiera', () => {
    const [f] = fallosExplicados([e], { prueba: { 1: '2', 2: 'of', 3: 'in' } });
    expect(f).toMatchObject({ n: 1, tuya: 'C take', buena: 'do', porQue: '«take» es coger.', regla: 'Regla.', correcto: 'Porque sí.' });
  });

  it('cuenta las falladas y las que no contestó, no las acertadas; las antiguas llevan su explicación entera', () => {
    const fallos = fallosExplicados([e], { prueba: { 1: '1', 3: 'in' } });
    expect(fallos.map((f) => f.n)).toEqual([2]);
    expect(fallos[0]).toMatchObject({ tuya: '', buena: 'of', porQue: '', regla: '', correcto: 'Explicación de las de antes.' });
  });

  it('sin fallos no hay nada que explicar', () => {
    expect(fallosExplicados([e], { prueba: { 1: '1', 2: 'of', 3: 'in' } })).toEqual([]);
  });
});
