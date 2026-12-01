import { useState } from 'react';
import { activarSonidos, sonar, sonidosActivos } from '../motor/sonidos';

/** Botón a la vista para encender o apagar los sonidos de la app. Se recuerda en el móvil. */
export function InterruptorSonido({ className = '' }: { className?: string }) {
  const [activos, setActivos] = useState(sonidosActivos);
  return (
    <button
      type="button"
      className={`btn chico sec claro interruptor-sonido ${className}`}
      aria-pressed={activos}
      aria-label={activos ? 'Sonidos encendidos. Toca para apagarlos' : 'Sonidos apagados. Toca para encenderlos'}
      onClick={() => {
        const si = !activos;
        activarSonidos(si);
        setActivos(si);
        // Al encenderlos suena uno, para que se sepa cómo son.
        if (si) sonar('guardar');
      }}
    >
      <span aria-hidden="true">{activos ? '🔊' : '🔇'}</span> {activos ? 'Sonido' : 'Sin sonido'}
    </button>
  );
}
