// La sala de acentos («Accents», dentro de Something new). Elegido por Adam el 23/12/2026: el mapa con un sello por
// sitio (sin obligar el orden) y todos los juegos de los bocetos (docs/loop-acentos/bocetos/sala.html), con más peso a
// cómo se dicen las palabras y a la gramática de cada sitio. Suma puntos como el vocabulario (juego «a-…»).

import { useRef, useState } from 'react';
import { AvisoJuego } from '../componentes/AvisoJuego';
import { nuevoId } from '../motor/intentos';
import type { Perfil } from '../motor/perfiles';
import { sonar } from '../motor/sonidos';
import { cerrarAbierta, guardarAbierta, subirRondas } from '../vocabulario/envio';
import '../vocabulario/vocabulario.css';
import './acentos.css';
import { BotonAudio, Credito } from './Audio';
import { AVISO_GRAMATICA, SITIOS, sitioPorId, type Sitio, type SitioId } from './datos';
import { apuntarOido, apuntarSello, escritoBien, hayJuego, JUEGOS_ACENTO, juegoDeRonda, leerOido, leerSellos, masConfundidos, montarPartida, NIVELES_OIDO, PARA_SELLO, subirOido, type JuegoAcento, type Pregunta } from './motor';
import { muestraDeVoz, SONIDO_CON_VOZ, vocesDe } from './voces';
import { MismaFrase, TuTurno } from './Comparar';

type Pestana = 'sonidos' | 'gramatica' | 'palabras' | 'oir';
const PESTANAS: { id: Pestana; titulo: string }[] = [
  { id: 'sonidos', titulo: 'Sounds' }, { id: 'gramatica', titulo: 'Grammar' }, { id: 'palabras', titulo: 'Words' }, { id: 'oir', titulo: 'Listen' },
];

interface Partida { juego: JuegoAcento; sitio: SitioId | null; id: string; preguntas: Pregunta[] }
interface Resultado { p: Pregunta; bien: boolean }
type Vista = 'comparar' | 'turno' | null;

const arriba = () => window.scrollTo(0, 0);
const tituloJuego = (j: JuegoAcento) => JUEGOS_ACENTO.find((x) => x.id === j)!.titulo;

