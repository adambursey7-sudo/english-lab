// La forma que pide cada frase: «A dog [approached] us» no se completa con «approach». Aquí se saca lo que falta de
// verdad en el hueco y se buscan opciones falsas en esa misma forma (approached, arrived, escaped…), sin conjugar nada
// por regla: solo valen formas que ya están escritas en la frase de otra palabra.
import { vecinas, VOCABULARIO, type Ficha } from './datos';
import { conector } from './conectores';
import { barajar, distractores, normaliza, primera, seConfunden, tapada, variantes, type Azar } from './motor';

/** «s» (plural o tercera persona), «ing», «ed» (pasado y participio iguales), «pas» o «par» si el verbo los distingue. */
type Clase = 's' | 'ing' | 'ed' | 'pas' | 'par';

const irregulares = new Map(VOCABULARIO.palabras.filter((p) => p.formas).map((p) => [p.dice, p.formas!]));

/** Lo que falta en la frase, tal como se ofrece en los botones. */
export function respuesta(p: Ficha): string {
  const t = tapada(p);
  return normaliza(t) === normaliza(p.dice) ? p.dice : /^I\b/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1);
}

function claseDe(p: Ficha): Clase | null {
  const [base, ...cola] = normaliza(p.dice).split(' ');
  const [forma, ...resto] = normaliza(tapada(p)).split(' ');
  if (forma === base || cola.join(' ') !== resto.join(' ')) return null;
  const f = irregulares.get(base);
  if (f) {
    const pasado = variantes(f[0]).includes(forma);
    const participio = variantes(f[1]).includes(forma);
    if (pasado || participio) return pasado && participio ? 'ed' : pasado ? 'pas' : 'par';
  }
  return forma.endsWith('ing') ? 'ing' : forma.endsWith('ed') ? 'ed' : forma.endsWith('s') ? 's' : null;
}

const clases = new Map(VOCABULARIO.palabras.map((p) => [p, p.formas ? null : claseDe(p)] as const));
/** «ed» vale para cualquiera de los dos pasados; «went» y «gone», no. */
const mismaClase = (a: Clase, b: Clase) => a === b || (b === 'ed' && (a === 'pas' || a === 'par'));

/**
 * Las palabras entre las que se buscan las falsas de una frase. Los conectores que van con coma o dentro de la frase
 * (however, in my opinion, as well) se juegan contra los que no caben ahí por estructura (despite, because of, in order to):
 * en una frase corta, sin contexto, casi cualquier otro conector suelto también valía (revisión total del 22/12).
 * Fuera «hence» y «namely», que también pueden abrir una frase.
 */
export function vecinasDeFrase(p: Ficha, todas: Ficha[] = vecinas(p)): Ficha[] {
  const suelto = (d?: string) => d === 'coma' || d === 'dentro';
  if (!suelto(conector(p.id)?.detras)) return todas;
  const otras = todas.filter((q) => { const d = conector(q.id)?.detras; return (d === 'nombre' || d === 'verbo') && q.id !== 'hence' && q.id !== 'namely'; });
  // En una lista que no es la de conectores puede no quedar ninguna: entonces, las de siempre (para que haya 4 opciones).
  return otras.length >= 3 ? otras : todas;
}

/** Cuatro opciones para «Complete the sentence»: la que falta y tres en su misma forma que no se confunden con ella. */
export function opcionesFrase(p: Ficha, azar: Azar = Math.random, vecinasDe: Ficha[] = vecinas(p)): string[] {
  const todas = vecinasDeFrase(p, vecinasDe);
  const buena = respuesta(p);
  const clase = clases.get(p);
  const fuera: Ficha[] = [];
  if (clase) {
    const enForma = todas.filter((q) => { const c = clases.get(q); return c && mismaClase(clase, c) && (q.tipo === 'n') === (p.tipo === 'n'); });
    // Primero las de su mismo tipo (phrasal con phrasal); si no hay bastantes, cualquier otro verbo en esa forma.
    const orden = barajar(enForma, azar).sort((a, b) => Number(b.tipo === p.tipo) - Number(a.tipo === p.tipo));
    for (const q of orden) {
      if (fuera.length === 3) break;
      const texto = respuesta(q);
      if (seConfunden(p, q) || normaliza(texto) === normaliza(buena) || fuera.some((x) => normaliza(respuesta(x)) === normaliza(texto) || primera(x) === primera(q))) continue;
      fuera.push(q);
    }
  }
  if (fuera.length === 3) return barajar([buena, ...fuera.map(respuesta)], azar);
  return barajar([buena, ...distractores(p, todas, azar).map((q) => q.dice)], azar);
}
