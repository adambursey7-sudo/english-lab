import { AvisoJuego } from '../componentes/AvisoJuego';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { DibujoJuego, Icono } from './Dibujos';
import { FORMA, SECCIONES, seccionDe, type Seccion } from './secciones';
import type { Perfil } from '../motor/perfiles';
import { nuevoId } from '../motor/intentos';
import { sonar } from '../motor/sonidos';
import { VOCABULARIO, type Ficha } from './datos';
import { cerrarAbierta, guardarAbierta, subirRondas } from './envio';
import { Adivina, Contrarreloj, Emparejar, Escalada, Grupos, ListaEnJuego, Lluvia, Parejas, Serie, Verdad } from './Juegos';
import { APRENDIDA, apuntar, JUEGOS, leerDias, leerTarjetas, montarGrupos, palabrasDeRonda, POR_RONDA_DIA, primera, rondaDelDia, sirve, type JuegoSuelto, type Paso, type TipoJuego } from './motor';
import { CIMA_TEIDE, deHoy, METROS_ACIERTO, PARADAS, preferencia, registro, teide, type Acierto } from './registro';
import './vocabulario.css';
import { Estilo, TarjetaEstilo } from '../estilo/Pantalla';

/** Por dónde se entra: la ronda del día ya empezada, la sala de juegos o el registro «My words». */
export type QueAbrir = 'ronda' | 'juegos' | 'registro';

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

/** «repaso»: la ronda con solo las que tocan hoy, desde «My words». */
type QueJuega = TipoJuego | 'ronda' | 'repaso';
interface Partida { que: QueJuega; id: string; palabras: Ficha[]; pasos: Paso[] }
interface Resultado { p: Ficha; bien: boolean }

