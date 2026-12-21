import { existsSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PERFILES } from '../motor/perfiles';
import { leerListas, nombreAudio, vecinas, VOCABULARIO as V, type Ficha } from './datos';
import {
  aciertaEscrita, aciertaFormas, conIng, opcionesFormas, tapada, variantes, apuntar, barajar, caeSola, cartaVerdad, gotaAcertada, ritmoLluvia, cercania, colorear, enTablero, LETRAS_ADIVINA, montarGrupos, CAMPAMENTOS, CIMA, distractores, empezarEscalada, fraseConHueco, fraseEntera, fraseSinPreposicion, HUECO, JUEGOS, leerTarjetas, normaliza, opcionesFamilia, opcionesPhrasal, opcionesPreposicion,
  palabrasDeRonda, pasoEscalada, piezasPhrasal, preposicionesDe, primera, progreso, responder, rondaDelDia, seConfunden, sirve, veVocabulario, type Tarjetas,
} from './motor';
import { usoConector } from './conectores';
import { opcionesFrase, respuesta } from './formas';

const f = (id: string): Ficha => {
  const p = V.palabras.find((x) => x.id === id);
  if (!p) throw new Error(`no está «${id}»`);
  return p;
};
/** Azar repetible. */
const semilla = (n: number) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };

describe('palabras', () => {
  it('no hay errores en las listas', () => expect(V.errores).toEqual([]));
  it('están las 442 entradas y 395 distintas', () => {
    // Al añadir una unidad nueva, estas cinco listas siguen teniendo que estar enteras.
    const cuantas = Object.fromEntries(V.listas.map((l) => [l.id, l.palabras.length]));
    expect(cuantas).toMatchObject({ 'unidad-4': 60, 'unidad-5': 61, 'unidad-6': 64, 'phrasal-verbs': 139, preposiciones: 118 });
    const cinco = V.listas.filter((l) => ['unidad-4', 'unidad-5', 'unidad-6', 'phrasal-verbs', 'preposiciones'].includes(l.id));
    expect(cinco.reduce((n, l) => n + l.palabras.length, 0)).toBe(442);
    expect(new Set(cinco.flatMap((l) => l.palabras)).size).toBe(395);
  });
  // La lista original no está en el repo (es público): solo se compara en el PC de Adam.
  const FUENTE = 'C:/dev/english-lab-fuentes/vocabulario-2bach/vocab.json';
  it.skipIf(!existsSync(FUENTE))('son las mismas que las de la lista original, una a una', () => {
    const d = JSON.parse(readFileSync(FUENTE, 'utf8')) as Record<string, [string, string][]>;
    const nombre: Record<string, string> = { '4 2': 'unidad-4', 5: 'unidad-5', 6: 'unidad-6', 'PHRASAL VERBS': 'phrasal-verbs', PREPOSITIONS: 'preposiciones' };
    for (const [k, pares] of Object.entries(d)) {
      const l = V.listas.find((x) => x.id === nombre[k])!;
      expect(l.palabras.map((p) => p.id).sort(), k).toEqual(pares.map(([en]) => en.replace(/\u2019/g, "'").trim()).sort());
    }
  });
  it('las repetidas cuentan en todas sus listas', () => expect(f('aim for').listas.sort()).toEqual(['phrasal-verbs', 'preposiciones', 'unidad-6']));
  it('nombre y verbo van separados', () => {
    for (const w of ['envy', 'delay', 'despair', 'rush', 'advance', 'recruit', 'remark', 'reward']) {
      expect(f(`${w} (n)`).tipo).toBe('n');
      expect(f(`${w} (v)`).tipo).toBe('v');
      expect(f(`${w} (n)`).dice).toBe(w);
      expect(primera(f(`${w} (n)`))).not.toBe(primera(f(`${w} (v)`)));
    }
  });
  it('significados de la lista', () => {
    expect(f('row').es).toContain('pelea');
    expect(f('screen').es).toContain('investigar');
  });
  it('cada frase tiene hueco, y la definición no dice la palabra', () => {
    for (const p of V.palabras) {
      expect(fraseConHueco(p), p.id).toContain(HUECO);
      expect(fraseEntera(p), p.id).not.toMatch(/[[\]]/);
      expect(p.dice, p.id).not.toMatch(/[()/|]/);
      // Fuera del hueco no puede estar ya la respuesta.
      expect(normaliza(fraseConHueco(p)).includes(normaliza(p.dice)), p.id).toBe(false);
    }
  });
  it('una unidad nueva es un archivo más', () => {
    const v = leerListas(['# id: unidad-1\n# titulo: U1\n# orden: 1\nfoo | n | algo | a thing | A [foo] here.\nbar', '# id: b\n# orden: 2\nbar | v | hacer | to do | I [bar] it.']);
    expect(v.errores).toEqual([]);
    expect(v.listas.map((l) => l.palabras.length)).toEqual([2, 1]);
    expect(v.palabras.length).toBe(2);
  });
  it('todas tienen su audio', () => {
    for (const p of V.palabras) expect(existsSync(`public/vocab/${nombreAudio(p)}.mp3`), p.id).toBe(true);
  });
});

