import { useMemo, useRef, useState } from 'react';
import type { Perfil } from '../motor/perfiles';
import { nuevoId } from '../motor/intentos';
import { sonar } from '../motor/sonidos';
import { VOCABULARIO, type Ficha } from './datos';
import { cerrarAbierta, guardarAbierta, subirRondas } from './envio';
import { Adivina, Contrarreloj, Emparejar, Escalada, Grupos, ListaEnJuego, Lluvia, Parejas, Serie, Verdad } from './Juegos';
import { apuntar, JUEGOS, leerTarjetas, montarGrupos, palabrasDeRonda, primera, progreso, rondaDelDia, sirve, type JuegoSuelto, type Paso, type TipoJuego } from './motor';
import './vocabulario.css';

const TODAS = 'todas';
const claveLista = (id: string) => `english-lab.vocabulario-lista:${id}`;

function listaGuardada(perfilId: string): string {
  try {
    const id = localStorage.getItem(claveLista(perfilId));
    return VOCABULARIO.listas.some((l) => l.id === id) ? id! : TODAS;
  } catch {
    return TODAS;
  }
}

type QueJuega = TipoJuego | 'ronda';
interface Partida { que: QueJuega; id: string; palabras: Ficha[]; pasos: Paso[] }
interface Resultado { p: Ficha; bien: boolean }

