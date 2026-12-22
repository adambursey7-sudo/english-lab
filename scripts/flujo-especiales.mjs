// Los ocho juegos «especiales» con cada tipo de lista, en un móvil de 390 px (loop «Revisión total», bloque 2): Match up,
// Memory, Beat the clock, The climb, True or false?, Guess the word, Four groups y Word rain, con unidad 4, phrasal verbs,
// preposiciones, conectores, verbos irregulares y una de frecuencia. De cada pareja, una partida acertando y otra
// fallando. Mira que el juego termine, que la nota cuadre con lo que se hizo, que no haya errores y que lo practicado suba.
// Arranca él solo un servidor de entregas con datos de mentira y la app en desarrollo (puertos 4691 y 5691).
// Uso: node scripts/flujo-especiales.mjs [juego,juego…] [lista,lista…]     (PLAYWRIGHT_CORE = carpeta de playwright-core)
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fichaPin, guardarPines } from '../servidor/pines.mjs';

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_CORE);
const PUERTO = Number(process.env.FLUJO_PUERTO ?? 4691);
const API = `http://127.0.0.1:${PUERTO}`;
const APP = `http://127.0.0.1:${PUERTO + 1000}`;
const JUEGOS = (process.argv[2] ?? 'emparejar,parejas,verdad,escalada,adivina,grupos,lluvia,contrarreloj').split(',');
const LISTAS = (process.argv[3] ?? 'unidad-4,phrasal-verbs,preposiciones,conectores,verbos-irregulares,frecuencia-3500').split(',');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
let fallos = 0;
const resultados = [];
const prueba = (nombre, ok, detalle = '') => { if (!ok) fallos++; console.log(`${ok ? '✔' : '✘'} ${nombre}${detalle ? ' — ' + detalle : ''}`); return ok; };

const dir = mkdtempSync(join(tmpdir(), 'elab-especiales-'));
mkdirSync(join(dir, 'datos'), { recursive: true });
const alumnos = [...readFileSync('src/motor/perfiles.ts', 'utf8').matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1]);
guardarPines(join(dir, 'datos'), Object.fromEntries(alumnos.map((id) => [id, fichaPin(id, '1234')])));
const procesos = [
  spawn(process.execPath, ['servidor/servidor.mjs'], { env: { ...process.env, PUERTO: String(PUERTO), ENTREGAS_DIR: join(dir, 'datos'), ORIGENES_EXTRA: APP, DICCIONARIO_PRUEBA: '1' }, stdio: 'ignore' }),
  spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', String(PUERTO + 1000), '--strictPort'], { env: { ...process.env, VITE_URL_SERVIDOR: API }, stdio: 'ignore' }),
];
const acabar = (codigo) => { for (const p of procesos) p.kill(); process.exit(codigo); };
process.on('unhandledRejection', (e) => { console.error(e); acabar(1); });
for (const u of [`${API}/api/ping`, APP]) for (let i = 0; i < 80; i++) { try { if ((await fetch(u)).ok) break; } catch { /* aún no */ } await espera(250); }

const navegador = await chromium.launch({ channel: 'chrome', headless: true });
const c = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
await c.addInitScript(() => localStorage.setItem('english-lab.sesion', 'aroa:1234'));
const p = await c.newPage();
const errores = [];
p.on('pageerror', (e) => errores.push(e.message));
await p.goto(APP, { waitUntil: 'domcontentloaded' });
await p.getByRole('button', { name: /saltar/i }).first().click({ timeout: 8000 }).catch(() => {});
await p.waitForSelector('.contenido.inicio', { timeout: 20000 });
const nombres = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return { listas: Object.fromEntries(VOCABULARIO.listas.map((l) => [l.id, [l.fila, l.corto]])), juegos: Object.fromEntries(m.JUEGOS.map((g) => [g.id, g.titulo])) }; });
// En la página: de un texto en español (lo que se ve), las palabras inglesas que le corresponden.
const deEspanol = (es) => p.evaluate(async (es) => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.palabras.filter((q) => m.primera(q) === es).map((q) => q.dice); }, es);

