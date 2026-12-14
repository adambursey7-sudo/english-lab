// Las cosas de las animaciones de Kate (taza de té, libro, reloj de arena, ficha, flor, bolas y lápiz), hechas con formas sencillas:
// se crean la primera vez que hacen falta y se guardan escondidas. También el humo, los pétalos y las estrellitas.
import * as T from 'three';
const mat = (color, mas = {}) => new T.MeshStandardMaterial({ color, roughness: .8, ...mas }), S = Math.sin, C = Math.cos;
const malla = (g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; return o; }, grupo = (...l) => { const g = new T.Group(); g.add(...l); return g; };
function hojaGeo(largo, ancho, N = 6) { const p = [], ix = []; for (let i = 0; i <= N; i++) { const u = i / N, w = S(Math.PI * u ** .75) * ancho; p.push(-w, u * largo, S(u * 2.6) * largo * .1, w, u * largo, S(u * 2.6) * largo * .1); } for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }

const AZUL = 0x1f4fbf;
const HACE = {
  taza() { const m = mat(0xf4f1ea, { roughness: .35, side: T.DoubleSide }), p = [[0, -.04], [.026, -.04], [.036, -.02], [.039, .04], [.035, .04], [.032, -.02], [0, -.032]].map(([x, y]) => new T.Vector2(x, y)), g = grupo(malla(new T.LatheGeometry(p, 24), m), malla(new T.TorusGeometry(.021, .0055, 8, 16, Math.PI), m, .037, .002, 0, 0, 0, -Math.PI / 2), malla(new T.TorusGeometry(.0385, .0028, 6, 24), mat(AZUL, { roughness: .4 }), 0, .022, 0, Math.PI / 2), malla(new T.CircleGeometry(.034, 20), mat(0x8a4b1f, { roughness: .3 }), 0, .03, 0, -Math.PI / 2)); g.scale.setScalar(1.15); g.userData.punta = new T.Vector3(0, .06, 0); return g; },
  libro() {
    const tapa = mat(AZUL), pag = mat(0xf1ead8, { side: T.DoubleSide }), tinta = mat(0x3a3f4a), g = new T.Group();
    for (const s of [-1, 1]) { const m = new T.Group(), h = new T.PlaneGeometry(.143, .19, 10, 1), p = h.attributes.position; m.add(malla(new T.BoxGeometry(.15, .006, .2), tapa, s * .075, 0, 0)); for (let i = 0; i < p.count; i++) p.setZ(i, .012 + .014 * S((p.getX(i) * s / .143 + .5) * 2.6)); h.computeVertexNormals(); m.add(malla(h, pag, s * .073, 0, 0, -Math.PI / 2)); for (let i = 0; i < 9; i++) m.add(malla(new T.PlaneGeometry(.1 - (i % 3) * .012, .0035), tinta, s * .076, .0262, -.07 + i * .0165, -Math.PI / 2)); m.rotation.z = s * .12; g.add(m); }
    return g;
  },
  reloj() { const m = mat(0x6b4526), v = new T.MeshPhysicalMaterial({ color: 0xdfeef0, roughness: .05, transparent: true, opacity: .32 }), a0 = mat(0xd9b56a), g = new T.Group(); for (const s of [-1, 1]) { g.add(malla(new T.CylinderGeometry(.045, .045, .01, 20), m, 0, s * .075, 0)); const c = malla(new T.SphereGeometry(.034, 16, 12), v, 0, s * .036, 0); c.castShadow = false; g.add(c); } for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(malla(new T.CylinderGeometry(.004, .004, .15, 6), m, C(a) * .038, 0, S(a) * .038)); } g.add(malla(new T.ConeGeometry(.026, .028, 14), a0, 0, -.054, 0), malla(new T.CylinderGeometry(.0015, .0015, .05, 5), a0, 0, -.02, 0)); return g; },
  // Una ficha de ejercicios: cartulina blanca con la franja azul y unas líneas
  ficha() { const g = grupo(malla(new T.BoxGeometry(.13, .09, .003), mat(0xfbfaf6, { roughness: .6 }), 0, .045, 0), malla(new T.PlaneGeometry(.13, .018), mat(AZUL), 0, .081, .0018)), gris = mat(0x9aa3ad); for (let i = 0; i < 4; i++) g.add(malla(new T.PlaneGeometry(.1 - (i % 2) * .025, .004), gris, -(i % 2) * .0125, .058 - i * .013, .0018)); return g; },
  flor() { const v = mat(0x4f7a35, { side: T.DoubleSide }), p = mat(0xf6e6ee, { side: T.DoubleSide, roughness: .6 }), g = grupo(malla(new T.CylinderGeometry(.003, .004, .2, 6), v, 0, .05, 0)); for (let i = 0; i < 9; i++) { const a = new T.Group(); a.rotation.y = i / 9 * Math.PI * 2; a.position.y = .15; a.add(malla(hojaGeo(.048, .011), p, 0, 0, .006, 1.15)); g.add(a); } g.add(malla(new T.SphereGeometry(.013, 12, 8), mat(0xe0a92c), 0, .155, 0), malla(hojaGeo(.06, .014), v, 0, .04, 0, .8, 1), malla(hojaGeo(.055, .013), v, 0, .07, 0, .8, 3.6)); g.userData.punta = new T.Vector3(0, .17, 0); return g; },
  bolas() { const g = new T.Group(); for (const c of [0xe2483d, 0xf2c230, 0x2f6fdb]) g.add(malla(new T.IcosahedronGeometry(.035, 2), mat(c, { roughness: .5 }))); return g; },
  // Una galleta de perro con forma de hueso
  galleta() { const m = mat(0xc98a45, { roughness: .9 }), g = grupo(malla(new T.CapsuleGeometry(.0065, .03, 4, 10), m, 0, 0, 0, 0, 0, Math.PI / 2)); for (const a of [-1, 1]) for (const b of [-1, 1]) g.add(malla(new T.SphereGeometry(.0085, 10, 8), m, a * .019, b * .0065, 0)); return g; },
  lapiz() { return grupo(malla(new T.CylinderGeometry(.0055, .0055, .17, 6), mat(0xf2c230, { roughness: .5 }), 0, .1, 0), malla(new T.ConeGeometry(.0055, .02, 6), mat(0xe3c9a0), 0, .195, 0), malla(new T.ConeGeometry(.002, .007, 6), mat(0x2a2a2a), 0, .2015, 0), malla(new T.CylinderGeometry(.0058, .0058, .014, 8), mat(0xe58a9a), 0, .008, 0)); },
};

