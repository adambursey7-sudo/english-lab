// La cara de Luke: ojos que miran y parpadean, la lengua que se apaga al cerrar la boca, y el costado que se hincha al respirar.
// Todo en «unidades de cabeza» (las de taller/monta-luke.py): origen en la nuca, x a su izquierda, y arriba, z al morro. Medido en su textura:
// el ojo derecho está en (-.113, .246), el izquierdo en (.121, .257) y los dos miden ,046 de medio ancho.
import * as T from 'three';
const su = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

export function ponCaraLuke(malla, C) {
  // Respirar: el costado sale hacia fuera, sin mover las patas ni el cuello
  const G = malla.geometry, P = G.attributes.position, N = G.attributes.normal, SI = G.attributes.skinIndex, SW = G.attributes.skinWeight, B = malla.skeleton.bones, d = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { let w = 0; for (let j = 0; j < 4; j++) if (/^(cuerpo|pecho|cadera)$/.test(B[SI.getComponent(i, j)].name)) w += SW.getComponent(i, j); const k = w * su(-.12, -.05, P.getZ(i)) * su(.09, .03, P.getZ(i)) * .0055; d[i * 3] = N.getX(i) * k; d[i * 3 + 1] = N.getY(i) * k * .6; }
  G.morphAttributes.position = [new T.BufferAttribute(d, 3)]; G.morphTargetsRelative = true; malla.updateMorphTargets();

  const U = { uMira: { value: new T.Vector2() }, uPar: { value: 0 }, uLengua: { value: 1 }, uO: { value: new T.Vector3(...C.origen) }, uR: { value: new T.Matrix3().set(...C.x, ...C.y, ...C.z).multiplyScalar(1 / C.escala) } };
  malla.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform vec3 uO; uniform mat3 uR; varying vec3 vCab;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCab=uR*(position-uO);');
    s.fragmentShader = 'uniform vec2 uMira; uniform float uPar,uLengua; varying vec3 vCab; float enOjo=0.,enPar=0.;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec3 q=vCab; float rosa=smoothstep(.07,.14,diffuseColor.r-diffuseColor.g)*smoothstep(-.04,-.01,diffuseColor.b-diffuseColor.g)*step(.36,q.z)*smoothstep(.12,.09,abs(q.x));
        // la lengua se oscurece según se esconde, y la mancha de la barbilla (la sombra que traía de la boca abierta) pasa a color de pelo
        float bar=smoothstep(-.078,-.092,q.y)*smoothstep(.10,.05,abs(q.x-.015))*step(.3,q.z)*smoothstep(.52,.46,q.z);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.018,.015),rosa*(1.-bar)*(1.-uLengua)*step(q.y,.06));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.76,.54,.36),bar*.85);
        float l=q.x>0.?1.:-1.; vec2 c=q.x>0.?vec2(.121,.257):vec2(-.113,.246), e=(q.xy-c)/vec2(.046,.0425); float r=length(e);
        if(q.z>.28&&q.z<.42&&r<1.25){
          float w=max(fwidth(r),.02),den=smoothstep(1.02+w,1.02-w,r),alto=sqrt(max(0.,1.-e.x*e.x)),L=mix(alto,-alto*.72,uPar),wy=max(fwidth(e.y),.02),ojo=den*smoothstep(L+wy,L-wy,e.y);
          vec2 d=e-uMira*vec2(.30,.20); float ri=length(d);
          vec3 k=vec3(.55,.50,.46)*(1.-.5*smoothstep(.6,1.,r)), I=mix(vec3(.085,.034,.014),vec3(.028,.011,.006),smoothstep(.45,.88,ri)); I=mix(vec3(.004,.003,.003),I,smoothstep(.46,.56,ri)); I+=vec3(.07,.03,.012)*smoothstep(.2,-.7,d.y)*smoothstep(.5,.62,ri);
          k=mix(I,k,smoothstep(.86,.94,ri)); k*=mix(.4,1.,smoothstep(0.,.35,L-e.y)); k=mix(k,vec3(.012,.007,.005),smoothstep(.86,1.,r));
          k+=.85*smoothstep(.17,.09,length(e-uMira*.12-vec2(.24,.34)))+.2*smoothstep(.1,.04,length(e-uMira*.12-vec2(-.26,-.28)));
          vec3 tapa=vec3(.50,.27,.125)*(.55+.45*smoothstep(1.02,.45,r))*(.8+.2*smoothstep(.8,-.2,e.y)); tapa=mix(vec3(.018,.010,.008),tapa,smoothstep(.02,.16,e.y-L)); tapa=mix(tapa,vec3(.10,.05,.03),smoothstep(.02,-.10,e.y-L)*step(.5,uPar));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(tapa,k,ojo/max(den,1e-3)),den); enOjo=ojo; enPar=den; } }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(roughnessFactor,.8,enPar),.15,enOjo);').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize(vNormal),enPar));');
  };
  // mx, my: de -1 a 1 (mx + hacia su izquierda). pa: párpado bajado. le: lengua. re: costado hinchado
  return { pon(mx, my, pa, le, re) { U.uMira.value.set(mx, my); U.uPar.value = Math.min(1, Math.max(pa, .06 - my * .1)); U.uLengua.value = le; malla.morphTargetInfluences[0] = re; } };
}
