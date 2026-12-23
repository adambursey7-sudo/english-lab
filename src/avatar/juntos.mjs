// Kate y Luke juntos. Lleva a Luke por el suelo, a los brazos y al hombro, y hace las 14 escenas de los dos.
//   const duo = creaJuntos(kate, luke)      los dos tienen que colgar del mismo sitio, con Kate en (0, 0, 0)
//   duo.hace('lo coge')     si Luke no está donde toca, primero lo coge, lo sube o lo baja (suelo, brazos, hombro, brazos, suelo)
//   duo.kate('hablar')      una animación suelta de Kate, con Luke donde esté; duo.luke('ladra'), una de Luke (antes lo deja en el suelo)
//   duo.sigue = true        la parte que se repite no se acaba; duo.acaba() la termina sin salto
//   duo.paso(dt)            cada cuadro (mueve a los dos);  duo.donde: 'suelo', 'brazos' u 'hombro';  duo.libre: no queda nada por hacer
// Cómo va: Kate pone el cuerpo, luego se coloca a Luke (que va pegado al pecho o al hombro de Kate) y al final las manos de Kate buscan a Luke.
// Por eso las manos lo siguen siempre, y por eso para cogerlo basta con que lleguen a él y luego cambiar el sitio de Luke.
import * as T from 'three';
import { suave } from './huesos.mjs';
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), S = Math.sin, C = Math.cos, PI = Math.PI, PI2 = PI * 2, abs = Math.abs, max = Math.max, min = Math.min;
const giroDe = (x, y, z) => Q().setFromEuler(new T.Euler(x, y, z, 'YXZ'));
// Los sitios del suelo: dónde (x, z) y hacia dónde mira (gy)
export const SITIO = { casa: { x: .41, z: .17, gy: -.3 }, mimos: { x: .33, z: .41, gy: -.45 }, galleta: { x: .0, z: .40, gy: .12 }, gira: { x: .49, z: .28, gy: -.3 }, coge: { x: .06, z: .45, gy: 1.15 }, lejos: { x: 1.5, z: .12, gy: -1.5 }, pies: { x: .40, z: .22, gy: -.5 } };
// Cuánto mide Luke de pie, del suelo a lo alto de la cabeza (el modelo viene de 33 cm). Al cambiarlo, repasar SITIO, BRAZOS, HOMBRO y VIA.
const ALTO = .45, K = ALTO / .33;
// En Kate: el centro de Luke en un punto del pecho de Kate (de pie y quieta, en metros) y cómo va girado
const BRAZOS = { p: [-.005, .895, .312], q: giroDe(-.42, 1.30, 0) }, HOMBRO = { p: [.170, 1.244, -.095], q: giroDe(-.30, 1.0, 0) };
// De los brazos al hombro da la vuelta por fuera: por delante, al lado del hombro izquierdo y, de ahí, el trasero entra por detrás del cuello
const VIA = [BRAZOS, { p: [.285, 1.10, .345], q: giroDe(-.50, .85, 0) }, { p: [.395, 1.28, .085], q: giroDe(-.40, .25, 0) }, HOMBRO], CURVA = new T.CatmullRomCurve3(VIA.map((x) => V(...x.p)), false, 'centripetal');