describe('quién lo ve', () => {
  it('los de PAU y Adam; los demás y el invitado, no', () => {
    expect(veVocabulario(undefined)).toBe(false);
    expect(PERFILES.every(veVocabulario)).toBe(true);
  });
});

describe('nunca dos opciones correctas', () => {
  it('parejas conocidas', () => {
    for (const [a, b] of [['stare at', 'gaze at'], ['despair (n)', 'desperation'], ['agree on', 'agree with'], ['agree on', 'agree to'], ['envy (n)', 'envy (v)'], ['catch up', 'catch up (with)'], ['break up', 'split up'], ['over and over', 'time and time again']]) {
      expect(seConfunden(f(a), f(b)), `${a} / ${b}`).toBe(true);
    }
    expect(seConfunden(f('call off'), f('call on'))).toBe(false);
  });
  // Recorre todo el vocabulario dos veces: con la NGSL tarda más de cinco segundos.
  it('distractores: tres, distintos y sin confusión, para todas', { timeout: 240_000 }, () => {
    const azar = semilla(7);
    for (const p of V.palabras) for (const oido of [false, true]) {
      const d = distractores(p, V.palabras, azar, oido);
      expect(d.length, p.id).toBe(3);
      for (const q of d) expect(seConfunden(p, q), `${p.id} / ${q.id}`).toBe(false);
      expect(new Set([p, ...d].map((x) => normaliza(x.dice))).size, p.id).toBe(4);
      expect(new Set([p, ...d].map(primera)).size, p.id).toBe(4);
    }
  });
  it('en emparejar y parejas no entran dos que se confundan', () => {
    for (let i = 1; i <= 60; i++) for (const j of ['emparejar', 'parejas'] as const) {
      const r = palabrasDeRonda(j, V.palabras, {}, '2026-12-07', semilla(i));
      expect(r.length).toBe(6);
      for (const a of r) for (const b of r) if (a !== b) expect(seConfunden(a, b)).toBe(false);
    }
  });
});

