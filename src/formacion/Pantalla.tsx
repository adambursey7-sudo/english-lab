// «Word formation»: la base en mayúsculas y un hueco, como en el examen. De elegir a escribir sin ayuda. Suma puntos como
// la gramática (juego «g-formacion», mismo tope al día).
import { useEffect, useRef, useState } from 'react';
import { AvisoJuego } from '../componentes/AvisoJuego';
import { nuevoId } from '../motor/intentos';
import type { Perfil } from '../motor/perfiles';
import { sonar } from '../motor/sonidos';
import { cerrarAbierta, guardarAbierta, subirRondas } from '../vocabulario/envio';
import '../vocabulario/vocabulario.css';
import '../gramatica/gramatica.css';
import { acierta, buena, familiaEntera, fraseSuelta, JUEGOS_FORMACION, montar, pista, type JuegoFormacion, type Paso } from './motor';

interface Resultado { paso: Paso; bien: boolean }
const arriba = () => window.scrollTo(0, 0);

export function Formacion({ perfil, onSalir }: { perfil: Perfil; onSalir: () => void }) {
  const [partida, setPartida] = useState<{ juego: JuegoFormacion; id: string; pasos: Paso[] } | null>(null);
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const resultados = useRef<Resultado[]>([]);

  const jugar = (juego: JuegoFormacion) => {
    resultados.current = [];
    setFin(null);
    setPartida({ juego, id: nuevoId(), pasos: montar(juego) });
    arriba();
  };
  // Lo contestado cuenta aunque se salga a medias.
  const cerrar = () => { cerrarAbierta(perfil.id); void subirRondas(); };
  const salirDelJuego = () => { cerrar(); setFin(null); setPartida(null); arriba(); };
  const terminar = () => {
    const r = resultados.current;
    cerrar();
    setFin(r);
    sonar(r.length > 0 && r.every((x) => x.bien) ? 'perfecto' : 'terminar');
    arriba();
  };
  const contestada = (paso: Paso, bien: boolean) => {
    if (!partida) return;
    const r = resultados.current;
    r.push({ paso, bien });
    guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: 'g-formacion', aciertos: r.filter((x) => x.bien).length, total: r.length });
  };

  const falladas = fin?.filter((x) => !x.bien) ?? [];
  return (
    <div className="app">
      <header className="cabecera aula compacta tono-prueba">
        <div className="cabecera-dentro">
          <div style={{ minWidth: 0 }}>
            <div className="sub">{partida ? 'Word formation' : 'Something new'}</div>
            <div className="titulo">{partida ? JUEGOS_FORMACION.find((j) => j.id === partida.juego)!.titulo : 'Word formation'}</div>
          </div>
          <button type="button" className="btn chico sec claro mini" onClick={partida ? salirDelJuego : onSalir}>{partida ? 'Exit' : 'Back'}</button>
        </div>
      </header>
      {!partida ? (
        <main className="contenido">
          <section className="hoja gra-regla">
            <h2>How to do it</h2>
            <ul lang="en">
              <li>Look at the words next to the gap. After <i>a</i>, <i>the</i>, <i>my</i> or an adjective you usually need a noun.</li>
              <li>Before a noun, or after <i>be</i>, <i>look</i> or <i>seem</i>, you usually need an adjective. With a verb, an adverb.</li>
              <li>Read the whole sentence: is it negative? Then add <i>un-</i>, <i>in-</i>, <i>im-</i>, <i>dis-</i> or <i>-less</i>.</li>
              <li>Is it plural? Check the spelling: happy → happiness, decide → decision, strong → strength.</li>
            </ul>
          </section>
          <section className="bloque">
            <h2>Games</h2>
            <div className="lista">
              {JUEGOS_FORMACION.map((j) => (
                <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(j.id)}>
                  <b>{j.titulo}</b>
                  <small>{j.descripcion}</small>
                  <span className="flecha" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      ) : fin ? (
        <main className="contenido">
          <div className="hoja nota-grande">
            <div className="cifra">{fin.length - falladas.length} <span>of {fin.length}</span></div>
            <p className="silencio">{fin.length === 0 ? 'You didn’t answer any.' : falladas.length === 0 ? 'All right first time!' : 'Read the ones you missed once more.'}</p>
          </div>
          {falladas.length > 0 && (
            <div className="hoja voc-falladas">
              <h3>To review</h3>
              <ul>{falladas.map(({ paso: { item } }, k) => <li key={k} lang="en"><b>{item.base} → {item.correctas[0].toLowerCase()}</b> {fraseSuelta(item).replace('___', buena(item))}</li>)}</ul>
            </div>
          )}
          <button type="button" className="btn" onClick={() => jugar(partida.juego)}>Play again</button>
          <button type="button" className="btn sec" onClick={salirDelJuego}>Back to Word formation</button>
        </main>
      ) : (
        <main className="contenido" key={partida.id}>
          <Serie pasos={partida.pasos} onContestada={contestada} onFin={terminar} />
        </main>
      )}
    </div>
  );
}

/** Una detrás de otra; las falladas vuelven al final una vez (sin volver a contar). */
function Serie({ pasos, onContestada, onFin }: { pasos: Paso[]; onContestada: (p: Paso, bien: boolean) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ paso: Paso; repetida?: boolean }[]>(() => pasos.map((paso) => ({ paso })));
  const [i, setI] = useState(0);
  const [dada, setDada] = useState<string | null>(null);
  const { paso, repetida } = cola[i];
  const { item } = paso;
  const hecho = dada === null ? null : acierta(item, dada);
  const contestar = (respuesta: string) => {
    if (dada !== null) return;
    setDada(respuesta);
    if (repetida) return;
    const bien = acierta(item, respuesta);
    onContestada(paso, bien);
    if (!bien) setCola((c) => [...c, { paso, repetida: true }]);
  };
  const seguir = () => {
    if (i + 1 >= cola.length) return onFin();
    setDada(null);
    setI(i + 1);
  };
  const [antes, despues] = item.frase.split('___');
  return (
    <div className="voc-juego">
      <div className="voc-avance" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={cola.length} aria-valuenow={i}>
        <span style={{ width: `${(i / cola.length) * 100}%` }} />
      </div>
      <p className="silencio pequeno">{i + 1} of {cola.length}{repetida ? ' · Once more, so it sticks' : ''}</p>
      <div className="hoja voc-pregunta">
        <p className="silencio">{item.titulo ?? (paso.ayuda === 'elegir' ? 'Choose the right form of the word.' : 'Write the right form of the word.')}</p>
        <p className={item.titulo ? 'gra-parrafo' : 'voc-frase'} lang="en">{antes}<span className={`gra-hueco${dada !== null ? ' lleno' : ''}`}>{dada !== null ? buena(item) : '?'}</span>{despues}</p>
        <p className="gra-clave" lang="en">{item.base}</p>
        {paso.ayuda === 'pista' && <p className="silencio" lang="en">{pista(item)}</p>}
        {paso.ayuda === 'elegir' ? (
          <div className="voc-opciones">
            {paso.opciones.map((o) => (
              <button key={o} type="button" lang="en" className={`voc-opcion${dada !== null && o === buena(item) ? ' ok' : ''}${dada === o && !hecho ? ' ko' : ''}`} disabled={dada !== null} onClick={() => contestar(o)}>{o}</button>
            ))}
          </div>
        ) : <Escribir key={i} base={item.base} hecho={hecho} onContestar={contestar} />}
      </div>
      {hecho !== null && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : <>It was <span lang="en">“{buena(item)}”</span></>}</b>
          <span>{pista(item)}</span>
          <small lang="en">{familiaEntera(item)}</small>
          <AvisoJuego key={i} vista={{ juego: 'formacion', clave: `${item.titulo ?? ''} ${item.base} ${item.frase}`, pregunta: `${item.titulo ? `${item.titulo}: ` : ''}${fraseSuelta(item)} ${item.base}`, opciones: paso.opciones.length > 0 ? paso.opciones : undefined, buena: buena(item), respuesta: dada ?? '' }} />
        </div>
      )}
      {hecho !== null && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}

function Escribir({ base, hecho, onContestar }: { base: string; hecho: boolean | null; onContestar: (respuesta: string) => void }) {
  const [valor, setValor] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { campo.current?.focus({ preventScroll: true }); }, []);
  return (
    <form className="gra-reescribir for-escribir" onSubmit={(e) => { e.preventDefault(); if (valor.trim()) onContestar(valor); }}>
      <input ref={campo} className={`campo${hecho === null ? '' : hecho ? ' voc-ok' : ' voc-ko'}`} lang="en" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={valor} readOnly={hecho !== null} onChange={(e) => setValor(e.target.value)} aria-label={`Write the right form of ${base}`} />
      {hecho === null && <button type="submit" className="btn" disabled={!valor.trim()}>Check</button>}
    </form>
  );
}