export function creaJuntos(kate, luke) {
  const E = kate.E, H = kate.huesos, L = luke.huesos, cen = luke.altura, alto0 = cen.y; luke.scale.setScalar(K);
  const D = { donde: 'suelo', libre: true, sigue: false, escena: null }, cola = [];
  const v0 = V(), v1 = V(), q0 = Q(), m4 = new T.Matrix4(), inv = new T.Matrix4();

  // ---------- Números que suben y bajan suaves: cuánto lo tiene cada mano, cuánto pesa en los brazos y en el hombro… ----------
  const R = {}; for (const n of ['manoL', 'manoR', 'brazos', 'hombro', 'mira', 'culoL', 'mimo', 'pata', 'alza']) R[n] = { v: 0, a: 0, b: 0, t: 1, d: 1 };
  const va = (n, b, d = .5) => { const r = R[n]; r.a = r.v; r.b = b; r.t = 0; r.d = d; if (!d) r.v = b; }, de = (n) => R[n].v;

  // ---------- Dónde está Luke ----------
  let giroV = 0, pasoV = 0, sitio = { ...SITIO.casa }, desde = 'suelo', hasta = 'suelo', cambio = { t: 1, d: 1, arco: 0 }, viaje = null, vueltas = 0;
  const lugar = (n, p, q, w = 0) => {
    if (n === 'suelo') { q.setFromEuler(new T.Euler(0, sitio.gy, 0)); return p.set(0, alto0 * K, cen.z * K).applyQuaternion(q).add(v1.set(sitio.x, 0, sitio.z)); }
    m4.multiplyMatrices(inv, H.Spine2.matrixWorld).multiply(E.reposo.Spine2).decompose(v1, q, v0);
    if (n === 'via') { const u = min(2.9999, max(0, w * 3)), i = Math.floor(u); CURVA.getPoint(u / 3, v1); q.multiply(q0.copy(VIA[i].q).slerp(VIA[i + 1].q, suave(0, 1, u - i) * .5 + (u - i) * .5)); return E.punto('Spine2', v1.x, v1.y, v1.z, p); }
    const A = n === 'brazos' ? BRAZOS : HOMBRO; q.multiply(A.q); E.punto('Spine2', ...A.p, p); p.y += .075 * de('alza'); p.z += .012 * de('alza'); return p; };
  const pA = V(), pB = V(), qA = Q(), qB = Q();
  const coloca = (dt) => {
    inv.copy(kate.matrixWorld).invert(); cambio.t += dt; const w = suave(0, cambio.d, cambio.t); if (w < 1 && cambio.via) lugar('via', pA, qA, cambio.via > 0 ? w : 1 - w); else if (lugar(hasta, pB, qB), w < 1) { lugar(desde, pA, qA); pA.lerp(pB, w); pA.y += cambio.arco * S(w * PI); pA.z += (cambio.sale || 0) * S(w * PI); pA.x += (cambio.lado || 0) * S(w * PI); qA.slerp(qB, w); } else { pA.copy(pB); qA.copy(qB); }
    luke.quaternion.copy(qA); luke.position.copy(pA).sub(v0.copy(cen).multiplyScalar(K).applyQuaternion(qA)); luke.updateMatrixWorld(true); };
  const lleva = (n, d, mas = {}) => { desde = hasta; hasta = n; cambio = { t: 0, d, arco: 0, ...mas }; };
  // Andar o correr hasta un sitio: gira hacia él, va a la velocidad de sus patas y al llegar se coloca
  const ve = (s, modo = 'anda', luego = 'reposo') => { pasoV = 0; viaje = { s, modo, luego, gira: false }; if (luke.haciendo !== modo) luke.hace(modo); };
  const anda = (dt) => {
    if (vueltas) { giroV += (min(5.4, 1.2 + abs(vueltas) * 3) - giroV) * min(1, dt * 7); const g = min(abs(vueltas), dt * giroV) * Math.sign(vueltas); vueltas -= g; sitio.gy += g; const r = .07 * K; sitio.x += r * C(sitio.gy) * g * 1; sitio.z -= r * S(sitio.gy) * g * 1; if (!vueltas) { sitio.gy = Math.atan2(S(sitio.gy), C(sitio.gy)); if (!viaje) luke.hace('reposo'); } return; }
    if (!viaje) return; if (luke.haciendo !== viaje.modo) luke.hace(viaje.modo); const { s, modo, luego } = viaje, dx = s.x - sitio.x, dz = s.z - sitio.z, r = Math.hypot(dx, dz), dif = (a, b) => Math.atan2(S(a - b), C(a - b)); if (r < .012) viaje.gira = true;
    const meta = viaje.gira ? s.gy : Math.atan2(dx, dz), e = dif(meta, sitio.gy), g = max(-dt * 5, min(dt * 5, e)); sitio.gy += g;
    if (!viaje.gira) { pasoV = min(1, pasoV + dt * 4); const a = min(r, luke.vel * K * dt * pasoV * max(0, C(e)) ** 2 * (modo === 'corre' ? min(1, .25 + r * 3) : 1)); sitio.x += dx / r * a; sitio.z += dz / r * a; }
    else if (abs(e) < .02) { viaje = null; if (luego) luke.hace(luego); } };
  const lejos = (s) => Math.hypot(s.x - sitio.x, s.z - sitio.z) > .03 || abs(Math.atan2(S(s.gy - sitio.gy), C(s.gy - sitio.gy))) > .15;

  // ---------- Las manos de Kate en Luke ----------
  // Un punto de Luke (de pie y quieto, en metros), visto desde Kate
  const en = (n, x, y, z) => kate.worldToLocal(luke.localToWorld(luke.punto(n, x, y, z, V())));
  const PECHO = () => en('pecho', 0, .074, .045), CULO = () => en('cadera', 0, .080, -.112), BAJO = () => en('cuerpo', 0, .082, -.02);
  const muslo = (l, y = 0) => E.punto(l === 'L' ? 'LeftUpLeg' : 'RightUpLeg', (l === 'L' ? 1 : -1) * .125, .47, .150 + y, V());
  const pata = () => kate.worldToLocal(L.manoR.localToWorld(V(0, -.018, .0)));
  kate.capa = {
    // Con Luke encima se nota el peso: en brazos se echa un poco atrás; en el hombro lo baja y aparta la cabeza
    p(P) { const b = de('brazos'), h = de('hombro'); P.tx += -.075 * b + .03 * h; P.hx += -.03 * b; P.z += .012 * b; P.cx += .07 * b; P.tz += -.055 * h; P.hz += .02 * h; P.x += -.012 * h; P.cz += .10 * h; P.lo += .10 * h; P.cy += .06 * h * (P.cy < .2 ? 1 : 0); },
    antes(P, dt) {
      for (const n in R) { const r = R[n]; if (r.t < r.d) { r.t += dt; r.v = r.a + (r.b - r.a) * suave(0, r.d, r.t); } }
      anda(dt); coloca(dt); H.Head.localToWorld(luke.objetivo.set(0, .17, .12)); va2(dt); luke.paso(dt); },
    manos() { const l = de('manoL'), r = de('manoR'), c = de('culoL'); return [
      { l: 'L', w: l, f: .30, gir: -.9, en: () => PECHO().lerp(CULO(), c).lerp(BAJO(), .35 * (1 - r) * (1 - c)) }, { l: 'R', w: r, f: .30, gir: -.5, en: CULO },
      { l: 'L', w: de('mimo'), f: .32 + S(reloj * 11) * .10, gir: 0, en: () => en('cabeza', -.030 + S(reloj * 11) * .006, .318 + C(reloj * 11) * .004, .058) },
      { l: 'R', w: de('pata'), f: .35, gir: -.6, en: pata } ]; },
  };
  let reloj = 0, mira = 0;
  // Luke mira a Kate cuando habla (si no, va a lo suyo)
  const va2 = (dt) => { reloj += dt; const q = max(de('mira'), D.donde !== 'suelo' && kate.habla > 0 ? .8 : 0); mira += (q - mira) * min(1, dt * 4); };
  const pie = V(); let saludo = 0;
  luke.capa = (P) => {
    P.aK = max(P.aK, mira); P.cy -= .85 * de('brazos') * (1 - P.aK); P.cx += .22 * de('brazos') * (1 - P.aK); const h = de('hombro'), p = de('pata');
    if (h > .002) {                                                // en el hombro: las de delante cuelgan por delante del hombro; las de detrás, por la espalda
      const K = (x, y, z) => kate.localToWorld(E.punto('Spine2', x, y, z, V()));
      P.alc.push({ k: 'dR', w: h, m: K(.130, 1.062, .118), g: .9 }, { k: 'dL', w: h, m: K(.235, 1.065, .055), g: .9 }); P.cy += -.72 * h * (1 - P.aK); P.cx += .12 * h; P.tLz += -.05 * h; P.tRz += -.05 * h; P.tLy -= .02 * h; P.tRy -= .02 * h; P.tRx += .045 * h; P.tRz -= .035 * h; P.tRy += .025 * h; P.tLx += .02 * h; }
    if (D.donde === 'suelo' && p) { P.dRy += .035 * p; P.dRz += .01 * p; }
    if (saludo > .002) P.alc.push({ k: 'dR', w: saludo, m: kate.localToWorld(E.punto('Spine2', -.005 + S(reloj * 9) * .022, 1.005 + abs(C(reloj * 9)) * .012, .395, pie)), g: -.3 });
  };

  // ---------- Las escenas de Kate ----------
  const AG = { y: -.355, z: -.075, hx: .36, tx: .40, cx: -.36, Lp: .72, Rp: .50, abre: .10 }, NO = Object.fromEntries(Object.keys(AG).map((k) => [k, 0])), anim = kate.anim, reposa = (l, de, a) => ({ l, de, a, f: .25, gir: 0, en: () => muslo(l) });
  // 1. Lo llama: se agacha y se da palmadas en la pierna hasta que llega
  anim('j lo llama', 5.4, [[.8, { ...AG, y: -.25, hx: .26, tx: .30, cx: -.30, cy: .35, mx: .3 }], [2.6, { cy: .45 }], [3.2, { ...AG, y: -.25, hx: .26, tx: .30, cx: -.16, cy: .35, mx: .3, my: -.4 }], [4.4, { ...NO, cy: .2 }]], null, { rep: [1.0, 1.6], manos: [{ l: 'L', de: .3, a: 4.0, f: .1, en: (k, t) => muslo('L', .012 + abs(S((t - 1) * PI / .3)) * .055 * suave(2.9, 2.6, t)) }, reposa('R', .4, 3.8)], cara: { so: .9, ce: .6 } });
  // 2. Lo acaricia detrás de la oreja
  anim('j lo acaricia', 5.6, [[.9, { ...AG, ty: .10, cy: .34, cx: -.42, mx: .2, my: -.5 }], [4.2, { ...AG, ty: .10, cy: .34, cx: -.42, mx: .2, my: -.5 }], [5.3, NO]], (t, P) => { P.cz += S(t * PI2 / 2.4) * .05 * suave(.9, 1.4, t) * suave(4.2, 3.8, t); }, { rep: [1.5, 3.9], manos: [reposa('R', .4, 4.6)], cara: { so: .9, ce: .4 } });
  // 3. Lo coge: dobla las rodillas, lo levanta, se echa atrás por el peso y se asienta
  anim('j lo coge', 4.1, [[1.0, { ...AG, tx: .46, cx: -.18, abre: .34, my: -.5 }], [1.7, { ...AG, tx: .46, cx: -.18, abre: .34, my: -.5 }], [2.3, { abre: .06 }], [2.95, { ...NO, tx: -.09, hx: -.03, cx: .10 }], [3.5, { tx: 0, hx: 0, cx: .14, my: -.4 }]], null, { cara: { so: .7, ce: .3 } });
  // 4. En brazos: habla con él encima; él le lame la cara y ella se ríe
  anim('j en brazos', 9, [], (t, P) => { const a = t / 9 * PI2, r = suave(5.2, 5.6, t) * suave(7, 6.5, t); P.cy += .12 * S(a * 2) * (1 - r) + .10 * r; P.cx += S(a * 5) * .05 * (1 - r) + .04 * r + S(t * 12) * .025 * r; P.cz += .05 * S(a * 3) - .14 * r; P.hz += S(a * 2) * .02; P.x += S(a * 2) * .012; P.tx += S(t * 12) * .014 * r; P.j += (.30 + S(t * 12) * .12) * r; }, { rep: [.4, 8.6], cara: { so: 1, pa: .62, desde: 5.1, hasta: 7.0 } });
  // 5. Al hombro: se inclina hacia él, lo empuja con la mano y se endereza
  anim('j sube', 3.4, [[.6, { tz: -.06, cz: .10, cy: .12, y: -.02 }], [1.4, { tz: -.10, cz: .20, cy: .05, y: -.03, tx: .06 }], [2.4, { tz: -.02, cz: .06, y: 0, tx: 0, cy: .3, mx: .5 }], [3.0, { cy: .3, mx: .5 }]], null, { cara: { so: .6, ce: .3 } });
  anim('j baja', 3.3, [[.6, { tz: -.06, cz: .16, cy: .25, mx: .5, tx: .05 }], [1.5, { tz: -.08, cz: .16, cy: .05, tx: .06, y: -.02 }], [2.6, { tz: 0, cz: 0, cy: .1, tx: 0, y: 0 }]], null, { cara: { so: .6, ce: .2 } });
  // 7. Cotillea: Luke estira el cuello hacia la pregunta y ella lo mira de reojo
  anim('j cotillea', 4.6, [[1, { cy: -.10, cx: .05 }], [1.6, { cy: .12, mx: .95, my: .05, cz: -.02 }], [3.4, { cy: .12, mx: .95, my: .05, cz: -.02 }], [4, { cy: 0, mx: 0, my: 0 }]], null, { rep: [1.7, 3.3], cara: { so: .6, ce: .7, desde: 1.3, hasta: 4.2 } });
  // 8. Lo deja en el suelo
  anim('j lo deja', 4.8, [[1.1, { ...AG, tx: .46, cx: -.18, abre: .34, my: -.5 }], [2.1, { ...AG, tx: .46, cx: -.18, abre: .34, my: -.5 }], [2.65, { abre: .06 }], [3.3, { ...NO, cx: .10, my: -.4 }], [4.2, { cx: .10, cy: .15, my: -.4 }]], null, { cara: { so: .6, ce: .3 } });
  // 9. Le da una galleta: se agacha, le pide la pata y se la da
  anim('j galleta', 9.6, [[.9, { ...AG, y: -.415, hx: .44, tx: .52, ty: .16, cy: .08, cx: -.56, abre: .30, my: -.5 }], [8, { ...AG, y: -.415, hx: .44, tx: .52, ty: .16, cy: .08, cx: -.56, abre: .30, my: -.5 }], [9.2, NO]], (t, P) => { P.cx += max(0, S((t - 7.2) * 9)) * .08 * suave(7, 7.2, t) * suave(8, 7.7, t); }, { rep: [6.2, 7.8], manos: [{ l: 'L', de: .3, a: 5.0, f: .62, en: (k) => k.de('Spine2', .20, .99, .40) }, { l: 'L', de: 4.5, a: 6.4, f: .55, gir: -.5, en: () => en('cabeza', .035, .185, .275) }, reposa('R', .5, 1.9), reposa('R', 4.6, 8.6)], cosas: (t, P, k) => k.lleva('galleta', 'L', t > .55 && t < 5.75), cara: { so: .8, ce: .5 } });
  // 11. Fallas: ánimo, con el puño y una sonrisa. Nada de burla
  anim('j fallas', 4.2, [[.6, { ld: .55, lo: .30, le: 1.05, lf: .95, lw: .6, cx: .02, v: 1 }], [3.3, { ld: .55, lo: .30, le: 1.05, lf: .95, lw: .6, v: 1 }]], (t, P) => { const k = S((t - .9) * PI2 / .8) * P.v * suave(.7, 1, t) * suave(3.3, 3.0, t); P.le += k * .20; P.ld += k * .10; P.cx += k * .05; P.tx += k * .012; P.cz -= .07 * P.v; }, { rep: [1.1, 2.7], cara: { so: .75, ce: .5 } });
  // 12. Piensa: la mano en la barbilla
  anim('j piensa', 6, tope(.7, { cz: .15, cx: .08, mx: .45, my: .6, x: .015, hz: -.02 }, 5.2), (t, P) => { P.mx += S(t * PI2 / 3.2) * .18; }, { rep: [1.2, 4.4], manos: [{ l: 'L', de: .25, a: 5.6, f: .52, en: (k, t) => k.de('Head', .035, 1.192 + S(t * PI2 / 1.6) * .005, .205) }], cara: { ci: 1, en: .3 } });
  // 13. Espera larga: lee mientras él duerme
  anim('j espera', 12, [[.9, { cx: .34, my: -.6 }], [3.8, { cy: -.12, mx: -.3 }], [6.5, { cy: .12, mx: .3 }], [9.4, { cy: 0, mx: 0, cx: .34, my: -.6 }], [10.2, { cx: .22, cy: .45, my: -.6, mx: .3 }], [11, { cx: .22, cy: .45, my: -.6, mx: .3 }]], null, { rep: [1.4, 9.3], manos: ['L', 'R'].map((l) => ({ l, de: .4, a: 11.4, f: .15, gir: .5, en: (k) => k.de('Spine2', (l === 'L' ? 1 : -1) * .13, .93, .34) })), cosas: (t, P, k) => k.entre('libro', t > .5 && t < 11.4, 0, .05, -.012, -.75), cara: { ci: .9, en: .2, hasta: 9.6, luego: { so: .7 } } });
  // 14. Se despiden: saluda ella y luego le mueve una patita a él
  anim('j adiós', 7.2, [[.7, { ro: 1.0, ru: 1.45, re: .25, rd: .25, rw: 1.5, rf: 0, cz: .08, v: 1 }], [2.3, { ro: 1.0, ru: 1.45, re: .25, rd: .25, rw: 1.5, rf: 0, cz: .08, v: 1 }], [3.1, { ro: .3, ru: 0, re: 1.0, rd: .7, rw: 0, rf: .28, cz: -.08, v: 0 }], [6, { ro: .3, re: 1.0, rd: .7, cz: -.08 }]], (t, P) => { P.ru += S(t * 9) * .32 * P.v; }, { rep: [3.6, 5.0], cara: { so: .95, ce: .5 } });

  // Con Luke en el hombro izquierdo, lo que hacía la mano izquierda lo hace la derecha (la misma animación, en espejo)
  const espejo = (n) => { const A = kate.ANIM[n], m = n + ' (derecha)'; if (kate.ANIM[m]) return m; const NEG = /^(x|gy|gz|hy|hz|cy|cz|ty|tz|mx|ox)$/, kx = { ...kate.cosas.k, de: (h, x, y, z) => kate.cosas.k.de(h, -x, y, z), local: (x, y, z) => kate.cosas.k.local(-x, y, z), dedo: (l) => kate.cosas.k.dedo(l === 'L' ? 'R' : 'L'), lleva: (o, l, si, g) => kate.cosas.k.lleva(o, l === 'L' ? 'R' : 'L', si, g) };
    kate.ANIM[m] = { ...A, p: (t) => { const P = A.p(t), N = { ...P, unDedo: P.unDedoR, unDedoR: P.unDedo }; for (const c in P) { if (NEG.test(c)) N[c] = -P[c]; else if (/^[lr][odeumwf]$/.test(c)) N[c] = P[(c[0] === 'l' ? 'r' : 'l') + c[1]] || 0; else if (/^[LR][xyzpg]$/.test(c)) N[c] = (P[(c[0] === 'L' ? 'R' : 'L') + c[1]] || 0) * (/[xg]/.test(c[1]) ? -1 : 1); } return N; }, manos: A.manos?.map((x) => ({ ...x, l: x.l === 'L' ? 'R' : 'L', k: kx })), cosas: A.cosas && ((t, P, k) => A.cosas(t, P, { ...kx, cada: k.cada, chispas: k.chispas })) }; return m; };

  // ---------- Las escenas ----------  de: dónde tiene que estar Luke; a: dónde acaba; sitio: en qué punto del suelo; h: [segundo, qué pasa con Luke]
  const ESC = {
    'lo llama': { k: 'j lo llama', de: 'suelo', sitio: 'lejos', modo: 'corre', antes: 'reposo', h: [[1.75, () => ve(SITIO.mimos, 'corre', 'sentado')]] },
    'lo acaricia': { k: 'j lo acaricia', de: 'suelo', sitio: 'mimos', antes: 'sentado', h: [[.55, () => va('mimo', 1, .6)], [1.1, () => luke.hace('mimos')], [4.0, () => va('mimo', 0, .6)], [4.2, () => luke.hace('sentado')]] },
    'lo coge': { k: 'j lo coge', de: 'suelo', a: 'brazos', sitio: 'coge', antes: 'reposo', h: [[.5, () => { va('manoL', 1, .7); va('manoR', 1, .7); va('mira', .5); }], [1.35, () => { lleva('brazos', 1.45, { sale: .06 }); luke.hace('encima', { pasa: .5 }); va('brazos', 1, 1.2); }], [2.6, () => va('mira', 0)]] },
    'en brazos': { k: 'j en brazos', de: 'brazos', h: [[.1, () => { if (luke.haciendo !== 'encima') luke.hace('encima'); }], [4.5, () => va('alza', 1, .7)], [4.8, () => luke.hace('lame')], [6.9, () => va('alza', 0, .8)]] },
    'sube al hombro': { k: 'j sube', de: 'brazos', a: 'hombro', h: [[.1, () => { luke.hace('trepa'); }], [.45, () => { lleva('hombro', 1.9, { via: 1 }); va('brazos', 0, 1.6); }], [.75, () => va('manoR', 0, .5)], [1.2, () => va('hombro', 1, 1.15)], [1.6, () => va('manoL', 0, .7)]] },
    'en el hombro': { k: 'reposo', de: 'hombro', dura: 6.3, h: [[.1, () => { if (luke.haciendo !== 'encima') luke.hace('encima'); }]] },
    'cotillea': { k: 'j cotillea', de: 'hombro', h: [[.1, () => luke.hace('cotillea')]], vuelve: 'cotillea' },
    'baja a los brazos': { k: 'j baja', de: 'hombro', a: 'brazos', h: [[.05, () => { va('mira', .6); }], [.55, () => { lleva('brazos', 1.9, { via: -1 }); va('hombro', 0, 1.1); va('brazos', 1, 1.8); }], [.6, () => va('manoL', 1, .7)], [1.75, () => va('manoR', 1, .6)], [2.5, () => va('mira', 0)]] },
    'lo deja en el suelo': { k: 'j lo deja', de: 'brazos', a: 'suelo', h: [[.45, () => { Object.assign(sitio, SITIO.coge); lleva('suelo', 1.2, { sale: .07 }); va('brazos', 0, 1.2); }], [1.25, () => luke.hace('reposo', { pasa: .45 })], [1.75, () => { va('manoL', 0, .5); va('manoR', 0, .5); }], [2.5, () => luke.hace('se sacude')]] },
    'le da una galleta': { k: 'j galleta', de: 'suelo', sitio: 'galleta', antes: 'sentado', h: [[.8, () => luke.hace('sentado')], [1.2, () => luke.hace('da la pata')], [1.45, () => va('pata', 1, .5)], [4.1, () => va('pata', 0, .5)], [5.7, () => luke.hace('mastica')], [8.1, () => luke.hace('sentado')]] },
    'aciertas': { k: 'aplaude', de: 'suelo', sitio: 'gira', antes: 'reposo', rep: [.7, .7 + PI / 8 * 6], h: [[.3, () => { luke.hace('corre'); vueltas = PI2 * 2; }]] },
    'fallas': { k: 'j fallas', de: 'suelo', sitio: 'casa', h: [[.4, () => luke.hace('ladea la cabeza')]] },
    'piensa': { k: 'j piensa', de: 'suelo', sitio: 'casa', antes: 'sentado', h: [[.7, () => luke.hace('piensa')], [5.2, () => luke.hace('sentado')]] },
    'espera larga': { k: 'j espera', de: 'suelo', sitio: 'pies', antes: 'tumbado', h: [[1.3, () => { if (luke.haciendo !== 'duerme') luke.hace('duerme', { pasa: 1.2 }); }], [10, () => luke.hace('tumbado')]] },
    'se despiden': { k: 'j adiós', de: 'brazos', h: [[.1, () => { luke.hace('encima'); va('manoR', 0, .5); }], [2.5, () => va('pata', 1, .6)], [2.7, () => { saluda = 1; }], [5.6, () => { saluda = 0; }], [5.8, () => { va('pata', 0, .6); va('manoR', 1, .8); }]] },
  };
  let luego = null, saluda = 0, act = null, espera = null;
  D.ESC = ESC; D.NOMBRES = ['lo llama', 'lo acaricia', 'lo coge', 'en brazos', 'sube al hombro', 'en el hombro', 'cotillea', 'baja', 'le da una galleta', 'aciertas', 'fallas', 'piensa', 'espera larga', 'se despiden'];
  for (const n in ESC) if (ESC[n].rep) kate.ANIM[ESC[n].k].rep = ESC[n].rep;
  const CAMINO = { 'suelo>brazos': ['lo coge'], 'suelo>hombro': ['lo coge', 'sube al hombro'], 'brazos>hombro': ['sube al hombro'], 'hombro>brazos': ['baja a los brazos'], 'brazos>suelo': ['lo deja en el suelo'], 'hombro>suelo': ['baja a los brazos', 'lo deja en el suelo'] };
  const alFinal = () => { let d = D.donde; for (const n of [act?.n, ...cola]) if (ESC[n]?.a) d = ESC[n].a; return d; };
  const pon = (n) => { const d = alFinal(), x = ESC[n].de; if (d !== x) cola.push(...CAMINO[d + '>' + x]); cola.push(n); D.libre = false; };
  // Pide una escena. Lo que estuviera esperando se olvida; la que está en marcha acaba (salvo que lleve a Luke de un sitio a otro, que se termina entera)
  D.hace = (n) => { cola.length = 0; luego = null; if (!act) viaje = espera = null; if (act && !ESC[act.n]?.a) D.acaba(); if (n === 'baja') { const d = alFinal(); if (d === 'suelo') pon('lo coge'); if (d !== 'hombro') pon('sube al hombro'); pon('lo deja en el suelo'); } else pon(n); };
  D.acaba = () => { D.sigue = kate.sigue = false; const A = act && kate.ANIM[kate.haciendo]; if (A?.rep && kate.t < A.rep[1]) { const t = max(kate.t, A.rep[1]); for (const x of act.h) if (x[0] < t && x[0] > kate.t) x[1](); act.t = t; kate.salta(t, .35); } };
  // Una suelta de Kate o de Luke: la escena en marcha acaba antes, y para que Luke haga algo suyo, primero lo deja en el suelo
  D.kate = (n) => { cola.length = 0; luego = () => { const izq = kate.ANIM[n].manos?.some((x) => x.l === 'L') || /saluda/.test(n); if (D.donde === 'brazos' && kate.ANIM[n].cosas) n = 'reposo'; kate.hace(D.donde === 'hombro' && izq ? espejo(n) : n); }; if (act) { if (!ESC[act.n].a) D.acaba(); } else { viaje = espera = null; if (luke.haciendo === 'anda' || luke.haciendo === 'corre') luke.hace('reposo'); } };
  D.luke = (n) => { cola.length = 0; luego = () => { viaje = null; luke.hace(n); }; if (act && !ESC[act.n].a) D.acaba(); const d = alFinal(); if (d !== 'suelo') cola.push(...CAMINO[d + '>suelo']); };
  const empieza = () => {
    const n = cola[0], e = ESC[n], s = e.sitio && SITIO[e.sitio];
    if (s && !espera) { if (lejos(s)) { ve(s, e.modo || 'anda', e.antes || 'reposo'); } else if (e.antes && luke.haciendo !== e.antes && luke.en !== ({ sentado: 'sentado', tumbado: 'tumbado' }[e.antes] || 'pie')) luke.hace(e.antes); espera = { n }; }
    if (viaje || vueltas) return; espera = null; cola.shift(); act = { n, h: e.h, t: 0, dura: e.dura || kate.ANIM[e.k].dura }; D.escena = n; kate.hace(e.k); kate.sigue = D.sigue; };
  const acabada = () => { const e = ESC[act.n]; if (e.a) D.donde = e.a; if (D.donde === 'suelo' && hasta !== 'suelo') lleva('suelo', .3); act = null; D.escena = null; if (!cola.length) { D.libre = true; kate.hace('reposo'); } };
  D.paso = (dt) => {
    if (cola.length && !act) empieza();
    if (luego && !act && !cola.length && !vueltas) { const f = luego; luego = null; f(); }
    saludo += (saluda - saludo) * min(1, dt * 6); kate.paso(dt);
    if (act) { const antes = act.t, A = kate.ANIM[kate.haciendo], vuelta = A.rep && kate.sigue && kate.t < antes - .05; act.t = ESC[act.n].dura ? antes + dt : kate.t; const a0 = vuelta ? A.rep[0] : antes; for (const x of act.h) if (x[0] > a0 && x[0] <= act.t) x[1](); if (vuelta && ESC[act.n].vuelve) luke.hace(ESC[act.n].vuelve); if (vuelta && act.n === 'aciertas') { luke.hace('corre'); vueltas += PI2 * 2; } if (act.t >= act.dura && !(D.sigue && ESC[act.n].dura)) acabada(); }
    else if (kate.fin) kate.hace('reposo');
    if (luke.fin) luke.hace(luke.luego()); };
  // De golpe, para las fotos y las medidas: Luke donde toca y la escena n en el segundo ta (se recorre desde el principio, a 60 por segundo)
  D.pon = (donde, s = 'casa') => { cola.length = 0; act = viaje = espera = luego = null; vueltas = saluda = saludo = mira = 0; D.sigue = kate.sigue = false; D.donde = desde = hasta = donde; cambio = { t: 1, d: 1 }; sitio = { ...SITIO[s] }; for (const n in R) va(n, 0, 0); if (donde === 'brazos') for (const n of ['manoL', 'manoR', 'brazos']) va(n, 1, 0); if (donde === 'hombro') va('hombro', 1, 0); kate.va('reposo', 0); luke.hace(donde === 'suelo' ? 'reposo' : 'encima', { pasa: 0 }); kate.paso(.01); D.libre = true; };
  D.va = (n, ta, cada) => { const e = ESC[n]; D.pon(e.de, e.sitio || 'casa'); if (e.antes) luke.hace(e.antes, { pasa: 0 }); D.hace(n); for (let t = 0; t < ta - 1e-6; t += 1 / 60) { D.paso(1 / 60); cada?.(t); } kate.updateMatrixWorld(true); };
  D.pon('suelo'); return D;
}
const tope = (t, p, o) => [[t, p], [o, p]];