describe('¿qué preposición va?', () => {
  const preps = V.palabras.filter((p) => sirve('preposicion', p));
  it('cuatro opciones, una sola buena, y la frase entera se recompone', () => {
    const azar = semilla(3);
    for (const p of preps) {
      const { buena, opciones } = opcionesPreposicion(p, azar);
      expect(new Set(opciones).size, p.id).toBe(4);
      expect(opciones.filter((o) => preposicionesDe(p).includes(o)), p.id).toEqual([buena]);
      for (const o of opciones) if (o !== buena) expect(p.noOfrecer, p.id).not.toContain(o);
      expect(fraseSinPreposicion(p).replace(HUECO, buena), p.id).toBe(fraseEntera(p));
    }
  });
  it('agree on no ofrece with ni to; beneficial no ofrece for y to a la vez', () => {
    for (let i = 1; i < 60; i++) {
      for (const id of ['agree on', 'agree with', 'agree to']) expect(opcionesPreposicion(f(id), semilla(i)).opciones.filter((o) => ['on', 'with', 'to'].includes(o)).length).toBe(1);
      expect(opcionesPreposicion(f('beneficial for / to'), semilla(i)).opciones.filter((o) => ['for', 'to'].includes(o)).length).toBe(1);
    }
  });
});

describe('monta el phrasal verb', () => {
  it('piezas', () => {
    expect(piezasPhrasal(f('come up with'))).toEqual({ verbo: 'come', particula: 'up with' });
    expect(piezasPhrasal(f('count someone in'))).toEqual({ verbo: 'count', particula: 'in' });
  });
  it('cuatro y cuatro, y ninguna otra combinación significa lo mismo', { timeout: 240_000 }, () => {
    const pvs = V.palabras.filter((p) => sirve('phrasal', p));
    const azar = semilla(11);
    for (const p of pvs) for (let k = 0; k < 5; k++) {
      const { verbos, particulas } = opcionesPhrasal(p, azar);
      const z = piezasPhrasal(p);
      expect([new Set(verbos).size, new Set(particulas).size], p.id).toEqual([4, 4]);
      expect(verbos).toContain(z.verbo);
      expect(particulas).toContain(z.particula);
      for (const v of verbos) for (const x of particulas) {
        if (v === z.verbo && x === z.particula) continue;
        expect(p.noOfrecer, p.id).not.toContain(`${v} ${x}`);
        const q = pvs.find((o) => piezasPhrasal(o).verbo === v && piezasPhrasal(o).particula === x);
        if (q) expect(seConfunden(p, q), `${p.id} / ${q.id}`).toBe(false);
      }
    }
  });
});

describe('familias', () => {
  it('opciones de forgive y sin despair / desperation a la vez', () => {
    expect(opcionesFamilia(f('forgiveness'))).toHaveLength(4);
    expect(opcionesFamilia(f('desperation'))).not.toContain('despair');
    expect(opcionesFamilia(f('despair (n)'))).not.toContain('desperation');
    expect(opcionesFamilia(f('row'))).toEqual([]);
  });
  it('la buena siempre está', () => {
    for (const p of V.palabras.filter((x) => sirve('familias', x))) {
      const o = opcionesFamilia(p);
      expect(o.filter((x) => x === p.dice), p.id).toHaveLength(1);
      expect(new Set(o).size, p.id).toBe(4);
    }
    // Todas las que tienen familia en las listas se pueden jugar.
    for (const p of V.familias.flat()) expect(sirve('familias', p), p.id).toBe(true);
  });
});

describe('huecos y respuestas escritas', () => {
  it('irregulares y separados', () => {
    expect(fraseConHueco(f('break up'))).toBe(`Marta and Luis ${HUECO} after two years together.`);
    expect(fraseConHueco(f('put off'))).toBe(`Don't ${HUECO} it ${HUECO} until tomorrow: do it today.`);
    expect(fraseEntera(f('put off'))).toContain('put it off');
  });
  it('apóstrofo curvo o recto, mayúsculas, guion', () => {
    for (const s of ["break someone's trust", 'break someone\u2019s trust', ' Break  someone\u00B4s trust. ']) expect(aciertaEscrita(f("break someone's trust"), s)).toBe(true);
    expect(aciertaEscrita(f('well-being'), 'well being')).toBe(true);
    expect(aciertaEscrita(f('apologise'), 'apologize')).toBe(true);
    expect(aciertaEscrita(f('apologise'), 'apology')).toBe(false);
    expect(aciertaEscrita(f('row'), '')).toBe(false);
  });
  it('beneficial for y beneficial to; con y sin paréntesis', () => {
    for (const s of ['beneficial for', 'beneficial to', 'beneficial for / to']) expect(aciertaEscrita(f('beneficial for / to'), s)).toBe(true);
    for (const s of ['discourage from', 'discourage someone from']) expect(aciertaEscrita(f('discourage (someone) from'), s)).toBe(true);
    for (const s of ['late for', 'be late for']) expect(aciertaEscrita(f('(be) late for'), s)).toBe(true);
    expect(aciertaEscrita(f('envy (n)'), 'envy')).toBe(true);
  });
  it('lo que se oye, escrito tal cual, siempre vale', () => {
    for (const p of V.palabras) expect(aciertaEscrita(p, p.dice), p.id).toBe(true);
  });
});

