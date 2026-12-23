// La sala de acentos («Accents», dentro de Something new). Elegido por Adam el 23/12/2026: el mapa con un sello por
// sitio (sin obligar el orden) y todos los juegos de los bocetos (docs/loop-acentos/bocetos/sala.html), con más peso a
// cómo se dicen las palabras y a la gramática de cada sitio. Suma puntos como el vocabulario (juego «a-…»).

import { useEffect, useRef, useState } from 'react';
import { AvisoJuego } from '../componentes/AvisoJuego';
import { nuevoId } from '../motor/intentos';
import type { Perfil } from '../motor/perfiles';
import { sonar } from '../motor/sonidos';
import { cerrarAbierta, guardarAbierta, subirRondas } from '../vocabulario/envio';
import '../vocabulario/vocabulario.css';
import './acentos.css';
import { AVISO_GRAMATICA, SITIOS, sitioPorId, type Muestra, type Sitio, type SitioId } from './datos';
import { apuntarSello, JUEGOS_ACENTO, juegoDeRonda, leerSellos, montarPartida, PARA_SELLO, type JuegoAcento, type Pregunta } from './motor';

type Pestana = 'sonidos' | 'gramatica' | 'palabras' | 'oir';
const PESTANAS: { id: Pestana; titulo: string }[] = [
  { id: 'sonidos', titulo: 'Sounds' }, { id: 'gramatica', titulo: 'Grammar' }, { id: 'palabras', titulo: 'Words' }, { id: 'oir', titulo: 'Listen' },
];

interface Partida { juego: JuegoAcento; sitio: SitioId | null; id: string; preguntas: Pregunta[] }
interface Resultado { p: Pregunta; bien: boolean }

const arriba = () => window.scrollTo(0, 0);
const tituloJuego = (j: JuegoAcento) => JUEGOS_ACENTO.find((x) => x.id === j)!.titulo;

