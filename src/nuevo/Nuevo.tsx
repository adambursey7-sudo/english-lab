// Something new: temas nuevos que explica Kate. Ahora mismo, los verbos irregulares por familias que riman (ver, decir el
// estribillo, probarse) y la entrada a la gramática. Suma puntos a la clasificación como la gramática (juego «g-vb-…»).

import { Acentos } from '../acentos/Pantalla';
import { AvisoJuego } from '../componentes/AvisoJuego';
import { Formacion } from '../formacion/Pantalla';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Perfil } from '../motor/perfiles';
import { nuevoId } from '../motor/intentos';
import { sonar } from '../motor/sonidos';
import { cerrarAbierta, guardarAbierta, subirRondas } from '../vocabulario/envio';
import '../vocabulario/vocabulario.css';
import './nuevo.css';
import { aRepasar, apuntarPrueba, dominados, guardarRepaso, leerRepaso, type Repaso } from './repaso';
import { GRUPOS, NOMBRE_FORMA, TOTAL_VERBOS, acierta, grupoPorId, montarPrueba, type GrupoVerbos, type Pregunta } from './verbos';

type Paso = 'ver' | 'decir' | 'probar';
const PASOS: { id: Paso; titulo: string }[] = [{ id: 'ver', titulo: '1 · See' }, { id: 'decir', titulo: '2 · Say' }, { id: 'probar', titulo: '3 · Test' }];

const arriba = () => window.scrollTo(0, 0);

/** Kate habla con la voz del móvil, línea a línea y con ritmo. Devuelve cómo pararla. */
function decirEstribillo(lineas: readonly string[], alLinea: (i: number) => void, alTerminar: () => void): () => void {
  const voz = window.speechSynthesis;
  voz.cancel();
  let parado = false;
  const en = voz.getVoices().filter((x) => x.lang.startsWith('en'));
  const dice = (i: number) => {
    if (parado || i >= lineas.length) { if (!parado) alTerminar(); alLinea(-1); return; }
    alLinea(i);
    const u = new SpeechSynthesisUtterance(lineas[i].replace(/,/g, ', ,'));
    u.lang = 'en-GB';
    if (en[0]) u.voice = en.find((x) => x.lang === 'en-GB') ?? en[0];
    u.rate = 0.8;
    u.onend = () => setTimeout(() => dice(i + 1), 250);
    u.onerror = () => dice(i + 1);
    voz.speak(u);
  };
  dice(0);
  return () => { parado = true; voz.cancel(); alLinea(-1); };
}

