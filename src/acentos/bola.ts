// El globo de «Accents», sin pantalla: proyección, giro y vuelos. Pedido de Adam del 23/12/2026: el mundo entero, que se
// mueva con el dedo, muy de colores y con algo famoso de cada sitio. Se dibuja en 2D (sin three.js): pesa menos, se ve
// nítido al acercarse y no compite con Kate y Luke. Mapa: Natural Earth (dominio público), ver scripts/globo/preparar.py.

export interface Vista {
  lon: number;
  lat: number;
  /** Píxeles por grado en el centro del globo. */
  escala: number;
}

export interface Anillo { puntos: Float32Array; /** 1 = el lado que sale de este punto no se dibuja (corte del mapa en los 180° y en el polo). */ corte: Uint8Array }
export interface Pais { clave: string; color: number; anillos: Anillo[]; centro: [number, number, number]; /** Radio angular que lo cubre entero, en radianes. */ radio: number }

const RAD = Math.PI / 180;
export const GRADOS = 180 / Math.PI;
export const LAT_MAX = 75;
const PASO = 4;

export function aVector(lon: number, lat: number): [number, number, number] {
  const c = Math.cos(lat * RAD);
  return [c * Math.sin(lon * RAD), Math.sin(lat * RAD), c * Math.cos(lon * RAD)];
}

export type PaisCrudo = [clave: string, color: number, anillos: number[][]];

export function leerMundo(crudo: PaisCrudo[]): Pais[] {
  return crudo.map(([clave, color, anillos]) => {
    const suma = [0, 0, 0];
    const listos = anillos.map((plano): Anillo => {
      const ll: [number, number][] = [];
      let x = 0, y = 0;
      for (let i = 0; i < plano.length; i += 2) { x += plano[i]; y += plano[i + 1]; ll.push([x / 100, y / 100]); }
      const puntos: number[] = [], corte: number[] = [];
      ll.forEach((a, i) => {
        const b = ll[(i + 1) % ll.length];
        const c = (Math.abs(a[0]) > 179.9 && Math.abs(b[0]) > 179.9) || (a[1] < -89 || b[1] < -89) ? 1 : 0;
        // Los lados largos se parten para que sigan la curva de la bola.
        const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / PASO));
        for (let k = 0; k < n; k++) {
          const v = aVector(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n);
          puntos.push(...v);
          corte.push(c);
          v.forEach((q, j) => { suma[j] += q; });
        }
      });
      return { puntos: new Float32Array(puntos), corte: new Uint8Array(corte) };
    });
    const m = Math.hypot(suma[0], suma[1], suma[2]) || 1;
    const centro: [number, number, number] = [suma[0] / m, suma[1] / m, suma[2] / m];
    let radio = 0;
    for (const { puntos: p } of listos) for (let i = 0; i < p.length; i += 3) radio = Math.max(radio, Math.acos(Math.min(1, Math.max(-1, p[i] * centro[0] + p[i + 1] * centro[1] + p[i + 2] * centro[2]))));
    return { clave, color, anillos: listos, centro, radio };
  });
}

/** Matriz que pone delante el punto de la vista (x a la derecha, y arriba, z hacia quien mira). */
export function matriz(v: Vista): number[] {
  const a = v.lon * RAD, b = v.lat * RAD;
  const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  return [ca, 0, -sa, -sb * sa, cb, -sb * ca, cb * sa, sb, cb * ca];
}

export const girar = (m: number[], p: ArrayLike<number>, i = 0): [number, number, number] => [
  m[0] * p[i] + m[1] * p[i + 1] + m[2] * p[i + 2],
  m[3] * p[i] + m[4] * p[i + 1] + m[5] * p[i + 2],
  m[6] * p[i] + m[7] * p[i + 1] + m[8] * p[i + 2],
];

/** Dónde cae un sitio respecto al centro del globo, en píxeles; `delante` es falso si queda en la otra cara. */
export function proyectar(v: Vista, lon: number, lat: number): { x: number; y: number; delante: boolean } {
  const [x, y, z] = girar(matriz(v), aVector(lon, lat));
  const r = v.escala * GRADOS;
  return { x: x * r, y: -y * r, delante: z > 0.08 };
}

/** Qué país hay en un punto de la pantalla (píxeles desde el centro), de los que diga `vale`. A los muy pequeños les basta con estar cerca. */
export function paisEn(mundo: Pais[], v: Vista, x: number, y: number, vale: (clave: string) => boolean): string | null {
  const R = v.escala * GRADOS, a = x / R, b = -y / R, h = a * a + b * b;
  if (h > 1) return null;
  const m = matriz(v), c = Math.sqrt(1 - h);
  const p = [m[0] * a + m[3] * b + m[6] * c, m[1] * a + m[4] * b + m[7] * c, m[2] * a + m[5] * b + m[8] * c];
  const lon = Math.atan2(p[0], p[2]) * GRADOS, lat = Math.asin(Math.max(-1, Math.min(1, p[1]))) * GRADOS;
  let cerca = 14 / R, vecino: string | null = null, enOtro = false;
  for (const pais of mundo) {
    let dentro = false;
    for (const { puntos: q } of pais.anillos) {
      const n = q.length / 3;
      const ll = Array.from({ length: n }, (_, i) => [Math.atan2(q[i * 3], q[i * 3 + 2]) * GRADOS, Math.asin(q[i * 3 + 1]) * GRADOS]);
      for (let i = 0; i < n; i++) {
        const [x1, y1] = ll[i], [x2, y2] = ll[(i + 1) % n];
        // Un lado que salta de 180° a -180° no es un lado: es la costura del mapa.
        if (Math.abs(x2 - x1) < 180 && y1 > lat !== y2 > lat && lon < ((x2 - x1) * (lat - y1)) / (y2 - y1) + x1) dentro = !dentro;
        const d = Math.hypot(q[i * 3] - p[0], q[i * 3 + 1] - p[1], q[i * 3 + 2] - p[2]);
        if (d < cerca && vale(pais.clave)) { cerca = d; vecino = pais.clave; }
      }
    }
    if (dentro && vale(pais.clave)) return pais.clave;
    if (dentro) enOtro = true;
  }
  // Dentro de otro país hay que tocar más cerca (Gambia, en medio de Senegal).
  return enOtro && cerca > 7 / R ? null : vecino;
}

export const normalLon = (l: number) => ((((l + 180) % 360) + 360) % 360) - 180;

/** Arrastrar con el dedo: el punto que se toca sigue más o menos al dedo, esté lejos o cerca. */
export function arrastrar(v: Vista, dx: number, dy: number): Vista {
  const lat = Math.max(-LAT_MAX, Math.min(LAT_MAX, v.lat + dy / v.escala));
  return { ...v, lon: normalLon(v.lon - dx / v.escala / Math.max(0.35, Math.cos(v.lat * RAD))), lat };
}

/** Punto t (0-1) de un vuelo: por el camino corto y, si es largo y desde cerca, levantando un poco. */
export function volar(a: Vista, b: Vista, t: number): Vista {
  if (t >= 1) return { ...b, lon: normalLon(b.lon) };
  const s = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  const dlon = normalLon(b.lon - a.lon);
  const lejos = Math.min(1, Math.hypot(dlon, b.lat - a.lat) / 60);
  const bache = Math.min(a.escala, b.escala) > 6 ? lejos * 1.6 * Math.sin(Math.PI * s) : 0;
  return { lon: normalLon(a.lon + dlon * s), lat: a.lat + (b.lat - a.lat) * s, escala: Math.exp(Math.log(a.escala) * (1 - s) + Math.log(b.escala) * s - bache) };
}
