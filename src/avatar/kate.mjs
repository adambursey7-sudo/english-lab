// Kate: carga kate.glb, le pone la cara y el esqueleto, y hace las animaciones de posturas.mjs.
//   kate.hace('saluda')   empieza una animación (pasa con suavidad desde lo que estuviera haciendo)
//   kate.paso(dt)         cada cuadro, con los segundos que han pasado
//   kate.fin              true cuando una que no se repite ha terminado (quien la llame decide qué va después)
//   kate.dice = 'hola'; kate.habla = 2   mueve la boca con esas letras durante 2 segundos (va bien con 'hablar')
//   kate.sigue = true     la parte que se repite (A.rep = [de, a]) no se acaba hasta que se ponga a false
//   kate.capa = { p(P), manos(), antes(P, dt) }   lo que se suma a cualquier animación (lo usa juntos.mjs para llevar a Luke encima)
// Al pasar de una a otra se mezclan los números de las posturas, no los huesos: los pies siguen pisando y las manos, tocando lo que tocan.
//   kate.mira = { x, y }  hacia dónde mira (de -1 a 1; x + hacia su izquierda)
// Las animaciones no se guardan calculadas: cada cuadro se calcula la postura de ese momento (son 41 huesos, cuesta poco).
import * as T from 'three';
import { carga } from './modelo.mjs';
import { ponCara, GESTOS as G } from './cara.mjs';
import { creaEsqueleto, suave, CERO } from './huesos.mjs';
import { creaPosturas, BASE } from './posturas.mjs';
import { creaCosas } from './objetos.mjs';
import { Parpado, Mirada, FORMA, CALLA, OTRA, LETRA } from './vida.mjs';
export { BASE };