export function Acentos({ perfil, onSalir }: { perfil: Perfil; onSalir: () => void }) {
  const [sitioId, setSitioId] = useState<SitioId | null>(null);
  const [pestana, setPestana] = useState<Pestana>('sonidos');
  const [partida, setPartida] = useState<Partida | null>(null);
  const [fin, setFin] = useState<{ r: Resultado[]; selloNuevo: boolean; oido?: { nivel: number; sube: boolean } } | null>(null);
  const [vista, setVista] = useState<Vista>(null);
  const [sellos, setSellos] = useState<SitioId[]>(() => leerSellos(perfil.id));
  const resultados = useRef<Resultado[]>([]);
  const sitio = sitioId ? sitioPorId(sitioId) ?? null : null;

  const jugar = (juego: JuegoAcento, s: SitioId | null) => {
    resultados.current = [];
    setFin(null);
    setPartida({ juego, sitio: s, id: nuevoId(), preguntas: montarPartida(juego, s, Math.random, leerOido(perfil.id)) });
    arriba();
  };
  // Lo contestado cuenta aunque se salga a medias.
  const cerrar = () => { cerrarAbierta(perfil.id); void subirRondas(); };
  const salirDelJuego = () => { cerrar(); setFin(null); setPartida(null); arriba(); };
  const contestada = (p: Pregunta, bien: boolean, elegida: string) => {
    if (!partida) return;
    if (partida.juego === 'oido' || partida.juego === 'donde') {
      const e = SITIOS.find((s) => s.nombre === elegida);
      if (e) apuntarOido(perfil.id, p.sitio, e.id);
    }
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
    setFin({ r: [...r], selloNuevo: sello.nuevo, oido: partida.juego === 'oido' ? subirOido(perfil.id, bien, r.length) : undefined });
    sonar(r.length > 0 && bien === r.length ? 'perfecto' : 'terminar');
    arriba();
  };

  const verVista = (v: Vista) => { setVista(v); arriba(); };
  const atras = partida ? salirDelJuego : vista ? () => verVista(null) : sitio ? () => { setSitioId(null); arriba(); } : onSalir;
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba">
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{partida ? `Accents · ${partida.sitio ? sitioPorId(partida.sitio)!.nombre : 'All places'}` : sitio ? sitio.acento : vista ? 'Accents' : 'How English really sounds'}</div>
          <div className="titulo">{partida ? tituloJuego(partida.juego) : vista ? (vista === 'comparar' ? 'The same sentence' : 'Your turn') : sitio ? sitio.nombre : 'Accents'}</div>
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
          {fin.oido && (
            <div className="hoja ace-nivel-fin"><b>{fin.oido.sube ? `Ear level ${fin.oido.nivel}!` : `Ear level ${fin.oido.nivel}`}</b>
              <p className="silencio">{fin.oido.sube ? 'More places are waiting for you.' : fin.oido.nivel === NIVELES_OIDO.length ? 'You’re at the top level. Keep your ear in shape.' : `Get ${Math.round(PARA_SELLO * 100)} % in a whole round to go up.`}</p></div>
          )}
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
              <ul>{falladas.map(({ p }) => <li key={p.clave} lang="en"><b>{p.voces ? `“${p.voces[0].texto}”` : p.escribir || partida.juego === 'charla' ? p.enunciado : p.muestra?.texto && p.muestra.texto.length < 120 ? `“${p.muestra.texto}”` : p.muestra ? p.muestra.quien : p.enunciado}</b> → {p.buena}</li>)}</ul>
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

  if (vista) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">{vista === 'comparar' ? <MismaFrase /> : <TuTurno inicial={sitioId} />}</main>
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
              {JUEGOS_ACENTO.filter((j) => !j.mezcla && hayJuego(j.id, sitio.id)).map((j) => (
                <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(j.id, sitio.id)}>
                  <b>{j.titulo}{j.audio ? ' 🎧' : ''}</b>
                  <small>{j.descripcion}</small>
                  <span className="flecha" aria-hidden="true">›</span>
                </button>
              ))}
              <Turno onAbrir={() => verVista('turno')} />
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
        <section className="bloque">
          <h2>Listen first</h2>
          <div className="lista">
            <button type="button" className="tarjeta" onClick={() => verVista('comparar')}>
              <b>The same sentence 🎧</b>
              <small>The same words in all {SITIOS.length} places</small>
              <span className="flecha" aria-hidden="true">›</span>
            </button>
            <Turno onAbrir={() => verVista('turno')} />
          </div>
        </section>
        <TarjetaOido perfilId={perfil.id} onJugar={() => jugar('oido', null)} />
        <section className="bloque">
          <h2>Play with all the places</h2>
          <div className="lista">
            {JUEGOS_ACENTO.filter((j) => j.id !== 'oido').map((j) => (
              <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(j.id, null)}>
                <b>{j.titulo}{j.audio ? ' 🎧' : ''}</b>
                <small>{j.descripcion}</small>
                <span className="flecha" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </section>
        <section className="bloque">
          <h2>All the places</h2>
          <div className="lista">
            {SITIOS.map((s) => (
              <button key={s.id} type="button" className="tarjeta ace-sitio" style={{ ['--c' as string]: s.color }} onClick={() => { setSitioId(s.id); setPestana('sonidos'); arriba(); }}>
                <b>{s.nombre}</b>
                <small>{s.acento}{sellos.includes(s.id) ? ' · stamp won' : ''}</small>
                <span className="flecha" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        </section>
        <p className="silencio pequeno">The voices are real people from each place, shared with free licences. You’ll find where each recording comes from next to it.</p>
      </main>
    </div>
  );
}

function Mapa({ onElegir }: { onElegir: (id: SitioId) => void }) {
  return (
    <div className="ace-mapa">
      <svg viewBox="0 0 100 92" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 66 Q12 60 27 64 Q31 72 24 82 Q18 90 12 86 Q3 80 2 66 Z" />
        <path d="M70 76 Q82 69 94 75 Q98 82 92 88 Q82 91 74 88 Q67 82 70 76 Z" />
        <ellipse cx="53" cy="36" rx="42" ry="35" className="zoom" />
        <path d="M22 26 Q30 15 41 22 Q45 34 39 46 Q30 54 23 46 Q17 36 22 26 Z" />
        <path d="M53 5 Q66 1 67 13 Q76 20 76 30 Q86 40 83 52 Q80 62 66 63 Q54 71 45 65 Q48 58 54 54 Q50 44 56 36 Q48 20 53 5 Z" />
      </svg>
      <span className="ace-mapa-zoom" aria-hidden="true">UK &amp; Ireland, zoomed in</span>
      {SITIOS.map((s) => (
        <button key={s.id} type="button" className="ace-pin" style={{ left: `${s.x}%`, top: `${s.y}%`, ['--c' as string]: s.color }} onClick={() => onElegir(s.id)}>{s.nombre}</button>
      ))}
    </div>
  );
}

function Turno({ onAbrir }: { onAbrir: () => void }) {
  return (
    <button type="button" className="tarjeta" onClick={onAbrir}>
      <b>Your turn 🎤</b>
      <small>Record yourself and compare. No mark</small>
      <span className="flecha" aria-hidden="true">›</span>
    </button>
  );
}

function TarjetaOido({ perfilId, onJugar }: { perfilId: string; onJugar: () => void }) {
  const o = leerOido(perfilId);
  const duda = masConfundidos(o);
  return (
    <div className="hoja ace-oido">
      <div className="ace-pasaporte-cab"><b>Train your ear</b><span className="silencio pequeno">Level {o.nivel} of {NIVELES_OIDO.length}</span></div>
      <div className="ace-niveles" aria-hidden="true">{NIVELES_OIDO.map((_, i) => <i key={i} className={i < o.nivel ? 'ok' : ''} />)}</div>
      <p className="silencio pequeno" lang="en">{duda ? <>You mix up <b>{duda[0].nombre}</b> and <b>{duda[1].nombre}</b>. {duda.every((s) => NIVELES_OIDO[o.nivel - 1].includes(s.id)) ? 'You’ll hear them more.' : 'You’ll train them in a higher level.'}</> : o.nivel === 1 ? 'Start with two very different places.' : `${NIVELES_OIDO[o.nivel - 1].length} places in this level.`}</p>
      <button type="button" className="btn" onClick={onJugar}>Play level {o.nivel}</button>
    </div>
  );
}

/** La misma frase allí y en otro sitio, para oír un sonido de la ficha. */
function OirSonido({ sitio, id }: { sitio: Sitio; id: string }) {
  const v = SONIDO_CON_VOZ[id];
  if (!v) return null;
  const otro = sitioPorId(v.contra)!;
  const aqui = muestraDeVoz(vocesDe(sitio.id)[0], v.n, sitio.nombre);
  return (
    <div className="ace-sonido-voz">
      <p className="silencio pequeno" lang="en">Listen for “{v.palabra.toLowerCase()}”: “{aqui.texto}”</p>
      <BotonAudio muestra={aqui} texto={sitio.nombre} />
      <BotonAudio muestra={muestraDeVoz(vocesDe(otro.id)[0], v.n, otro.nombre)} texto={`Compare: ${otro.nombre}`} />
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
          <OirSonido sitio={sitio} id={s.id} />
        </div>
      ))}
      <p className="silencio pequeno">Not everyone from {sitio.nombre} has a strong accent, so some sounds are easier to hear than others. There are more voices under “Listen”.</p>
      <Credito m={muestraDeVoz(vocesDe(sitio.id)[0], 2, '')} />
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

/** Una pregunta detrás de otra; las falladas vuelven al final una vez (sin volver a contar). */
function Serie({ juego, preguntas, onContestada, onFin }: { juego: JuegoAcento; preguntas: Pregunta[]; onContestada: (p: Pregunta, bien: boolean, elegida: string) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ p: Pregunta; repetida?: boolean }[]>(() => preguntas.map((p) => ({ p })));
  const [i, setI] = useState(0);
  const [hecho, setHecho] = useState<boolean | null>(null);
  const [elegida, setElegida] = useState<string | null>(null);
  if (cola.length === 0) return <p className="silencio">There’s nothing to play here yet.</p>;
  const { p, repetida } = cola[i];
  // En estos juegos hay que leer algo además de escuchar.
  const conTexto = !!p.escribir || juego === 'charla';
  const contestar = (o: string, escrito?: string[]) => {
    if (hecho !== null) return;
    const bien = escrito ? escritoBien(p, escrito) : o === p.buena;
    setElegida(o);
    setHecho(bien);
    if (!repetida) {
      onContestada(p, bien, o);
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
        {p.voces && p.voces.map((m, n) => <BotonAudio key={m.id} muestra={m} texto={`Voice ${'ABC'[n]}`} />)}
        {p.muestra && (conTexto ? <BotonAudio key={p.muestra.id} muestra={p.muestra} texto="Listen" /> : <BotonAudio key={p.muestra.id} muestra={p.muestra} texto={p.enunciado} />)}
        {(!p.muestra || conTexto) && <p className="voc-frase" lang="en">{p.enunciado}</p>}
        {p.escribir && <Escribir key={i} p={p} hecho={hecho} onListo={(v) => contestar(v.join(', '), v)} />}
        {!p.escribir && <div className="voc-opciones gra-opciones">
          {p.opciones.map((o) => (
            <button key={o} type="button" lang="en" className={`voc-opcion${hecho !== null && o === p.buena ? ' ok' : ''}${elegida === o && o !== p.buena ? ' ko' : ''}`} disabled={hecho !== null} onClick={() => contestar(o)}>{o}</button>
          ))}
        </div>}
      </div>
      {hecho !== null && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : <>It was <span lang="en">“{p.buena}”</span></>}</b>
          {(p.voces?.[0] ?? p.muestra)?.texto && !p.escribir?.entera && <span lang="en">They said: “{(p.voces?.[0] ?? p.muestra)!.texto}”</span>}
          {p.explica && <span lang="en">{p.explica}</span>}
          {(p.voces?.[0] ?? p.muestra) && <Credito m={(p.voces?.[0] ?? p.muestra)!} />}
          <AvisoJuego key={i} vista={{ juego: `acentos-${juego}`, clave: p.clave, pregunta: `${p.instruccion} ${p.voces ? p.voces.map((m) => m.id).join(' ') : p.muestra ? `${p.muestra.id} ${conTexto ? p.enunciado : ''}`.trim() : p.enunciado}`, opciones: p.opciones, buena: p.buena, respuesta: elegida ?? '' }} />
        </div>
      )}
      {hecho !== null && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}

/** Los huecos (o la frase entera) de «Write what you hear». */
function Escribir({ p, hecho, onListo }: { p: Pregunta; hecho: boolean | null; onListo: (valores: string[]) => void }) {
  const n = p.escribir!.entera ? 1 : p.escribir!.huecos.length;
  const [v, setV] = useState<string[]>(() => Array(n).fill(''));
  const poner = (i: number, t: string) => setV((l) => l.map((x, j) => (j === i ? t : x)));
  const comun = { lang: 'en', autoComplete: 'off', autoCapitalize: 'none', autoCorrect: 'off', spellCheck: false, disabled: hecho !== null } as const;
  return (
    <form className="ace-escribir" onSubmit={(e) => { e.preventDefault(); if (v.every((x) => x.trim())) onListo(v); }}>
      {p.escribir!.entera
        ? <textarea {...comun} rows={3} aria-label="The whole sentence" value={v[0]} onChange={(e) => poner(0, e.target.value)} />
        : v.map((x, i) => <input key={i} {...comun} type="text" aria-label={`Missing word ${i + 1}`} placeholder={`Word ${i + 1}`} value={x} onChange={(e) => poner(i, e.target.value)} />)}
      {hecho === null && <button type="submit" className="btn" disabled={!v.every((x) => x.trim())}>Check</button>}
    </form>
  );
}
