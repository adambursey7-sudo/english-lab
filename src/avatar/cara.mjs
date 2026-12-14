// La cara de Kate: la boca (que viene modelada sonriendo y enseñando los dientes) se cierra, se abre y cambia de forma; cejas, párpados y
// ojos que miran. Todo va en «unidades de cara»: origen entre los ojos, u hacia su izquierda, v hacia arriba, w hacia el frente.
// Los ojos están en u ±.0605; la boca, de u -.066 a .060 y v -.108; la barbilla, en v -.20. Las gafas y el pelo no se mueven (_fijo).
import * as T from 'three';
export const GESTOS = { boca: 0, parpado: 1, cejas: 2, sonrisa: 3, ancha: 4, redonda: 5, cierra: 6, muerde: 7, ceno: 8, entorna: 9 };
const su = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, g = (x, y, cx, cy, rx, ry) => Math.exp(-(((x - cx) / rx) ** 2) - ((y - cy) / ry) ** 2);
const BU = -.003, BA = .063, MAND = .17;                          // centro y medio ancho de la boca; cuánto gira la mandíbula abierta del todo
const corte = (u) => -.1320 + .0255 * Math.abs((u - BU) / BA) ** 2.3;   // por donde se abre: el filo de abajo de los dientes (igual que en taller/monta-kate.py)
const labio = (u) => -.1145 + .0065 * ((u - BU) / BA) ** 2;       // el filo del labio de arriba
const hondo = (u) => .197 - 10 * (u - BU) ** 2;                   // cuánto sale el labio de abajo
const centro = (u) => su(BA * .93, BA * .35, Math.abs(u - BU));   // 1 en el centro de la boca, 0 en las comisuras
const gira = (v, w, a) => { const rv = v + .05, c = Math.cos(a), s = Math.sin(a); return [rv * c - w * s - rv, rv * s + w * c - w]; };   // la mandíbula gira delante de la oreja
// Cada gesto: de un punto de la cara (low = 1 si está por debajo del corte de la boca) a cuánto se mueve
const MUEVE = [
  (u, v, w, low) => { const x = u - BU; if (!low) return [0, .004 * g(x, v, 0, -.108, .04, .012) * su(.15, .19, w), 0]; const m = centro(u), k = (m + (1 - m) * su(0, .065, corte(u) - v)) * su(-.02, .10, w) * su(-.27, -.205, v) * su(.19, .13, Math.abs(u)), [dv, dw] = gira(v, w, MAND * k); return [-x * .06 * k, dv, dw]; },
  () => [0, 0, 0],                                                // el párpado se pinta (más abajo), no se mueve nada
  (u, v, w) => [0, .012 * g(Math.abs(u), v, .065, .055, .05, .022) * su(.031, .043, v) * su(.13, .17, w), 0],
  (u, v, w) => { const x = u - BU, ax = Math.abs(x), s = Math.sign(x), f = su(.12, .16, w), c = g(ax, v, .06, -.108, .028, .028) * f, p = g(ax, v, .075, -.075, .035, .035) * f * su(-.05, -.072, v); return [s * (.008 * c + .003 * p), .011 * c + .006 * p, -.006 * c + .003 * p]; },
  (u, v, w) => { const x = u - BU, c = g(Math.abs(x), v, .058, -.112, .03, .03) * su(.12, .16, w); return [Math.sign(x) * .008 * c, 0, -.005 * c]; },
  (u, v, w) => { const x = u - BU, f = su(.12, .16, w), c = g(x, v, 0, -.122, .07, .03) * f; return [-x * .40 * c, (-.122 - v) * .12 * c, .010 * g(x, v, 0, -.122, .04, .025) * f]; },
  (u, v, w, low) => { const x = u - BU, ax = Math.abs(x), f = su(.10, .15, w); if (!low) return [0, -.003 * g(x, v, 0, -.111, .06, .010) * f, 0]; const k = su(-.215, -.15, v) * f, hueco = (Math.max(0, labio(u) - corte(u)) + .002) * su(BA * .97, BA * .78, ax); return [0, hueco * k, (.003 + .005 * su(.006, 0, corte(u) - v)) * k * su(BA * .93, BA * .6, ax)]; },
  (u, v, w, low) => { const c = low ? g(u - BU, v, 0, -.136, .04, .012) * su(.12, .16, w) : 0; return [0, .008 * c, -.007 * c]; },
  (u, v, w) => { const c = g(Math.abs(u), v, .035, .05, .03, .02) * su(.031, .043, v) * su(.13, .17, w); return [-Math.sign(u) * .005 * c, -.006 * c, .002 * c]; },
  (u, v, w) => [0, .004 * g(Math.abs(u), v, .06, -.03, .035, .015) * su(.12, .16, w), 0],
];

