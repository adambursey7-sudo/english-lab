import { useCallback, useEffect, useState } from 'react';
import { PROFE } from '../marca';
import { estaSubiendo, fueDescartado, leerCola, subirPendientes } from '../motor/intentos';

type Estado = 'enviando' | 'llegado' | 'esperando' | 'rechazado';

/** Espera a que acabe la subida en marcha (la de abrir la app puede ir a la vez), como mucho unos segundos. */
async function subirYEsperar(): Promise<void> {
  await subirPendientes();
  for (let i = 0; i < 50 && estaSubiendo(); i++) await new Promise((r) => setTimeout(r, 300));
}

/**
 * Una línea en la corrección que dice si este intento ya le ha llegado al profesor o espera en el móvil. Si espera,
 * vuelve a probar sola al recuperar internet, y deja probar a mano.
 */
export function EstadoEnvio({ intentoId }: { intentoId: string }) {
  const [estado, setEstado] = useState<Estado>('enviando');
  const probar = useCallback(async () => {
    setEstado('enviando');
    await subirYEsperar();
    setEstado(fueDescartado(intentoId) ? 'rechazado' : leerCola().some((i) => i.id === intentoId) ? 'esperando' : 'llegado');
  }, [intentoId]);

  useEffect(() => {
    void probar();
    const alVolver = () => void probar();
    window.addEventListener('online', alVolver);
    return () => window.removeEventListener('online', alVolver);
  }, [probar]);

  return (
    <div className={`estado-envio ${estado}`} role="status">
      <span className="icono-envio" aria-hidden="true">{estado === 'llegado' ? '✓' : estado === 'esperando' ? '⏸' : estado === 'rechazado' ? '!' : '↑'}</span>
      <span>
        {estado === 'enviando' && `Enviando este intento a ${PROFE}…`}
        {estado === 'llegado' && `${PROFE} ya tiene este intento.`}
        {estado === 'rechazado' && `Este intento no se ha podido enviar a ${PROFE}. Tu nota sí está guardada en Mi progreso; si quieres que lo vea, díselo.`}
        {estado === 'esperando' && `Aún no le ha llegado a ${PROFE}: está guardado en este móvil y se enviará solo cuando haya conexión.`}
      </span>
      {estado === 'esperando' && <button type="button" className="btn chico sec" onClick={() => void probar()}>Probar ahora</button>}
    </div>
  );
}

/** Para «Mi progreso»: cuántos intentos esperan en el móvil (nada si no hay ninguno). */
export function PendientesEnvio() {
  const [cuantos, setCuantos] = useState(() => leerCola().length);
  useEffect(() => {
    if (cuantos === 0) return;
    let vivo = true;
    void subirYEsperar().then(() => vivo && setCuantos(leerCola().length));
    return () => { vivo = false; };
    // Solo al entrar: si sube algo, la cifra baja.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (cuantos === 0) return null;
  return (
    <div className="estado-envio esperando" role="status">
      <span className="icono-envio" aria-hidden="true">⏸</span>
      <span>{cuantos === 1 ? `Un intento tuyo aún no le ha llegado a ${PROFE}. Está guardado en este móvil y se enviará solo cuando haya conexión.` : `${cuantos} intentos tuyos aún no le han llegado a ${PROFE}. Están guardados en este móvil y se enviarán solos cuando haya conexión.`}</span>
    </div>
  );
}
