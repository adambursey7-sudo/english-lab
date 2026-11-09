import type { Ejercicio, Examen } from '../banco/tipos';
import { etiquetaParte } from '../banco/tipos';

/** Prefijo del código de cada examen: C1-003, PAU-007, B1-002… (B1C y B2C son los de Canarias). */
export const PREFIJO: Record<Examen, string> = { c1: 'C1', pau: 'PAU', b1: 'B1', b2: 'B2', b1can: 'B1C', b2can: 'B2C' };

/** El código de un examen numerado: el mismo para todos los alumnos (C1-001 es siempre el mismo examen). */
export function codigoExamen(examen: Examen, numero: number): string {
  return `${PREFIJO[examen]}-${String(numero).padStart(3, '0')}`;
}

/** «C1-003 · Reading Part 3» para un ejercicio de un examen numerado; sin número, solo la parte. */
export function codigoEjercicio(e: Ejercicio): string {
  const parte = etiquetaParte(e.examen, e.parte);
  return e.examenNumero === undefined ? parte : `${codigoExamen(e.examen, e.examenNumero)} · ${parte}`;
}

const ORDEN_PREFIJOS = (Object.entries(PREFIJO) as [Examen, string][]).sort((a, b) => b[1].length - a[1].length);

/**
 * Lee lo que escribe alguien al buscar un examen: «C1-003», «c1 3», «pau7» o solo «3» (con el examen por defecto).
 * Devuelve undefined si no se entiende.
 */
export function leerCodigo(texto: string, porDefecto?: Examen): { examen: Examen; numero: number } | undefined {
  const t = texto.trim().toLowerCase();
  if (t === '') return undefined;
  for (const [examen, prefijo] of ORDEN_PREFIJOS) {
    const p = prefijo.toLowerCase();
    if (!t.startsWith(p)) continue;
    const resto = /^[\s-]*(\d{1,4})$/.exec(t.slice(p.length));
    if (resto && Number(resto[1]) > 0) return { examen, numero: Number(resto[1]) };
  }
  const solo = /^(\d{1,4})$/.exec(t);
  if (solo && porDefecto && Number(solo[1]) > 0) return { examen: porDefecto, numero: Number(solo[1]) };
  return undefined;
}
