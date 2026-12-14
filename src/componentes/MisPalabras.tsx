import { useState } from 'react';
import { createPortal } from 'react-dom';
import { apuntarRepaso, borrarPalabra, buscarPalabra, hayDiccionario, leerPalabras, paraRepasar, type PalabraGuardada } from '../motor/diccionario';
import { perfilActivo } from '../motor/perfiles';
import { sonar } from '../motor/sonidos';
import { FichaDiccionario } from './Diccionario';

const clave = (p: PalabraGuardada) => `${p.palabra.toLowerCase()}|${p.contexto}`;

/** La frase con la palabra en negrita (sin tocar mayúsculas). */
export function FraseConPalabra({ frase, palabra }: { frase: string; palabra: string }) {
  const escapada = palabra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const trozos = frase.split(new RegExp(`(${escapada})`, 'i'));
  return <>{trozos.map((t, i) => (i % 2 === 1 ? <b key={i}>{t}</b> : t))}</>;
}

/** Hasta `max` letras de la frase, con la palabra siempre dentro (recortando por delante y por detrás si hace falta). */
export function trozoCon(frase: string, palabra: string, max = 120): string {
  if (frase.length <= max) return frase;
  const i = Math.max(0, frase.toLowerCase().indexOf(palabra.toLowerCase()));
  const desde = Math.max(0, Math.min(i - Math.floor((max - palabra.length) / 2), frase.length - max));
  let trozo = frase.slice(desde, desde + max);
  // Sin medias palabras en los bordes.
  if (desde > 0) trozo = trozo.replace(/^\S*\s+/, '');
  if (desde + max < frase.length) trozo = trozo.replace(/\s+\S*$/, '');
  return `${desde > 0 ? '…' : ''}${trozo.trim()}${desde + max < frase.length ? '…' : ''}`;
}

/** El significado que hay: la ficha del diccionario o, si se guardó desde un fallo, la explicación del examen. */
function Significado({ p }: { p: PalabraGuardada }) {
  if (p.ficha) return <FichaDiccionario ficha={p.ficha} />;
  if (p.nota) return <p className="explica">{p.nota}</p>;
  return null;
}

/**
 * «Mis palabras»: las buscadas en el diccionario y las guardadas desde los fallos, con su frase. Sirve para estudiar:
 * marcar las que ya se sabe y repasar las demás con tarjetas.
 */