export async function creaKate() {
  const { g, H, malla, medidas } = await carga('kate'), h = new T.Group(); h.add(g); h.huesos = H; h.malla = malla; h.medidas = medidas; h.updateMatrixWorld(true);
  const cara = ponCara(malla, medidas.cara, H), E = creaEsqueleto(H), m = cara.m, { ANIM, DEL_JUEGO, GESTOS_KATE, NUEVAS, anim } = creaPosturas(E), cosas = creaCosas(h, H, E);
  Object.assign(h, { cara, E, ANIM, anim, cosas, DEL_JUEGO, GESTOS_KATE, NUEVAS, mira: { x: 0, y: 0 }, fin: false, habla: 0, dice: '' });
  const QI = new T.Quaternion(), CANALES = [...Object.keys(CERO), 'unDedo', 'unDedoR'];
  const par = new Parpado(), ojos = new Mirada(), b = [0, 0, 0, 0, 0], ex = { ce: 0, cn: 0, so: 0, en: 0, pa: 0, ci: 0 }; let act = null, ahora = { P: { ...BASE }, M: [] }, desde = null, mezcla = 0, pasa = 0, t = 0, j = 0, dicho = '', td = 9, quien = 0;

  // Dónde quiere las manos la animación A en el segundo ta, y cuánto
  const manos = (A, ta) => (A.manos || []).map(({ l, de, a, en, f = .3, gir = 0, k = cosas.k }) => ({ l, f, gir, w: suave(de, de + .5, ta) * suave(a, a - .5, ta), en: () => en(k, ta) })).filter((x) => x.w > .002);
  const entre = (A, B, w) => { const P = {}; for (const n of CANALES) P[n] = (A[n] || 0) + ((B[n] || 0) - (A[n] || 0)) * w; for (const l of 'LR') P[l + 'y'] += Math.min(.04, Math.hypot((A[l + 'x'] || 0) - (B[l + 'x'] || 0), (A[l + 'z'] || 0) - (B[l + 'z'] || 0)) * .4) * Math.sin(w * Math.PI); return P; };   // el pie que cambia de sitio se levanta un poco
  // Pone la postura de la animación n en el segundo ta, con las manos en su sitio
  const pon = (n, ta, dt) => {
    const A = ANIM[n], P0 = { ...CERO, ...A.p(ta) }, v = P0.v; let P = P0, M = manos(A, ta);
    if (mezcla < pasa) { mezcla += dt; const w = suave(0, pasa, mezcla); if (w < 1) { P = entre(desde.P, P0, w); P.v = v; M = [...desde.M.map((x) => ({ ...x, w: x.w * (1 - w) })), ...M.map((x) => ({ ...x, w: x.w * w }))]; } }
    ahora = { P: { ...P }, M }; h.capa?.p?.(P); E.pon(P); h.capa?.antes?.(P, dt); if (h.capa?.manos) M = [...M, ...h.capa.manos()];
    const c = { L: P.lf || 0, R: P.rf || 0 }; for (const { l, w, en, f, gir } of M) { if (w < .002) continue; E.mano(l, en(), w, gir); c[l] += (f - c[l]) * w; E.dedos(l, c[l]); }
    for (const [l, w, s] of [['L', P.unDedo, -1], ['R', P.unDedoR, 1]]) if (w) { for (const x of 'ab') { H['d3' + x + l].quaternion.slerp(QI, w); for (let i = 0; i < 3; i++) H[`d${i}${x}${l}`].rotation.z = s * 1.5 * w; } }   // el índice señalando y los demás recogidos
    return P;
  };
  const mezclaDesde = (p) => { desde = { P: { ...ahora.P }, M: ahora.M }; desde.P.gy = (desde.P.gy || 0) - Math.round((desde.P.gy || 0) / (Math.PI * 2)) * Math.PI * 2; mezcla = 0; pasa = p; };
  h.hace = (n, { una = !ANIM[n].bucle, pasa: p = .35 } = {}) => { mezclaDesde(p); act = { n, t: 0, una }; h.fin = false; h.haciendo = n; };
  h.salta = (ta, p = .3) => { mezclaDesde(p); act.t = ta; };         // a otro momento de la misma animación, sin salto a la vista
  Object.defineProperty(h, 't', { get: () => act?.t ?? 0 });
  h.para = () => { act = null; h.haciendo = null; cosas.paso(0, null); };
  h.paso = (dt) => {
    if (!act) return; const A = ANIM[act.n], antes = act.t; t += dt; act.t += dt;
    if (act.t >= A.dura) { if (act.una) { act.t = A.dura; h.fin = true; } else act.t %= A.dura; }
    if (h.sigue && A.rep && antes < A.rep[1] && act.t >= A.rep[1]) h.salta(A.rep[0] + act.t - A.rep[1], .25);
    const ta = act.t, P = pon(act.n, ta, dt);
    h.updateMatrixWorld(true);
    P.si = (q, f) => { if (antes < q && ta >= q) f(); }; cosas.paso(dt, A.cosas && dt > 0 ? (k) => A.cosas(ta, P, k) : null);
    // La cara de cada animación, con su entrada y su salida
    const c = A.cara, fin = A.dura, w = !c ? 0 : suave(c.desde || 0, (c.desde || 0) + .45, ta) * suave(c.hasta || fin, (c.hasta || fin) - .25, ta), w2 = c?.luego ? suave(c.hasta, c.hasta + .15, ta) * suave(fin, fin - .6, ta) : 0, rap = Math.min(1, dt * 14);
    for (const x in ex) ex[x] += (((c?.[x] || 0) * w + (c?.luego?.[x] || 0) * w2) - ex[x]) * rap; j += ((P.j || 0) - j) * Math.min(1, dt * 18);
    // La boca sigue las letras de lo que dice
    if (h.habla > quien + .05 || (h.habla > 0 && h.dice !== dicho)) { dicho = h.dice || ''; td = 0; } quien = h.habla || 0; td += dt; if (h.habla > 0) h.habla -= dt;
    const i = Math.floor(td / LETRA), x = h.habla > 0 ? dicho[i]?.toLowerCase() : '', f = !x || !/\p{L}/u.test(x) ? CALLA : FORMA[x] || OTRA, hb = f === CALLA ? 0 : 1;
    f.forEach((y, k) => { b[k] += (y - b[k]) * Math.min(1, dt * (k === 3 ? 26 : 18)); });
    m[G.boca] = Math.min(1, b[0] * .5 * (1 - b[3] * .9) + j); m[G.ancha] = b[1] * .7; m[G.redonda] = b[2] * .85; m[G.cierra] = Math.max(b[3], ex.ci * (1 - Math.min(1, j * 3))); m[G.muerde] = b[4]; m[G.sonrisa] = ex.so; m[G.ceno] = ex.cn; m[G.entorna] = ex.en;
    m[G.cejas] += (Math.max(ex.ce, hb ? .35 * Math.max(0, Math.sin(t * 2.1) + Math.sin(t * 3.3)) : 0) - m[G.cejas]) * Math.min(1, dt * 5);
    ojos.paso(dt, h.mira.x + (P.mx || 0), h.mira.y + (P.my || 0), .8); cara.mira(ojos.x, ojos.y); m[G.parpado] = Math.min(1, Math.max(par.paso(dt), ex.pa)); cara.pon();
  };
  // Para las fotos y las medidas: la animación n en el segundo ta, de golpe
  h.va = (n, ta) => { h.hace(n, { una: true, pasa: 0 }); h.sigue = false; h.paso(ta); m[G.parpado] = Math.min(1, ex.pa); cara.pon(); };   // sin el parpadeo, que cae cuando quiere
  // Una postura suelta (para probar cómo dobla) y la cara de golpe: gesto({ boca: .5, sonrisa: 1 }, miraX, miraY)
  h.pon = (P) => { h.para(); const r = E.pon({ ...BASE, ...P }); ahora = { P: { ...r }, M: [] }; h.updateMatrixWorld(true); return r; };
  h.gesto = (o = {}, x = 0, y = 0) => { cara.m.fill(0); for (const n in o) cara.m[G[n]] = o[n]; cara.mira(x, y); cara.pon(); };
  h.pon({}); h.gesto(); return h;
}