// ---------- Humo, pétalos y estrellitas ----------  [colores, opacidad; 2 = hoja sólida]
const TIPO = { humo: [[0xd9dcd8, 0xeceeea], .2], estrella: [[0xffe27a, 0xfff6c8, 0xffc43a], 1], petalo: [[0xf6e6ee, 0xf6dfe0], 2] };
function creaChispas(h) {
  const N = 160, M = 50, p = new Float32Array(N * 3), c = new Float32Array(N * 4), s = new Float32Array(N), g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('tinte', new T.BufferAttribute(c, 4)); g.setAttribute('tam', new T.BufferAttribute(s, 1));
  const pts = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { alto: { value: 900 } }, vertexShader: 'attribute vec4 tinte;attribute float tam;varying vec4 v;uniform float alto;void main(){v=tinte;vec4 q=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=tam*alto*projectionMatrix[1][1]/max(.1,-q.z);}', fragmentShader: 'varying vec4 v;void main(){float d=length(gl_PointCoord-.5)*2.;float a=v.a*smoothstep(1.,.1,d);if(a<.01)discard;gl_FragColor=vec4(v.rgb*(1.+.8*smoothstep(.4,0.,d)),a);\n#include <colorspace_fragment>\n}' })); pts.frustumCulled = false; pts.visible = false;
  const im = new T.InstancedMesh(hojaGeo(1, .2), new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .8 }), M), co = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), esc = new T.Vector3(), L = [], l3 = []; im.frustumCulled = false; im.visible = false; im.castShadow = true; h.add(pts, im);
  for (let i = 0; i < M; i++) im.setMatrixAt(i, m4.makeScale(0, 0, 0)); pts.onBeforeRender = (r) => { pts.material.uniforms.alto.value = r.domElement.height / 2; };
  return {
    echa(n, pos, tipo, { f = .5, g = .3, y = 0, z = 0, vida = 1, s = .03 } = {}) { const [cols, op] = TIPO[tipo], li = op === 2 ? l3 : L, MAX = op === 2 ? M : N; for (let i = 0; i < n && li.length < MAX; i++) { const a = Math.random() * 6.283, b = Math.acos(Math.random() * 2 - 1), k = f * (.35 + Math.random() * .65); li.push({ x: pos.x, y: pos.y, z: pos.z, vx: S(b) * C(a) * k, vy: C(b) * k + y, vz: S(b) * S(a) * k + z * .6, g, t: 0, vida: vida * (.7 + Math.random() * .6), s: s * (.6 + Math.random() * .8), c: cols[i % cols.length], op, tipo, r: Math.random() * 6 }); } },
    paso(dt) {
      if (!L.length && !l3.length && !pts.visible && !im.visible) return;
      for (const li of [L, l3]) for (let i = li.length - 1; i >= 0; i--) {
        const o = li[i]; o.t += dt; if (o.t > o.vida) { li.splice(i, 1); continue; } o.vy -= o.g * dt; const fr = Math.exp(-dt * (o.tipo === 'estrella' ? 1.6 : o.op === 2 ? 1.8 : .4)); o.vx *= fr; o.vz *= fr;
        if (o.op === 2) { o.vy = Math.max(o.vy, -.45); o.x += S(o.t * 4 + o.r) * .25 * dt; } o.x += o.vx * dt; o.y = Math.max(.004, o.y + o.vy * dt); o.z += o.vz * dt;
      }
      L.forEach((o, i) => { p.set([o.x, o.y, o.z], i * 3); co.setHex(o.c); const u = o.t / o.vida; c.set([co.r, co.g, co.b, o.op * Math.min(1, u * 8) * (1 - u) ** .8], i * 4); s[i] = o.s * (o.tipo === 'humo' ? 1 + u * 3.5 : 1); }); g.setDrawRange(0, L.length); pts.visible = L.length > 0; if (L.length) for (const k in g.attributes) g.attributes[k].needsUpdate = true;
      if (!l3.length && !im.visible) return;
      for (let i = 0; i < M; i++) { const o = l3[i]; if (!o) { im.setMatrixAt(i, m4.makeScale(0, 0, 0)); continue; } const u = o.t / o.vida, k = o.s * Math.min(1, (1 - u) * 5); im.setMatrixAt(i, m4.compose(v.set(o.x, o.y, o.z), q.setFromEuler(e.set(o.r + o.t * 3, o.r * 2 + o.t * 2, S(o.t * 3 + o.r))), esc.setScalar(k))); im.setColorAt(i, co.setHex(o.c)); }
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.visible = l3.length > 0;
    },
  };
}

