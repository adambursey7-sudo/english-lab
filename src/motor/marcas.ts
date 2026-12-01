import { BANCO } from '../banco';
import { DESTREZAS_DE, TIPOS_EVALUABLES, esCanarias, type Destreza, type Ejercicio, type Examen } from '../banco/tipos';
import { PROFE } from '../marca';
import type { Registro } from './historial';
import { sobreDiez, textoNota, type NotaProfe } from './notas';

/**
 * El color de cada examen y de cada parte según CÓMO LE HA IDO al alumno (decisión de Adam del 1/12/2026):
 * verde = perfecto, amarillo = a medias, rojo = mal o sin hacer. El color nunca va solo: siempre lleva al lado sus
 * palabras («Sin hacer», «5 de 8», «3 intentos»). Antes el color salía del número de veces que se había hecho.
 */
export type Color = 'verde' | 'amarillo' | 'rojo' | 'gris';

/** La regla de los colores, en un solo sitio. Si Adam la cambia, se cambia aquí y en ningún otro lado. */
export interface Regla {
  /** Por debajo de este % de aciertos es rojo. 'aprobado' = el aprobado de cada examen (60 % en Cambridge, 50 % en la PAU y Canarias). */
  corte: number | 'aprobado';
  /** Qué intento da el color cuando hay varios: el mejor o el último. */
  cuenta: 'mejor' | 'ultimo';
  /** Writing y Speaking hechos y todavía sin nota del profe (no se corrigen solos). */
  libre: 'amarillo' | 'verde' | 'gris';
}

/** Elegida por Adam el 1/12/2026: rojo por debajo del aprobado, manda el mejor intento y Writing/Speaking en amarillo hasta su nota. */
export const REGLA: Regla = { corte: 'aprobado', cuenta: 'mejor', libre: 'amarillo' };

/** A partir de qué nota del profe (sobre 10) un Writing o un Speaking cuenta como «perfecto». */
const NOTA_VERDE = 9;

export function corteDe(examen: Examen, regla: Regla = REGLA): number {
  if (regla.corte !== 'aprobado') return regla.corte;
  return examen === 'pau' || esCanarias(examen) ? 50 : 60;
}

/** El color de una nota: verde solo si no hay ni un fallo; amarillo desde el corte; rojo por debajo. */
export function colorDeNota(r: { aciertos: number; total: number }, examen: Examen, regla: Regla = REGLA): Color {
  if (r.total > 0 && r.aciertos >= r.total) return 'verde';
  return r.total > 0 && (r.aciertos / r.total) * 100 >= corteDe(examen, regla) ? 'amarillo' : 'rojo';
}

/** La clase de las insignias de nota («5/8») que ya había en la app: bien = verde, regular = amarillo, mal = rojo. */
export function claseDeNota(r: { aciertos: number; total: number }, examen: Examen, regla: Regla = REGLA): 'bien' | 'regular' | 'mal' {
  const color = colorDeNota(r, examen, regla);
  return color === 'verde' ? 'bien' : color === 'amarillo' ? 'regular' : 'mal';
}

/** Cómo va un ejercicio (una parte de un examen). */
export interface Marca {
  color: Color;
  /** Lo mismo que dice el color, con palabras: «Sin hacer», «5 de 8», «Hecho, falta la nota de Adam», «Adam: 7,5 de 10». */
  texto: string;
  hecho: boolean;
  /** Cuántas veces lo ha hecho. */
  intentos: number;
  /** El intento que da el color, si se corrige solo. */
  nota?: { aciertos: number; total: number };
  /** El último intento, cuando no es el que da el color (se hizo mejor otra vez). */
  ultima?: { aciertos: number; total: number };
}

export function textoIntentos(n: number): string {
  return n === 1 ? '1 intento' : `${n} intentos`;
}

/** ¿Tiene algo que se corrija solo? (Writing y Speaking, no.) */
export function seCorrigeSolo(e: Ejercicio): boolean {
  return e.items.some((i) => TIPOS_EVALUABLES.has(i.tipo));
}

function mejorDe(lista: Registro[]): Registro {
  // A igual porcentaje gana el más reciente.
  return lista.reduce((m, r) => (r.aciertos * m.total >= m.aciertos * r.total ? r : m));
}

/** La nota del profe para ese ejercicio, si la hay (la más nueva): mismo examen, destreza y número, y la parte si la nota la dice. */
function notaDelProfe(e: Ejercicio, notas: NotaProfe[]): NotaProfe | undefined {
  if (e.examenNumero === undefined) return undefined;
  return notas.find((n) => n.examen === e.examen && n.destreza === e.destreza && n.numero === e.examenNumero && (n.parte === undefined || n.parte === e.parte));
}

/** La marca de un ejercicio a partir de sus intentos (del primero al último) y de las notas del profe a ese alumno. */
export function marcaEjercicio(intentos: Registro[], ejercicio: Ejercicio, notas: NotaProfe[] = [], regla: Regla = REGLA): Marca {
  const n = intentos.length;
  if (n === 0) return { color: 'rojo', texto: 'Sin hacer', hecho: false, intentos: 0 };
  const conNota = intentos.filter((r) => r.total > 0);
  if (conNota.length > 0) {
    const ultimo = conNota[conNota.length - 1];
    const cuenta = regla.cuenta === 'ultimo' ? ultimo : mejorDe(conNota);
    const nota = { aciertos: cuenta.aciertos, total: cuenta.total };
    return {
      color: colorDeNota(nota, ejercicio.examen, regla),
      texto: `${nota.aciertos} de ${nota.total}`,
      hecho: true,
      intentos: n,
      nota,
      ultima: cuenta === ultimo ? undefined : { aciertos: ultimo.aciertos, total: ultimo.total },
    };
  }
  const delProfe = notaDelProfe(ejercicio, notas);
  if (delProfe) {
    const diez = sobreDiez(delProfe);
    const color: Color = diez >= NOTA_VERDE ? 'verde' : diez * 10 >= corteDe(ejercicio.examen, regla) ? 'amarillo' : 'rojo';
    return { color, texto: `${PROFE}: ${textoNota(diez)} de 10`, hecho: true, intentos: n };
  }
  return { color: regla.libre, texto: `Hecho, falta la nota de ${PROFE}`, hecho: true, intentos: n };
}

