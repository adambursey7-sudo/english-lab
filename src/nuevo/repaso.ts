// Repaso espaciado de los grupos de verbos: lo bien contestado vuelve a los 1, 3, 7 y 14 días; lo fallado, al día siguiente.
// Se guarda en el móvil, por alumno.

export interface Estado { caja: number; proxima: string; mejor: number }
export type Repaso = Record<string, Estado>;

/** Días hasta el próximo repaso según la caja (0 = recién aprendido). */
export const DIAS = [1, 3, 7, 14, 30] as const;
export const CAJA_MAX = DIAS.length - 1;

const clave = (perfilId: string) => `english-lab.verbos:${perfilId}`;

/** La fecha como «2026-12-19» en hora local. */
export const diaDe = (d: Date = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function sumaDias(dia: string, n: number): string {
  const [y, m, d] = dia.split('-').map(Number);
  return diaDe(new Date(y, m - 1, d + n));
}

export function leerRepaso(perfilId: string): Repaso {
  try {
    const x: unknown = JSON.parse(localStorage.getItem(clave(perfilId)) ?? '{}');
    if (typeof x !== 'object' || x === null || Array.isArray(x)) return {};
    const limpio: Repaso = {};
    for (const [id, e] of Object.entries(x)) {
      const s = e as Partial<Estado>;
      if (typeof s?.caja === 'number' && typeof s.proxima === 'string') limpio[id] = { caja: Math.max(0, Math.min(CAJA_MAX, Math.floor(s.caja))), proxima: s.proxima, mejor: typeof s.mejor === 'number' ? s.mejor : 0 };
    }
    return limpio;
  } catch {
    return {};
  }
}

/** Apunta una prueba: todo bien sube de caja; si se falla algo, baja una y vuelve mañana. */
export function apuntarPrueba(repaso: Repaso, grupo: string, aciertos: number, total: number, hoy: string = diaDe()): Repaso {
  const antes = repaso[grupo];
  const perfecta = total > 0 && aciertos === total;
  const caja = perfecta ? Math.min(CAJA_MAX, antes ? antes.caja + 1 : 0) : Math.max(0, (antes?.caja ?? 0) - 1);
  const dias = perfecta ? DIAS[caja] : 1;
  return { ...repaso, [grupo]: { caja, proxima: sumaDias(hoy, dias), mejor: Math.max(antes?.mejor ?? 0, aciertos) } };
}

export function guardarRepaso(perfilId: string, repaso: Repaso): void {
  try {
    localStorage.setItem(clave(perfilId), JSON.stringify(repaso));
  } catch {
    // Sin sitio: se pierde el aviso de repaso, nada más.
  }
}

/** Los grupos que ya tocan repasar hoy, los más atrasados primero. */
export function aRepasar(repaso: Repaso, hoy: string = diaDe()): string[] {
  return Object.entries(repaso).filter(([, e]) => e.proxima <= hoy).sort((a, b) => a[1].proxima.localeCompare(b[1].proxima)).map(([id]) => id);
}

/** Cuántos grupos están dominados (caja 3 o más: ya lo acertó entero cuatro veces seguidas). */
export const dominados = (repaso: Repaso): number => Object.values(repaso).filter((e) => e.caja >= 3).length;