const aLaSala = async () => {
  if ((await p.locator('.voc-tipos').count()) === 0) {
    const atras = p.getByRole('button', { name: 'Back', exact: true });
    if (await atras.count()) await atras.click(); else await p.locator('nav button', { hasText: 'Games' }).click();
  }
  await p.waitForSelector('.voc-tipos');
};
const elegirLista = async (id) => {
  await aLaSala();
  if ((await p.locator('.voc-listas').count()) === 0) await p.locator('.voc-lista-actual').click();
  const [fila, corto] = nombres.listas[id];
  await p.getByRole('group', { name: fila === 'everyday' ? 'Everyday words' : 'Your course' }).getByRole('button', { name: corto.replace(/^Everyday /, ''), exact: true }).first().click();
};
const tarjetaDe = (titulo) => p.locator('.lista .tarjeta', { has: p.getByText(titulo, { exact: true }) });
const abrirJuego = async (titulo) => {
  await aLaSala();
  for (let i = 0; i < await p.locator('.voc-tipos button').count(); i++) {
    await p.locator('.voc-tipos button').nth(i).click();
    if (await tarjetaDe(titulo).count()) { if (await tarjetaDe(titulo).isDisabled()) return false; await tarjetaDe(titulo).click(); await p.waitForSelector('.voc-juego'); return true; }
    await p.getByRole('button', { name: 'Back', exact: true }).click();
  }
  throw new Error(`No encuentro el juego ${titulo}`);
};
const practicadas = async () => Number((await p.locator('.voc-mi-progreso').innerText()).match(/practised (\d+)/)?.[1] ?? NaN);
const terminar = async () => { const b = p.locator('.voc-juego > .btn'); if (await b.count()) await b.last().click(); await p.waitForSelector('.nota-grande', { timeout: 8000 }).catch(() => {}); };

