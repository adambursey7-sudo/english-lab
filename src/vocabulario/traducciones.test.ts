// Traducciones que se ven iguales (resolver = solve y resolve): en ningún juego puede quedar una pregunta en la que el
// alumno no tenga forma de saber cuál de las dos le piden. Va con `npm test`, que también pasa antes de publicar.
// Lo que estas pruebas no ven, que la traducción esté bien: docs/revision-traducciones/LEEME.md.
import { describe, expect, it } from 'vitest';
import { vecinas, VOCABULARIO as V } from './datos';
import { cartaVerdad, distractores, gotaAcertada, mismaTraduccion, normaliza, palabrasDeRonda, pistaAdivina, seConfunden, sirve, traduccionVista } from './motor';

const semilla = (n: number) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const sentidos = (es: string) => es.toLowerCase().replace(/\([^)]*\)/g, '').split(/[,;]/).map((s) => s.trim()).filter(Boolean);
const compartidas = V.palabras.filter((p) => mismaTraduccion(p).length > 0);

describe('traducciones compartidas', () => {
  it('se encuentran (si no, la prueba no mira nada)', () => {
    expect(compartidas.length).toBeGreaterThan(100);
    expect(mismaTraduccion(V.palabras.find((p) => p.id === 'solve')!).map((q) => q.id)).toContain('resolve');
  });

  it('The climb, Beat the clock y Listen and choose: ninguna opción falsa se traduce igual que la buena', () => {
    const mal: string[] = [];
    for (const p of V.palabras) for (const [s, parecidas] of [[1, false], [2, true]] as const) {
      for (const q of distractores(p, vecinas(p), semilla(s), parecidas)) {
        if (traduccionVista(q) === traduccionVista(p) || seConfunden(p, q)) mal.push(`${p.id} / ${q.id}`);
      }
    }
    expect(mal).toEqual([]);
  }, 120_000);

  it('Match up y Memory: en una ronda no hay dos con la misma traducción', () => {
    const mal: string[] = [];
    for (const juego of ['emparejar', 'parejas'] as const) for (const l of V.listas) for (let s = 1; s <= 15; s++) {
      const ronda = palabrasDeRonda(juego, l.palabras, {}, undefined, semilla(s));
      const vistas = ronda.map(traduccionVista);
      vistas.forEach((t, i) => { if (vistas.indexOf(t) !== i) mal.push(`${l.id}: ${t}`); });
    }
    expect(mal).toEqual([]);
  }, 120_000);

  it('True or false: una carta «falsa» nunca lleva un significado que la palabra sí tiene', () => {
    const mal: string[] = [];
    for (const p of V.palabras) for (let s = 1; s <= 4; s++) {
      const c = cartaVerdad(p, semilla(s), vecinas(p));
      if (!c.verdad && sentidos(p.es).some((x) => sentidos(c.es).includes(x))) mal.push(`${p.id}: ${c.es}`);
    }
    expect(mal).toEqual([]);
  }, 60_000);

  it('Guess the word: si otra palabra se traduce igual, sale la definición como pista y sin la palabra', () => {
    const mal: string[] = [];
    for (const p of compartidas.filter((x) => sirve('adivina', x))) {
      const pista = pistaAdivina(p);
      if (!pista) mal.push(`${p.id}: sin pista`);
      else if (normaliza(pista).split(' ').includes(normaliza(p.dice))) mal.push(`${p.id}: la pista dice la palabra`);
    }
    expect(mal).toEqual([]);
    expect(pistaAdivina(V.palabras.find((p) => mismaTraduccion(p).length === 0)!)).toBeNull();
  });

  it('Word rain: vale cualquiera de las que se traducen igual', () => {
    const mal: string[] = [];
    for (const p of compartidas.filter((x) => sirve('lluvia', x))) {
      for (const q of mismaTraduccion(p).filter((x) => sirve('lluvia', x))) {
        // Al escribir, «break» espera por si sigue «break up»; con Enter tiene que valer siempre.
        if (!gotaAcertada([{ p, y: 0 }], q.dice, true)) mal.push(`${traduccionVista(p)}: ${p.id} no acepta ${q.id}`);
      }
    }
    expect(mal).toEqual([]);
  });
});
