import { useState } from 'react';
import { puedeGuardar, useConexion } from '../motor/conexion';

/**
 * Cinta de arriba: avisa de que se fue (y volvió) internet. `guarda` = el examen en marcha se está guardando en el
 * móvil; solo se promete si de verdad se puede guardar.
 */
export function AvisoConexion({ guarda = false }: { guarda?: boolean }) {
  const estado = useConexion();
  const [guardable] = useState(puedeGuardar);
  if (estado === 'bien') return null;
  if (estado === 'recuperada') {
    return <div className="cinta-red vuelta" role="status">Ya tienes internet otra vez.</div>;
  }
  return (
    <div className="cinta-red" role="alert">
      Te has quedado sin internet.{' '}
      {guarda && guardable ? 'Tranquilo/a: lo que escribes se guarda en el móvil y el reloj sigue. Puedes terminar y corregir igual.' : 'Lo que ya está en pantalla sigue funcionando.'}
    </div>
  );
}
