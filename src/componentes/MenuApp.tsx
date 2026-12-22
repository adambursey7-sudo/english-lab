import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { activarSonidos, sonar, sonidosActivos } from '../motor/sonidos';
import { guardarTema, leerTema, TEMAS_APP, type Tema } from '../motor/tema';

/** El menú de la cabecera: sonido, modo claro u oscuro, personalizar el inicio, mi progreso, cambiar mi nombre y salir. Todo lo suelto de arriba vive aquí. */
export function MenuApp({ onPersonalizar, onProgreso, onNombre, onSalir, textoSalir = 'Sign out' }: { onPersonalizar?: () => void; onProgreso?: () => void; onNombre?: () => void; onSalir?: () => void; textoSalir?: string }) {
  const [abierto, setAbierto] = useState(false);
  const [sonido, setSonido] = useState(sonidosActivos);
  const [tema, setTema] = useState<Tema>(leerTema);
  const caja = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [abajo, setAbajo] = useState(70);
  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: PointerEvent) => { const t = e.target as Node; if (!caja.current?.contains(t) && !panel.current?.contains(t)) setAbierto(false); };
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('pointerdown', fuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('pointerdown', fuera); document.removeEventListener('keydown', tecla); };
  }, [abierto]);
  const elegir = (f?: () => void) => () => { setAbierto(false); f?.(); };
  return (
    <div className="menu-app" ref={caja}>
      <button type="button" className="menu-boton" aria-label="Menu" aria-expanded={abierto} onClick={(e) => { setAbajo(e.currentTarget.getBoundingClientRect().bottom + 8); setAbierto((a) => !a); }}>
        <span aria-hidden="true">☰</span>
      </button>
      {abierto && createPortal(
        <div className="menu-panel" role="menu" ref={panel} style={{ top: abajo }}>
          <button type="button" role="menuitemcheckbox" aria-checked={sonido} onClick={() => { const si = !sonido; activarSonidos(si); setSonido(si); if (si) sonar('guardar'); }}>
            <span aria-hidden="true">{sonido ? '🔊' : '🔇'}</span> Sound <em>{sonido ? 'On' : 'Off'}</em>
          </button>
          <div className="menu-tema" role="group" aria-label="Theme">
            <span aria-hidden="true">🌗</span> Theme
            <span className="menu-segmentos">
              {TEMAS_APP.map((t) => (
                <button key={t.id} type="button" aria-pressed={tema === t.id} onClick={() => { guardarTema(t.id); setTema(t.id); }}>{t.texto}</button>
              ))}
            </span>
          </div>
          {onPersonalizar && <button type="button" role="menuitem" onClick={elegir(onPersonalizar)}><span aria-hidden="true">🧩</span> Customize home</button>}
          {onProgreso && <button type="button" role="menuitem" onClick={elegir(onProgreso)}><span aria-hidden="true">📈</span> My progress</button>}
          {onNombre && <button type="button" role="menuitem" onClick={elegir(onNombre)}><span aria-hidden="true">✏️</span> Change my name</button>}
          {onSalir && <button type="button" role="menuitem" onClick={elegir(onSalir)}><span aria-hidden="true">🚪</span> {textoSalir}</button>}
        </div>,
        document.body,
      )}
    </div>
  );
}
