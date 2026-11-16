import { useEffect, useState } from 'react';

/** ¿Hay internet ahora? (el móvil lo sabe con `navigator.onLine`; no es infalible, pero basta para avisar). */
export type EstadoConexion = 'bien' | 'sin-red' | 'recuperada';

/** Cuánto se queda el aviso «Ya tienes internet» antes de irse solo. */
export const AVISO_VUELTA_MS = 4000;

export function useConexion(): EstadoConexion {
  const [estado, setEstado] = useState<EstadoConexion>(() => (typeof navigator !== 'undefined' && navigator.onLine === false ? 'sin-red' : 'bien'));
  useEffect(() => {
    let t: number | undefined;
    const sinRed = () => {
      window.clearTimeout(t);
      setEstado('sin-red');
    };
    const conRed = () => {
      setEstado((e) => (e === 'sin-red' ? 'recuperada' : e));
      window.clearTimeout(t);
      t = window.setTimeout(() => setEstado('bien'), AVISO_VUELTA_MS);
    };
    window.addEventListener('offline', sinRed);
    window.addEventListener('online', conRed);
    return () => {
      window.removeEventListener('offline', sinRed);
      window.removeEventListener('online', conRed);
      window.clearTimeout(t);
    };
  }, []);
  return estado;
}

/** ¿Deja el móvil guardar cosas (modo privado o lleno = no)? Para no prometer «se guarda» si no es verdad. */
export function puedeGuardar(): boolean {
  try {
    localStorage.setItem('english-lab.prueba', '1');
    localStorage.removeItem('english-lab.prueba');
    return true;
  } catch {
    return false;
  }
}
