import type { Muestra, SitioId } from './datos';
import { muestraDeVoz, vocesDe } from './voces';

/** Tres frases de las comunes, alternando las voces del sitio. */
export function leidas(sitio: SitioId, quien: string, frases: [number, number, number]): Muestra[] {
  const voces = vocesDe(sitio);
  return frases.map((n, i) => muestraDeVoz(voces[i % voces.length], n, quien));
}
