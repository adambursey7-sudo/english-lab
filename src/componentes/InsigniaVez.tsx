import type { Ejercicio } from '../banco/tipos';
import { ordinal, recordatorio, type Registro } from '../motor/historial';
import { marcaEjercicio } from '../motor/marcas';

interface Props {
  ejercicio: Ejercicio;
  /** Qué vez es (1 = la primera). */
  vez: number;
  /** Los intentos, de la primera vez a la última (la de ahora, si ya se corrigió). Dan el color y el recordatorio de errores. */
  previos: Registro[];
}

/** «Primera vez» sin color (todavía no hay resultado) y, después, «Segunda vez · 4 → 2 errores» con el color de cómo le ha ido. */
export function InsigniaVez({ ejercicio, vez, previos }: Props) {
  const resumen = recordatorio(previos);
  const texto = `${ordinal(vez)[0].toUpperCase()}${ordinal(vez).slice(1)} vez`;
  const color = previos.length === 0 ? 'nueva' : marcaEjercicio(previos, ejercicio).color;
  return (
    <p className={`insignia-vez vez-${color}`}>
      <b>{texto}</b>
      {resumen ? <span> · {resumen}</span> : null}
    </p>
  );
}