export function MisPalabras() {
  const [lista, setLista] = useState<PalabraGuardada[]>(() => leerPalabras().reverse());
  const [abierta, setAbierta] = useState<string | null>(null);
  const [buscando, setBuscando] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const [repaso, setRepaso] = useState<PalabraGuardada[] | null>(null);
  const refrescar = () => setLista(leerPalabras().reverse());

  if (lista.length === 0) {
    if (!perfilActivo()) return null;
    return (
      <section className="bloque">
        <h2>Mis palabras</h2>
        <div className="hoja vacio">
          <p>Aún no tienes palabras guardadas.</p>
          <p className="silencio pequeno">
            Al corregir, toca «Guardar» al lado de un fallo y la palabra buena se queda aquí con su frase.
            {hayDiccionario() ? ' También puedes mantener el dedo sobre una palabra del ejercicio y tocar al ayudante, abajo a la derecha.' : ''}
          </p>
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
  const marcar = (p: PalabraGuardada, sabida: boolean) => {
    apuntarRepaso(p.palabra, p.contexto, sabida);
    refrescar();
  };

  const porSaber = lista.filter((p) => !p.sabida);
  const sabidas = lista.filter((p) => p.sabida);
  const aRepasar = paraRepasar(lista);
  const cuantasRepaso = Math.min(10, aRepasar.length);

  const tarjeta = (p: PalabraGuardada) => (
    <div key={clave(p)} className={`tarjeta quieta palabra-guardada${p.sabida ? ' sabida' : ''}`}>
      <b>{p.palabra}{p.ficha?.traduccion ? ` · ${p.ficha.traduccion}` : ''}</b>
      <small>{p.contexto ? <>«<FraseConPalabra frase={trozoCon(p.contexto, p.palabra)} palabra={p.palabra} />»</> : 'sin frase'}</small>
      <span className="acciones-ejercicio">
        {p.ficha || p.nota ? (
          <button type="button" className="btn chico sec" onClick={() => setAbierta(abierta === clave(p) ? null : clave(p))}>{abierta === clave(p) ? 'Ocultar' : 'Significado'}</button>
        ) : (
          <button type="button" className="btn chico" disabled={buscando !== null || !hayDiccionario()} onClick={() => void buscar(p)}>
            {buscando === clave(p) ? 'Buscando…' : 'Buscar ahora'}
          </button>
        )}
        <button type="button" className="btn chico sec" onClick={() => marcar(p, !p.sabida)}>{p.sabida ? 'Aún no me la sé' : 'Ya me la sé'}</button>
        <button type="button" className="btn enlace" onClick={() => { borrarPalabra(p.palabra, p.contexto); refrescar(); }}>Quitar</button>
      </span>
      {abierta === clave(p) && <div className="palabra-ficha"><Significado p={p} /></div>}
    </div>
  );

  return (
    <section className="bloque mis-palabras">
      <h2>Mis palabras</h2>
      <p className="silencio pequeno">
        {lista.length === 1 ? '1 palabra' : `${lista.length} palabras`}
        {sabidas.length > 0 ? `, ${sabidas.length === 1 ? '1 ya te la sabes' : `${sabidas.length} ya te las sabes`}` : ''}. Cada una con la frase donde la viste.
      </p>
      {cuantasRepaso > 0 && (
        <button type="button" className="btn" onClick={() => setRepaso(aRepasar.slice(0, cuantasRepaso))}>
          Repasar {cuantasRepaso === 1 ? '1 palabra' : `${cuantasRepaso} palabras`}
        </button>
      )}
      {aviso && <p className="diccionario-aviso" role="alert">{aviso}</p>}
      {porSaber.length > 0 && <div className="lista">{porSaber.map(tarjeta)}</div>}
      {sabidas.length > 0 && (
        <details className="plegable">
          <summary>Ya me las sé ({sabidas.length})</summary>
          <div className="lista">{sabidas.map(tarjeta)}</div>
        </details>
      )}
      {repaso && createPortal(<RepasoPalabras palabras={repaso} onFin={() => { setRepaso(null); refrescar(); }} />, document.body)}
    </section>
  );
}

/** Repaso rápido con tarjetas: la palabra en su frase → «Ver significado» → «Me la sé» o «Aún no». */
function RepasoPalabras({ palabras, onFin }: { palabras: PalabraGuardada[]; onFin: () => void }) {
  const [i, setI] = useState(0);
  const [visto, setVisto] = useState(false);
  const [sabidas, setSabidas] = useState(0);
  const p = palabras[i];
  const contestar = (sabida: boolean) => {
    apuntarRepaso(p.palabra, p.contexto, sabida);
    if (sabida) { setSabidas((n) => n + 1); sonar('guardar'); }
    setVisto(false);
    setI((n) => n + 1);
  };
  return (
    <div className="diccionario-velo" onClick={onFin}>
      <div className="diccionario-panel repaso-palabras" role="dialog" aria-label="Repaso de palabras" onClick={(e) => e.stopPropagation()}>
        <div className="diccionario-cabeza">
          <h2>Repaso</h2>
          <span className="silencio pequeno">{p ? `${i + 1} de ${palabras.length}` : 'Hecho'}</span>
          <button type="button" className="btn chico sec" onClick={onFin}>{p ? 'Salir' : 'Cerrar'}</button>
        </div>
        {p ? (
          <div key={i} className="repaso-tarjeta">
            <p className="repaso-palabra">{p.palabra}</p>
            {p.contexto && <p className="diccionario-frase">«<FraseConPalabra frase={p.contexto} palabra={p.palabra} />»</p>}
            {!visto ? (
              <button type="button" className="btn" onClick={() => setVisto(true)}>Ver significado</button>
            ) : (
              <>
                <Significado p={p} />
                <div className="fila-botones">
                  <button type="button" className="btn sec" onClick={() => contestar(false)}>Aún no</button>
                  <button type="button" className="btn" onClick={() => contestar(true)}>Me la sé</button>
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="repaso-tarjeta">
            <p className="repaso-palabra">¡Repaso hecho!</p>
            <p>{sabidas === palabras.length ? 'Te las sabías todas.' : `${sabidas} de ${palabras.length} te las sabes. Las demás volverán a salir en el próximo repaso.`}</p>
            <button type="button" className="btn" onClick={onFin}>Volver a Mis palabras</button>
          </div>
        )}
      </div>
    </div>
  );
}
