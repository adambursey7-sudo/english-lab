// Todo lo que sabe hacer Luke. Cada animación: cuánto dura, en qué postura empieza y acaba (en: pie, sentado o tumbado) y sus números en cada momento.
// Los nombres de los números están en luke.mjs. Luke mide 33 cm; sus patas, 13 cm hasta la muñeca. El hocico, de pie, está en (0, ,245, ,205).
const S = Math.sin, C = Math.cos, PI = Math.PI, PI2 = PI * 2, abs = Math.abs, max = Math.max, min = Math.min;
export const suave = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const CERO = Object.fromEntries('x y z gy bx bz px py pz kx ky kz cx cy cz cu j le oL oR of cm cs pa mx my re aK ds ts dLx dLy dLz dLp dRx dRy dRz dRp tLx tLy tLz tLp tRx tRy tRz tRp'.split(' ').map((k) => [k, 0]));
export const PIE = {};
export const SENTADO = { y: -.058, z: -.012, bx: -.56, kx: .12, px: .12, cx: .38, tLz: .085, tRz: .085, tLx: .012, tRx: -.012, dLz: -.012, dRz: -.012, cs: -.5 };
export const TUMBADO = { y: -.088, bx: -.10, px: .06, cx: .04, dLz: .065, dRz: .065, dLx: -.004, dRx: .004, tLz: .085, tRz: .085, tLx: .022, tRx: -.022, cs: -1 };
// Encima de Kate: las cuatro patas sueltas, colgando algo dobladas. Dónde está y cómo va girado lo pone juntos.mjs
export const ENCIMA = { ds: 1, ts: 1, dLy: .032, dRy: .032, dLz: .022, dRz: .022, dLp: .7, dRp: .7, tLy: .030, tRy: .030, tLz: .040, tRz: .040, tLp: .6, tRp: .6, tLx: -.010, tRx: .010, cs: -1.1, j: .8 };
const BASES = { pie: PIE, sentado: SENTADO, tumbado: TUMBADO, encima: ENCIMA };