describe('progreso y rondas', () => {
  beforeEach(() => {
    const m = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
  });
  it('cada alumno lo suyo, y la repetida cuenta en sus listas', () => {
    apuntar('a', 'aim for', true);
    expect(leerTarjetas('b')).toEqual({});
    for (const l of V.listas) expect(progreso(l.palabras, leerTarjetas('a')).vistas, l.id).toBe(f('aim for').listas.includes(l.id) ? 1 : 0);
  });
  it('lo guardado roto no rompe nada', () => {
    localStorage.setItem('english-lab.vocabulario:a', '{"row":null,"tear":{"caja":"x"}}');
    expect(leerTarjetas('a')).toEqual({});
  });
  it('cajas: fallar vuelve mañana; acertar el mismo día no la da por aprendida', () => {
    let t = responder(undefined, true, '2026-12-07');
    for (let i = 0; i < 10; i++) t = responder(t, true, '2026-12-07');
    expect(t.caja).toBe(1);
    expect(responder(t, false, '2026-12-07')).toMatchObject({ caja: 0, proxima: '2026-12-08' });
    let hoy = '2026-12-07';
    let n = 0;
    while (t.caja < 5 && n++ < 10) { hoy = t.proxima; t = responder(t, true, hoy); }
    expect(t.caja).toBe(5);
  });
  it('aunque haya 100 repasos pendientes, media ronda es nueva', () => {
    const t: Tarjetas = Object.fromEntries(V.palabras.slice(0, 100).map((p) => [p.id, { caja: 0, proxima: '2026-01-01', ultima: '2026-01-01', fallos: 3, aciertos: 0 }]));
    for (const j of JUEGOS) {
      const r = palabrasDeRonda(j.id, V.palabras, t, '2026-12-07', semilla(5));
      const quedan = V.palabras.filter((p) => !t[p.id] && sirve(j.id, p)).length;
      expect(r.filter((p) => !t[p.id]).length, j.id).toBeGreaterThanOrEqual(Math.min(quedan, Math.ceil(r.length / 2)));
      expect(new Set(r).size).toBe(r.length);
    }
  });
  it('toda palabra sale en varios juegos', () => {
    for (const p of V.palabras) expect(JUEGOS.filter((j) => sirve(j.id, p)).length, p.id).toBeGreaterThanOrEqual(8);
  });
});

describe('ronda del día', () => {
  it('lleva diez palabras distintas, cada una en un juego que le sirve, y acaba escribiendo', () => {
    for (let k = 0; k < 60; k++) {
      const pasos = rondaDelDia(V.palabras, {});
      expect(pasos).toHaveLength(10);
      expect(new Set(pasos.map((x) => x.p.id)).size).toBe(10);
      for (const x of pasos) expect(sirve(x.juego, x.p)).toBe(true);
      expect(pasos.slice(-2).every((x) => x.juego === 'dictado')).toBe(true);
    }
  });
});

describe('barajar', () => {
  it('barajar no pierde nada', () => expect(barajar([1, 2, 3], semilla(1)).sort()).toEqual([1, 2, 3]));
});