/** Cómo va un grupo de partes: un papel (el Reading del examen 3) o el examen entero. */
export interface MarcaGrupo {
  color: Color;
  /** «Sin hacer», «3 de 8 partes hechas», «31 de 56», «Hecho». */
  texto: string;
  partes: number;
  hechas: number;
  /** Veces que se ha hecho entero: lo que menos se ha repetido cualquiera de sus partes. */
  veces: number;
  /** Suma de lo que se corrige solo en las partes hechas. */
  aciertos: number;
  total: number;
}

/**
 * La marca de un grupo: rojo si no se ha hecho nada; amarillo si se ha hecho a medias (faltan partes); verde solo
 * si todas sus partes están en verde; y, hecho entero, el color de la nota sumada (sin llegar al verde).
 */
export function marcaGrupo(marcas: Marca[], examen: Examen, regla: Regla = REGLA): MarcaGrupo {
  const hechas = marcas.filter((m) => m.hecho).length;
  const aciertos = marcas.reduce((s, m) => s + (m.nota?.aciertos ?? 0), 0);
  const total = marcas.reduce((s, m) => s + (m.nota?.total ?? 0), 0);
  const base = { partes: marcas.length, hechas, aciertos, total };
  if (hechas === 0) return { ...base, color: 'rojo', texto: 'Sin hacer', veces: 0 };
  if (hechas < marcas.length) return { ...base, color: 'amarillo', texto: `${hechas} de ${marcas.length} partes hechas`, veces: 0 };
  const veces = Math.min(...marcas.map((m) => m.intentos));
  const texto = total > 0 ? `${aciertos} de ${total}` : 'Hecho';
  if (marcas.every((m) => m.color === 'verde')) return { ...base, color: 'verde', texto, veces };
  if (total > 0) return { ...base, color: colorDeNota({ aciertos, total }, examen, regla) === 'rojo' ? 'rojo' : 'amarillo', texto, veces };
  const color: Color = marcas.some((m) => m.color === 'rojo') ? 'rojo' : marcas.some((m) => m.color === 'amarillo') ? 'amarillo' : marcas.every((m) => m.color === 'verde') ? 'verde' : 'gris';
  return { ...base, color, texto, veces };
}

export interface EstadoParte {
  ejercicio: Ejercicio;
  marca: Marca;
}

export interface EstadoPapel {
  destreza: Destreza;
  partes: EstadoParte[];
  marca: MarcaGrupo;
}

export interface EstadoExamen {
  examen: Examen;
  numero: number;
  papeles: EstadoPapel[];
  marca: MarcaGrupo;
}

/** Los intentos agrupados por ejercicio (del primero al último), para no recorrer el historial entero cada vez. */
export type Indice = Map<string, Registro[]>;

export function indexar(historial: Registro[]): Indice {
  const indice: Indice = new Map();
  for (const r of historial) {
    const lista = indice.get(r.id);
    if (lista) lista.push(r);
    else indice.set(r.id, [r]);
  }
  return indice;
}

let numerados: Map<string, Ejercicio[]> | undefined;

/** Las partes del examen número N (todas sus destrezas), en el orden del examen. */
export function partesDeExamen(examen: Examen, numero: number): Ejercicio[] {
  if (!numerados) {
    numerados = new Map();
    for (const e of BANCO) {
      if (e.examenNumero === undefined) continue;
      const clave = `${e.examen}/${e.examenNumero}`;
      numerados.set(clave, [...(numerados.get(clave) ?? []), e]);
    }
    for (const lista of numerados.values()) lista.sort((a, b) => DESTREZAS_DE[a.examen].indexOf(a.destreza) - DESTREZAS_DE[b.examen].indexOf(b.destreza) || a.parte - b.parte);
  }
  return numerados.get(`${examen}/${numero}`) ?? [];
}

/** Los números de examen que hay en el banco para un tipo de examen, en orden. */
export function numerosDe(examen: Examen): number[] {
  return [...new Set(BANCO.filter((e) => e.examen === examen && e.examenNumero !== undefined).map((e) => e.examenNumero as number))].sort((a, b) => a - b);
}

/** Cómo lleva un alumno el examen número N: el examen entero, cada papel y cada parte. */
export function estadoExamen(indice: Indice, examen: Examen, numero: number, notas: NotaProfe[] = [], regla: Regla = REGLA): EstadoExamen {
  const partes: EstadoParte[] = partesDeExamen(examen, numero).map((ejercicio) => ({ ejercicio, marca: marcaEjercicio(indice.get(ejercicio.id) ?? [], ejercicio, notas, regla) }));
  const papeles: EstadoPapel[] = DESTREZAS_DE[examen]
    .map((destreza) => partes.filter((p) => p.ejercicio.destreza === destreza))
    .filter((lista) => lista.length > 0)
    .map((lista) => ({ destreza: lista[0].ejercicio.destreza, partes: lista, marca: marcaGrupo(lista.map((p) => p.marca), examen, regla) }));
  return { examen, numero, papeles, marca: marcaGrupo(partes.map((p) => p.marca), examen, regla) };
}
