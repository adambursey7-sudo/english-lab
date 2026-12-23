import { describe, expect, it } from 'vitest';
import { CONECTORES, tresParaEscribir, usado, usoConector } from '../vocabulario/conectores';
import { VOCABULARIO } from '../vocabulario/datos';
import { aciertaReescritura, ELEGIR_POR_PRACTICA, ESCRIBIR_POR_PRACTICA, fraseCompleta, juegoDeRonda, juegosDe, montarPartida, pasosDeParrafo, POR_REESCRIBIR } from './motor';
import { TEMAS, type Reescribir } from './temas';

const tema = (id: string) => TEMAS.find((t) => t.id === id)!;
const palabras = (t: string) => t.toLowerCase().replace(/[’']/g, "'").split(/[\s,]+/).filter(Boolean);

describe('Temas de gramática', () => {
  it('los ocho, con ids distintos', () => {
    expect(TEMAS.map((t) => t.id)).toEqual(['condicionales', 'causativas', 'pasiva', 'estilo-indirecto', 'wish', 'relativos', 'modales', 'conectores']);
  });

  for (const t of TEMAS) {
    describe(t.titulo, () => {
      const elegir = t.preguntas.filter((p) => p.tipo === 'elegir');
      const escribir = t.preguntas.filter((p): p is Reescribir => p.tipo === 'reescribir');

      it('da para una partida entera de cada juego y tiene explicación', () => {
        expect(elegir.length).toBeGreaterThanOrEqual(ELEGIR_POR_PRACTICA + 2);
        expect(escribir.length).toBeGreaterThanOrEqual(POR_REESCRIBIR);
        expect(t.reglas.length).toBeGreaterThan(0);
        expect(t.ejemplos).toHaveLength(2);
      });

      it('elegir: un hueco, cuatro opciones distintas y su regla', () => {
        for (const p of elegir) {
          expect(p.frase.split('___'), p.frase).toHaveLength(2);
          expect(new Set(p.opciones.map((o) => o.toLowerCase())).size, p.frase).toBe(4);
          expect(p.regla.length, p.frase).toBeGreaterThan(5);
        }
        expect(new Set(elegir.map((p) => p.frase)).size).toBe(elegir.length);
      });

      it('reescribir: cada respuesta usa la palabra clave y tiene de 2 a 6 palabras', () => {
        for (const p of escribir) {
          for (const c of p.correctas) {
            expect(palabras(c), `${p.clave}: ${c}`).toContain(p.clave.toLowerCase());
            expect(palabras(c).length, c).toBeGreaterThanOrEqual(2);
            expect(palabras(c).length, c).toBeLessThanOrEqual(6);
          }
          // La clave no puede venir ya dada en el principio o el final.
          expect(palabras(`${p.inicio} ${p.fin}`), p.frase).not.toContain(p.clave.toLowerCase());
        }
      });
    });
  }
});

describe('Partidas', () => {
  it('Practice: 8 de elegir y 2 de escribir, no al principio', () => {
    const pasos = montarPartida(tema('pasiva'), 'practica');
    expect(pasos).toHaveLength(ELEGIR_POR_PRACTICA + ESCRIBIR_POR_PRACTICA);
    expect(pasos.filter((p) => p.tipo === 'reescribir')).toHaveLength(ESCRIBIR_POR_PRACTICA);
    expect(pasos.slice(0, 4).every((p) => p.tipo === 'elegir')).toBe(true);
    for (const p of pasos) if (p.tipo === 'elegir') expect([...p.barajadas].sort()).toEqual([...p.opciones].sort());
  });

  it('Rewrite it: 5 de escribir, sin repetir', () => {
    const pasos = montarPartida(tema('condicionales'), 'reescribir');
    expect(pasos).toHaveLength(POR_REESCRIBIR);
    expect(pasos.every((p) => p.tipo === 'reescribir')).toBe(true);
    expect(new Set(pasos).size).toBe(POR_REESCRIBIR);
  });

  it('la frase completa lleva la buena', () => {
    const p = tema('causativas').preguntas.find((x) => x.tipo === 'elegir')!;
    if (p.tipo !== 'elegir') throw new Error();
    expect(fraseCompleta(p)).toBe('My car broke down, so I had it repaired at the garage yesterday.');
  });

  it('id de ronda corto y aceptado por el servidor', () => {
    for (const t of TEMAS) expect(juegoDeRonda(t)).toMatch(/^[\w-]{1,20}$/);
  });
});

describe('Conectores', () => {
  it('cada párrafo: un hueco por solución, cuatro opciones distintas y los demás huecos a la vista', () => {
    const t = tema('conectores');
    expect(juegosDe(t).map((j) => j.id)).toContain('parrafo');
    expect(juegosDe(tema('wish')).map((j) => j.id)).not.toContain('parrafo');
    for (const p of t.parrafos!) {
      expect(p.texto.split('___').length - 1, p.titulo).toBe(p.huecos.length);
      const pasos = pasosDeParrafo(p);
      pasos.forEach((x, k) => {
        if (x.tipo !== 'elegir') throw new Error();
        expect(new Set(x.opciones.map((o) => o.toLowerCase())).size, x.frase).toBe(4);
        expect(x.frase.split('___'), x.frase).toHaveLength(2);
        // Mayúscula en las opciones solo si el hueco abre frase.
        const abre = /(^|[.!?] )$/.test(x.frase.split('___')[0]);
        for (const o of x.opciones) expect(/^[A-Z]/.test(o), `${p.titulo}: ${o}`).toBe(abre);
        expect(fraseCompleta(x), x.frase).toContain(x.opciones[0]);
        if (k < pasos.length - 1) expect(x.frase).toContain(`(${pasos.length})`);
      });
    }
    expect(montarPartida(t, 'parrafo')).toHaveLength(5);
  });

  it('todos los de la lista tienen su uso, y al revés', () => {
    const lista = VOCABULARIO.listas.find((l) => l.id === 'conectores')!;
    expect(CONECTORES.map((c) => c.id).sort()).toEqual(lista.palabras.map((p) => p.id).sort());
    expect(usoConector('despite')).toBe('Contrast: despite + noun or -ing');
    expect(usoConector('house')).toBeUndefined();
  });

  it('tres para escribir, de funciones distintas y sin pasar del nivel; los reconoce en el texto', () => {
    for (let i = 0; i < 50; i++) {
      const tres = tresParaEscribir('B1');
      expect(new Set(tres.map((c) => c.hace)).size).toBe(3);
      expect(tres.every((c) => c.nivel === 'B1')).toBe(true);
    }
    expect(usado("that's why", 'It rained. That’s why we left.')).toBe(true);
    expect(usado('however', 'It was late. However, we stayed.')).toBe(true);
    expect(usado('instead', 'We went insteadily')).toBe(false);
  });
});

describe('Corregir lo escrito', () => {
  const p = (id: string, clave: string) => tema(id).preguntas.find((x): x is Reescribir => x.tipo === 'reescribir' && x.clave === clave)!;

  it('acepta mayúsculas, espacios, comas y contracciones', () => {
    expect(aciertaReescritura(p('condicionales', 'HAD'), '  Had  Studied ')).toBe(true);
    expect(aciertaReescritura(p('condicionales', 'IF'), "if you don't work")).toBe(true);
    expect(aciertaReescritura(p('condicionales', 'IF'), 'if you do not work')).toBe(true);
    expect(aciertaReescritura(p('estilo-indirecto', 'TOLD'), 'told us not to be.')).toBe(true);
    // Revisión total: si copia también lo que ya se ve después del hueco, vale igual.
    expect(aciertaReescritura(p('estilo-indirecto', 'TOLD'), 'told us not to be late')).toBe(true);
    expect(aciertaReescritura(p('pasiva', 'BEEN'), '’s been broken')).toBe(true);
  });

  it('acepta ortografía americana y otras respuestas buenas', () => {
    expect(aciertaReescritura(p('causativas', 'HAD'), 'had my phone stolen')).toBe(true);
    expect(aciertaReescritura(p('estilo-indirecto', 'SUGGESTED'), 'suggested that we should eat')).toBe(true);
    expect(aciertaReescritura(p('wish', 'WISH'), "wish I'd gone")).toBe(true);
    expect(aciertaReescritura(p('modales', 'HAVE'), 'could not have seen')).toBe(true);
    expect(aciertaReescritura(p('relativos', 'WHO'), 'who lives')).toBe(true);
  });

  it('wish, relativos y modales: rechaza los fallos típicos', () => {
    expect(aciertaReescritura(p('wish', 'WISH'), 'wish I went')).toBe(false);
    expect(aciertaReescritura(p('relativos', 'WHO'), 'that lives')).toBe(false);
    expect(aciertaReescritura(p('modales', 'MUST'), 'must forgot')).toBe(false);
  });

  it('rechaza lo que no vale', () => {
    expect(aciertaReescritura(p('condicionales', 'HAD'), 'studied')).toBe(false);
    expect(aciertaReescritura(p('pasiva', 'WAS'), 'built')).toBe(false);
    expect(aciertaReescritura(p('estilo-indirecto', 'SUGGESTED'), 'suggested to eat')).toBe(false);
    expect(aciertaReescritura(p('pasiva', 'WAS'), '   ')).toBe(false);
  });
});