describe('la escalada', () => {
  const seis = V.palabras.slice(0, 6);
  const jugar = (respuestas: boolean[]) => respuestas.reduce(pasoEscalada, empezarEscalada(seis));
  it('cada acierto sube un paso y cada fallo baja uno', () => {
    expect(jugar([true, true, true]).altura).toBe(3);
    expect(jugar([true, true, true, false]).altura).toBe(2);
    expect(jugar([false, false]).altura).toBe(0);
  });
  it('nunca baja del último campamento', () => {
    const [primero, segundo] = CAMPAMENTOS;
    const hasta = (n: number) => Array<boolean>(n).fill(true);
    expect(jugar([...hasta(primero), false, false, false])).toMatchObject({ altura: primero, campamento: primero });
    expect(jugar([...hasta(primero + 2), false, false, false]).altura).toBe(primero);
    expect(jugar([...hasta(segundo), false, true, false, false])).toMatchObject({ altura: segundo, campamento: segundo });
    // Antes del primero no hay red: se puede volver a la salida.
    expect(jugar([...hasta(primero - 1), false, false, false, false]).altura).toBe(0);
  });
  it('la cima es el final y no se pasa de ella', () => {
    expect(jugar(Array<boolean>(CIMA).fill(true)).altura).toBe(CIMA);
    expect(jugar(Array<boolean>(CIMA + 3).fill(true)).altura).toBe(CIMA);
  });
  it('la fallada vuelve tres preguntas después y la acertada se va al final', () => {
    expect(jugar([false]).cola.map((p) => p.id)).toEqual([1, 2, 3, 0, 4, 5].map((i) => seis[i].id));
    expect(jugar([true]).cola.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 0].map((i) => seis[i].id));
    // Con pocas palabras tampoco se repite la misma dos veces seguidas ni se pierde ninguna.
    const dos = pasoEscalada(empezarEscalada(seis.slice(0, 2)), false);
    expect(dos.cola.map((p) => p.id)).toEqual([seis[1].id, seis[0].id]);
  });
  it('una ronda trae palabras de sobra para llegar arriba, y sin repetir', () => {
    const r = palabrasDeRonda('escalada', V.palabras, {}, '2026-12-14', semilla(7));
    expect(r.length).toBeGreaterThan(CIMA);
    expect(r.length).toBeLessThanOrEqual(40);
    expect(new Set(r).size).toBe(r.length);
  });
});

describe('True or false', () => {
  it('la mitad de las cartas dicen la verdad y las falsas llevan el significado de otra que no se confunde', { timeout: 240_000 }, () => {
    const azar = semilla(7);
    let verdades = 0;
    for (const p of V.palabras) {
      const c = cartaVerdad(p, azar);
      if (c.verdad) { verdades++; expect(c.es).toBe(primera(p)); continue; }
      const de = V.palabras.find((q) => primera(q) === c.es && !seConfunden(p, q));
      expect(de, `${p.id}: ${c.es}`).toBeDefined();
      expect(c.es).not.toBe(primera(p));
    }
    expect(verdades / V.palabras.length).toBeGreaterThan(0.35);
    expect(verdades / V.palabras.length).toBeLessThan(0.65);
  });
});

describe('Guess the word', () => {
  it('solo palabras sueltas de 4 a 9 letras, y hay bastantes', () => {
    const suyas = V.palabras.filter((p) => sirve('adivina', p));
    for (const p of suyas) expect(LETRAS_ADIVINA.test(p.dice)).toBe(true);
    expect(sirve('adivina', V.palabras.find((p) => p.dice.includes(' '))!)).toBe(false);
    expect(suyas.length).toBeGreaterThan(60);
  });
  it('colorea como Wordle, también con letras repetidas', () => {
    expect(colorear('deadline', 'deadline').every((c) => c === 'bien')).toBe(true);
    expect(colorear('brief', 'fibre')).toEqual(['otra', 'otra', 'otra', 'otra', 'otra']);
    // Solo hay una «e» en «brief»: la primera «e» del intento va en amarillo y las otras dos en gris.
    expect(colorear('brief', 'eerie')).toEqual(['otra', 'no', 'otra', 'otra', 'no']);
    expect(colorear('apology', 'xxxxxxx')).toEqual(Array(7).fill('no'));
  });
});

