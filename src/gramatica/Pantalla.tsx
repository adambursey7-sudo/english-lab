// La sala de gramática: los temas, la explicación de cada uno y sus dos juegos. Suma puntos como el vocabulario
// (misma clasificación y mismo tope al día en el servidor).

import { useEffect, useRef, useState } from 'react';
import type { Perfil } from '../motor/perfiles';
import { AvisoJuego } from '../componentes/AvisoJuego';
import { nuevoId } from '../motor/intentos';
import { sonar } from '../motor/sonidos';
import { cerrarAbierta, guardarAbierta, subirRondas } from '../vocabulario/envio';
import '../vocabulario/vocabulario.css';
import './gramatica.css';
import { DETRAS, FUNCIONES, guardarParaEscribir, tresParaEscribir, type Conector } from '../vocabulario/conectores';
import { aciertaReescritura, buena, fraseCompleta, fraseSuelta, JUEGOS_GRAMATICA, juegoDeRonda, juegosDe, montarPartida, type JuegoGramatica, type Paso } from './motor';
import { TEMAS, type Elegir, type Reescribir, type Tema } from './temas';

/** Hasta qué nivel de conector se le propone para escribir. */
const NIVEL_EXAMEN: Record<Perfil['examen'], Conector['nivel']> = { b1: 'B1', b1can: 'B1', b2: 'B2', b2can: 'B2', pau: 'B2', c1: 'C1' };

interface Partida { tema: Tema; juego: JuegoGramatica; id: string; pasos: Paso[] }
interface Resultado { paso: Paso; bien: boolean }

