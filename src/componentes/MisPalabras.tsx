import { useState } from 'react';
import { borrarPalabra, buscarPalabra, hayDiccionario, leerPalabras, type PalabraGuardada } from '../motor/diccionario';
import { FichaDiccionario } from './Diccionario';

/** «Mis palabras»: lo que el alumno ha buscado en el diccionario (con su frase), y las que quedaron pendientes por no haber servidor. */
export function MisPalabras() {
  const [lista, setLista] = useState<PalabraGuardada[]>(() => leerPalabras().reverse());
  const [abierta, setAbierta] = useState<string | null>(null);
  const [buscando, setBuscando] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const clave = (p: PalabraGuardada) => `${p.palabra.toLowerCase()}|${p.contexto}`;
  const refrescar = () => setLista(leerPalabras().reverse());

  if (lista.length === 0) {
    if (!hayDiccionario()) return null;
    return (
      <section className="bloque">
        <h2>Mis palabras</h2>
        <div className="hoja vacio">
          <p>Aún no tienes palabras guardadas.</p>
          <p className="silencio pequeno">En cualquier ejercicio, mantén el dedo sobre una palabra que no conozcas y toca «Buscar» abajo. Te la explico en su frase y se queda aquí para repasarla.</p>
        </div>
      </section>
    );
  }

  const buscar = async (p: PalabraGuardada) => {
    setBuscando(clave(p));
    setAviso('');
    const r = await buscarPalabra(p.palabra, p.contexto);
    setBuscando(null);
    if (r.estado === 'ok') setAbierta(clave(p));
    else setAviso(r.mensaje);
    refrescar();
  };

  return (
    <section className="bloque">
      <h2>Mis palabras</h2>
      <p className="silencio pequeno">Las que has buscado en el diccionario, con la frase donde las viste.</p>
      {aviso && <p className="diccionario-aviso" role="alert">{aviso}</p>}
      <div className="lista">
        {lista.map((p) => (
          <div key={clave(p)} className="tarjeta quieta palabra-guardada">
            <b>{p.palabra}{p.ficha ? ` · ${p.ficha.traduccion}` : ''}</b>
            <small>{p.contexto ? `«${p.contexto.length > 90 ? p.contexto.slice(0, 89) + '…' : p.contexto}»` : 'sin frase'}</small>
            <span className="acciones-ejercicio">
              {p.ficha ? (
                <button type="button" className="btn chico sec" onClick={() => setAbierta(abierta === clave(p) ? null : clave(p))}>{abierta === clave(p) ? 'Ocultar' : 'Ver'}</button>
              ) : (
                <button type="button" className="btn chico" disabled={buscando !== null || !hayDiccionario()} onClick={() => void buscar(p)}>
                  {buscando === clave(p) ? 'Buscando…' : 'Buscar ahora'}
                </button>
              )}
              <button type="button" className="btn chico sec" onClick={() => { borrarPalabra(p.palabra, p.contexto); refrescar(); }}>Quitar</button>
            </span>
            {p.ficha && abierta === clave(p) && <div className="palabra-ficha"><FichaDiccionario ficha={p.ficha} /></div>}
          </div>
        ))}
      </div>
    </section>
  );
}
