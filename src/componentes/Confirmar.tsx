import { useEffect, type ReactNode } from 'react';

interface Props {
  titulo: string;
  children?: ReactNode;
  /** Lo seguro (volver) va primero y destacado; lo otro, secundario. */
  seguro: { texto: string; alPulsar: () => void };
  otro: { texto: string; alPulsar: () => void };
}

/** Cuadro para decidir antes de algo que no se puede deshacer (corregir con huecos, salir y perder lo escrito). */
export function Confirmar({ titulo, children, seguro, otro }: Props) {
  // Escape = la opción segura (volver), como el botón «atrás».
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && seguro.alPulsar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [seguro]);
  return (
    <div className="confirmar-velo" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="confirmar">
        <h2>{titulo}</h2>
        {children}
        <button type="button" className="btn" onClick={seguro.alPulsar} autoFocus>{seguro.texto}</button>
        <button type="button" className="btn sec" onClick={otro.alPulsar}>{otro.texto}</button>
      </div>
    </div>
  );
}