export function Nuevo({ perfil, onSalir, onGramatica, abrir }: { perfil: Perfil; onSalir: () => void; onGramatica: () => void; abrir?: string }) {
  const [repaso, setRepaso] = useState<Repaso>(() => leerRepaso(perfil.id));
  const [grupo, setGrupo] = useState<GrupoVerbos | null>(() => (abrir ? grupoPorId(abrir) ?? null : null));
  const [seccion, setSeccion] = useState<'inicio' | 'verbos' | 'formacion' | 'acentos'>(abrir ? 'verbos' : 'inicio');

  const atras = grupo ? () => { setGrupo(null); arriba(); } : seccion === 'verbos' ? () => { setSeccion('inicio'); arriba(); } : onSalir;
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba">
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{grupo ? 'Irregular verbs' : 'Something new'}</div>
          <div className="titulo">{grupo ? grupo.titulo : seccion === 'verbos' ? 'Irregular verbs' : 'Something new'}</div>
        </div>
        <button type="button" className="btn chico sec claro mini" onClick={atras}>Back</button>
      </div>
    </header>
  );

  if (grupo) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <GrupoPantalla perfil={perfil} grupo={grupo} onRepaso={(r) => { setRepaso(r); guardarRepaso(perfil.id, r); }} repaso={repaso} onSalir={() => { setGrupo(null); arriba(); }} />
        </main>
      </div>
    );
  }

  if (seccion === 'acentos') return <Acentos perfil={perfil} onSalir={() => { setSeccion('inicio'); arriba(); }} />;
  if (seccion === 'formacion') return <Formacion perfil={perfil} onSalir={() => { setSeccion('inicio'); arriba(); }} />;

  if (seccion === 'verbos') {
    const hoy = aRepasar(repaso);
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <Kate>Six verbs at a time, a rhyme to say out loud, and a short test. Come back and the ones you missed will be waiting.</Kate>
          <p className="silencio pequeno">{dominados(repaso)} of {GRUPOS.length} families learned · {TOTAL_VERBOS} verbs in all</p>
          <div className="lista">
            {GRUPOS.map((g) => {
              const e = repaso[g.id];
              const toca = hoy.includes(g.id);
              return (
                <button key={g.id} type="button" className={`tarjeta nue-grupo${toca ? ' toca' : ''}`} onClick={() => { setGrupo(g); arriba(); }}>
                  <b>{g.titulo}</b>
                  <small lang="en">{g.verbos.map((x) => x.inf).join(' · ')}</small>
                  <span className={`nue-estado${e ? (toca ? ' toca' : ' ok') : ''}`}>{!e ? 'New' : toca ? 'Review today' : `Best ${e.mejor}/${g.verbos.length}`}</span>
                </button>
              );
            })}
          </div>
        </main>
      </div>
    );
  }

  const pendientes = aRepasar(repaso).map((id) => grupoPorId(id)).filter((g): g is GrupoVerbos => g !== undefined);
  return (
    <div className="app">
      {cabecera}
      <main className="contenido">
        <Kate>What shall we learn today? Pick a topic and I’ll show you, then you try.</Kate>
        {pendientes.length > 0 && (
          <button type="button" className="hoy-toca tono-prueba" onClick={() => { setGrupo(pendientes[0]); arriba(); }}>
            <small>Time to review</small>
            <b>{pendientes[0].titulo}</b>
            <span className="silencio">{pendientes.length === 1 ? 'One family is waiting.' : `${pendientes.length} families are waiting.`}</span>
            <span className="btn chico">Review</span>
          </button>
        )}
        <div className="nue-temas">
          <button type="button" className="nue-tema t-verbos" onClick={() => { setSeccion('verbos'); arriba(); }}>
            <span className="nue-icono" aria-hidden="true">🎵</span>
            <b>Irregular verbs</b>
            <small>Rhyming families you can say like a song</small>
          </button>
          <button type="button" className="nue-tema t-gramatica" onClick={onGramatica}>
            <span className="nue-icono" aria-hidden="true">✏️</span>
            <b>Grammar</b>
            <small>Conditionals, wish, relatives, modals, linking words</small>
          </button>
          <button type="button" className="nue-tema t-formacion" onClick={() => { setSeccion('formacion'); arriba(); }}>
            <span className="nue-icono" aria-hidden="true">🧱</span>
            <b>Word formation</b>
            <small>DECIDE → decision, as in the exam</small>
          </button>
          <button type="button" className="nue-tema t-acentos" onClick={() => { setSeccion('acentos'); arriba(); }}>
            <span className="nue-icono" aria-hidden="true">🗺️</span>
            <b>Accents</b>
            <small>How they talk in New York, Birmingham, Manchester, Dublin and Australia</small>
          </button>
          <div className="nue-tema pronto" aria-disabled="true">
            <span className="nue-icono" aria-hidden="true">🔗</span>
            <b>Phrasal verbs</b>
            <small>Coming soon</small>
          </div>

        </div>
      </main>
    </div>
  );
}

function Kate({ children }: { children: string }) {
  return (
    <div className="nue-kate">
      <img src={`${import.meta.env.BASE_URL}img/logo-redondo.png`} alt="" width={48} height={48} />
      <p className="nue-bocadillo" lang="en">{children}</p>
    </div>
  );
}

function GrupoPantalla({ perfil, grupo, repaso, onRepaso, onSalir }: { perfil: Perfil; grupo: GrupoVerbos; repaso: Repaso; onRepaso: (r: Repaso) => void; onSalir: () => void }) {
  const [paso, setPaso] = useState<Paso>('ver');
  const ir = (p: Paso) => { setPaso(p); arriba(); };
  return (
    <>
      <div className="nue-pasos" role="tablist" aria-label="Steps">
        {PASOS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={paso === p.id} className={`ficha mini${paso === p.id ? ' act' : ''}`} onClick={() => ir(p.id)}>{p.titulo}</button>
        ))}
      </div>
      {paso === 'ver' && <Ver grupo={grupo} onSeguir={() => ir('decir')} />}
      {paso === 'decir' && <Decir grupo={grupo} onSeguir={() => ir('probar')} />}
      {paso === 'probar' && <Probar perfil={perfil} grupo={grupo} repaso={repaso} onRepaso={onRepaso} onSalir={onSalir} />}
    </>
  );
}