describe('Four groups', () => {
  // En la lista de phrasal verbs no hay tablero: solo tiene phrasal verbs, que no se agrupan por partícula (ver motor).
  // En la de verbos irregulares tampoco: todo son verbos de una palabra.
  const listas = [['todas', V.palabras], ...V.listas.filter((l) => l.id !== 'phrasal-verbs' && l.id !== 'verbos-irregulares').map((l) => [l.id, l.palabras] as const)] as const;
  it('en las listas de phrasal verbs y de verbos irregulares no se puede jugar', () => {
    for (const id of ['phrasal-verbs', 'verbos-irregulares']) expect(montarGrupos(V.listas.find((l) => l.id === id)!.palabras, semilla(2)), id).toBeNull();
  });
  const ultima = (d: string) => d.toLowerCase().split(' ').at(-1)!;
  const resto = (d: string) => d.toLowerCase().split(' ').slice(0, -1).join(' ');
  it('en todas las listas sale un tablero de 16 casillas distintas, y cada una solo cabe en su grupo', { timeout: 240_000 }, () => {
    const clases = new Set<string>();
    for (const [nombre, palabras] of listas) {
      for (let n = 0; n < 40; n++) {
        const t = montarGrupos(palabras, semilla(n + 1));
        expect(t, nombre).not.toBeNull();
        clases.add(t!.tipo);
        const todas = t!.grupos.flatMap((g) => g.palabras);
        expect(t!.grupos.every((g) => g.palabras.length === 4)).toBe(true);
        expect(new Set(todas.map((p) => enTablero(t!, p))).size, nombre).toBe(16);
        for (const p of todas) expect(palabras).toContain(p);
        if (t!.tipo === 'finales') {
          // Mirado desde lo que ve el alumno: con esa casilla, en las listas solo existe la combinación de su grupo.
          const finales = t!.grupos.map((g) => g.titulo.slice(2));
          for (const g of t!.grupos) for (const p of g.palabras) {
            expect(enTablero(t!, p)).toBe(resto(p.dice));
            const existen = finales.filter((x) => V.palabras.some((q) => q.dice.toLowerCase() === `${enTablero(t!, p)} ${x}`));
            expect(existen, `${nombre}: ${p.dice} con ${finales.join(', ')}`).toEqual([ultima(p.dice)]);
            expect(enTablero(t!, p).split(' ').some((x) => finales.includes(x)), p.dice).toBe(false);
          }
        } else {
          const tipo: Record<string, string> = { Nouns: 'n', Verbs: 'v', Adjectives: 'adj', Expressions: 'exp', 'Phrasal verbs': 'pv', Adverbs: 'adv' };
          if (t!.tipo === 'usos') {
            for (const g of t!.grupos) for (const p of g.palabras) expect(usoConector(p.id)).toContain(g.titulo);
            continue;
          }
          for (const g of t!.grupos) for (const p of g.palabras) {
            expect(p.tipo).toBe(tipo[g.titulo]);
            expect(p.dice.includes(' ')).toBe(g.titulo === 'Expressions' || g.titulo === 'Phrasal verbs');
            expect(V.palabras.filter((q) => q.dice === p.dice).every((q) => q.tipo === p.tipo), p.dice).toBe(true);
          }
        }
      }
    }
    expect([...clases].sort()).toEqual(['finales', 'tipos', 'usos']);
  });
  it('con pocas palabras no se puede montar', () => expect(montarGrupos(V.palabras.slice(0, 6), semilla(1))).toBeNull());
  it('dice cuándo se ha quedado a una', () => {
    const g = montarGrupos(V.palabras, semilla(3))!.grupos;
    expect(cercania(g, [...g[0].palabras.slice(0, 3), g[1].palabras[0]])).toBe(3);
    expect(cercania(g, g[2].palabras)).toBe(4);
  });
});

