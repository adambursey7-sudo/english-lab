// Carga kate.glb o luke.glb (los hacen taller/monta-kate.py y taller/monta-luke.py) y da los huesos por su nombre, la malla y las medidas.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const RUTA = { base: import.meta.url.replace(/[^/]*$/, '') };   // de dónde se bajan los modelos (la app pone otra)
export async function carga(nombre) {
  const a = await new GLTFLoader().loadAsync(RUTA.base + nombre + '.glb'), g = a.scene, H = {}; let malla = null;
  g.traverse((o) => {
    if (o.isBone) H[o.name] = o;
    if (o.isMesh) { malla = o; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; for (const k of ['map', 'normalMap', 'roughnessMap']) if (o.material[k]) o.material[k].anisotropy = 8; o.material.metalness = 0; o.material.metalnessMap = null; }
  });
  return { g, H, malla, medidas: a.parser.json.extras };
}