function Ver({ grupo, onSeguir }: { grupo: GrupoVerbos; onSeguir: () => void }) {
  return (
    <>
      <Kate>{grupo.truco}</Kate>
      <section className="hoja">
        <p className="silencio">{grupo.patron}</p>
        <table className="nue-tabla" lang="en">
          <thead><tr><th>Infinitive</th><th>Past simple</th><th>Past participle</th></tr></thead>
          <tbody>
            {grupo.verbos.map((x) => (
              <tr key={x.inf}>
                <th scope="row">{x.inf}<small lang="es">{x.es}</small></th>
                <td>{x.pasado}</td>
                <td>{x.participio}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <button type="button" className="btn" onClick={onSeguir}>Now say it out loud</button>
    </>
  );
}

function Decir({ grupo, onSeguir }: { grupo: GrupoVerbos; onSeguir: () => void }) {
  const [sonando, setSonando] = useState(false);
  const [linea, setLinea] = useState(-1);
  const parar = useRef<(() => void) | null>(null);
  const [tapado, setTapado] = useState(false);
  const [vistos, setVistos] = useState<Set<string>>(new Set());
  const hayVoz = 'speechSynthesis' in window;
  useEffect(() => () => { parar.current?.(); }, []);
  const alternar = () => {
    if (sonando) { parar.current?.(); setSonando(false); return; }
    setSonando(true);
    parar.current = decirEstribillo(grupo.estribillo, setLinea, () => setSonando(false));
  };
  return (
    <>
      <Kate>Say it with me, and keep the beat: four lines, eight beats each. Say it three times and it sticks like a song.</Kate>
      <section className="hoja nue-estribillo">
        <ol lang="en">
          {grupo.estribillo.map((l, k) => <li key={l} className={linea === k ? 'suena' : ''}>{l}</li>)}
        </ol>
        {hayVoz
          ? <button type="button" className="btn" onClick={alternar}>{sonando ? 'Stop' : 'Listen to Kate'}</button>
          : <p className="silencio pequeno">This phone can’t read it aloud. Say it yourself, with the beat.</p>}
      </section>
      <section className="hoja">
        <div className="nue-tapa-cab">
          <h3>Cover and say</h3>
          <button type="button" className="btn chico sec" onClick={() => { setTapado((t) => !t); setVistos(new Set()); }}>{tapado ? 'Show all' : 'Cover'}</button>
        </div>
        <p className="silencio pequeno">{tapado ? 'Say the two forms, then tap the verb to check.' : 'Tap “Cover” to hide the answers and test yourself.'}</p>
        <ul className="nue-tapa" lang="en">
          {grupo.verbos.map((x) => {
            const visto = !tapado || vistos.has(x.inf);
            return (
              <li key={x.inf}>
                <button type="button" onClick={() => setVistos((s) => new Set(s).add(x.inf))} disabled={!tapado || visto} aria-label={`${x.inf}: ${visto ? `${x.pasado}, ${x.participio}` : 'tap to check'}`}>
                  <b>{x.inf}</b>
                  <span className={visto ? '' : 'oculto'}>{visto ? `${x.pasado} · ${x.participio}` : '? · ?'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <button type="button" className="btn" onClick={onSeguir}>Test me</button>
    </>
  );
}

interface Resultado { p: Pregunta; bien: boolean }

function Probar({ perfil, grupo, repaso, onRepaso, onSalir }: { perfil: Perfil; grupo: GrupoVerbos; repaso: Repaso; onRepaso: (r: Repaso) => void; onSalir: () => void }) {
  const [n, setN] = useState(0);
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const partida = useMemo(() => ({ id: nuevoId(), preguntas: montarPrueba(grupo) }), [grupo, n]); // eslint-disable-line react-hooks/exhaustive-deps
  const resultados = useRef<Resultado[]>([]);
  useEffect(() => { resultados.current = []; setFin(null); }, [partida]);

  const contestada = (p: Pregunta, bien: boolean) => {
    const r = resultados.current;
    r.push({ p, bien });
    guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: `g-vb-${grupo.id}`.slice(0, 20), aciertos: r.filter((x) => x.bien).length, total: r.length });
  };
  const terminar = () => {
    const r = resultados.current;
    cerrarAbierta(perfil.id);
    void subirRondas();
    onRepaso(apuntarPrueba(repaso, grupo.id, r.filter((x) => x.bien).length, r.length));
    sonar(r.every((x) => x.bien) ? 'perfecto' : 'terminar');
    setFin([...r]);
    arriba();
  };

  if (fin) {
    const bien = fin.filter((x) => x.bien).length;
    const falladas = fin.filter((x) => !x.bien);
    return (
      <>
        <div className="hoja nota-grande">
          <div className="cifra">{bien} <span>of {fin.length}</span></div>
          <p className="silencio">{falladas.length === 0 ? 'All of them! I’ll ask again in a few days, so it stays.' : 'Look at the ones you missed. They will come back tomorrow.'}</p>
        </div>
        {falladas.length > 0 && (
          <div className="hoja voc-falladas">
            <h3>To review</h3>
            <ul lang="en">{falladas.map(({ p }) => <li key={p.verbo.inf}>{p.verbo.inf} – {p.verbo.pasado} – {p.verbo.participio}</li>)}</ul>
          </div>
        )}
        <button type="button" className="btn" onClick={() => setN((x) => x + 1)}>Try again</button>
        <button type="button" className="btn sec" onClick={onSalir}>Other families</button>
      </>
    );
  }
  return <Serie key={partida.id} preguntas={partida.preguntas} onContestada={contestada} onFin={terminar} />;
}

/** Una pregunta detrás de otra; las falladas vuelven al final una vez (sin volver a contar). */
function Serie({ preguntas, onContestada, onFin }: { preguntas: Pregunta[]; onContestada: (p: Pregunta, bien: boolean) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ p: Pregunta; repetida?: boolean }[]>(() => preguntas.map((p) => ({ p })));
  const [i, setI] = useState(0);
  const [hecho, setHecho] = useState<boolean | null>(null);
  const [dada, setDada] = useState('');
  const { p, repetida } = cola[i];
  const contestar = (bien: boolean, respuesta: string) => {
    if (hecho !== null) return;
    setDada(respuesta);
    setHecho(bien);
    if (!repetida) {
      onContestada(p, bien);
      if (!bien) setCola((c) => [...c, { p, repetida: true }]);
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
      <PreguntaVerbo key={i} p={p} hecho={hecho} onContestar={contestar} />
      {hecho !== null && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : <>It was <span lang="en">“{p.verbo[p.forma].split('/').join(' / ')}”</span></>}</b>
          <span lang="en">{p.verbo.inf} – {p.verbo.pasado} – {p.verbo.participio}</span>
          <AvisoJuego key={i} vista={{ juego: 'verbos', clave: `${p.verbo.inf} ${p.forma}`, pregunta: `${NOMBRE_FORMA[p.forma]} of ${p.verbo.inf}`, opciones: p.tipo === 'elegir' ? p.opciones : undefined, buena: p.verbo[p.forma], respuesta: dada }} />
        </div>
      )}
      {hecho !== null && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}

function PreguntaVerbo({ p, hecho, onContestar }: { p: Pregunta; hecho: boolean | null; onContestar: (bien: boolean, respuesta: string) => void }) {
  const [valor, setValor] = useState('');
  const [elegida, setElegida] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { if (p.tipo === 'escribir') campo.current?.focus(); }, [p.tipo]);
  const buena = p.verbo[p.forma];
  const cabecera = (
    <>
      <p className="silencio">{p.tipo === 'elegir' ? 'Choose the right form.' : 'Write the form.'} <span lang="es">({p.verbo.es})</span></p>
      <p className="voc-frase" lang="en">{NOMBRE_FORMA[p.forma]} of <b>{p.verbo.inf}</b></p>
    </>
  );
  if (p.tipo === 'elegir') {
    return (
      <div className="hoja voc-pregunta">
        {cabecera}
        <div className="voc-opciones gra-opciones">
          {p.opciones.map((o) => {
            const vale = acierta(buena, o);
            return (
              <button key={o} type="button" lang="en" className={`voc-opcion${hecho !== null && vale ? ' ok' : ''}${elegida === o && !vale ? ' ko' : ''}`} disabled={hecho !== null} onClick={() => { setElegida(o); onContestar(vale, o); }}>{o}</button>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <form className="hoja voc-pregunta gra-reescribir" onSubmit={(e) => { e.preventDefault(); if (valor.trim() && hecho === null) onContestar(acierta(buena, valor), valor); }}>
      {cabecera}
      <input ref={campo} className={`campo${hecho === null ? '' : hecho ? ' voc-ok' : ' voc-ko'}`} lang="en" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={valor} readOnly={hecho !== null} onChange={(e) => setValor(e.target.value)} aria-label={`${NOMBRE_FORMA[p.forma]} of ${p.verbo.inf}`} placeholder="type it here" />
      {hecho === null && <button type="submit" className="btn" disabled={!valor.trim()}>Check</button>}
    </form>
  );
}

/** La tarjeta de «Hoy te toca» cuando hay una familia de verbos que repasar. */
export function grupoAHoy(perfilId: string): GrupoVerbos | undefined {
  const id = aRepasar(leerRepaso(perfilId))[0];
  return id ? grupoPorId(id) : undefined;
}