describe('verbos irregulares', () => {
  const irregulares = V.listas.find((l) => l.id === 'verbos-irregulares')!;

  it('la lista entra entera, cada verbo con pasado y participio', () => {
    expect(irregulares.palabras.length).toBeGreaterThanOrEqual(140);
    expect(irregulares.palabras.every((p) => p.formas?.length === 2 && p.formas.every((x) => x.trim() !== ''))).toBe(true);
    expect(f('go').formas).toEqual(['went', 'gone']);
  });

  it('forgive y quit siguen siendo las de las unidades, ahora con sus formas', () => {
    expect(f('forgive').listas).toEqual(expect.arrayContaining(['unidad-4', 'verbos-irregulares']));
    expect(f('forgive').formas).toEqual(['forgave', 'forgiven']);
    expect(f('quit').formas).toEqual(['quit', 'quit']);
    // tear sigue siendo «lágrima»: el verbo no se mete (se pronuncia distinto y comparte audio).
    expect(f('tear').formas).toBeUndefined();
  });

  it('cada frase tapa una de sus tres formas', () => {
    const mal = irregulares.palabras.filter((p) => ![p.dice, ...p.formas!.flatMap(variantes)].includes(tapada(p)));
    expect(mal.map((p) => p.id)).toEqual([]);
  });

  it('formas mal escritas: error', () => {
    const v = leerListas(['# id: x\nfoo | v | algo | a thing | A [foo] here. | formas:fooed']);
    expect(v.errores.join()).toMatch(/formas mal escritas/);
  });

  it('acepta cualquiera de las variantes y dice cuál falla', () => {
    expect(aciertaFormas(f('burn'), 'burned', ' Burnt ')).toEqual({ pasado: true, participio: true });
    expect(aciertaFormas(f('go'), 'went', 'went')).toEqual({ pasado: true, participio: false });
    expect(aciertaFormas(f('be'), 'were', 'been')).toEqual({ pasado: true, participio: true });
  });

  it('«Complete the sentence»: una sola buena, sin repetidas', () => {
    for (const p of irregulares.palabras) {
      const o = opcionesFormas(p);
      expect(new Set(o).size, p.id).toBe(o.length);
      expect(o.filter((x) => x === tapada(p)), p.id).toHaveLength(1);
      expect(o.length, p.id).toBe(4);
    }
    expect(['go', 'be', 'run', 'make', 'lie', 'quit', 'begin', 'eat', 'see'].map(conIng)).toEqual(['going', 'being', 'running', 'making', 'lying', 'quitting', 'beginning', 'eating', 'seeing']);
    expect(opcionesFormas(f('go'))).toEqual(expect.arrayContaining(['went', 'goed']));
  });

  it('Three forms solo con verbos irregulares, y sale en la ronda del día', () => {
    expect(sirve('formas', f('go'))).toBe(true);
    expect(sirve('formas', f('attach'))).toBe(false);
    const pasos = rondaDelDia(irregulares.palabras, {});
    expect(pasos.some((x) => x.juego === 'formas')).toBe(true);
  });

  it('solo salen en su lista: ni en «All» ni como opción falsa de otras palabras', () => {
    expect(irregulares.aparte).toBe(true);
    expect(V.general).not.toContain(f('go'));
    expect(V.general).toContain(f('forgive'));
    const soloVerbos = new Set(irregulares.palabras.filter((p) => !V.general.includes(p)));
    for (const p of V.general.slice(0, 80)) expect(distractores(p).some((q) => soloVerbos.has(q)), p.id).toBe(false);
    expect(distractores(f('go')).every((q) => q.formas)).toBe(true);
  });

  it('jugando los verbos irregulares, forgive y quit sacan otros verbos', () => {
    for (const id of ['forgive', 'quit']) {
      expect(distractores(f(id), vecinas(f(id), V, irregulares)).every((q) => irregulares.palabras.includes(q)), id).toBe(true);
    }
  });

  it('todos los verbos nuevos tienen audio', () => {
    const faltan = irregulares.palabras.filter((p) => !existsSync(`public/vocab/${nombreAudio(p)}.mp3`));
    expect(faltan.map((p) => p.id)).toEqual([]);
  });
});