/** Vocabulario: la ronda del día arriba y, debajo, la sala con los dieciséis juegos. */
export function Vocabulario({ perfil, empezarRonda = false, onSalir }: { perfil: Perfil; /** Entrar ya jugando la ronda (desde el botón del inicio). */ empezarRonda?: boolean; onSalir: () => void }) {
  const [listaId, setListaId] = useState(() => listaGuardada(perfil.id));
  const lista = VOCABULARIO.listas.find((l) => l.id === listaId);
  const palabras = lista?.palabras ?? VOCABULARIO.general;
  // Una vez por lista: el tablero se monta al azar y la tarjeta no debe encenderse y apagarse sola.
  const hayGrupos = useMemo(() => montarGrupos(palabras) !== null, [palabras]);
  const montar = (que: QueJuega): Partida => {
    const t = leerTarjetas(perfil.id);
    const id = nuevoId();
    if (que === 'ronda') return { que, id, palabras: [], pasos: rondaDelDia(palabras, t) };
    // Four groups monta su tablero con toda la lista: necesita palabras que encajen unas con otras.
    if (que === 'grupos') return { que, id, palabras, pasos: [] };
    const suyas = palabrasDeRonda(que, palabras, t);
    return { que, id, palabras: suyas, pasos: suyas.map((p) => ({ p, juego: que as JuegoSuelto })) };
  };
  const [partida, setPartida] = useState<Partida | null>(() => (empezarRonda ? montar('ronda') : null));
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const resultados = useRef<Resultado[]>([]);

  const jugar = (que: QueJuega) => {
    resultados.current = [];
    setFin(null);
    setPartida(montar(que));
    window.scrollTo(0, 0);
  };
  // Lo contestado cuenta aunque se salga a medias.
  const cerrar = () => {
    cerrarAbierta(perfil.id);
    void subirRondas();
    resultados.current = [];
  };
  const salir = () => { cerrar(); setFin(null); setPartida(null); window.scrollTo(0, 0); };
  const terminar = () => {
    const r = resultados.current;
    cerrar();
    setFin(r);
    sonar(r.length > 0 && r.every((x) => x.bien) ? 'perfecto' : 'terminar');
    window.scrollTo(0, 0);
  };
  const avisos = {
    onPalabra: (p: Ficha, bien: boolean) => {
      const r = resultados.current;
      r.push({ p, bien });
      apuntar(perfil.id, p.id, bien);
      if (partida) guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: partida.que, aciertos: r.filter((x) => x.bien).length, total: r.length });
    },
    onFin: terminar,
  };
  const cambiarLista = (id: string) => {
    setListaId(id);
    try { localStorage.setItem(claveLista(perfil.id), id); } catch { /* vale para esta vez */ }
  };

  const titulo = partida ? (partida.que === 'ronda' ? 'Daily round' : JUEGOS.find((j) => j.id === partida.que)!.titulo) : 'Vocabulary';
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba">
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{partida ? `Vocabulary · ${lista?.corto ?? 'All'}` : 'Words, phrasal verbs and prepositions'}</div>
          <div className="titulo">{titulo}</div>
        </div>
        <button type="button" className="btn chico sec claro mini" onClick={partida ? salir : onSalir}>{partida ? 'Exit' : 'Back'}</button>
      </div>
    </header>
  );

  if (partida && fin) {
    const bien = fin.filter((x) => x.bien).length;
    const falladas = fin.filter((x) => !x.bien);
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <div className="hoja nota-grande">
            <div className="cifra">{bien} <span>of {fin.length}</span></div>
            <p className="silencio">{fin.length === 0 ? 'You didn’t answer any.' : falladas.length === 0 ? 'All right first time! They’ll come back in a few days so you don’t forget them.' : 'Right first time. The ones you missed come back tomorrow.'}</p>
          </div>
          {falladas.length > 0 && (
            <div className="hoja voc-falladas">
              <h3>To review</h3>
              <ul>{falladas.map(({ p }) => <li key={p.id}><b lang="en">{p.dice}</b> {primera(p)}</li>)}</ul>
            </div>
          )}
          <button type="button" className="btn" onClick={() => jugar(partida.que)}>Play again</button>
          <button type="button" className="btn sec" onClick={salir}>See the games</button>
          <button type="button" className="btn enlace" onClick={onSalir}>Back to home</button>
        </main>
      </div>
    );
  }

  if (partida) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido" key={partida.id}>
          <ListaEnJuego.Provider value={lista}>
          {partida.que === 'emparejar' ? <Emparejar palabras={partida.palabras} {...avisos} />
            : partida.que === 'parejas' ? <Parejas palabras={partida.palabras} {...avisos} />
              : partida.que === 'contrarreloj' ? <Contrarreloj palabras={partida.palabras} {...avisos} />
                : partida.que === 'escalada' ? <Escalada palabras={partida.palabras} {...avisos} />
                  : partida.que === 'verdad' ? <Verdad palabras={partida.palabras} {...avisos} />
                    : partida.que === 'adivina' ? <Adivina palabras={partida.palabras} {...avisos} />
                      : partida.que === 'grupos' ? <Grupos palabras={partida.palabras} {...avisos} />
                        : partida.que === 'lluvia' ? <Lluvia palabras={partida.palabras} {...avisos} />
                  : <Serie pasos={partida.pasos} {...avisos} />}
          </ListaEnJuego.Provider>
        </main>
      </div>
    );
  }

  const pr = progreso(palabras, leerTarjetas(perfil.id));
  return (
    <div className="app">
      {cabecera}
      <main className="contenido">
        <section className="bloque">
          <h2>Which words?</h2>
          <div className="fichas" role="group" aria-label="Word list">
            <button type="button" className="ficha" aria-pressed={!lista} onClick={() => cambiarLista(TODAS)}>All</button>
            {VOCABULARIO.listas.map((l) => <button key={l.id} type="button" className="ficha" aria-pressed={l.id === listaId} onClick={() => cambiarLista(l.id)}>{l.corto}</button>)}
          </div>
        </section>
        <section className="voc-ronda">
          <h2>Daily round</h2>
          <p>10 words with mixed games. The ones you miss come back.</p>
          <Avance {...pr} />
          <button type="button" className="btn" onClick={() => jugar('ronda')}>Start</button>
        </section>
        <section className="bloque">
          <h2>Games</h2>
          <div className="lista">
            {JUEGOS.map((j) => {
              const hay = j.id === 'grupos' ? hayGrupos : palabras.filter((p) => sirve(j.id, p)).length >= 4;
              return (
                <button key={j.id} type="button" className="tarjeta" disabled={!hay} onClick={() => jugar(j.id)}>
                  <b>{j.titulo}</b>
                  <small>{hay ? j.descripcion : 'Not enough words of this type in the chosen list'}</small>
                  <span className="flecha" aria-hidden="true">›</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

function Avance({ vistas, aprendidas, paraHoy, total }: ReturnType<typeof progreso>) {
  return (
    <div className="voc-progreso">
      <div className="voc-avance" aria-hidden="true"><span style={{ width: `${total === 0 ? 0 : (vistas / total) * 100}%` }} /></div>
      <small>You’ve seen {vistas} of {total}{aprendidas > 0 ? ` · ${aprendidas} learnt` : ''}{paraHoy > 0 ? ` · ${paraHoy} to review today` : ''}</small>
    </div>
  );
}

/** La tarjeta del inicio: la ronda en un toque y la entrada a los juegos. */
export function TarjetaVocabulario({ perfil, onRonda, onJuegos }: { perfil: Perfil; onRonda: () => void; onJuegos: () => void }) {
  // La misma lista que usará la ronda: la última que eligió en la sala.
  const lista = VOCABULARIO.listas.find((l) => l.id === listaGuardada(perfil.id));
  const [pr] = useState(() => progreso(lista?.palabras ?? VOCABULARIO.general, leerTarjetas(perfil.id)));
  return (
    <section className="voc-ronda" aria-label="Vocabulary">
      <h2>Vocabulary: daily round</h2>
      <p>10 words{lista ? ` from ${lista.corto}` : ''}, with mixed games.</p>
      <Avance {...pr} />
      <div className="fila-botones">
        <button type="button" className="btn" onClick={onRonda}>Start</button>
        <button type="button" className="btn sec" onClick={onJuegos}>See the games</button>
      </div>
    </section>
  );
}
