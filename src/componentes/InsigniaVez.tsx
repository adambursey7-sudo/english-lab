import { ordinal, recordatorio, semaforo, type Registro } from '../motor/historial';

interface Props {
  /** Qué vez es (1 = la primera). */
  vez: number;
  /** Los intentos, de la primera vez a la última (la de ahora, si ya se corrigió). Sirven para el recordatorio de errores. */
  previos: Registro[];
}

/** «Primera vez» en verde, «Segunda vez · 4 → 2 errores» en amarillo, «Tercera vez…» en rojo. */
export function InsigniaVez({ vez, previos }: Props) {
  const resumen = recordatorio(previos);
  const texto = `${ordinal(vez)[0].toUpperCase()}${ordinal(vez).slice(1)} vez`;
  return (
    <p className={`insignia-vez vez-${semaforo(vez)}`}>
      <b>{texto}</b>
      {vez > 1 && resumen ? <span> · {resumen}</span> : null}
    </p>
  );
}