export function Acentos({ perfil, onSalir }: { perfil: Perfil; onSalir: () => void }) {
  const [sitioId, setSitioId] = useState<SitioId | null>(null);
  const [pestana, setPestana] = useState<Pestana>('sonidos');
  const [partida, setPartida] = useState<Partida | null>(null);
  const [fin, setFin] = useState<{ r: Resultado[]; selloNuevo: boolean } | null>(null);
  const [sellos, setSellos] = useState<SitioId[]>(() => leerSellos(perfil.id));
  const resultados = useRef<Resultado[]>([]);
  const sitio = sitioId ? sitioPorId(sitioId) ?? null : null;

  const jugar = (juego: JuegoAcento, s: SitioId | null) => {
    resultados.current = [];
    setFin(null);
    setPartida({ juego, sitio: s, id: nuevoId(), preguntas: montarPartida(juego, s) });
    arriba();
  };
  // Lo contestado cuenta aunque se salga a medias.
  const cerrar = () => { cerrarAbierta(perfil.id); void subirRondas(); };
  const salirDelJuego = () => { cerrar(); setFin(null); setPartida(null); arriba(); };
  const contestada = (p: Pregunta, bien: boolean) => {
    if (!partida) return;
    const r = resultados.current;
    r.push({ p, bien });
    guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: juegoDeRonda(partida.juego, partida.sitio), aciertos: r.filter((x) => x.bien).length, total: r.length });
  };
  const terminar = () => {
    if (!partida) return;
    const r = resultados.current;
    cerrar();
    const bien = r.filter((x) => x.bien).length;
    const sello = apuntarSello(perfil.id, partida.sitio, bien, r.length);
    setSellos(sello.sellos);
    setFin({ r: [...r], selloNuevo: sello.nuevo });
    sonar(r.length > 0 && bien === r.length ? 'perfecto' : 'terminar');
    arriba();
  };

  const atras = partida ? salirDelJuego : sitio ? () => { setSitioId(null); arriba(); } : onSalir;
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba">
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{partida ? `Accents · ${partida.sitio ? sitioPorId(partida.sitio)!.nombre : 'All five'}` : sitio ? sitio.acento : 'How English sounds around the world'}</div>
          <div className="titulo">{partida ? tituloJuego(partida.juego) : sitio ? sitio.nombre : 'Accents'}</div>
        </div>
        <button type="button" className="btn chico sec claro mini" onClick={atras}>{partida ? 'Exit' : 'Back'}</button>
      </div>
    </header>
  );

  if (partida && fin) {
    const bien = fin.r.filter((x) => x.bien).length;
    const falladas = fin.r.filter((x) => !x.bien);
    const s = partida.sitio ? sitioPorId(partida.sitio)! : null;
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <div className="hoja nota-grande">
            <div className="cifra">{bien} <span>of {fin.r.length}</span></div>
            <p className="silencio">{fin.r.length === 0 ? 'You didn’t answer any.' : falladas.length === 0 ? 'All right first time!' : 'Read the ones you missed once more.'}</p>
          </div>
          {fin.selloNuevo && s && (
            <div className="hoja ace-sello-nuevo" style={{ ['--c' as string]: s.color }}>
              <span className="ace-sello ok" aria-hidden="true">{s.codigo}</span>
              <p><b>New stamp: {s.nombre}!</b> {sellos.length} of {SITIOS.length} in your accent passport.</p>
            </div>
          )}
          {s && !fin.selloNuevo && !sellos.includes(s.id) && fin.r.length > 0 && (
            <p className="silencio pequeno">Get {Math.round(PARA_SELLO * 100)} % in any {s.nombre} game to win its stamp.</p>
          )}
          {falladas.length > 0 && (
            <div className="hoja voc-falladas">
              <h3>To review</h3>
              <ul>{falladas.map(({ p }) => <li key={p.clave} lang="en"><b>{p.muestra ? p.muestra.quien : p.enunciado}</b> → {p.buena}</li>)}</ul>
            </div>
          )}
          <button type="button" className="btn" onClick={() => jugar(partida.juego, partida.sitio)}>Play again</button>
          <button type="button" className="btn sec" onClick={() => { setFin(null); setPartida(null); arriba(); }}>{s ? `Back to ${s.nombre}` : 'Back to the map'}</button>
        </main>
      </div>
    );
  }

  if (partida) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido" key={partida.id}>
          <Serie juego={partida.juego} preguntas={partida.preguntas} onContestada={contestada} onFin={terminar} />
        </main>
      </div>
    );
  }

  if (sitio) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <div className="ace-intro" style={{ ['--c' as string]: sitio.color }}>
            <p lang="en">{sitio.intro}</p>
            <span className={`ace-sello${sellos.includes(sitio.id) ? ' ok' : ''}`} title={sellos.includes(sitio.id) ? 'Stamp won' : 'No stamp yet'}>{sitio.codigo}</span>
          </div>
          <div className="nue-pasos" role="tablist" aria-label="Learn">
            {PESTANAS.map((p) => (
              <button key={p.id} type="button" role="tab" aria-selected={pestana === p.id} className={`ficha mini${pestana === p.id ? ' act' : ''}`} onClick={() => setPestana(p.id)}>{p.titulo}</button>
            ))}
          </div>
          {pestana === 'sonidos' && <Sonidos sitio={sitio} />}
          {pestana === 'gramatica' && <Gramatica sitio={sitio} />}
          {pestana === 'palabras' && <Palabras sitio={sitio} />}
          {pestana === 'oir' && <Oir sitio={sitio} />}
          <section className="bloque">
            <h2>Games</h2>
            <div className="lista">
              {JUEGOS_ACENTO.filter((j) => !j.mezcla).map((j) => (
                <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(j.id, sitio.id)}>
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
        <div className="hoja ace-pasaporte">
          <div className="ace-pasaporte-cab"><b>Accent passport</b><span className="silencio pequeno">{sellos.length} of {SITIOS.length} stamps</span></div>
          <div className="ace-sellos">
            {SITIOS.map((s) => <span key={s.id} className={`ace-sello${sellos.includes(s.id) ? ' ok' : ''}`} style={{ ['--c' as string]: s.color }} title={s.nombre}>{s.codigo}</span>)}
          </div>
          <p className="silencio pequeno">Tap a place on the map. Win its stamp with {Math.round(PARA_SELLO * 100)} % in any of its games.</p>
        </div>
        <Mapa onElegir={(id) => { setSitioId(id); setPestana('sonidos'); arriba(); }} />
        <div className="lista">
          {SITIOS.map((s) => (
            <button key={s.id} type="button" className="tarjeta ace-sitio" style={{ ['--c' as string]: s.color }} onClick={() => { setSitioId(s.id); setPestana('sonidos'); arriba(); }}>
              <b>{s.nombre}</b>
              <small>{s.acento}{sellos.includes(s.id) ? ' · stamp won' : ''}</small>
              <span className="flecha" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
        <section className="bloque">
          <h2>Play with all five</h2>
          <div className="lista">
            {JUEGOS_ACENTO.map((j) => (
              <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(j.id, null)}>
                <b>{j.titulo}{j.audio ? ' 🎧' : ''}</b>
                <small>{j.descripcion}</small>
                <span className="flecha" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </section>
        <p className="silencio pequeno">The voices are real people from each place, shared with free licences. You’ll find who they are and where the recording comes from under “Listen”.</p>
      </main>
    </div>
  );
}

function Mapa({ onElegir }: { onElegir: (id: SitioId) => void }) {
  return (
    <div className="ace-mapa">
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">
        <path d="M4 14 Q14 4 30 9 Q36 18 30 30 Q26 36 20 40 Q14 42 12 34 Q6 26 4 14 Z" />
        <path d="M18 38 Q24 44 26 54 Q22 58 20 52 Q16 46 18 38 Z" />
        <circle cx="49" cy="22" r="19" className="zoom" />
        <path d="M34 16 Q40 11 44 18 Q43 27 37 27 Q32 22 34 16 Z" />
        <path d="M53 5 Q60 5 60 13 Q65 20 63 28 Q66 34 58 36 Q50 34 52 27 Q48 19 53 5 Z" />
        <path d="M76 40 Q86 34 94 40 Q97 48 92 54 Q84 56 78 52 Q72 46 76 40 Z" />
      </svg>
      <span className="ace-mapa-zoom" aria-hidden="true">UK &amp; Ireland, zoomed in</span>
      {SITIOS.map((s) => (
        <button key={s.id} type="button" className="ace-pin" style={{ left: `${s.x}%`, top: `${s.y}%`, ['--c' as string]: s.color }} onClick={() => onElegir(s.id)}>{s.nombre}</button>
      ))}
    </div>
  );
}

function Sonidos({ sitio }: { sitio: Sitio }) {
  return (
    <section className="lista">
      {sitio.sonidos.map((s) => (
        <div key={s.id} className="hoja ace-rasgo">
          <h3 lang="en">{s.titulo}</h3>
          <p lang="en">{s.explica}</p>
          <ul className="ace-ejemplos" lang="en">
            {s.ejemplos.map((e) => <li key={e.palabra}><b>{e.palabra}</b><span aria-hidden="true">→</span><span>{e.suena}</span></li>)}
          </ul>
        </div>
      ))}
      <p className="silencio pequeno">Then go to “Listen” and try to hear these sounds in real people.</p>
    </section>
  );
}

function Gramatica({ sitio }: { sitio: Sitio }) {
  return (
    <section className="lista">
      <p className="ace-aviso" lang="en">{AVISO_GRAMATICA}</p>
      {sitio.gramatica.map((g) => (
        <div key={g.id} className="hoja ace-rasgo">
          <h3 lang="en">{g.titulo}</h3>
          <p lang="en">{g.explica}</p>
          <ul className="ace-ejemplos gram" lang="en">
            {g.ejemplos.map((e) => <li key={e.local}><b>{e.local}</b><span className="silencio">= {e.estandar}</span></li>)}
          </ul>
        </div>
      ))}
    </section>
  );
}

function Palabras({ sitio }: { sitio: Sitio }) {
  return (
    <section className="hoja">
      <ul className="ace-palabras">
        {sitio.palabras.map((p) => (
          <li key={p.palabra}>
            <b lang="en">{p.palabra}</b>
            <span lang="en">{p.significa} <span lang="es" className="silencio">({p.es})</span></span>
            <i lang="en">“{p.ejemplo}”</i>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Oir({ sitio }: { sitio: Sitio }) {
  return (
    <section className="lista">
      {sitio.muestras.map((m) => (
        <div key={m.id} className="hoja ace-muestra">
          <BotonAudio muestra={m} texto={m.quien} />
          {m.texto && <p className="voc-frase" lang="en">“{m.texto}”</p>}
          <p lang="en">{m.pista}</p>
          <Credito m={m} />
        </div>
      ))}
    </section>
  );
}

function Credito({ m }: { m: Muestra }) {
  return <p className="ace-credito">Recording: {m.autor} · {m.licencia} · <a href={m.enlace} target="_blank" rel="noopener noreferrer">source</a></p>;
}

/** Un solo audio a la vez en toda la sala. */
let sonando: HTMLAudioElement | null = null;

function BotonAudio({ muestra, texto }: { muestra: Muestra; texto: string }) {
  const [estado, setEstado] = useState<'parado' | 'cargando' | 'suena' | 'error'>('parado');
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => { audio.current?.pause(); }, []);
  const tocar = () => {
    if (estado === 'suena' || estado === 'cargando') { audio.current?.pause(); setEstado('parado'); return; }
    if (!audio.current) {
      const a = new Audio(`${import.meta.env.BASE_URL}${muestra.archivo}`);
      a.onplaying = () => setEstado('suena');
      a.onpause = () => setEstado('parado');
      a.onended = () => setEstado('parado');
      a.onerror = () => setEstado('error');
      audio.current = a;
    }
    if (sonando && sonando !== audio.current) sonando.pause();
    sonando = audio.current;
    audio.current.currentTime = 0;
    setEstado('cargando');
    // Pararlo mientras carga rechaza play() con AbortError: eso no es un fallo de conexión.
    audio.current.play().catch((e: unknown) => { if ((e as { name?: string })?.name !== 'AbortError') setEstado('error'); });
  };
  return (
    <button type="button" className={`ace-oir ${estado}`} onClick={tocar}>
      <i aria-hidden="true">{estado === 'suena' || estado === 'cargando' ? '■' : '▶'}</i>
      <span>{texto}<small>{estado === 'error' ? 'Can’t play it now. Check your connection.' : estado === 'cargando' ? 'Loading…' : estado === 'suena' ? 'Tap to stop' : 'Tap to listen'}</small></span>
    </button>
  );
}

/** Una pregunta detrás de otra; las falladas vuelven al final una vez (sin volver a contar). */
function Serie({ juego, preguntas, onContestada, onFin }: { juego: JuegoAcento; preguntas: Pregunta[]; onContestada: (p: Pregunta, bien: boolean) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ p: Pregunta; repetida?: boolean }[]>(() => preguntas.map((p) => ({ p })));
  const [i, setI] = useState(0);
  const [hecho, setHecho] = useState<boolean | null>(null);
  const [elegida, setElegida] = useState<string | null>(null);
  if (cola.length === 0) return <p className="silencio">There’s nothing to play here yet.</p>;
  const { p, repetida } = cola[i];
  const contestar = (o: string) => {
    if (hecho !== null) return;
    const bien = o === p.buena;
    setElegida(o);
    setHecho(bien);
    if (!repetida) {
      onContestada(p, bien);
      if (!bien) setCola((c) => [...c, { p, repetida: true }]);
    }
  };
  const seguir = () => {
    if (i + 1 >= cola.length) return onFin();
    setHecho(null);
    setElegida(null);
    setI(i + 1);
  };
  return (
    <div className="voc-juego">
      <div className="voc-avance" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={cola.length} aria-valuenow={i}>
        <span style={{ width: `${(i / cola.length) * 100}%` }} />
      </div>
      <p className="silencio pequeno">{i + 1} of {cola.length}{repetida ? ' · Once more, so it sticks' : ''}</p>
      <div className="hoja voc-pregunta" key={i}>
        <p className="silencio" lang="en">{p.instruccion}</p>
        {p.muestra
          ? <BotonAudio key={p.muestra.id} muestra={p.muestra} texto={p.enunciado} />
          : <p className="voc-frase" lang="en">{p.enunciado}</p>}
        <div className="voc-opciones gra-opciones">
          {p.opciones.map((o) => (
            <button key={o} type="button" lang="en" className={`voc-opcion${hecho !== null && o === p.buena ? ' ok' : ''}${elegida === o && o !== p.buena ? ' ko' : ''}`} disabled={hecho !== null} onClick={() => contestar(o)}>{o}</button>
          ))}
        </div>
      </div>
      {hecho !== null && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : <>It was <span lang="en">“{p.buena}”</span></>}</b>
          {p.muestra?.texto && <span lang="en">They said: “{p.muestra.texto}”</span>}
          <span lang="en">{p.explica}</span>
          {p.muestra && <Credito m={p.muestra} />}
          <AvisoJuego key={i} vista={{ juego: `acentos-${juego}`, clave: p.clave, pregunta: `${p.instruccion} ${p.muestra ? p.muestra.id : p.enunciado}`, opciones: p.opciones, buena: p.buena, respuesta: elegida ?? '' }} />
        </div>
      )}
      {hecho !== null && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}
