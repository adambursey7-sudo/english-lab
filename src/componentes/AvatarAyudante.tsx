import { useEffect, useRef, useState } from 'react';
import type { Escenario, Modo } from '../avatar/escenario.mjs';
import { MODO_CLASE } from '../marca';

// Kate y Luke en 3D. Se bajan una sola vez (unos 3 MB), aparte de la app y cuando el navegador está libre; hasta entonces, y
// si el móvil no puede con ellos, se ve la cara de siempre. El dibujo es único y pasa del botón al panel y vuelta.
let pedido: Promise<Escenario | null> | null = null;
let roto = false;
function pideEscenario() {
  pedido ??= new Promise<void>((ok) => { if ('requestIdleCallback' in window) requestIdleCallback(() => ok(), { timeout: 2500 }); else setTimeout(ok, 800); })
    .then(() => import('../avatar/escenario.mjs'))
    .then((m) => m.creaEscenario(`${import.meta.env.BASE_URL}avatar/`))
    // Sin conexión o sin 3D se queda la imagen; la próxima vez que se abra un ejercicio se vuelve a intentar.
    .catch(() => { pedido = null; return null; });
  return pedido;
}

function useEscenario(modo: Modo) {
  const caja = useRef<HTMLDivElement>(null);
  const [escenario, setEscenario] = useState<Escenario | null>(null);
  useEffect(() => {
    const c = caja.current;
    if (!MODO_CLASE || !c || roto) return;
    let vivo = true, puesto: Escenario | null = null;
    void pideEscenario().then((e) => {
      if (!vivo || !e) return;
      puesto = e;
      e.alFallar(() => { roto = true; e.desmonta(c); if (vivo) setEscenario(null); });
      e.monta(c, modo, { quieto: matchMedia('(prefers-reduced-motion: reduce)').matches });
      setEscenario(e);
    });
    return () => { vivo = false; puesto?.desmonta(c); };
  }, [modo]);
  return { caja, escenario };
}

/** La cara del ayudante dentro de su círculo: Kate con Luke en el hombro; en la versión de venta, un signo de pregunta. */
export function AvatarAyudante({ lado = 64 }: { lado?: number }) {
  const { caja, escenario } = useEscenario('boton');
  return (
    <span className="ayudante-avatar" style={{ width: lado, height: lado }} aria-hidden="true">
      {MODO_CLASE
        ? <>
            {!escenario && <img src={`${import.meta.env.BASE_URL}img/logo-redondo.png`} alt="" width={lado} height={lado} />}
            <div ref={caja} className="ayudante-3d" />
          </>
        : <span className="ayudante-signo">?</span>}
    </span>
  );
}

/** Kate y Luke de cuerpo entero y sin fondo, debajo del bocadillo. Cambian solos cada 15 segundos, y también al tocarlos. */
export function EscenarioAyudante() {
  const { caja, escenario } = useEscenario('panel');
  if (!MODO_CLASE) return null;
  return (
    <button type="button" className="ayudante-escenario" onClick={() => escenario?.toca()} aria-label="Kate y Luke: toca para ver qué hacen">
      {!escenario && <span className="ayudante-avatar"><img src={`${import.meta.env.BASE_URL}img/logo-redondo.png`} alt="" /></span>}
      <div ref={caja} className="ayudante-3d" />
    </button>
  );
}