export function creaPosturasLuke() {
  const ANIM = {}, POSTURA = { pie: 'reposo', sentado: 'sentado', tumbado: 'tumbado', encima: 'encima' };
  const DE = { j: 1, le: 1 };                                      // lo que vale cada número si la postura no lo dice (la boca viene abierta)
  // Marcas [segundo, { número: valor }]: cada uno va de una marca a la siguiente que lo nombra; empieza y acaba en la postura base
  const pistas = (marcas, dura, B) => { const K = {}, v0 = (n) => B[n] ?? DE[n] ?? 0; for (const [t, p] of marcas) for (const n in p) (K[n] ??= [[0, v0(n)]]).push([t, p[n]]); for (const n in K) K[n].push([dura, v0(n)]); const L = Object.entries(K); return (t) => { const P = {}; for (const [n, l] of L) { let i = 1; while (i < l.length - 1 && l[i][0] < t) i++; const [a, x] = l[i - 1], [b, y] = l[i]; P[n] = x + (y - x) * (b > a ? suave(a, b, t) : 1); } return P; }; };
  const tope = (t, p, o) => [[t, p], [o, p]];
  // Está vivo: respira y mueve la cola. res y cola: cuántas veces en toda la animación (enteros, para que al repetirse no salte)
  const vive = (P, a, res, cola, meneo) => { P.re = (P.re || 0) + .5 + .5 * S(a * res); P.y = (P.y || 0) + S(a * res) * .0008; if (cola) P.cm = (P.cm || 0) + S(a * cola) * meneo; return P; };
  function anim(n, en, dura, marcas, mueve, mas = {}) { const B = BASES[en], f = pistas(marcas, dura, B), { res = Math.round(dura * .8), cola = Math.round(dura * 2), meneo = .35, ...o } = mas; ANIM[n] = { dura, en, ...o, p: (t) => { const P = { ...CERO, ...DE, ...B, ...f(t) }; vive(P, t / dura * PI2, res, cola, meneo); mueve?.(t, P, t / dura * PI2); return P; } }; }
  const bucle = { bucle: true };

  // ---------- Quieto ----------
  anim('reposo', 'pie', 6, [], (t, P, a) => { P.cy = S(a) * .10; P.cz = S(a + 1) * .04; P.cx = -.04 + S(a * 2) * .03; P.x = S(a) * .003; P.bz = S(a) * -.012; P.le = .9 + S(a * 9) * .1; P.j = .92 + S(a * 9) * .06; }, { ...bucle, res: 9, meneo: .45 });
  anim('sentado', 'sentado', 6, [], (t, P, a) => { P.cy = S(a) * .14; P.cz = S(a + 1) * .05; P.cx += S(a * 2) * .03; P.j = .9 + S(a * 9) * .06; }, { ...bucle, res: 9, cola: 9, meneo: .35 });
  anim('tumbado', 'tumbado', 6, [], (t, P, a) => { P.cy = S(a) * .22; P.cz = S(a + 1) * .04; P.cx += S(a * 2) * .03; P.j = .55; P.le = .5; }, { ...bucle, res: 5, cola: 6, meneo: .2 });
  // Duerme con la barbilla en el suelo, entre las patas. De vez en cuando mueve una oreja
  anim('duerme', 'tumbado', 8, [], (t, P, a) => { Object.assign(P, { y: P.y - .004, px: .10, cu: 1.45, cx: .02, cy: .18, cz: .10, j: 0, le: 0, pa: 1, cs: -1.5, cm: .9 }); P.re *= 1.5; P.cx += S(a * 3) * -.008; const o = suave(4.6, 4.7, t) * suave(5.2, 4.9, t); P.oL = o * .35 * abs(S(t * 22)); }, { ...bucle, res: 3, cola: 0 });

  // ---------- Se mueve ----------
  // Una pata en el paso. f de 0 a 1 desde que pisa; ap: parte del tiempo que está apoyada; A: cuánto va adelante y atrás
  const pata = (f, A, ap, alto) => { f = (f % 1 + 1) % 1; if (f < ap) return { z: A - 2 * A * f / ap, y: 0, p: .22 * suave(ap * .7, ap, f) }; const u = (f - ap) / (1 - ap); return { z: -A + 2 * A * suave(0, 1, u), y: S(u * PI) * alto, p: .22 + .6 * S(u * PI) - .22 * u }; };
  const patas = (P, c, F, A, ap, alto) => { for (const k in F) { const q = pata(c - F[k], A, ap, alto); P[k + 'z'] = q.z; P[k + 'y'] = q.y; P[k + 'p'] = q.p; } };
  const andar = { dura: .46, A: .046, ap: .62 }, correr = { dura: .34, A: .062, ap: .30 };
  anim('anda', 'pie', andar.dura, [], (t, P, a) => { patas(P, t / andar.dura, { tL: 0, dL: .25, tR: .5, dR: .75 }, andar.A, andar.ap, .024); P.y = -.006 + S(a * 2) * .0025; P.bz = S(a) * .03; P.ky = S(a) * .07; P.py = S(a) * -.05; P.cx = -.02 + S(a * 2 + 1) * .035; P.cy = S(a) * .03; P.cm = S(a) * .4; P.re = .5; P.j = .9; }, { ...bucle, res: 0, cola: 0, vel: 2 * andar.A / (andar.ap * andar.dura) });
  // Al galope: empuja con las de detrás, vuela estirado, cae con las de delante y se encoge
  anim('corre', 'pie', correr.dura, [], (t, P, a) => { patas(P, t / correr.dura, { tL: 0, tR: .09, dL: .46, dR: .55 }, correr.A, correr.ap, .034); const e = C(a - .5); P.y = -.011 + .012 * S(a * 2 - 1.9); P.bx = .10 * S(a + .5); P.px = .16 * e; P.kx = -.22 * e; P.cx = -.06 - .10 * S(a + .5) - .1 * e; P.cs = -.9; P.cm = S(a) * .15; P.of = -.35; P.re = .5; }, { ...bucle, res: 0, cola: 0, vel: 2 * correr.A / (correr.ap * correr.dura) });

  // ---------- Gestos de pie ----------
  anim('mira a Kate', 'pie', 4.5, tope(.5, { aK: 1, my: .35, j: .8 }, 3.7), (t, P) => { P.cz += S(t * 2.2) * .06 * P.aK; }, { meneo: .75, cola: 15 });
  anim('ladea la cabeza', 'pie', 4.2, [[.35, { cz: .5, cy: .1, j: .05, le: 0, oL: .25, oR: .25, my: .3 }], [1.7, { cz: .5, cy: .1 }], [2.1, { cz: -.46, cy: -.1 }], [3.4, { cz: -.46, cy: -.1, j: .05, le: 0, oL: .25, oR: .25, my: .3 }]], null, { meneo: .2 });
  // Cuatro ladridos, de dos en dos: en cada uno abre la boca de golpe, sube el morro y bota un poco delante
  anim('ladra', 'pie', 3.2, tope(.35, { j: .1, le: .2, oL: .15, oR: .15, cx: -.08 }, 2.8), (t, P) => { for (const q of [.5, .86, 1.7, 2.06]) { const k = suave(q, q + .06, t) * suave(q + .26, q + .1, t), b = suave(q - .02, q + .07, t) * suave(q + .2, q + .08, t), g = suave(q - .14, q - .03, t) * suave(q + .05, q, t); P.j += k * .95; P.cx += -k * .28 + g * .10; P.z = (P.z || 0) + k * .008 - g * .004; P.bx = (P.bx || 0) - b * .07 + g * .03; P.y += b * .008 - g * .005; for (const l of 'LR') P['d' + l + 'y'] = (P['d' + l + 'y'] || 0) + b * .012; } }, { meneo: .5, cola: 10 });
  // Se sacude: la ola empieza en la cabeza y llega a la cola
  anim('se sacude', 'pie', 2.4, tope(.3, { y: -.012 }, 2.05), (t, P) => { const o = (d) => S((t - d) * PI2 * 6.2) * suave(.28 + d, .5 + d, t) * suave(1.75 + d, 1.35 + d, t); P.cz = o(0) * .62; P.cy = S(t * PI2 * 6.2 + 1) * .12 * abs(o(0)); P.pz = o(.05) * .24; P.bz = o(.09) * .10; P.kz = o(.14) * .30; P.cm = o(.24) * .9; const f = abs(o(.02)); P.oL = f * .5 + o(.05) * .45; P.oR = f * .5 - o(.05) * .45; P.pa = suave(.3, .45, t) * suave(1.9, 1.6, t); P.j = 1 - .75 * P.pa; P.le = 1 - P.pa; P.cx = .12 * P.pa; }, { cola: 0 });
  // Olfatea: baja el morro al suelo y lo pasea de un lado a otro
  anim('olfatea', 'pie', 5.2, [[.8, { y: -.028, bx: .16, px: .42, cx: .46, j: 0, le: 0, my: -.5 }], [1.6, { cy: .30 }], [2.8, { cy: -.32 }], [3.7, { cy: .12 }], [4.3, { y: -.028, bx: .16, px: .42, cx: .46, cy: 0, j: 0, le: 0, my: -.5 }]], (t, P) => { const k = suave(.7, 1, t) * suave(4.4, 4.1, t); P.cx += S(t * PI2 * 4.5) * .025 * k; P.re += S(t * PI2 * 4.5) * .3 * k; }, { meneo: .55 });
  // Salta de alegría: se agacha, sube con las cuatro y cae, tres veces
  anim('salta de alegría', 'pie', 3.2, [], (t, P) => { for (const [i, q] of [.15, 1.0, 1.85].entries()) { const u = t - q; if (u < 0 || u > 1.05) continue; const ag = suave(0, .2, u) * suave(.34, .22, u) + .8 * suave(.58, .66, u) * suave(.95, .72, u), v = min(1, max(0, (u - .26) / .36)), s = u > .26 && u < .62 ? 4 * v * (1 - v) : 0, e = suave(0, .25, v) * suave(1, .75, v); P.y += -.034 * ag + .105 * s; P.bx = (P.bx || 0) - .22 * e * C(v * PI * .9) - .05 * e; P.ds = max(P.ds || 0, e); P.ts = max(P.ts || 0, e); for (const l of 'LR') { P[`d${l}y`] = (P[`d${l}y`] || 0) + (.105 * s) * (1 - e) + .03 * e; P[`t${l}y`] = (P[`t${l}y`] || 0) + (.105 * s) * (1 - e) + .012 * e; P[`d${l}p`] = .9 * e; P[`t${l}p`] = .9 * e; P[`t${l}z`] = -.02 * e; } P.cx = (P.cx || 0) - .22 * e + .12 * ag; P.cz = (P.cz || 0) + (i - 1) * .12 * e; } }, { meneo: 1, cola: 14 });

  // ---------- Gestos sentado ----------
  anim('jadea', 'sentado', 4, [], (t, P, a) => { const k = S(a * 15); P.j = .92 + k * .08; P.le = .93 + k * .07; P.re = .5 + k * .5; P.px += k * .012; P.cx += -.06 + k * .02; P.pa = .12; P.cy = S(a) * .08; }, { ...bucle, res: 0, meneo: .3 });
  // Se rasca detrás de la oreja con la pata izquierda de atrás, con la cabeza echada hacia ella
  anim('se rasca', 'sentado', 4.2, tope(.7, { bz: .16, x: -.016, ky: -.35, kz: .12, pz: -.10, py: .22, cz: -.42, cy: .30, cx: .42, pa: .85, j: .35, le: .3, v: 1 }, 3.4), (t, P) => { const r = S(t * PI2 * 6.5) * suave(.8, 1, t) * suave(3.4, 3.15, t); P.alc = [{ k: 'tL', w: P.v, n: 'cuello', p: [.062, .205 + r * .012, .062 + r * .010], g: -.9 }]; P.cz += r * .02; P.kz += r * .015; P.oL = .1 + max(0, r) * .12; delete P.v; }, { cola: 0 });
  anim('da la pata', 'sentado', 4.4, [[.6, { dRy: .075, dRz: .055, dRp: .5, bz: .05, x: .008, cx: .26, my: .4, aK: 0 }], [1.1, { dRy: .095, dRz: .066, dRp: .25 }], [1.5, { dRy: .082 }], [1.9, { dRy: .098 }], [2.3, { dRy: .084 }], [3.3, { dRy: .092, dRz: .066, dRp: .25, bz: .05, x: .008, cx: .26, my: .4 }]], null, { meneo: .6 });

  // ---------- Tumbado ----------
  // Se tapa el hocico: agacha la cabeza y se pone la pata por encima; asoma un ojo y se vuelve a esconder
  const TAPA = { y: -.082, cu: .85, px: .08, py: .10, cx: .66, cy: .38, cz: .16, j: 0, le: 0, pa: 1, v: 1 };
  anim('se tapa el hocico', 'tumbado', 5, [[.8, TAPA], [2.4, { pa: 1, cx: .72 }], [2.7, { pa: .1, cx: .56, my: .6 }], [3.3, { pa: .1, cx: .56, my: .6 }], [3.5, { pa: 1, cx: .72, my: 0 }], [4.2, TAPA]], (t, P) => { P.alc = [{ k: 'dL', w: P.v, n: 'cabeza', p: [-.006, .272, .200], g: .7, y: -1.0, e: .28 }]; delete P.v; }, { cola: 5, meneo: .25 });
  const SOLO = Object.keys(ANIM);                                  // las 16 suyas; las de abajo solo tienen sentido con Kate

  // ---------- Con Kate (juntos.mjs) ----------
  anim('encima', 'encima', 6, [], (t, P, a) => { P.cy += S(a) * .12; P.cz += S(a + 1) * .05; P.cx += S(a * 2) * .03; }, { ...bucle, res: 6, cola: 9, meneo: .3 });
  // Le lame la cara a Kate: la lengua sale y entra, y la cabeza acompaña
  anim('lame', 'encima', 2.2, tope(.4, { aK: 1, v: 1, z: .018, y: .012 }, 1.7), (t, P) => { const k = S(t * PI2 * 3.2) * P.v; P.j = .62 + k * .2; P.le = .75 + k * .25; P.cx -= k * .12; P.pa = .5 * P.v; delete P.v; }, { meneo: .7, cola: 9 });
  // Trepa: patalea con las de detrás mientras las de delante buscan el hombro
  anim('trepa', 'encima', 2, tope(.4, { bx: -.18, cx: -.12, v: 1 }, 1.4), (t, P) => { const k = S(t * PI2 * 2.2) * P.v; P.tLz += -.045 * P.v + k * .035; P.tRz += -.045 * P.v - k * .035; P.tLy += -.012 * P.v + max(0, k) * .03; P.tRy += -.012 * P.v + max(0, -k) * .03; P.dLz += .03 * P.v; P.dRz += .03 * P.v; P.kx += k * .06; delete P.v; }, { meneo: .3 });
  anim('cotillea', 'encima', 4, tope(.7, { z: .022, px: .10, cu: .45, cy: -.55, cx: .10, j: .05, le: 0, mx: -.4, my: -.2, of: .3 }, 3.3), (t, P) => { const k = suave(.7, 1, t) * suave(3.4, 3.1, t); P.cz += S(t * 1.9) * .16 * k; P.cx += S(t * PI2 * 4) * .015 * k; }, { meneo: .5 });
  // Copia a Kate cuando piensa: ladea la cabeza y la mantiene
  anim('piensa', 'sentado', 4.8, [], (t, P, a) => { P.cz = .42 + S(a) * .04; P.cy = -.10; P.j = .05; P.le = 0; P.my = .4; P.mx = -.2; P.oL = .15; P.oR = .15; }, { ...bucle, meneo: .12 });
  anim('mastica', 'sentado', 1.6, [], (t, P, a) => { P.j = .16 + abs(S(a * 4)) * .30; P.le = .15; P.cx = .42 + S(a * 4) * .025; P.cz = S(a * 2) * .06; P.pa = .45; }, { ...bucle, meneo: .8, cola: 5 });
  anim('mimos', 'sentado', 3.2, [], (t, P, a) => { P.pa = 1; P.cz = -.22 + S(a) * .05; P.cx = .22 + S(a * 2) * .03; P.cy = -.12; P.j = .45; P.le = .5; P.bz = -.04; }, { ...bucle, meneo: .8, cola: 8 });
  return { ANIM, POSTURA, SOLO };
}
