import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { sonar } from '../motor/sonidos';
import { buscarPalabra, fraseDe, hayDiccionario, limpiarPalabra, type FichaPalabra, type ResultadoBusqueda } from '../motor/diccionario';

/** La palabra seleccionada ahora mismo en la pantalla y la frase donde está. */
function seleccionActual(): { palabra: string; contexto: string } | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || sel.rangeCount === 0) return null;
  const palabra = limpiarPalabra(sel.toString());
  if (!palabra) return null;
  const nodo = sel.anchorNode;
  const el = nodo instanceof Element ? nodo : nodo?.parentElement;
  // Los botones de la propia app (el diccionario, los huecos…) no cuentan como texto del ejercicio.
  if (!el || el.closest('.diccionario')) return null;
  const parrafo = el.closest('p, li, .pregunta, .comun-texto, .opcion, .frase, .linea')?.textContent ?? el.textContent ?? '';
  return { palabra, contexto: fraseDe(parrafo, palabra) };
}

/**
 * Botón «Diccionario» (solo con cuenta y con servidor): si hay una palabra seleccionada, la busca con su frase;
 * si no, deja escribirla. El resultado sale en un panel sin salir de la app. `enPie` = va dentro del pie fijo del
 * ejercicio, al lado de «Salir», en vez de flotar encima del texto.
 */
export function Diccionario({ enPie = false }: { enPie?: boolean }) {
  const [sel, setSel] = useState<{ palabra: string; contexto: string } | null>(null);
  const [abierto, setAbierto] = useState(false);
  const activo = hayDiccionario();

  useEffect(() => {
    if (!activo) return;
    const alCambiar = () => setSel(seleccionActual());
    document.addEventListener('selectionchange', alCambiar);
    return () => document.removeEventListener('selectionchange', alCambiar);
  }, [activo]);

  if (!activo) return null;
  return (
    <div className={`diccionario${enPie ? ' en-pie' : ''}`}>
      {!abierto && (
        <button
          type="button"
          className={`diccionario-boton${sel ? ' con-palabra' : ''}${enPie ? ' en-pie' : ''}`}
          // Al tocarlo, el móvil quita la selección antes del clic: se guarda la palabra en el panel, no se vuelve a leer.
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => setAbierto(true)}
          aria-label={sel ? `Buscar ${sel.palabra} en el diccionario` : 'Abrir el diccionario'}
        >
          <span aria-hidden="true">📖</span>
          <span>{sel ? `Buscar «${sel.palabra.length > 18 ? sel.palabra.slice(0, 17) + '…' : sel.palabra}»` : 'Diccionario'}</span>
        </button>
      )}
      {/* En el cuerpo de la página: así el velo tapa toda la pantalla aunque el botón esté en el pie fijo. */}
      {abierto && createPortal(<PanelDiccionario inicial={sel} onCerrar={() => setAbierto(false)} />, document.body)}
    </div>
  );
}

function PanelDiccionario({ inicial, onCerrar }: { inicial: { palabra: string; contexto: string } | null; onCerrar: () => void }) {
  const [texto, setTexto] = useState(inicial?.palabra ?? '');
  const [contexto, setContexto] = useState(inicial?.contexto ?? '');
  const [buscando, setBuscando] = useState(false);
  const [resultado, setResultado] = useState<ResultadoBusqueda | null>(null);
  const peticion = useRef(0);

  const buscar = async (palabra = texto, frase = contexto) => {
    const mia = ++peticion.current;
    setBuscando(true);
    setResultado(null);
    const r = await buscarPalabra(palabra, frase);
    if (mia !== peticion.current) return;
    setBuscando(false);
    setResultado(r);
    if (r.estado === 'ok') sonar('guardar');
  };

  // Si se abrió con una palabra seleccionada, se busca sola.
  useEffect(() => {
    if (inicial) void buscar(inicial.palabra, inicial.contexto);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="diccionario-velo" onClick={onCerrar}>
      <div className="diccionario-panel" role="dialog" aria-label="Diccionario" onClick={(e) => e.stopPropagation()}>
        <div className="diccionario-cabeza">
          <h2>Diccionario</h2>
          <button type="button" className="btn chico sec" onClick={onCerrar}>Cerrar</button>
        </div>
        <form
          className="diccionario-forma"
          onSubmit={(e) => {
            e.preventDefault();
            // Una palabra escrita a mano ya no pertenece a la frase seleccionada antes.
            const frase = inicial && limpiarPalabra(texto).toLowerCase() === inicial.palabra.toLowerCase() ? contexto : '';
            setContexto(frase);
            void buscar(texto, frase);
          }}
        >
          <input type="text" autoCapitalize="none" autoComplete="off" spellCheck={false} placeholder="Escribe una palabra" aria-label="Palabra" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button type="submit" className="btn chico" disabled={buscando || limpiarPalabra(texto) === ''}>Buscar</button>
        </form>
        {contexto && <p className="diccionario-frase">En: «{contexto}»</p>}
        {!inicial && !resultado && !buscando && <p className="silencio pequeno">Consejo: mantén el dedo sobre una palabra del texto para seleccionarla y toca «Buscar». Así te la explico en su frase y se guarda en «Mis palabras».</p>}
        {buscando && <p className="silencio" role="status">Buscando…</p>}
        {resultado?.estado === 'ok' && (
          <>
            <FichaDiccionario ficha={resultado.ficha} />
            <p className="palabra-guardada-aviso" role="status">✓ Guardada en «Mis palabras», con su frase. Las tienes en Mi progreso.</p>
          </>
        )}
        {resultado && resultado.estado !== 'ok' && <p className="diccionario-aviso" role="alert">{resultado.mensaje}</p>}
      </div>
    </div>
  );
}

/** La ficha de una palabra: traducción, qué significa en la frase, definición, ejemplo y un aviso si lo hay. */
export function FichaDiccionario({ ficha }: { ficha: FichaPalabra }) {
  return (
    <div className="ficha-palabra">
      <div className="ficha-palabra-titulo">
        <b>{ficha.palabra}</b>
        {ficha.categoria && <small>{ficha.categoria}</small>}
      </div>
      {ficha.traduccion && <p className="traduccion">{ficha.traduccion}</p>}
      {ficha.enContexto && <p><b>En esta frase:</b> {ficha.enContexto}</p>}
      {ficha.definicion && <p className="silencio"><b>Definition:</b> {ficha.definicion}</p>}
      {ficha.ejemplo && <p className="silencio"><b>Example:</b> <i>{ficha.ejemplo}</i></p>}
      {ficha.ojo && <p className="ojo"><b>Ojo:</b> {ficha.ojo}</p>}
    </div>
  );
}
