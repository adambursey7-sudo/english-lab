// Luke: carga luke.glb, le pone la cara y hace las animaciones de posturas-luke.mjs. Se maneja igual que Kate:
//   luke.capa = (P) => …   lo que se suma a cualquier animación (lo usa juntos.mjs)
//   luke.hace('ladra'); luke.paso(dt); luke.fin; luke.mira = { x, y }; luke.objetivo (la cara de Kate, en el mundo)
// Para pasar de una a otra se mezclan los números de las posturas y no los huesos: así las patas siguen pisando, y la que cambia de sitio da un pasito.
// La postura: Las cuatro patas se calculan al revés: se dice dónde pisa cada una y
// salen el hombro y el codo, o la cadera y la rodilla.
// Canales de una postura. Cuerpo: x y z (dónde), gy (hacia dónde mira entero), bx (morro abajo), bz (ladeado). px py pz: el pecho; kx ky kz: la cadera.
// cx cy cz: cabeza (asiente, gira, ladea); cu: el cuello baja y la cabeza se queda mirando al frente. j: boca (0 cerrada, 1 abierta como en el modelo). le: lengua fuera (0 a 1). oL oR: orejas levantadas; of: hacia delante.
// pa: párpado bajado; mx my: hacia dónde miran los ojos; re: costado hinchado (respira). aK: cuánto vuelve la cabeza hacia h.objetivo (un punto del mundo; casi siempre, la cara de Kate).
// ds ts: patas de delante y de detrás sueltas (0 pisan el suelo, 1 van con el cuerpo: al saltar o en brazos).
// alc: patas que llegan a un punto del cuerpo: [{ k: 'dL', w: peso, n: hueso, p: [x, y, z] del perro de pie y quieto, g: punta abajo, y: pata girada, e: cuánto puede alargarse }]; con m en vez de n y p, un punto del mundo.
// cm: cola a un lado (meneo); cs: cola más enroscada (+) o caída (-). Patas (dL dR delante, tL tR detrás): dLx dLy dLz dónde pisa, dLp punta abajo.
import * as T from 'three';
import { carga } from './modelo.mjs';
import { ponCaraLuke } from './cara-luke.mjs';
import { creaPosturasLuke, suave, CERO } from './posturas-luke.mjs';
import { Parpado, Mirada } from './vida.mjs';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), tope = (x, a, b) => Math.min(b, Math.max(a, x));
export const BASE = { j: 1, le: 1 };                              // de pie, como viene: boca abierta y lengua fuera
const PATAS = { dL: ['brazoL', 'antebrazoL', 'manoL'], dR: ['brazoR', 'antebrazoR', 'manoR'], tL: ['musloL', 'piernaL', 'pieL'], tR: ['musloR', 'piernaR', 'pieR'] };