describe('Word rain', () => {
  it('cada vez caen más deprisa, con un tope', () => {
    expect(ritmoLluvia(1).cae).toBeLessThan(ritmoLluvia(0).cae);
    expect(ritmoLluvia(1).cada).toBeLessThan(ritmoLluvia(0).cada);
    expect(ritmoLluvia(100)).toEqual({ cae: 6500, cada: 1900 });
  });
  it('un sinónimo con la misma traducción también acierta', () => {
    const g = { p: f('nonetheless'), y: 1 };
    expect(gotaAcertada([g], 'nevertheless')).toBe(g);
    expect(gotaAcertada([g], 'therefore')).toBeUndefined();
  });
  it('un sinónimo a medias de otra respuesta no se lleva la gota', () => {
    const tambien = { p: f('also'), y: 2 };
    const asi = { p: f('as well as'), y: 1 };
    expect(gotaAcertada([tambien, asi], 'as well')).toBeUndefined();
    expect(gotaAcertada([tambien, asi], 'as well as')).toBe(asi);
    expect(gotaAcertada([tambien], 'as well')).toBe(tambien);
  });
  it('no suelta a la vez dos que se confunden', () => {
    const a = V.palabras.find((p) => V.palabras.some((q) => q !== p && seConfunden(p, q)))!;
    const b = V.palabras.find((q) => q !== a && seConfunden(a, q))!;
    expect(caeSola(b, [a])).toBe(false);
    expect(caeSola(b, [])).toBe(true);
  });
  it('lo escrito se lleva la gota que acierta, la más baja si hay dos', () => {
    const p = V.palabras.find((x) => x.dice === 'deadline')!;
    const q = V.palabras.find((x) => x.dice === 'brief')!;
    const gotas = [{ p, y: 0.2, id: 1 }, { p: q, y: 0.5, id: 2 }, { p, y: 0.7, id: 3 }];
    expect(gotaAcertada(gotas, 'Deadline ')?.id).toBe(3);
    expect(gotaAcertada(gotas, 'brie')).toBeUndefined();
  });
});

describe('«Complete the sentence»: la forma que pide la frase', () => {
  const todas = V.general.filter((p) => !p.formas);
  it('cuatro distintas, con la que falta de verdad, y ninguna falsa significa lo mismo', { timeout: 60_000 }, () => {
    const azar = semilla(23);
    for (const p of todas) {
      const o = opcionesFrase(p, azar);
      expect(new Set(o.map(normaliza)).size, p.id).toBe(4);
      expect(o.filter((x) => x === respuesta(p)), p.id).toHaveLength(1);
      if (p.frase.split('[').length === 2) expect(normaliza(p.frase.replace(/\[[^\]]+\]/, respuesta(p))), p.id).toBe(normaliza(fraseEntera(p)));
    }
  });
  it('approached sale con otros pasados, no con infinitivos', () => {
    for (let i = 1; i < 20; i++) for (const o of opcionesFrase(f('approach'), semilla(i))) expect(o).not.toBe('approach');
    expect(respuesta(f('approach'))).toBe('approached');
  });
  it('el artículo no delata la respuesta', () => {
    for (const p of todas) expect(fraseConHueco(p), p.id).not.toMatch(/(?<!\/)\ban? _____/i);
  });
});