export function Gramatica({ perfil, onSalir }: { perfil: Perfil; onSalir: () => void }) {
  const [tema, setTema] = useState<Tema | null>(null);
  const [partida, setPartida] = useState<Partida | null>(null);
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const [paraEscribir, setParaEscribir] = useState<Conector[]>([]);
  const resultados = useRef<Resultado[]>([]);

  const arriba = () => window.scrollTo(0, 0);
  const jugar = (t: Tema, juego: JuegoGramatica) => {
    resultados.current = [];
    setFin(null);
    setPartida({ tema: t, juego, id: nuevoId(), pasos: montarPartida(t, juego) });
    arriba();
  };
  // Lo contestado cuenta aunque se salga a medias.
  const cerrar = () => { cerrarAbierta(perfil.id); void subirRondas(); };
  const salirDelJuego = () => { cerrar(); setFin(null); setPartida(null); arriba(); };
  const terminar = () => {
    const r = resultados.current;
    cerrar();
    if (partida?.tema.id === 'conectores') {
      const tres = tresParaEscribir(NIVEL_EXAMEN[perfil.examen]);
      guardarParaEscribir(perfil.id, tres.map((c) => c.id));
      setParaEscribir(tres);
    }
    setFin(r);
    sonar(r.length > 0 && r.every((x) => x.bien) ? 'perfecto' : 'terminar');
    arriba();
  };
  const contestada = (paso: Paso, bien: boolean) => {
    if (!partida) return;
    const r = resultados.current;
    r.push({ paso, bien });
    guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: juegoDeRonda(partida.tema), aciertos: r.filter((x) => x.bien).length, total: r.length });
  };

  const atras = partida ? salirDelJuego : tema ? () => { setTema(null); arriba(); } : onSalir;
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba">
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{partida ? `Grammar · ${partida.tema.titulo}` : tema ? 'Grammar' : 'The grammar that comes up in the exams'}</div>
          <div className="titulo">{partida ? JUEGOS_GRAMATICA.find((j) => j.id === partida.juego)!.titulo : tema ? tema.titulo : 'Grammar'}</div>
        </div>
        <button type="button" className="btn chico sec claro mini" onClick={atras}>{partida ? 'Exit' : 'Back'}</button>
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
            <p className="silencio">{fin.length === 0 ? 'You didn’t answer any.' : falladas.length === 0 ? 'All right first time!' : 'Read the ones you missed once more.'}</p>
          </div>
          {falladas.length > 0 && (
            <div className="hoja voc-falladas">
              <h3>To review</h3>
              <ul>{falladas.map(({ paso }, k) => <li key={k} lang="en">{paso.tipo === 'elegir' ? fraseCompleta(paso) : `${paso.inicio} ${paso.correctas[0]} ${paso.fin}`.replace(/\s+([.,])/g, '$1')}</li>)}</ul>
            </div>
          )}
          {partida.tema.id === 'conectores' && paraEscribir.length > 0 && (
            <div className="hoja gra-escribir">
              <h3>Use it in your writing</h3>
              <p>Try these three in your next one. You’ll see them above the text box.</p>
              <ul>{paraEscribir.map((c) => <li key={c.id} lang="en"><b>{c.id}</b><span>{FUNCIONES[c.hace]}{c.formal ? ' (formal)' : ''} · {DETRAS[c.detras]}</span></li>)}</ul>
            </div>
          )}
          <button type="button" className="btn" onClick={() => jugar(partida.tema, partida.juego)}>Play again</button>
          <button type="button" className="btn sec" onClick={() => { setFin(null); setPartida(null); setTema(partida.tema); arriba(); }}>Back to {partida.tema.titulo}</button>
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
          <SerieGramatica tema={partida.tema.id} pasos={partida.pasos} onContestada={contestada} onFin={terminar} />
        </main>
      </div>
    );
  }

  if (tema) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <section className="hoja gra-regla">
            <h2>The rule</h2>
            <ul>{tema.reglas.map((r) => <li key={r} lang="en">{r}</li>)}</ul>
            <h3>Examples</h3>
            <ul className="gra-ejemplos">{tema.ejemplos.map((e) => <li key={e} lang="en">{e}</li>)}</ul>
          </section>
          <section className="bloque">
            <h2>Games</h2>
            <div className="lista">
              {juegosDe(tema).map((j) => (
                <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(tema, j.id)}>
                  <b>{j.titulo}</b>
                  <small>{j.descripcion}</small>
                  <span className="flecha" aria-hidden="true">›</span>
                </button>
              ))}
            </div>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="app">
      {cabecera}
      <main className="contenido">
        <section className="bloque">
          <h2>Topics</h2>
          <div className="lista">
            {TEMAS.map((t) => (
              <button key={t.id} type="button" className="tarjeta" onClick={() => { setTema(t); arriba(); }}>
                <b>{t.titulo}</b>
                <small>{t.resumen}</small>
                <span className="flecha" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

/** Una pregunta detrás de otra; las falladas vuelven al final una vez (sin volver a contar). */
function SerieGramatica({ tema, pasos, onContestada, onFin }: { tema: string; pasos: Paso[]; onContestada: (p: Paso, bien: boolean) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ paso: Paso; repetida?: boolean }[]>(() => pasos.map((paso) => ({ paso })));
  const [i, setI] = useState(0);
  const [hecho, setHecho] = useState<boolean | null>(null);
  const [dada, setDada] = useState('');
  const { paso, repetida } = cola[i];
  const contestar = (bien: boolean, respuesta: string) => {
    if (hecho !== null) return;
    setDada(respuesta);
    setHecho(bien);
    if (!repetida) {
      onContestada(paso, bien);
      if (!bien) setCola((c) => [...c, { paso, repetida: true }]);
    }
  };
  const seguir = () => {
    if (i + 1 >= cola.length) return onFin();
    setHecho(null);
    setI(i + 1);
  };
  return (
    <div className="voc-juego">
      <div className="voc-avance" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={cola.length} aria-valuenow={i}>
        <span style={{ width: `${(i / cola.length) * 100}%` }} />
      </div>
      <p className="silencio pequeno">{i + 1} of {cola.length}{repetida ? ' · Once more, so it sticks' : ''}</p>
      {paso.tipo === 'elegir'
        ? <PreguntaElegir key={i} p={paso} hecho={hecho} onContestar={contestar} />
        : <PreguntaReescribir key={i} p={paso} hecho={hecho} onContestar={contestar} />}
      {hecho !== null && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : paso.tipo === 'elegir' ? <>It was <span lang="en">“{buena(paso)}”</span></> : <>It was <span lang="en">“{paso.correctas[0]}”</span></>}</b>
          {paso.tipo === 'reescribir' && paso.correctas.length > 1 && <span lang="en">Also right: {paso.correctas.slice(1).map((c) => `“${c}”`).join(', ')}</span>}
          <span lang="en">{paso.regla}</span>
          <AvisoJuego key={i} vista={{ juego: `gramatica-${tema}`, clave: paso.tipo === 'elegir' ? fraseSuelta(paso) : paso.frase, pregunta: paso.tipo === 'elegir' ? fraseSuelta(paso) : `${paso.frase} ${paso.clave}: ${paso.inicio} ___ ${paso.fin}`, opciones: paso.tipo === 'elegir' ? paso.barajadas : undefined, buena: paso.tipo === 'elegir' ? buena(paso) : paso.correctas[0], respuesta: dada }} />
        </div>
      )}
      {hecho !== null && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}

function Hueco({ frase, relleno, largo = false }: { frase: string; relleno?: string; largo?: boolean }) {
  const [antes, despues = ''] = frase.split('___');
  return <p className={largo ? 'gra-parrafo' : 'voc-frase'} lang="en">{antes}<span className={`gra-hueco${relleno ? ' lleno' : ''}`}>{relleno ?? '?'}</span>{despues}</p>;
}

function PreguntaElegir({ p, hecho, onContestar }: { p: Elegir & { barajadas: string[]; titulo?: string }; hecho: boolean | null; onContestar: (bien: boolean, respuesta: string) => void }) {
  const [elegida, setElegida] = useState<string | null>(null);
  const opciones = p.barajadas;
  const vale = (o: string) => o === buena(p);
  return (
    <div className="hoja voc-pregunta">
      <p className="silencio">{p.titulo ?? 'Choose the right form.'}</p>
      <Hueco frase={p.frase} largo={!!p.titulo} relleno={hecho !== null ? buena(p) : undefined} />
      <div className="voc-opciones gra-opciones">
        {opciones.map((o) => (
          <button key={o} type="button" lang="en" className={`voc-opcion${hecho !== null && vale(o) ? ' ok' : ''}${elegida === o && !vale(o) ? ' ko' : ''}`} disabled={hecho !== null} onClick={() => { setElegida(o); onContestar(vale(o), o); }}>{o}</button>
        ))}
      </div>
    </div>
  );
}

function PreguntaReescribir({ p, hecho, onContestar }: { p: Reescribir; hecho: boolean | null; onContestar: (bien: boolean, respuesta: string) => void }) {
  const [valor, setValor] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { campo.current?.focus(); }, []);
  return (
    <form className="hoja voc-pregunta gra-reescribir" onSubmit={(e) => { e.preventDefault(); if (valor.trim() && hecho === null) onContestar(aciertaReescritura(p, valor), valor); }}>
      <p className="silencio">Complete the second sentence so it means the same. Use the word given.</p>
      <p className="voc-frase" lang="en">{p.frase}</p>
      <p className="gra-clave" lang="en">{p.clave}</p>
      <p className="gra-segunda" lang="en">
        {p.inicio}{' '}
        <input ref={campo} className={`campo${hecho === null ? '' : hecho ? ' voc-ok' : ' voc-ko'}`} lang="en" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={valor} readOnly={hecho !== null} onChange={(e) => setValor(e.target.value)} aria-label={`Write the missing words, using ${p.clave}`} placeholder={`use ${p.clave.toLowerCase()}`} />
        {p.fin.startsWith(',') || p.fin.startsWith('.') ? '' : ' '}{p.fin}
      </p>
      {hecho === null && <button type="submit" className="btn" disabled={!valor.trim()}>Check</button>}
    </form>
  );
}

/** La tarjeta del inicio. */
export function TarjetaGramatica({ onEntrar }: { onEntrar: () => void }) {
  if (TEMAS.length === 0) return null;
  return (
    <section className="gra-tarjeta" aria-label="Grammar">
      <h2>Grammar</h2>
      <p>{TEMAS.map((t) => t.titulo).join(', ')}: the rule, then practise.</p>
      <button type="button" className="btn" onClick={onEntrar}>Practise grammar</button>
    </section>
  );
}