export async function creaLuke() {
  const { g, H, malla, medidas } = await carga('luke'), h = new T.Group(); h.add(g); h.huesos = H; h.malla = malla; h.medidas = medidas; h.updateMatrixWorld(true);
  const t0 = V(), t1 = V(), t2 = V(), d = V(), polo = V(), q0 = Q(), qp = Q(), eu = new T.Euler(), m4 = new T.Matrix4(), inv = new T.Matrix4(), quieto = {}, centro = H.cuerpo.position.clone();
  const largo = {}; for (const n in H) largo[n] = H[n].position.y;
  for (const n in H) quieto[n] = H[n].quaternion.clone();
  const hueso = (dir, del) => { const y = dir.clone().negate(), z = del.clone().addScaledVector(y, -del.dot(y)).normalize(), x = V().crossVectors(y, z); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); };
  // Dos huesos (a, b) para que la punta c llegue a `meta`, doblando hacia `pol`. Su delante siempre mira al morro
  function dos(a, b, c, meta, pol, alreves) {
    const la = b.position.length(), lb = c.position.length(); a.parent.updateWorldMatrix(true, false); m4.multiplyMatrices(inv, a.parent.matrixWorld).decompose(t1, qp, t2); qp.invert(); t0.copy(a.position).applyMatrix4(m4); d.subVectors(meta, t0);
    const L = tope(d.length(), Math.abs(la - lb) * 1.05, (la + lb) * .9985); d.normalize(); const x = (la * la - lb * lb + L * L) / (2 * L), al = Math.sqrt(Math.max(0, la * la - x * x)); polo.copy(pol).addScaledVector(d, -pol.dot(d)).normalize();
    t1.copy(d).multiplyScalar(x).addScaledVector(polo, al); t2.copy(d).multiplyScalar(L).sub(t1).normalize(); t1.normalize();
    const del = alreves ? polo.clone().negate() : polo, A = hueso(t1, del), B = hueso(t2, del); a.quaternion.copy(qp).multiply(A); b.quaternion.copy(A).invert().multiply(B); a.updateWorldMatrix(false, true);
  }
  const giro = (n, x, y, z) => H[n].quaternion.copy(quieto[n]).multiply(q0.setFromEuler(eu.set(x, y, z)));
  const cara = ponCaraLuke(malla, medidas.cabeza), reposo = {}, objL = V(), rumbo = Q(), RP = Q(), sal = { e: 0, v: 0, y: null, vy: 0 }; h.objetivo = new T.Vector3(-.42, 1.38, .05); H.cuello.rotation.order = H.cabeza.rotation.order = 'YXZ';
  const todo = (P0) => { const P = { ...CERO, ...BASE }; for (const n in P0) P[n] = P0[n]; return P; };
  function dobla(P) {
    g.updateWorldMatrix(true, false); inv.copy(g.matrixWorld).invert(); rumbo.setFromEuler(eu.set(0, P.gy, 0));
    H.cuerpo.position.set(centro.x + P.x, centro.y + P.y, centro.z + P.z).applyQuaternion(rumbo); H.cuerpo.quaternion.setFromEuler(eu.set(P.bx, P.gy, P.bz, 'YXZ')); eu.order = 'XYZ';
    H.pecho.rotation.set(P.px, P.py, P.pz); H.cadera.rotation.set(P.kx, P.ky, P.kz); let { cx, cy } = P;
    if (P.aK) { H.pecho.updateWorldMatrix(true, false); objL.copy(h.objetivo).applyMatrix4(m4.copy(H.pecho.matrixWorld).invert()).sub(H.cuello.position); objL.y -= .06; cy += (tope(Math.atan2(objL.x, objL.z), -1.25, 1.25) - cy) * P.aK; cx += (tope(-Math.atan2(objL.y, Math.hypot(objL.x, objL.z)), -.8, .6) - cx) * P.aK; }
    H.cuello.rotation.set(cx * .4 + P.cu, cy * .4, P.cz * .4); H.cabeza.rotation.set(cx * .6 - P.cu * .85, cy * .6, P.cz * .6);
    giro('mandibula', -(1 - P.j) * .70, 0, 0); giro('lengua', (1 - P.le) * .2, 0, 0); H.lengua.scale.set(.75 + .25 * P.le, .5 + .5 * P.le, .1 + .9 * P.le);   // la boca viene abierta .70 de giro; la lengua se encoge hacia dentro
    for (const [l, s] of [['L', 1], ['R', -1]]) giro('oreja' + l, -P.of - tope(cx, -.5, .9) * .4, 0, s * Math.max(-.18, P['o' + l] + sal.e - s * P.cz * .6));   // las orejas cuelgan: al ladear la cabeza, la de abajo se separa y la otra se pega
    for (let i = 0; i < 4; i++) giro('cola' + i, P.cm * (.25 + i * .12), 0, P.cs * (.18 + i * .1));
    H.cuerpo.updateWorldMatrix(true, true);
    for (const k in PATAS) {
      const [a, b, c] = PATAS[k].map((n) => H[n]), M = medidas.patas[k], del = k[0] === 'd', so = P[k[0] + 's'], al = P.alc?.find((x) => x.k === k && x.w > .002), w = al ? al.w : 0, p = P[k + 'p'] + (al ? (al.g - P[k + 'p']) * w : 0);
      RP.copy(rumbo).slerp(H.cuerpo.quaternion, Math.max(so, w)); const punta = V().fromArray(M.punta).applyEuler(eu.set(p, (al?.y || 0) * w, 0, 'YXZ')).applyQuaternion(RP), pisa = V().fromArray(M.suelo).add(t0.set(P[k + 'x'], P[k + 'y'], P[k + 'z'])), meta = pisa.clone().applyQuaternion(rumbo);
      if (so) meta.lerp(pisa.sub(centro).applyQuaternion(H.cuerpo.quaternion).add(H.cuerpo.position), so);
      eu.order = 'XYZ'; if (al) meta.lerp(al.m ? t0.copy(al.m).applyMatrix4(inv) : h.punto(al.n, ...al.p), w); const es = 1 + (al?.e || 0) * w; b.position.y = largo[b.name] * es; c.position.y = largo[c.name] * es;
      dos(a, b, c, meta.sub(punta), V().set(del ? (k[1] === 'L' ? .9 : -.9) * w : 0, 0, del ? -1 : 1).applyQuaternion(RP), del);
      b.updateWorldMatrix(true, false); m4.multiplyMatrices(inv, b.matrixWorld).decompose(t1, qp, t2); c.quaternion.copy(qp.invert()).multiply(hueso(punta.clone().normalize(), V().set(0, 0, 1).applyQuaternion(RP)));
    }
    h.updateMatrixWorld(true); return P;
  }
  h.punto = (n, x, y, z, v = V()) => v.set(x, y, z).applyMatrix4(reposo[n]).applyMatrix4(m4.multiplyMatrices(inv, H[n].matrixWorld));   // un punto del perro de pie y quieto, llevado a donde esté ahora ese hueso

  const { ANIM, POSTURA, SOLO } = creaPosturasLuke(), par = new Parpado(), ojos = new Mirada(); let act = null, ahora = todo({}), de = null, mezcla = 1, pasa = 0;
  Object.assign(h, { ANIM, SOLO, mira: { x: 0, y: 0 }, fin: false });
  // De una postura a otra: todos los números a la vez, y la pata que cambia de sitio se levanta un poco
  const entre = (A, B, w) => { const P = {}; for (const n in CERO) P[n] = A[n] + (B[n] - A[n]) * w; for (const k in PATAS) { const l = Math.hypot(A[k + 'x'] - B[k + 'x'], A[k + 'z'] - B[k + 'z']); P[k + 'y'] += Math.min(.022, l * .6) * Math.sin(w * Math.PI); } P.alc = [...(A.alc || []).map((x) => ({ ...x, w: x.w * (1 - w) })), ...(B.alc || []).map((x) => ({ ...x, w: x.w * w }))].sort((x, y) => y.w - x.w); return P; };
  h.hace = (n, { una = !ANIM[n].bucle, pasa: p } = {}) => {
    const A = ANIM[n], antes = act ? ANIM[act.n].en : 'pie'; pasa = p ?? (A.en === antes ? .3 : A.en === 'encima' || antes === 'encima' ? .6 : A.en === 'tumbado' || antes === 'tumbado' ? .75 : .5); de = { ...ahora }; de.gy -= Math.round(de.gy / (Math.PI * 2)) * Math.PI * 2;
    act = { n, t: 0, una }; mezcla = 0; h.fin = false; h.haciendo = n; h.vel = A.vel || 0; h.en = A.en; };
  h.para = () => { act = null; h.haciendo = null; };
  h.altura = centro; h.luego = () => POSTURA[ANIM[h.haciendo]?.en || 'pie'];          // lo que hace después de una que no se repite: sigue de pie, sentado o tumbado
  h.paso = (dt) => {
    if (!act) return; const A = ANIM[act.n]; act.t += dt; if (act.t >= A.dura) { if (act.una) { act.t = A.dura; h.fin = true; } else act.t %= A.dura; }
    let P = todo(A.p(act.t)); if (mezcla < pasa) { mezcla += dt; const w = suave(0, pasa, mezcla); if (w < 1) P = entre(de, P, w); } ahora = P; if (h.capa) { P = { ...P, alc: [...(P.alc || [])] }; h.capa(P); } dobla(P);
    // Las orejas van con retraso: suben cuando la cabeza baja de golpe
    const y = H.cabeza.matrixWorld.elements[13], q = Math.min(dt, .05); if (sal.y !== null && dt > 0 && dt < .1) { const vy = (y - sal.y) / dt; sal.v += (vy - sal.vy) * -2.6; sal.vy = vy; } else sal.vy = 0; sal.y = y; for (let i = 0; i < 4; i++) { sal.v += (-190 * sal.e - 13 * sal.v) * q / 4; sal.e = tope(sal.e + sal.v * q / 4, -.15, .8); }
    ojos.paso(dt, h.mira.x + P.mx, h.mira.y + P.my, .7); cara.pon(ojos.x, ojos.y, Math.max(par.paso(dt), P.pa), P.le * suave(.1, .5, P.j), P.re);
  };
  // Para las fotos y las medidas: la animación n en el segundo ta, de golpe
  h.va = (n, ta) => { h.hace(n, { una: true, pasa: 0 }); sal.e = sal.v = 0; sal.y = null; h.paso(ta); cara.pon(ahora.mx, ahora.my, ahora.pa, ahora.le * suave(.1, .5, ahora.j), ahora.re); };
  h.pon = (P0) => { h.para(); sal.e = sal.v = 0; const P = ahora = todo(P0); dobla(P); cara.pon(P.mx, P.my, P.pa, P.le * suave(.1, .5, P.j), P.re); return P; };
  h.pon({}); for (const n of ['cabeza', 'cuello', 'pecho', 'cadera', 'cuerpo']) reposo[n] = new T.Matrix4().multiplyMatrices(inv, H[n].matrixWorld).invert();
  return h;
}
