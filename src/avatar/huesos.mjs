// De una postura (números con nombre) a los huesos de Kate. Las piernas se calculan al revés: se dice dónde va el pie y salen la cadera
// y la rodilla; lo mismo las manos cuando tienen que llegar a un punto.
// Las medidas (largo de las piernas, altura del tobillo, separación de los pies) salen del cuerpo de Kate.
import * as T from 'three';
const V = () => new T.Vector3(), Q = () => new T.Quaternion(), tope = (x, a, b) => Math.min(b, Math.max(a, x));
export const suave = (a, b, x) => { x = tope((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// Canales de una postura. Cuerpo: x y z (cadera), gx gy gz (todo el cuerpo), hx hy hz (giro de la cadera). tx ty tz pecho, cx cy cz cabeza.
// Brazos (l izquierdo, r derecho): o fuera, d delante, e codo, u antebrazo hacia arriba, m muñeca, w palma, f dedos (0 abiertos, 1 puño).
// Pies (L, R): Lx Ly Lz dónde, Lp talón arriba, Lg girado. mx my: hacia dónde miran los ojos. j: boca abierta. v: un peso libre para cada animación.
export const CERO = Object.fromEntries('x y z gx gy gz hx hy hz cx cy cz tx ty tz lo ld le lu lm lw lf ro rd re ru rm rw rf Lx Ly Lz Lp Lg Rx Ry Rz Rp Rg j v p s ox oz abre vuelo mx my'.split(' ').map((k) => [k, 0]));
export const PIE = .125, GIRO_PIE = .44;                          // cuánto separa los pies y cuánto los abre (como está hecho el modelo)
const B = { L: ['LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand'], R: ['RightShoulder', 'brazoBaculo', 'anteBaculo', 'RightHand'] }, PL = { L: ['LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase'], R: ['RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'] };

export function creaEsqueleto(H) {
  const t0 = V(), t1 = V(), t2 = V(), d = V(), polo = V(), eje = V(), q0 = Q(), q1 = Q(), qp = Q(), eu = new T.Euler(), m4 = new T.Matrix4();
  const cad = H.Hips.position.clone(), quieto = {}, pie0 = {};
  for (const n in H) quieto[n] = H[n].quaternion.clone();
  const base = H.Hips.parent; base.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(base.matrixWorld).invert(), inv2 = new T.Matrix4();
  for (const l of 'LR') { const o = H[PL[l][2]], b = H[PL[l][3]]; pie0[l] = { tob: V().setFromMatrixPosition(m4.multiplyMatrices(inv, o.matrixWorld)), bola: b.position.clone() }; }
  const reposo = {}; for (const n of ['Head', 'Spine2', 'Hips', 'LeftUpLeg', 'RightUpLeg']) reposo[n] = new T.Matrix4().multiplyMatrices(inv, H[n].matrixWorld).invert();
  const palma = H.d2aL.position.length() * .62, TALON = [0, -pie0.L.tob.y, -pie0.L.bola.length() * .62];   // de la muñeca al hueco de la mano; el talón visto desde el tobillo
  const enBase = (o, v) => v.setFromMatrixPosition(m4.multiplyMatrices(inv2, o.matrixWorld));
  // Dos huesos (a, b) para que la punta c llegue a `meta` (en la base), con la rodilla o el codo hacia `pol`
  function dos(a, b, c, meta, pol, peso = 1) {
    const la = b.position.length(), lb = c.position.length(); a.parent.updateWorldMatrix(true, false); m4.multiplyMatrices(inv2, a.parent.matrixWorld).decompose(t1, qp, t2); qp.invert(); t0.copy(a.position).applyMatrix4(m4); d.subVectors(meta, t0);
    const L = tope(d.length(), Math.abs(la - lb) * 1.05, (la + lb) * .9985); d.normalize(); const x = (la * la - lb * lb + L * L) / (2 * L), al = Math.sqrt(Math.max(0, la * la - x * x)); polo.copy(pol).addScaledVector(d, -pol.dot(d)).normalize();
    t1.copy(d).multiplyScalar(x).addScaledVector(polo, al); t2.copy(d).multiplyScalar(L).sub(t1).normalize(); t1.normalize();
    // el hueso de arriba: su abajo hacia la rodilla y su delante, hacia donde dobla
    const hueso = (dir, del) => { const y = dir.clone().negate(), z = del.clone().addScaledVector(y, -del.dot(y)).normalize(), xx = V().crossVectors(y, z); return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(xx, y, z)); };
    const piernas = a.name.includes('Leg'), del = piernas ? polo : polo.clone().negate(), A = hueso(t1, del), Bq = hueso(t2, del);
    q0.copy(qp).multiply(A); a.quaternion.slerp(q0, peso); q1.copy(A).invert().multiply(Bq); b.quaternion.slerp(q1, peso); a.updateWorldMatrix(false, true);
  }
  const E = {
    quieto, reposo, rumbo: Q(), cadera: cad, pie0, palma, pierna: H.LeftLeg.position.length() + H.LeftFoot.position.length(), tobZ: pie0.L.tob.z,   // el largo de la pierna y dónde cae el tobillo: con eso se ajustan los pasos
    punto: (n, x, y, z, v = V()) => v.set(x, y, z).applyMatrix4(reposo[n]).applyMatrix4(m4.multiplyMatrices(inv2, H[n].matrixWorld)),   // un punto del cuerpo de pie y quieto, llevado a donde esté ahora ese hueso
    dedos(l, k, sep = 0) { const s = l === 'R' ? 1 : -1; for (let i = 0; i < 4; i++) { const q = k * (1.06 - i * .04); H[`d${i}a${l}`].rotation.set((i - 1.5) * .07 * sep, 0, s * q * 1.35); H[`d${i}b${l}`].rotation.set(0, 0, s * q * 1.5); } const p = Math.max(0, k); H['d4a' + l].quaternion.copy(quieto['d4a' + l]).multiply(q0.setFromEuler(eu.set(p * .45, 0, 0))); H['d4b' + l].quaternion.copy(quieto['d4b' + l]).multiply(q0.setFromEuler(eu.set(p * .7, 0, 0))); },
    // La mano l, con la palma en `meta`. Con medio peso la palma va a medio camino (si se mezclaran los giros, al pasar de media vuelta el brazo daría un latigazo). gir: cuánto se vuelve la palma. Antebrazo y mano van en línea
    mano(l, meta, peso, gir = 0) { if (peso < .002) return; const [, a, b, c] = B[l].map((n) => H[n]), s = l === 'L' ? 1 : -1; if (peso < 1) { const p = V().set(0, -palma, 0).applyMatrix4(c.matrixWorld).applyMatrix4(inv2); meta = p.lerp(meta, peso); peso = suave(0, .35, peso); } H[B[l][3]].quaternion.slerp(q0.identity(), peso); const lb = c.position.length(), k = c.position.clone(); c.position.multiplyScalar((lb + palma) / lb); dos(a, b, c, meta, t2.set(s * .8, -.75, -.35).applyQuaternion(E.rumbo).clone(), peso); c.position.copy(k); if (gir) c.quaternion.multiply(q0.setFromAxisAngle(eje.set(0, 1, 0), gir * s * peso)); c.updateWorldMatrix(false, true); },
    pon(P0) {
      const P = { ...CERO, ...P0 }; inv2.copy(base.matrixWorld).invert();
      const giro = q1.setFromEuler(eu.set(P.gx, P.gy, P.gz, 'YXZ')).clone();
      H.Hips.position.set(P.x, cad.y - .008 + P.y, cad.z + P.z).applyQuaternion(q0.setFromEuler(eu.set(0, P.gy, 0))); H.Hips.position.x += P.ox; H.Hips.position.z += P.oz; H.Hips.quaternion.copy(giro).multiply(q0.setFromEuler(eu.set(P.hx, P.hy, P.hz)));
      H.Spine.rotation.set(P.tx * .45, P.ty * .4, P.tz * .45); H.Spine2.rotation.set(P.tx * .55, P.ty * .6, P.tz * .55); H.Neck.rotation.set(P.cx * .4, P.cy * .4, P.cz * .45); H.Head.rotation.set(P.cx * .6, P.cy * .6, P.cz * .55);
      for (const l of 'LR') {
        const s = l === 'L' ? 1 : -1, k = l.toLowerCase(), [c, h, a, m] = B[l], o = P[k + 'o'] + .09, D = P[k + 'd'], sube = Math.max(0, o - .5) * .2 + Math.max(0, D - .7) * .12;
        H[c].rotation.set(0, 0, s * sube); H[h].rotation.set(-D, 0, s * (o - sube)); H[a].rotation.set(-P[k + 'e'] - .16, 0, s * P[k + 'u']); H[m].rotation.set(-P[k + 'm'], s * P[k + 'w'], 0); E.dedos(l, P[k + 'f']);
      }
      H.Hips.updateWorldMatrix(true, true);
      const gp = q0.setFromEuler(eu.set(0, P.gy, 0)).clone(), todo = giro.clone().multiply(Q().setFromEuler(new T.Euler(P.hx, P.hy, P.hz))); E.rumbo.copy(P.gx || P.gz ? giro : gp);
      for (const l of 'LR') {
        const s = l === 'L' ? 1 : -1, g = s * GIRO_PIE + P[l + 'g'], p = P[l + 'p'], [a, b, c, e] = PL[l].map((n) => H[n]), qf = gp.clone().multiply(Q().setFromEuler(new T.Euler(p, g, 0, 'YXZ'))), bola = pie0[l].bola, meta = V().set(s * PIE + P[l + 'x'], pie0[l].tob.y + P[l + 'y'], pie0[l].tob.z + P[l + 'z']);
        if (p) { const r = p > 0 ? V().copy(bola) : V().set(...TALON); meta.add(r.clone().applyEuler(new T.Euler(0, g, 0))).sub(r.applyEuler(new T.Euler(p, g, 0, 'YXZ'))); }   // con el talón arriba se apoya en la bola del pie; con la punta arriba, en el talón
        meta.applyQuaternion(gp); meta.x += P.ox; meta.z += P.oz; if (P.vuelo) { meta.lerp(V().set(s * .06, -cad.y + .11, 0).applyQuaternion(todo).add(H.Hips.position), P.vuelo); qf.slerp(todo.clone().multiply(Q().setFromEuler(new T.Euler(P.vuelo * .9, 0, 0))), P.vuelo); } dos(a, b, c, meta, V().set(s * (.18 + P.abre * 2.6) + Math.sin(g) * .5 * (1 - P.abre), .12, 1).applyQuaternion(giro), 1);
        b.updateWorldMatrix(true, false); m4.multiplyMatrices(inv2, b.matrixWorld).decompose(t1, qp, t2); c.quaternion.copy(qp.invert()).multiply(qf); e.rotation.set(p > 0 ? -p * .85 : 0, 0, 0); a.updateWorldMatrix(false, true);
      }
      return P;
    },
  };
  return E;
}