// Lo de dentro de la boca: el hueco oscuro (su mitad de abajo va con la mandíbula) y la lengua. Los dientes de arriba son los del modelo
function dentro() {
  const p = [], c = [], w = [], ix = [];
  const malla = (N, M, f) => { const b = p.length / 3; for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) { const [x, y, z, r, v, a, k] = f(j / N * 2 - 1, i / M); p.push(x, y, z); c.push(r, v, a); w.push(k); } for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = b + i * (N + 1) + j, q = a + N + 1; ix.push(a, q, a + 1, a + 1, q, q + 1); } };
  malla(16, 14, (a, b) => { const h = Math.sin(b * Math.PI), u = BU + a * BA * .9 * (1 - .06 * h), arriba = b < .5, k = su(.35, .65, b) * centro(u), o = .05 * (1 - h * .8) + .004; return [u, corte(u) + (arriba ? 1 : -1) * h * .012 * (1 - a * a) + (arriba ? .004 : -.0005), hondo(u) - (arriba ? .018 : .011) - h * .09 * (1 - a ** 6), o * 1.6, o * .35, o * .3, k]; });
  malla(12, 10, (a, b) => { const an = .037 * Math.sqrt(Math.max(0, 1 - Math.max(0, (b - .35) / .65) ** 2.4)), u = BU + a * an, l = .3 + .7 * b; return [u, corte(BU) - .004 + .007 * (1 - a * a) - b * b * .004, .095 + b * .083, .42 * l, .13 * l, .12 * l, .92]; });   // la lengua: redonda por delante y oscura hacia el fondo
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setIndex(ix); return { G, w };
}