/** Vocabulario: la ronda del día arriba y, debajo, la sala con los dieciséis juegos. */
export function Vocabulario({ perfil, abrir = 'juegos', onSalir }: { perfil: Perfil; abrir?: QueAbrir; onSalir: () => void }) {
  const [listaId, setListaId] = useState(() => listaGuardada(perfil.id));
  const lista = VOCABULARIO.listas.find((l) => l.id === listaId);
  const palabras = lista?.palabras ?? VOCABULARIO.general;
  // En «All», primero lo de clase y lo del nivel de su examen; en una lista elegida, todas por igual.
  const primero = lista ? undefined : preferencia(perfil, VOCABULARIO.listas);
  // Una vez por lista: el tablero se monta al azar y la tarjeta no debe encenderse y apagarse sola.
  const hayGrupos = useMemo(() => montarGrupos(palabras) !== null, [palabras]);
  const montar = (que: QueJuega): Partida => {
    const t = leerTarjetas(perfil.id);
    const id = nuevoId();
    if (que === 'ronda') return { que, id, palabras: [], pasos: rondaDelDia(palabras, t, undefined, undefined, primero) };
    if (que === 'repaso') return { que, id, palabras: [], pasos: rondaDelDia(registro(VOCABULARIO.palabras, VOCABULARIO.listas, t).paraHoy, t) };
    // Four groups monta su tablero con toda la lista: necesita palabras que encajen unas con otras.
    if (que === 'grupos') return { que, id, palabras, pasos: [] };
    const suyas = palabrasDeRonda(que, palabras, t, undefined, undefined, primero);
    return { que, id, palabras: suyas, pasos: suyas.map((p) => ({ p, juego: que as JuegoSuelto })) };
  };
  const [partida, setPartida] = useState<Partida | null>(() => (abrir === 'ronda' ? montar('ronda') : null));
  const [verRegistro, setVerRegistro] = useState(abrir === 'registro');
  const [verEstilo, setVerEstilo] = useState(false);
  // La sala abre recogida: la lista elegida en una línea (se despliega al tocarla) y los juegos por tipos; se entra en uno.
  const [eligeLista, setEligeLista] = useState(false);
  const [seccionId, setSeccionId] = useState<string | null>(null);
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const resultados = useRef<Resultado[]>([]);

  const jugar = (que: QueJuega) => {
    resultados.current = [];
    setFin(null);
    setPartida(montar(que));
    window.scrollTo(0, 0);
  };
  const abrirRegistro = () => { setVerRegistro(true); window.scrollTo(0, 0); };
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
      // El repaso de «My words» es una ronda del día más: no cuenta como juego distinto para las insignias.
      if (partida) guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: partida.que === 'repaso' ? 'ronda' : partida.que, aciertos: r.filter((x) => x.bien).length, total: r.length });
    },
    onFin: terminar,
  };
  const cambiarLista = (id: string) => {
    setListaId(id);
    setEligeLista(false);
    try { localStorage.setItem(claveLista(perfil.id), id); } catch { /* vale para esta vez */ }
  };

  const seccion = SECCIONES.find((x) => x.id === seccionId);
  const abrirSeccion = (id: string | null) => { setSeccionId(id); window.scrollTo(0, 0); };
  const titulo = partida ? (partida.que === 'ronda' ? 'Daily round' : partida.que === 'repaso' ? 'Review' : JUEGOS.find((j) => j.id === partida.que)!.titulo) : verRegistro ? 'My words' : seccion ? seccion.titulo : 'Vocabulary';
  const volver = partida ? salir : verRegistro && abrir !== 'registro' ? () => setVerRegistro(false) : seccion && !verRegistro ? () => abrirSeccion(null) : onSalir;
  // Un juego suelto lleva el color de su sección y su forma; la ronda del día y el repaso, el aspecto de siempre.
  const suelto = partida && partida.que !== 'ronda' && partida.que !== 'repaso' ? partida.que : null;
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba" style={suelto && !fin ? { background: seccionDe(suelto).color } : !partida && !verRegistro && seccion ? { background: seccion.color } : undefined}>
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{partida ? `Vocabulary · ${partida.que === 'repaso' ? 'My words' : lista?.corto ?? 'All'}` : verRegistro ? 'Vocabulary' : seccion ? `Games · ${lista?.corto ?? 'All'}` : 'Words, phrasal verbs and prepositions'}</div>
          <div className="titulo">{titulo}</div>
        </div>
        <button type="button" className="btn chico sec claro mini" onClick={volver}>{partida ? 'Exit' : 'Back'}</button>
      </div>
    </header>
  );

  if (partida && fin) {
    const bien = fin.filter((x) => x.bien).length;
    const falladas = fin.filter((x) => !x.bien);
    const ahora = teide(leerDias(perfil.id));
    // Por los aciertos de esta partida, no restando metros: en la cima, o si la partida cruza el lunes, la resta daría 0.
    const subidos = bien * METROS_ACIERTO;
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <div className="hoja nota-grande">
            <div className="cifra">{bien} <span>of {fin.length}</span></div>
            <p className="silencio">{fin.length === 0 ? 'You didn’t answer any.' : falladas.length === 0 ? 'All right first time! They’ll come back in a few days so you don’t forget them.' : 'Right first time. The ones you missed come back tomorrow.'}</p>
            {subidos > 0 && <p className="voc-subida">⛰️ +{metros(subidos)} up the Teide: {ahora.metros >= CIMA_TEIDE ? 'you’re at the summit this week!' : `now at ${metros(ahora.metros)}, ${ahora.parada.nombre}.`}</p>}
          </div>
          {falladas.length > 0 && (
            <div className="hoja voc-falladas">
              <h3>To review</h3>
              <ul>{falladas.map(({ p }) => <li key={p.id} className="con-aviso"><span><b lang="en">{p.dice}</b> {primera(p)}</span><AvisoJuego corta vista={{ juego: partida.que, clave: p.id, pregunta: `${p.dice} = ${p.es}`, buena: p.dice }} /></li>)}</ul>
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
        <main className={`contenido${suelto ? ` voc-forma-${FORMA[suelto]} voc-juego-${suelto}` : ''}`} key={partida.id} style={suelto ? ({ '--sec': seccionDe(suelto).color } as CSSProperties) : undefined}>
          <ListaEnJuego.Provider value={lista}>
          {partida.que === 'emparejar' ? <Emparejar palabras={partida.palabras} {...avisos} />
            : partida.que === 'parejas' ? <Parejas palabras={partida.palabras} {...avisos} />
              : partida.que === 'contrarreloj' ? <Contrarreloj palabras={partida.palabras} perfilId={perfil.id} {...avisos} />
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

  if (verEstilo) return <Estilo perfil={perfil} onSalir={() => { setVerEstilo(false); window.scrollTo(0, 0); }} />;

  if (verRegistro) {
    return (
      <div className="app">
        {cabecera}
        <MisPalabras perfil={perfil} onRepasar={() => jugar('repaso')} />
      </div>
    );
  }

  // Lo que lleva cada uno, de sus tarjetas de palabras (ya guardadas): practicadas = vistas alguna vez; aprendidas = en la última caja.
  const t = leerTarjetas(perfil.id);
  const progreso = (ps: Ficha[]) => ({ total: ps.length, vistas: ps.filter((p) => t[p.id]).length, aprendidas: ps.filter((p) => (t[p.id]?.caja ?? 0) >= APRENDIDA).length });
  const deLista = progreso(palabras);
  const barra = (g: ReturnType<typeof progreso>) => (
    <span className="voc-barra-juego" aria-hidden="true">
      <i className="vista" style={{ width: `${g.total ? (g.vistas / g.total) * 100 : 0}%` }} />
      <i className="sabida" style={{ width: `${g.total ? (g.aprendidas / g.total) * 100 : 0}%` }} />
    </span>
  );
  const fila = (cual: 'curso' | 'everyday') => VOCABULARIO.listas.filter((l) => l.fila === cual).map((l) => (
    <button key={l.id} type="button" className="ficha mini" aria-pressed={l.id === listaId} onClick={() => cambiarLista(l.id)}>{cual === 'everyday' ? l.corto.replace(/^Everyday /, '') : l.corto}</button>
  ));
  const tarjetas = (s: Seccion) => (
    <div className="lista voc-rejilla-juegos">
      {s.juegos.map((id) => {
        const j = JUEGOS.find((x) => x.id === id)!;
        const suyas = id === 'grupos' ? palabras : palabras.filter((p) => sirve(id, p));
        const hay = id === 'grupos' ? hayGrupos : suyas.length >= 4;
        const g = progreso(suyas);
        return (
          <button key={id} type="button" className="tarjeta voc-ficha-juego" disabled={!hay} onClick={() => jugar(id)}>
            <DibujoJuego id={id} />
            <b>{j.titulo}</b>
            <small>{hay ? j.descripcion : 'Not enough words of this type in the chosen list'}</small>
            {hay && <span className="voc-cuanto" title={`${g.vistas} practised`}>{g.aprendidas} of {g.total} learnt{barra(g)}</span>}
          </button>
        );
      })}
    </div>
  );

  // Dentro de un tipo: solo sus juegos, con su color; abajo, los otros tipos para cambiar sin volver atrás.
  if (seccion) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <section className="voc-seccion" style={{ '--sec': seccion.color } as CSSProperties} aria-label={seccion.titulo}>
            {tarjetas(seccion)}
          </section>
          <section className="bloque voc-otros-tipos">
            <h3 className="voc-fila">Other kinds of games</h3>
            <div className="voc-saltos" role="group" aria-label="Other kinds of games">
              {SECCIONES.filter((s) => s.id !== seccion.id).map((s) => (
                <button key={s.id} type="button" style={{ background: s.color }} onClick={() => abrirSeccion(s.id)}>
                  <Icono icono={s.icono} />{s.titulo}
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
        <TarjetaEstilo onEntrar={() => { setVerEstilo(true); window.scrollTo(0, 0); }} />
        <section className="bloque voc-que-lista">
          <button type="button" className="voc-lista-actual" aria-expanded={eligeLista} onClick={() => setEligeLista((v) => !v)}>
            <span>Words</span>
            <b>{lista ? lista.corto : 'All'}</b>
            <i aria-hidden="true">{eligeLista ? 'Close' : 'Change'}</i>
          </button>
          {eligeLista && (
            <div className="voc-listas">
              <div className="fichas" role="group" aria-label="All words">
                <button type="button" className="ficha mini" aria-pressed={!lista} onClick={() => cambiarLista(TODAS)}>All</button>
              </div>
              <h3 className="voc-fila">Your course</h3>
              <div className="fichas" role="group" aria-label="Your course">{fila('curso')}</div>
              <h3 className="voc-fila">Everyday words</h3>
              <div className="fichas" role="group" aria-label="Everyday words">{fila('everyday')}</div>
              <p className="silencio voc-nota">In All, your class words and the ones for your exam come first.</p>
            </div>
          )}
        </section>
        <section className="voc-ronda">
          <h2>Daily round</h2>
          <p>10 words with mixed games. The ones you miss come back.</p>
          <Hoy perfilId={perfil.id} />
          {/* «Keep going» solo con la barra de hoy a medias; llena (10 de 10) o vacía, «Start». */}
          <button type="button" className="btn" onClick={() => jugar('ronda')}>{rondaEmpezada(perfil.id) ? 'Keep going' : 'Start'}</button>
          <button type="button" className="btn sec" onClick={abrirRegistro}>My words</button>
        </section>
        <section className="bloque voc-juegos">
          <h2>Games</h2>
          <div className="voc-mi-progreso">
            <b>{deLista.total ? Math.round((deLista.aprendidas / deLista.total) * 100) : 0}%</b>
            <span>learnt in {lista ? lista.corto : 'All'}: <strong>{deLista.aprendidas}</strong> of {deLista.total} words. You have practised {deLista.vistas}.</span>
            {barra(deLista)}
          </div>
          <div className="voc-tipos" role="group" aria-label="Kinds of games">
            {SECCIONES.map((s) => (
              <button key={s.id} type="button" style={{ background: s.color }} onClick={() => abrirSeccion(s.id)}>
                <Icono icono={s.icono} />
                <b>{s.titulo}</b>
                <small>{s.juegos.map((id) => JUEGOS.find((x) => x.id === id)!.titulo).join(' · ')}</small>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

const metros = (m: number) => `${m.toLocaleString('en-GB')} m`;

/** Lo de hoy (diez casillas que se llenan con los aciertos) y la subida de la semana al Teide. Sin el total de palabras. */
function Hoy({ perfilId }: { perfilId: string }) {
  // Se lee en cada pintada (es poco): con la app abierta pasada la medianoche o el lunes, el día y la semana cambian.
  const dias = leerDias(perfilId);
  const hoy = deHoy(dias);
  const t = teide(dias);
  return (
    <div className="voc-progreso">
      <div className="voc-hoy" role="img" aria-label={`Today: ${hoy} of ${POR_RONDA_DIA}`}>
        {Array.from({ length: POR_RONDA_DIA }, (_, i) => <span key={i} className={i < hoy ? 'lleno' : undefined} />)}
      </div>
      <small><b>Today: {hoy} of {POR_RONDA_DIA}</b></small>
      <Teide metros={t.metros} />
      <small className="voc-teide-texto">
        <b>{metros(t.metros)}</b> this week · {t.siguiente ? `${t.parada.nombre}. Next: ${t.siguiente.nombre}, ${metros(t.siguiente.metros)}` : 'Summit! See you on Monday at the coast.'}
      </small>
      <small>Every right answer: +{METROS_ACIERTO} m. Back to the coast on Monday.{t.cimas > 0 ? ` Summits: ${t.cimas}.` : ''}</small>
    </div>
  );
}

/** El perfil del Teide desde la costa, con las paradas del camino y el escalador donde va esta semana. */
function Teide({ metros: m }: { metros: number }) {
  const x = (i: number) => 10 + (i * 220) / (PARADAS.length - 1);
  const y = (alto: number) => 108 - (alto / CIMA_TEIDE) * 92;
  const puntos = PARADAS.map((p, i) => [x(i), y(p.metros)] as const);
  const i = PARADAS.findLastIndex((p) => p.metros <= m);
  const sig = PARADAS[i + 1];
  const tramo = sig ? (m - PARADAS[i].metros) / (sig.metros - PARADAS[i].metros) : 0;
  const yo = sig ? [puntos[i][0] + (puntos[i + 1][0] - puntos[i][0]) * tramo, y(m)] : puntos[i];
  const subido = [...puntos.slice(0, i + 1), yo].map(([a, b]) => `${a},${b}`).join(' ');
  return (
    <svg className="voc-teide" viewBox="0 0 300 120" aria-hidden="true">
      <polygon className="monte" points={`0,116 ${puntos.map(([a, b]) => `${a},${b}`).join(' ')} 262,44 300,116`} />
      <polyline className="subido" points={subido} />
      {puntos.map(([a, b], k) => <circle key={k} className={k <= i ? 'parada hecha' : 'parada'} cx={a} cy={b} r={k === PARADAS.length - 1 ? 4 : 3} />)}
      <text className="cima" x={puntos.at(-1)![0] + 8} y={puntos.at(-1)![1] + 2}>3,715 m</text>
      {sig && i + 1 < PARADAS.length - 1 && <text className="meta" x={puntos[i + 1][0] + 6} y={puntos[i + 1][1] + 14}>{sig.nombre}</text>}
      <g className="escalador" transform={`translate(${yo[0]} ${yo[1]}) scale(1.6)`}>
        <line x1="0" y1="-4" x2="0" y2="-13" />
        <circle cx="0" cy="-16" r="3" />
        <rect x="-5" y="-12" width="4" height="6" rx="1" />
        <line x1="0" y1="-10" x2="5" y2="-7" />
        <line x1="5" y1="-7" x2="7" y2="0" />
        <line x1="0" y1="-4" x2="-3" y2="0" /><line x1="0" y1="-4" x2="3" y2="0" />
        {!sig && <><line x1="9" y1="0" x2="9" y2="-20" /><polygon className="bandera" points="9,-20 18,-17 9,-14" /></>}
      </g>
    </svg>
  );
}

/** Lista de palabras en burbujas: las primeras y, si hay más, «+N». */
function Burbujas({ palabras, max, clase }: { palabras: Ficha[]; max: number; clase: string }) {
  return (
    <div className="voc-burbujas">
      {palabras.slice(0, max).map((p) => <span key={p.id} className={clase} lang="en" title={primera(p)}>{p.dice}</span>)}
      {palabras.length > max && <span className={clase}>+{palabras.length - max}</span>}
    </div>
  );
}

function Barras({ filas }: { filas: Acierto[] }) {
  return (
    <ul className="voc-barras">
      {filas.map((a) => (
        <li key={a.id}>
          <span className="nombre">{a.titulo}</span>
          <span className="barra" aria-hidden="true"><span className={a.porcentaje >= 70 ? 'bien' : 'flojo'} style={{ width: `${a.porcentaje}%` }} /></span>
          <span className="cifra-chica">{a.porcentaje}%</span>
        </li>
      ))}
    </ul>
  );
}

const semana = (lunes: string) => {
  const [a, m, d] = lunes.split('-').map(Number);
  return new Date(a, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

/** «My words»: el registro, para mirarlo con calma. Solo se abre con su botón. */
function MisPalabras({ perfil, onRepasar }: { perfil: Perfil; onRepasar: () => void }) {
  const [r] = useState(() => registro(VOCABULARIO.palabras, VOCABULARIO.listas, leerTarjetas(perfil.id)));
  const [cimas] = useState(() => teide(leerDias(perfil.id)).cimas);
  if (r.vistas === 0) {
    return (
      <main className="contenido voc-registro">
        <div className="hoja"><p>Nothing here yet. Play the daily round and your words will start to appear here.</p></div>
      </main>
    );
  }
  const maxSemana = Math.max(...r.porSemana.map((s) => s.palabras.length), 1);
  return (
    <main className="contenido voc-registro">
      <p className="silencio">{r.vistas} words seen · {r.aprendidas} learnt{cimas > 0 ? ` · Teide: ${cimas} ${cimas === 1 ? 'summit' : 'summits'}` : ''}</p>
      <section className="hoja voc-reg-hoy">
        <h3>Due today: {r.paraHoy.length}</h3>
        {r.paraHoy.length > 0 ? <>
          <Burbujas palabras={r.paraHoy} max={12} clase="voc-burbuja floja" />
          <button type="button" className="btn" onClick={onRepasar}>Review them now</button>
        </> : <p className="silencio">Nothing to review today.</p>}
      </section>
      {r.dificiles.length > 0 && (
        <section className="hoja voc-reg-dificiles">
          <h3>Hardest for you</h3>
          <ul>{r.dificiles.map(({ p, fallos }) => <li key={p.id}><b lang="en">{p.dice}</b> <span>{primera(p)}</span> <small>missed {fallos} {fallos === 1 ? 'time' : 'times'}</small></li>)}</ul>
        </section>
      )}
      {r.aLaPrimera.length > 0 && (
        <section className="hoja voc-reg-primera">
          <h3>Right from the start</h3>
          <p className="silencio">Never missed.</p>
          <Burbujas palabras={r.aLaPrimera} max={20} clase="voc-burbuja buena" />
        </section>
      )}
      <section className="hoja voc-reg-tipos">
        <h3>By type</h3>
        <Barras filas={r.porTipo} />
      </section>
      <section className="hoja voc-reg-semanas">
        <h3>Learnt per week</h3>
        {r.porSemana.length === 0 ? <p className="silencio">A word counts as learnt when you get it right five times, days apart.</p> : (
          <ul className="voc-barras">
            {r.porSemana.slice(0, 8).map((s) => (
              <li key={s.lunes}>
                <span className="nombre">{semana(s.lunes)}</span>
                <span className="barra" aria-hidden="true"><span className="bien" style={{ width: `${(s.palabras.length / maxSemana) * 100}%` }} /></span>
                <span className="cifra-chica">{s.palabras.length}</span>
              </li>
            ))}
          </ul>
        )}
        {r.aprendidasSinDia > 0 && <p className="silencio">And {r.aprendidasSinDia} learnt before this page existed.</p>}
      </section>
      <section className="hoja voc-reg-listas">
        <h3>By list</h3>
        <Barras filas={r.porLista} />
      </section>
    </main>
  );
}

const rondaEmpezada = (perfilId: string) => { const hoy = deHoy(leerDias(perfilId)); return hoy > 0 && hoy < POR_RONDA_DIA; };

/** La tarjeta del inicio: la ronda en un toque, la entrada a los juegos y el registro. */
export function TarjetaVocabulario({ perfil, onAbrir }: { perfil: Perfil; onAbrir: (que: QueAbrir) => void }) {
  // La misma lista que usará la ronda: la última que eligió en la sala.
  const lista = VOCABULARIO.listas.find((l) => l.id === listaGuardada(perfil.id));
  // «Keep going» solo con la barra de hoy a medias; llena (10 de 10) o vacía, «Start».
  const hoy = deHoy(leerDias(perfil.id));
  const empezada = hoy > 0 && hoy < POR_RONDA_DIA;
  return (
    <section className="voc-ronda" aria-label="Vocabulary">
      <h2>Vocabulary: daily round</h2>
      <p>10 words{lista ? ` from ${lista.corto}` : ''}, with mixed games.</p>
      <Hoy perfilId={perfil.id} />
      <div className="fila-botones">
        <button type="button" className="btn" onClick={() => onAbrir('ronda')}>{empezada ? 'Keep going' : 'Start'}</button>
        <button type="button" className="btn sec" onClick={() => onAbrir('juegos')}>See the games</button>
      </div>
      <button type="button" className="btn sec" onClick={() => onAbrir('registro')}>My words</button>
    </section>
  );
}