// Lo que puede pedir una animación (k.lleva, k.chispas…). h: Kate; H: sus huesos; E: el esqueleto
export function creaCosas(h, H, E) {
  const hay = {}, usa = new Set(), V = () => new T.Vector3(), v = V(), inv = new T.Matrix4(), ch = creaChispas(h), cad = new Map(); let dt = 0;
  const o = (n) => { usa.add(n); if (!hay[n]) { hay[n] = HACE[n](); h.add(hay[n]); } hay[n].visible = true; return hay[n]; }, enH = (ob, x, y, z, w = V()) => w.set(x, y, z).applyMatrix4(ob.matrixWorld).applyMatrix4(inv);
  const palma = (l, w = V()) => enH(H[l === 'L' ? 'LeftHand' : 'RightHand'], (l === 'L' ? -1 : 1) * .026, -E.palma, 0, w);   // el hueco de la mano
  const k = {
    de: (n, x, y, z) => E.punto(n, x, y, z, V()), local: (x, y, z) => new T.Vector3(x, y, z), palma,
    dedo: (l) => enH(H['d3b' + l], 0, -.045, 0),                 // la punta del dedo que señala
    chispas: (n, p, tipo, op) => ch.echa(n, p, tipo, op), cada: (s) => { const u = (cad.get(s) || 0) + dt; cad.set(s, u >= s ? u % s : u); return u >= s; },
    lleva(n, l, si, giro = 0) { if (!si) return; const g = o(n); palma(l, g.position); g.rotation.set(n === 'lapiz' ? .9 : n === 'taza' ? -giro : 0, n === 'taza' ? -.9 : 0, n === 'reloj' ? giro : 0); },
    entre(n, si, x, y, z, gx) { if (!si) return; const g = o(n); g.position.copy(palma('L')).add(palma('R', v)).multiplyScalar(.5).add(v.set(x, y, z)); g.rotation.set(-gx, 0, 0); },
    punta: (n) => { const g = o(n); g.updateMatrix(); return g.userData.punta.clone().applyMatrix4(g.matrix); },
    // Tres bolas de malabares: salen de una mano, suben por delante de la cara y caen en la otra
    bolas(t, v0) { if (v0 < .3) return; o('bolas').children.forEach((b, i) => { const u = (t * .95 + i / 3) % 1, a = u < .5 ? u * 2 : (u - .5) * 2, s = u < .5 ? 1 : -1; b.position.set(s * (a - .5) * .42, .96 + S(a * Math.PI) * .5 * v0, .33); b.rotation.x = t * 5 + i; }); },
  };
  return { k, paso(d, hace) { dt = d; inv.copy(h.matrixWorld).invert(); usa.clear(); hace?.(k); for (const n in hay) if (!usa.has(n)) hay[n].visible = false; ch.paso(d); } };
}
