// Kate y Luke dentro de la app. Hay un solo dibujo (una sola tarjeta gráfica que encender) y se muda de sitio: del círculo del botón al panel y vuelta.
//   const e = await creaEscenario(base);  e.monta(caja, 'boton' | 'panel', { quieto });  e.desmonta(caja);  e.toca()   hacen la siguiente escena
// En el panel cambian solos de escena cada 15 segundos (CADA), contando desde que empezó la anterior; si aún no ha acabado, la dejan acabar.
// Solo dibuja mientras está puesto en algún sitio, a 30 imágenes por segundo como mucho; con la pestaña escondida, nada.
import * as T from 'three'; import { RUTA } from './modelo.mjs'; import { creaKate } from './kate.mjs'; import { creaLuke } from './luke.mjs'; import { creaJuntos } from './juntos.mjs';
const CADA = 15, ORDEN = ['en brazos', 'se despiden', 'le da una galleta', 'lo acaricia', 'aciertas', 'fallas', 'piensa', 'espera larga', 'lo llama', 'lo coge', 'sube al hombro','cotillea'];
export async function creaEscenario(base) {
  RUTA.base = base; const r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  try {
    r.setClearColor(0, 0); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.shadowMap.enabled = true; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; Object.assign(r.domElement.style, { display: 'block', width: '100%', height: '100%' });
    const s = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, .05, 20), sol = new T.DirectionalLight(0xfff4e4, 2.3), contra = new T.DirectionalLight(0xbfdcff, .9), suelo = new T.Mesh(new T.CircleGeometry(4, 32), new T.ShadowMaterial({ opacity: .22 }));
    sol.position.set(1.2, 4, 3.4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); Object.assign(sol.shadow.camera, { left: -1.3, right: 1.6, top: 1.9, bottom: -1 }); sol.shadow.normalBias = .01; sol.shadow.bias = -.0004; contra.position.set(-3, 3, -3); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; s.add(sol, contra, new T.HemisphereLight(0xdde6f0, 0x6a655c, 1.9), suelo);
    const [kate, luke] = await Promise.all([creaKate(), creaLuke()]); s.add(kate, luke); const duo = creaJuntos(kate, luke); duo.pon('hombro');
    let caja = null, modo = 'boton', n = 0, antes = 0, lleva = 0, w = 0, h = 0, quieto = false;
    const encuadra = () => { const W = caja.clientWidth, H = caja.clientHeight; if (!W || !H || (W === w && H === h)) return false; w = W; h = H; r.setSize(W, H, false); cam.aspect = W / H; if (modo === 'boton') { cam.position.set(.08, 1.40, 1.44); cam.lookAt(.065, 1.355, 0); } else { const d = Math.max(3.5, 2.7 / cam.aspect); cam.position.set(.12, 1.0, d); cam.lookAt(.12, .71, 0); } cam.updateProjectionMatrix(); return true; };
    const sigue = () => { lleva = 0; duo.hace(ORDEN[n++ % ORDEN.length]); };
    const cuadro = (a) => { const dt = (a - antes) / 1000; if (dt < .031 && !encuadra()) return; antes = a; encuadra(); if (modo === 'panel' && !quieto && (lleva += Math.min(dt, 1)) >= CADA && duo.libre) sigue(); if (!quieto) duo.paso(Math.min(.05, Math.max(0, dt))); r.render(s, cam); };
    return {
      monta(c, m, op = {}) { caja = c; modo = m; w = h = lleva = 0; quieto = !!op.quieto; c.append(r.domElement); if (m === 'boton' && (duo.donde !== 'hombro' || !duo.libre)) duo.pon('hombro'); if (m === 'panel' && !quieto) duo.kate('saluda'); antes = performance.now(); if (encuadra()) r.render(s, cam); r.setAnimationLoop(quieto ? null : cuadro); },
      desmonta(c) { if (caja !== c) return; r.setAnimationLoop(null); r.domElement.remove(); caja = null; },
      toca() { if (!quieto) sigue(); },
      alFallar(f) { r.domElement.addEventListener('webglcontextlost', f, { once: true }); }, duo, kate,
    };
  } catch (e) { r.dispose(); r.forceContextLoss(); throw e; }
}