const JUGAR = {
  async emparejar(bien) {
    const en = p.locator('.voc-columna').nth(0).locator('button');
    const es = p.locator('.voc-columna').nth(1).locator('button');
    const textos = await es.allInnerTexts();
    for (const [i, t] of (await en.allInnerTexts()).entries()) {
      const buenas = await p.evaluate(async (t) => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.palabras.filter((q) => q.dice === t).map((q) => m.primera(q)); }, t);
      const k = textos.findIndex((x, j) => buenas.includes(x) && !(textos[j] === null));
      const mala = textos.findIndex((x, j) => x !== null && j !== k);
      if (!bien && mala >= 0) { await en.nth(i).click(); await es.nth(mala).click(); await espera(500); }
      await en.nth(i).click(); await es.nth(k).click(); textos[k] = null;
    }
    return `${await p.locator('.voc-respuesta').innerText().catch(() => '')}`;
  },
  async parejas(bien) {
    // Juega con memoria perfecta: si ya vio la pareja, la levanta; si no, levanta otra sin ver. Fallando, levanta a propósito una que ya vio y no es.
    const cartas = p.locator('.voc-carta');
    const n = await cartas.count();
    const pares = await p.evaluate(async () => { const { VOCABULARIO } = await import('/src/vocabulario/datos.ts'); const m = await import('/src/vocabulario/motor.ts'); return VOCABULARIO.palabras.map((q) => [q.dice, m.primera(q)]); });
    const visto = [];
    const hecha = async (k) => (await cartas.nth(k).getAttribute('class')).includes(' ok');
    const abrir = async (k) => { await cartas.nth(k).click(); visto[k] = await cartas.nth(k).innerText(); };
    const son = (x, y) => pares.some(([a, b]) => (a === x && b === y) || (b === x && a === y));
    for (let vuelta = 0; vuelta < 3 * n; vuelta++) {
      const libres = []; for (let k = 0; k < n; k++) if (!(await hecha(k))) libres.push(k);
      if (!libres.length) break;
      const i = libres.find((k) => visto[k] === undefined) ?? libres[0];
      await abrir(i);
      const pareja = libres.find((k) => k !== i && visto[k] !== undefined && son(visto[i], visto[k]));
      const mala = libres.find((k) => k !== i && visto[k] !== undefined && !son(visto[i], visto[k]));
      if (!bien && mala !== undefined && pareja !== undefined) { await abrir(mala); await espera(1250); await abrir(i); }
      const j = pareja ?? libres.find((k) => k !== i && visto[k] === undefined) ?? libres.find((k) => k !== i);
      await abrir(j);
      await espera(son(visto[i], visto[j]) ? 150 : 1250);
    }
    return '';
  },
  async verdad(bien) {
    for (let i = 0; i < 40 && (await p.locator('.voc-vf').count()); i++) {
      await p.waitForSelector('.voc-vf .btn:not(:disabled)', { timeout: 5000 }).catch(() => {});
      if (!(await p.locator('.voc-vf .btn:not(:disabled)').count())) break;
      await p.evaluate(async (bien) => {
        const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
        const m = await import('/src/vocabulario/motor.ts');
        const en = document.querySelector('.voc-verdad .voc-grande').textContent;
        const es = document.querySelector('.voc-verdad .voc-significado').textContent.replace(/^= /, '');
        const cierto = VOCABULARIO.palabras.some((q) => q.dice === en && m.primera(q) === es);
        document.querySelector(cierto === bien ? '.voc-cierto' : '.voc-falso').click();
      }, bien);
      await espera(900);
    }
    return await p.locator('.voc-respuesta').innerText().catch(() => '');
  },
  async escalada(bien) {
    for (let i = 0; i < (bien ? 40 : 10) && (await p.locator('.voc-opcion').count()); i++) {
      const es = await p.locator('.voc-significado').innerText();
      const buenas = await deEspanol(es);
      const ops = await p.locator('.voc-opcion').allInnerTexts();
      const k = ops.findIndex((o) => buenas.includes(o) === bien);
      await p.locator('.voc-opcion').nth(k).click();
      await p.waitForFunction(() => !document.querySelector('.voc-opcion:disabled'), null, { timeout: 5000 }).catch(() => {});
    }
    return await p.locator('.voc-respuesta, .voc-aviso').first().innerText().catch(() => '');
  },
  async adivina(bien) {
    for (let w = 0; w < 12 && (await p.locator('.voc-pista').count()); w++) {
      const o = await p.evaluate(async () => {
        const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
        const m = await import('/src/vocabulario/motor.ts');
        const es = document.querySelector('.voc-pista').textContent;
        const n = document.querySelector('.voc-fila-letras').children.length;
        return VOCABULARIO.palabras.find((q) => m.primera(q) === es && m.sirve('adivina', q) && q.dice.length === n)?.dice;
      });
      if (!o) return `no sé cuál es la palabra: ${await p.locator('.voc-pista').innerText()}`;
      const mala = [...o].reverse().join('') === o ? 'z'.repeat(o.length) : [...o].reverse().join('');
      for (let k = 0; k < (bien ? 1 : 6); k++) { await p.keyboard.type(bien ? o : mala); await p.keyboard.press('Enter'); }
      await p.waitForSelector('.voc-respuesta', { timeout: 4000 }).catch(() => {});
      const b = p.locator('.voc-juego > .btn');
      if ((await b.count()) && /Next/.test(await b.last().innerText())) await b.last().click(); else break;
    }
    return '';
  },
  async grupos(bien) {
    const g = await p.evaluate(async () => {
      const { VOCABULARIO } = await import('/src/vocabulario/datos.ts');
      const todas = VOCABULARIO.palabras;
      const casillas = [...document.querySelectorAll('.voc-casilla')].map((b) => b.textContent);
      const titulo = document.querySelector('.voc-marcador span').textContent;
      if (/ending/.test(titulo)) {
        const finales = (t) => todas.filter((q) => q.dice.toLowerCase().startsWith(`${t} `) && q.dice.split(' ').length === t.split(' ').length + 1).map((q) => q.dice.split(' ').at(-1));
        const de = Object.fromEntries(casillas.map((t) => [t, finales(t)]));
        const posibles = [...new Set(Object.values(de).flat())];
        const elegir = (desde, llevo) => {
          if (llevo.length === 4) return casillas.every((t) => de[t].filter((x) => llevo.includes(x)).length === 1) && llevo.every((x) => casillas.filter((t) => de[t].includes(x)).length === 4) ? llevo : null;
          for (let i = desde; i < posibles.length; i++) { const r = elegir(i + 1, [...llevo, posibles[i]]); if (r) return r; }
          return null;
        };
        const f = elegir(0, []);
        return f ? f.map((x) => casillas.filter((t) => de[t].includes(x))) : { error: `finales: ${casillas.join(', ')}` };
      }
      // Por función (conectores) o por tipo: lo que dice la propia app de cada palabra.
      const C = await import('/src/vocabulario/conectores.ts');
      const clase = (t) => { const q = todas.find((x) => x.dice === t); return C.conector(q.id)?.hace ?? `${q.tipo}${t.includes(' ') ? '+' : ''}`; };
      const grupos = Object.values(Object.groupBy(casillas, clase));
      return grupos.length === 4 && grupos.every((x) => x.length === 4) ? grupos : { error: `${titulo}: ${grupos.map((x) => x.join('/')).join(' | ')}` };
    });
    if (g.error) return `no sé resolverlo: ${g.error}`;
    const marcar = async (textos) => {
      for (const t of textos) await p.locator('.voc-casilla', { hasText: new RegExp(`^${t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
      await p.getByRole('button', { name: 'Submit' }).click(); await espera(300);
      const quitar = p.getByRole('button', { name: 'Deselect' });
      if (await quitar.isVisible() && await quitar.isEnabled()) await quitar.click();
    };
    if (bien) for (const grupo of g) await marcar(grupo);
    else for (let i = 0; i < 4; i++) await marcar([g[0][i], g[1][(i + 1) % 4], g[2][(i + 2) % 4], g[3][(i + 3) % 4]]);
    return await p.locator('.voc-respuesta').innerText().catch(() => '');
  },
  async lluvia(bien) {
    await p.getByRole('button', { name: 'Start', exact: true }).click();
    for (let i = 0; i < 600 && (await p.locator('.voc-respuesta').count()) === 0; i++) {
      if (!bien) { await espera(500); continue; }
      const t = await p.locator('.voc-gota:not(.caida)').first().innerText({ timeout: 300 }).catch(() => null);
      if (!t) { await espera(150); continue; }
      const cuadro = p.locator('.voc-escribir-lluvia input');
      for (const c2 of await deEspanol(t)) {
        if ((await cuadro.count()) === 0) break;
        await cuadro.fill(c2, { timeout: 2000 }).catch(() => {});
        if ((await cuadro.count()) === 0 || (await cuadro.inputValue({ timeout: 1000 }).catch(() => '')) === '') break;
      }
    }
    return await p.locator('.voc-respuesta').innerText().catch(() => '');
  },
  async contrarreloj(bien) {
    for (let i = 0; i < 200 && (await p.locator('.voc-opcion').count()); i++) {
      const es = await p.locator('.voc-significado').innerText().catch(() => null);
      if (es === null) break;
      const buenas = await deEspanol(es);
      const ops = await p.locator('.voc-opcion').allInnerTexts();
      const k = ops.findIndex((o) => buenas.includes(o) === bien);
      if (k < 0) return `sin opción ${bien ? 'buena' : 'mala'}: ${es} · ${ops.join(', ')}`;
      await p.locator('.voc-opcion').nth(k).click({ timeout: 2000 }).catch(() => {});
      await espera(bien ? 260 : 1050);
    }
    await p.waitForSelector('.voc-respuesta', { timeout: 65000 });
    return await p.locator('.voc-respuesta').innerText();
  },
};

await p.locator('nav button', { hasText: 'Games' }).click();
for (const lista of LISTAS) {
  await elegirLista(lista);
  for (const juego of JUEGOS) {
    const titulo = nombres.juegos[juego];
    for (const bien of [true, false]) {
      await aLaSala();
      const antes = await practicadas();
      if (!(await abrirJuego(titulo))) { if (bien) console.log(`· ${titulo} con ${lista}: no se juega (apagado)`); break; }
      const errAntes = errores.length;
      let dice = '';
      try { dice = (await JUGAR[juego](bien)).replace(/\n/g, ' · '); } catch (e) { dice = `se atasca: ${e.message.split('\n')[0]}`; }
      await terminar();
      const nota = (await p.locator('.nota-grande .cifra').innerText().catch(() => 'no termina')).replace(/\s+/g, ' ');
      const [hechas, total] = nota.split(' of ').map(Number);
      // Acertando, todo bien. Fallando, nada bien; salvo en Match up y Memory, donde la última pareja (o la que sale a la primera) se acierta sola.
      // The climb sin acertar ninguna no acaba nunca (se queda abajo): se sale con «Exit», como haría el alumno.
      const atascado = juego === 'escalada' && !bien && nota === 'no termina';
      if (atascado) await p.getByRole('button', { name: 'Exit', exact: true }).click();
      const cuadra = atascado || (nota !== 'no termina' && (bien ? hechas === total : ['emparejar', 'parejas'].includes(juego) ? hechas < total : hechas === 0));
      await p.getByRole('button', { name: 'See the games' }).click().catch(() => {});
      await aLaSala().catch(async () => { await p.getByRole('button', { name: 'Exit' }).click().catch(() => {}); await aLaSala(); });
      const despues = await practicadas();
      const sinErrores = errores.length === errAntes;
      const ok = prueba(`${titulo} · ${lista} · ${bien ? 'acertando' : 'fallando'}`, cuadra && despues >= antes && sinErrores && !/^(se atasca|no sé|sin opción)/.test(dice),
        `${nota}${dice ? ` · ${dice.slice(0, 140)}` : ''}${sinErrores ? '' : ` · error: ${errores.at(-1)}`}${despues < antes ? ' · lo practicado no sube' : ''}`);
      resultados.push({ juego, lista, bien, ok, nota, dice });
    }
  }
}
const raros = errores.filter((e) => !/Failed to load resource|ERR_CONNECTION|play\(\)/.test(e));
prueba('Sin errores en la página', raros.length === 0, [...new Set(raros)].join(' | ').slice(0, 400));
console.log(`\n${resultados.length} partidas, ${resultados.filter((r) => !r.ok).length} con fallo.`);
await navegador.close();
acabar(fallos ? 1 : 0);
