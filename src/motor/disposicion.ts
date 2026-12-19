// Cómo ordena cada alumno su inicio: qué cuadros salen, en qué orden y cuáles esconde. Se guarda en su móvil.

export const CUADROS = ['hoy', 'semana', 'novedades', 'clasificacion'] as const;
export type Cuadro = (typeof CUADROS)[number];
export interface Disposicion { orden: Cuadro[]; ocultos: Cuadro[] }

export const NOMBRE_CUADRO: Record<Cuadro, string> = { hoy: 'Today', semana: 'Your week', novedades: 'What’s new', clasificacion: 'Leaderboard' };
export const PREDETERMINADA: Disposicion = { orden: [...CUADROS], ocultos: [] };

const clave = (perfilId: string) => `english-lab.inicio:${perfilId}`;
const esCuadro = (x: unknown): x is Cuadro => typeof x === 'string' && (CUADROS as readonly string[]).includes(x);

/** Lo guardado, arreglado: sin cuadros desconocidos ni repetidos y con los nuevos al final (si algún día se añade otro). */
export function normalizar(x: unknown): Disposicion {
  const o = (typeof x === 'object' && x !== null ? x : {}) as { orden?: unknown; ocultos?: unknown };
  const orden = [...new Set((Array.isArray(o.orden) ? o.orden : []).filter(esCuadro))];
  for (const c of CUADROS) if (!orden.includes(c)) orden.push(c);
  const ocultos = [...new Set((Array.isArray(o.ocultos) ? o.ocultos : []).filter(esCuadro))];
  return { orden, ocultos };
}

export function leerDisposicion(perfilId: string): Disposicion {
  try {
    return normalizar(JSON.parse(localStorage.getItem(clave(perfilId)) ?? 'null'));
  } catch {
    return normalizar(null);
  }
}

export function guardarDisposicion(perfilId: string, d: Disposicion): void {
  try {
    localStorage.setItem(clave(perfilId), JSON.stringify(d));
  } catch {
    // Sin sitio: vale para esta vez.
  }
}

/** Sube (-1) o baja (+1) un cuadro entre los que están a la vista; los escondidos no cuentan para el salto. */
export function mover(d: Disposicion, c: Cuadro, paso: -1 | 1, visibles: readonly Cuadro[] = d.orden): Disposicion {
  const i = d.orden.indexOf(c);
  const j = visibles.indexOf(c) + paso;
  if (i < 0 || j < 0 || j >= visibles.length) return d;
  const otro = d.orden.indexOf(visibles[j]);
  const orden = [...d.orden];
  [orden[i], orden[otro]] = [orden[otro], orden[i]];
  return { ...d, orden };
}

export const alternarOculto = (d: Disposicion, c: Cuadro): Disposicion => ({ ...d, ocultos: d.ocultos.includes(c) ? d.ocultos.filter((x) => x !== c) : [...d.ocultos, c] });
