import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CHARLAS, PREGUNTAS_CHARLA } from './charlas';
import { SITIOS } from './datos';
import { apuntarOido, apuntarSello, escritoBien, hayJuego, JUEGOS_ACENTO, juegoDeRonda, leerOido, leerSellos, masConfundidos, montarPartida, NIVELES_OIDO, POR_PARTIDA, subirOido } from './motor';
import { archivoDeVoz, COMUNES, comunesDe, muestraDeVoz, primeraDe, SONIDO_CON_VOZ, VOCES, vocesDe } from './voces';

beforeEach(() => {
  const m = new Map<string, string>();
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v), removeItem: (k: string) => m.delete(k) });
});

// Azar fijo para que las pruebas repitan siempre lo mismo.
const semilla = (n: number) => () => { n = (n * 9301 + 49297) % 233280; return n / 233280; };

describe('datos de los acentos', () => {
  it('quince sitios con todo lo que pidió Adam: sonidos, gramática, palabras y frases', () => {
    expect(SITIOS.map((s) => s.id)).toEqual(['ny', 'bir', 'man', 'dub', 'aus', 'edi', 'bel', 'new', 'car', 'can', 'ind', 'zaf', 'nzl', 'sgp', 'phl']);
    for (const s of SITIOS) {
      expect(s.sonidos.length, s.nombre).toBeGreaterThanOrEqual(4);
      expect(s.gramatica.length, s.nombre).toBeGreaterThanOrEqual(2);
      expect(s.palabras.length, s.nombre).toBeGreaterThanOrEqual(10);
      expect(s.frases.length, s.nombre).toBeGreaterThanOrEqual(6);
      expect(s.muestras.length, s.nombre).toBeGreaterThanOrEqual(3);
    }
  });

  it('ningún id repetido', () => {
    const ids = SITIOS.flatMap((s) => [...s.sonidos.map((x) => x.id), ...s.gramatica.map((x) => x.id), ...s.muestras.map((x) => x.id)]);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('las trampas nunca son la respuesta buena', () => {
    for (const s of SITIOS) {
      for (const son of s.sonidos) for (const e of son.ejemplos) expect(e.trampas, `${s.id} ${e.palabra}`).not.toContain(e.suena);
      for (const g of s.gramatica) for (const e of g.ejemplos) expect(e.trampas, e.local).not.toContain(e.estandar);
    }
  });

  it('cada grabación existe en public/ y lleva autor, licencia libre y enlace', () => {
    for (const m of SITIOS.flatMap((s) => s.muestras)) {
      expect(existsSync(`public/${m.archivo}`), m.archivo).toBe(true);
      expect(m.autor && m.enlace.startsWith('https://')).toBeTruthy();
      expect(m.licencia).toMatch(/^CC(0| BY(-SA)? \d\.\d)$/);
    }
  });

  it('«también» solo nombra otros sitios que existen', () => {
    const ids = SITIOS.map((s) => s.id);
    for (const s of SITIOS) for (const x of [...s.palabras, ...s.frases]) for (const t of x.tambien ?? []) { expect(ids).toContain(t); expect(t).not.toBe(s.id); }
  });
});

describe('partidas', () => {
  const casos = JUEGOS_ACENTO.flatMap((j) => (j.mezcla ? [null] : [null, ...SITIOS.map((s) => s.id).filter((s) => hayJuego(j.id, s))]).map((sitio) => ({ juego: j.id, sitio })));

  it.each(casos)('$juego en $sitio: preguntas válidas, sin repetir', ({ juego, sitio }) => {
    for (let n = 1; n <= 20; n++) {
      const ps = montarPartida(juego, sitio, semilla(n));
      expect(ps.length).toBeGreaterThan(0);
      expect(ps.length).toBeLessThanOrEqual(POR_PARTIDA);
      expect(new Set(ps.map((p) => p.clave)).size).toBe(ps.length);
      for (const p of ps) {
        if (p.escribir) { expect(escritoBien(p, p.escribir.entera ? [p.buena] : p.escribir.huecos), p.clave).toBe(true); continue; }
        expect(p.opciones).toContain(p.buena);
        expect(p.opciones.length).toBeGreaterThanOrEqual(juego === 'oido' ? 2 : 3);
        expect(new Set(p.opciones).size).toBe(p.opciones.length);
        if (sitio) expect(p.sitio).toBe(sitio);
      }
    }
  });

  it('«Who said it?» no pone de trampa un sitio donde también se dice', () => {
    for (let n = 1; n <= 50; n++) {
      for (const p of montarPartida('quien', null, semilla(n))) {
        if (p.enunciado.includes('our kid') || p.enunciado.includes('Our kid')) expect(p.opciones.filter((o) => o === 'Birmingham' || o === 'Manchester')).toHaveLength(1);
      }
    }
  });

  it('«Where’s this from?» siempre trae su grabación', () => {
    for (const p of montarPartida('donde', null, semilla(3))) expect(p.muestra?.archivo).toMatch(/^acentos\//);
  });

  it('el nombre para la clasificación cabe en 20 letras y no es de gramática', () => {
    for (const { juego, sitio } of casos) {
      const id = juegoDeRonda(juego, sitio);
      expect(id.length).toBeLessThanOrEqual(20);
      expect(id.startsWith('g-')).toBe(false);
    }
  });
});

describe('sellos', () => {
  it('se gana con el 80 % jugando en un sitio, una sola vez', () => {
    expect(apuntarSello('a', 'dub', 6, 8)).toEqual({ sellos: [], nuevo: false });
    expect(apuntarSello('a', 'dub', 7, 8)).toEqual({ sellos: ['dub'], nuevo: true });
    expect(apuntarSello('a', 'dub', 8, 8).nuevo).toBe(false);
    expect(apuntarSello('a', null, 8, 8).nuevo).toBe(false);
    apuntarSello('a', 'ny', 8, 8);
    expect(leerSellos('a')).toEqual(['ny', 'dub']);
    expect(leerSellos('b')).toEqual([]);
  });

  it('aguanta datos rotos', () => {
    localStorage.setItem('english-lab.acentos:a', '{roto');
    expect(leerSellos('a')).toEqual([]);
    localStorage.setItem('english-lab.acentos:a', '["dub","xx"]');
    expect(leerSellos('a')).toEqual(['dub']);
  });
});

describe('voces que leen las mismas frases', () => {
  it('cada voz tiene su audio de cada frase, y cada sitio al menos una voz', () => {
    for (const v of VOCES) for (const n of [...comunesDe(v).map((f) => f.n), ...v.propias.map(([m]) => m)]) expect(existsSync(`public/${archivoDeVoz(v.id, n)}`), `${v.id} ${n}`).toBe(true);
    for (const s of SITIOS) expect(vocesDe(s.id).length, s.nombre).toBeGreaterThan(0);
  });

  it('cada frase común dice en qué fijarse en cada sitio que la leyó, con una palabra que está en la frase', () => {
    for (const f of COMUNES) for (const s of SITIOS.filter((x) => vocesDe(x.id).some((v) => comunesDe(v).includes(f)))) { expect(f.clave[s.id], `${f.n} ${s.id}`).toBeTruthy(); expect(f.texto).toContain(f.clave[s.id]![0]); }
  });

  it('cada voz lleva el crédito de donde salió y ninguna frase propia pisa el número de una común', () => {
    for (const v of VOCES) {
      for (const [n] of v.propias) expect(COMUNES.some((f) => f.n === n), `${v.id} ${n}`).toBe(false);
      expect(muestraDeVoz(v, v.propias[0][0], '').licencia, v.id).toBe(v.cv ? 'CC0' : 'CC BY 4.0');
    }
    for (const s of SITIOS) { const m = primeraDe(s.id, s.nombre); expect(m.texto, s.nombre).toBeTruthy(); expect(existsSync(`public/${m.archivo}`), s.nombre).toBe(true); }
  });

  it('los sonidos con voz existen y su palabra está en la frase', () => {
    const ids = SITIOS.flatMap((s) => s.sonidos.map((x) => x.id));
    for (const [id, v] of Object.entries(SONIDO_CON_VOZ)) {
      expect(ids).toContain(id);
      expect(id.startsWith(v.contra)).toBe(false);
      expect(COMUNES.find((f) => f.n === v.n)?.texto).toContain(v.palabra);
      for (const s of [id.split('-')[0], v.contra]) expect(vocesDe(s as typeof v.contra)[0].faltan ?? [], id).not.toContain(v.n);
    }
  });
});

describe('Canadá y Nueva York suenan casi igual', () => {
  it('al escuchar, uno nunca es la trampa del otro', () => {
    for (let n = 1; n <= 60; n++) {
      for (const p of [...montarPartida('donde', null, semilla(n)), ...montarPartida('oido', null, semilla(n), { nivel: NIVELES_OIDO.length, confunde: {} })]) if (p.buena === 'Canada' || p.buena === 'New York') expect(p.opciones.includes('Canada') && p.opciones.includes('New York'), p.clave).toBe(false);
      for (const p of montarPartida('distinto', null, semilla(n))) { const s = p.voces!.map((m) => m.id.split('-')[0]); expect(s.includes('can') && s.includes('ny')).toBe(false); }
    }
  });
});

describe('«Odd one out»', () => {
  it('dos del mismo sitio y una de otro, la misma frase, y el sexo de la voz no da la respuesta', () => {
    for (let n = 1; n <= 60; n++) for (const sitio of [null, ...SITIOS.map((s) => s.id).filter((s) => hayJuego('distinto', s))]) for (const p of montarPartida('distinto', sitio, semilla(n))) {
      const ids = p.voces!.map((m) => VOCES.find((v) => m.id.startsWith(`${v.id}-`))!);
      const rara = ids[p.opciones.indexOf(p.buena)];
      const otras = ids.filter((v) => v !== rara);
      expect(otras).toHaveLength(2);
      expect(otras[0].sitio).toBe(otras[1].sitio);
      expect(rara.sitio).not.toBe(otras[0].sitio);
      expect(otras.some((v) => v.sexo === rara.sexo)).toBe(true);
      expect(new Set(p.voces!.map((m) => m.texto)).size).toBe(1);
      if (sitio) expect(ids.some((v) => v.sitio === sitio)).toBe(true);
    }
  }, 30000);
});

describe('«Write what you hear»', () => {
  it('huecos primero y dos frases enteras al final; mayúsculas, signos y apóstrofos dan igual', () => {
    for (let n = 1; n <= 40; n++) {
      const ps = montarPartida('escribe', null, semilla(n));
      expect(ps).toHaveLength(POR_PARTIDA);
      expect(ps.map((p) => p.escribir!.entera)).toEqual([false, false, false, false, false, false, true, true]);
      for (const p of ps.slice(0, 6)) {
        expect(p.enunciado.match(/____/g)).toHaveLength(2);
        expect(p.escribir!.huecos).toHaveLength(2);
        expect(escritoBien(p, p.escribir!.huecos.map((h) => ` ${h.toUpperCase()}. `))).toBe(true);
        expect(escritoBien(p, [...p.escribir!.huecos].reverse())).toBe(false);
        expect(escritoBien(p, ['', ''])).toBe(false);
      }
      for (const p of ps.slice(6)) {
        expect(escritoBien(p, [p.buena.replace(/’/g, "'").toLowerCase()])).toBe(true);
        expect(escritoBien(p, [''])).toBe(false);
        expect(escritoBien(p, ['something completely different'])).toBe(false);
      }
    }
  });
});

describe('«Real talk»', () => {
  it('cada pregunta tiene su grabación, y cada charla su pregunta', () => {
    const muestras = [...CHARLAS, ...SITIOS.flatMap((s) => s.muestras)];
    for (const p of PREGUNTAS_CHARLA) { const m = muestras.find((x) => x.id === p.muestra); expect(m, p.muestra).toBeTruthy(); expect(existsSync(`public/${m!.archivo}`)).toBe(true); }
    for (const c of CHARLAS) expect(PREGUNTAS_CHARLA.some((p) => p.muestra === c.id), c.id).toBe(true);
    expect(hayJuego('charla', 'dub')).toBe(true);
    expect(hayJuego('charla', 'ny')).toBe(false);
    expect(hayJuego('escribe', 'ny')).toBe(true);
    expect(hayJuego('distinto', 'ny')).toBe(true);
    for (const s of ['sgp', 'phl'] as const) { expect(hayJuego('distinto', s)).toBe(false); expect(hayJuego('escribe', s)).toBe(true); }
  });
});

describe('«Train your ear»', () => {
  it('cada nivel usa solo sus sitios; sube con el 80 % de una partida entera', () => {
    NIVELES_OIDO.forEach((ids, i) => {
      for (let n = 1; n <= 30; n++) for (const p of montarPartida('oido', null, semilla(n), { nivel: i + 1, confunde: {} })) for (const o of p.opciones) expect(ids.map((x) => SITIOS.find((s) => s.id === x)!.nombre)).toContain(o);
    });
    expect(subirOido('a', 6, 8)).toEqual({ nivel: 1, sube: false });
    expect(subirOido('a', 3, 3)).toEqual({ nivel: 1, sube: false });
    expect(subirOido('a', 7, 8)).toEqual({ nivel: 2, sube: true });
    for (let i = 0; i < 9; i++) subirOido('a', 8, 8);
    expect(leerOido('a').nivel).toBe(NIVELES_OIDO.length);
    expect(leerOido('b').nivel).toBe(1);
  });

  it('recuerda lo que confunde, lo pregunta más y lo olvida al acertar', () => {
    apuntarOido('a', 'man', 'bir');
    expect(masConfundidos(leerOido('a'))).toBeNull();
    apuntarOido('a', 'bir', 'man');
    expect(masConfundidos(leerOido('a'))!.map((s) => s.id).sort()).toEqual(['bir', 'man']);
    for (let n = 1; n <= 20; n++) {
      const ps = montarPartida('oido', null, semilla(n), { nivel: 5, confunde: { 'bir|man': 2 } }).filter((p) => p.sitio === 'bir' || p.sitio === 'man');
      expect(ps.length).toBeGreaterThanOrEqual(3);
      for (const p of ps) expect(p.opciones).toEqual(expect.arrayContaining(['Birmingham', 'Manchester']));
    }
    for (let i = 0; i < 4; i++) apuntarOido('a', 'man', 'man');
    expect(leerOido('a').confunde).toEqual({});
  });

  it('aguanta datos rotos', () => {
    for (const roto of ['{roto', 'null', '[]', '{"nivel":99,"confunde":{"x|y":3,"ny|edi":"a"}}']) {
      localStorage.setItem('english-lab.acentos-oido:a', roto);
      expect(leerOido('a').nivel).toBeGreaterThanOrEqual(1);
      expect(leerOido('a').nivel).toBeLessThanOrEqual(NIVELES_OIDO.length);
      expect(leerOido('a').confunde).toEqual({});
    }
  });
});