// malla: la de Kate; C: { escala, origen, giro, parpado } (de kate.glb); H: los huesos
export function ponCara(malla, C, H) {
  const geo = malla.geometry, P = geo.attributes.position, L = geo.attributes._labio, F = geo.attributes._fijo, n = P.count, sacos = MUEVE.map(() => new Float32Array(n * 3)), co = Math.cos(C.giro), si = Math.sin(C.giro), e = C.escala, [ox, oy] = C.origen;
  const aCara = (x, y, z) => { const dx = (x - ox) / e, dy = (y - oy) / e; return [dx * co + dy * si, -dx * si + dy * co, z / e]; }, deCara = (u, v, w) => [ox + (u * co - v * si) * e, oy + (u * si + v * co) * e, w * e];
  for (let i = 0; i < n; i++) {
    const quieto = F.getX(i); if (quieto > .99) continue; const [u, v, w] = aCara(P.getX(i), P.getY(i), P.getZ(i)); if (w < -.05 || v < -.3 || v > .12 || Math.abs(u) > .22) continue;
    MUEVE.forEach((f, k) => { const d = f(u, v, w, L.getX(i)), m = (1 - quieto) * e; sacos[k][i * 3] = (d[0] * co - d[1] * si) * m; sacos[k][i * 3 + 1] = (d[0] * si + d[1] * co) * m; sacos[k][i * 3 + 2] = d[2] * m; });
  }
  geo.morphAttributes.position = sacos.map((s) => new T.BufferAttribute(s, 3)); geo.morphTargetsRelative = true; malla.updateMorphTargets(); const m = malla.morphTargetInfluences;

  const { G, w } = dentro(), q = G.attributes.position, ab = new Float32Array(q.count * 3), ki = new Uint16Array(q.count * 4), kw = new Float32Array(q.count * 4), kc = malla.skeleton.bones.indexOf(H.Head);
  for (let i = 0; i < q.count; i++) { const u = q.getX(i), v = q.getY(i), z = q.getZ(i), [dv, dw] = gira(v, z, MAND * w[i]); ab[i * 3] = -dv * si * e; ab[i * 3 + 1] = dv * co * e; ab[i * 3 + 2] = dw * e; q.setXYZ(i, ...deCara(u, v, z)); ki[i * 4] = kc; kw[i * 4] = 1; }
  G.setAttribute('skinIndex', new T.BufferAttribute(ki, 4)); G.setAttribute('skinWeight', new T.BufferAttribute(kw, 4)); G.morphAttributes.position = [new T.BufferAttribute(ab, 3)]; G.morphTargetsRelative = true; G.computeVertexNormals();
  const boca = new T.SkinnedMesh(G, new T.MeshStandardMaterial({ vertexColors: true, roughness: .7, side: T.DoubleSide })); boca.frustumCulled = false; boca.visible = false; malla.parent.add(boca); boca.bind(malla.skeleton, malla.bindMatrix); boca.name = 'boca';

  // Los ojos se pintan encima de la textura: el blanco, el iris azul que mira a donde se le diga y el párpado que baja
  const piel = new T.Color().setRGB(...C.parpado, T.SRGBColorSpace), U = { uMira: { value: new T.Vector2() }, uPar: { value: 0 }, uPiel: { value: piel }, uCara: { value: new T.Vector3(ox, oy, e) }, uGiro: { value: new T.Vector2(co, si) } };
  malla.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec3 uCara; uniform vec2 uGiro; varying vec3 vCara;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec2 q=(position.xy-uCara.xy)/uCara.z; vCara=vec3(q.x*uGiro.x+q.y*uGiro.y,-q.x*uGiro.y+q.y*uGiro.x,position.z/uCara.z); }');
    s.fragmentShader = `uniform vec2 uMira; uniform float uPar; uniform vec3 uPiel; varying vec3 vCara; float enOjo=0.,enPar=0.;
      float azar(float n){return fract(sin(n*91.37)*4375.5);} float hilo(float a){float i=floor(a),f=fract(a);return mix(azar(i),azar(i+1.),f*f*(3.-2.*f));}\n` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { float t=(abs(vCara.x)-.0605)/.0258,y=vCara.y; if(vCara.z>.15&&vCara.z<.197&&abs(t)<1.15&&abs(y)<.02){
        float t2=t*t,al=.0117+.0015*t-.008*t2-.005*t2*t2,ba=-.0096+.0015*t+.004*t2+.0025*t2*t2,L=mix(al,ba-.0006,uPar),w=max(fwidth(y),.0003);
        float den=smoothstep(ba-w,ba+w,y)*smoothstep(al+w,al-w,y),ojo=den*smoothstep(L+w,L-w,y);
        vec2 d=(vec2(vCara.x,y)-vec2(sign(vCara.x)*.0595,.0006)-uMira*vec2(.0075,.004))/.0135; float r=length(d),a=atan(d.y,d.x);
        vec3 c=vec3(.80,.79,.80)*(1.-.45*smoothstep(.45,1.1,abs(t)));
        vec3 I=mix(vec3(.16,.36,.78),vec3(.03,.10,.36),smoothstep(.35,.95,r))*(.7+.4*hilo(a*9.+r*1.5)+.3*hilo(a*23.+3.)); I=mix(I,vec3(.008,.014,.05),smoothstep(.8,1.,r)); I=mix(vec3(.003),I,smoothstep(.36,.44,r));
        c=mix(I,c,smoothstep(.97,1.04,r)); c+=.9*smoothstep(.2,.1,length(d-vec2(.3,.3)))+.35*smoothstep(.1,.04,length(d-vec2(-.3,-.28)));
        c*=mix(.35,1.,smoothstep(.0,.006,L-y)); c=mix(c,vec3(.02,.012,.012),smoothstep(.0026,.0006,al-y)); c=mix(c,vec3(.30,.14,.11),.6*smoothstep(.0014,.0,y-ba));
        vec3 tapa=uPiel*(.86+.14*smoothstep(.0,.012,al-y)); tapa=mix(vec3(.03,.018,.015),tapa,smoothstep(.0003,.0022+.001*uPar,y-L));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(tapa,c,ojo/max(den,1e-3)),den); enOjo=ojo; enPar=den; } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.6,enPar),.16,enOjo);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),enPar));');
  };
  // mira: x, y de -1 a 1 (x + hacia su izquierda). pon() se llama cada vez, después de tocar los gestos
  return { m, boca, mira: (x, y) => U.uMira.value.set(x, y), pon: () => { boca.morphTargetInfluences[0] = m[GESTOS.boca]; boca.visible = m[GESTOS.boca] > .015; U.uPar.value = Math.min(1, Math.max(m[GESTOS.parpado], m[GESTOS.entorna] * .4, .04 - U.uMira.value.y * .1)); } };
}
