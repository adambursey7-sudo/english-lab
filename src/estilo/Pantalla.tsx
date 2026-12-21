// «Exam style»: juegos cortos con la forma de las partes del examen (cloze, open cloze, transformaciones, la PAU).
// Primero el examen del alumno. Suma puntos como la gramática (juego «g-ex-…», mismo tope al día).
import { useEffect, useRef, useState } from 'react';
import { AvisoJuego } from '../componentes/AvisoJuego';
import { Formacion } from '../formacion/Pantalla';
import { nuevoId } from '../motor/intentos';
import type { Perfil } from '../motor/perfiles';
import { sonar } from '../motor/sonidos';
import { cerrarAbierta, guardarAbierta, subirRondas } from '../vocabulario/envio';
import '../vocabulario/vocabulario.css';
import '../gramatica/gramatica.css';
import { acierta, buena, cuantas, fraseSuelta, JUEGOS_EXAMEN, montar, NOMBRE_EXAMEN, ordenExamenes, type JuegoEstilo, type Paso } from './motor';
import type { Examen } from './textos';

interface Resultado { paso: Paso; bien: boolean }
const arriba = () => window.scrollTo(0, 0);
type Jugable = Exclude<JuegoEstilo, 'formacion'>;

export function Estilo({ perfil, onSalir }: { perfil: Perfil; onSalir: () => void }) {
  const examenes = ordenExamenes(perfil);
  const [examen, setExamen] = useState<Examen>(examenes[0]);
  const [partida, setPartida] = useState<{ juego: Jugable; id: string; pasos: Paso[] } | null>(null);
  const [formacion, setFormacion] = useState(false);
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const resultados = useRef<Resultado[]>([]);

  if (formacion) return <Formacion perfil={perfil} onSalir={() => { setFormacion(false); arriba(); }} />;

  const jugar = (juego: JuegoEstilo) => {
    if (juego === 'formacion') { setFormacion(true); arriba(); return; }
    resultados.current = [];
    setFin(null);
    setPartida({ juego, id: nuevoId(), pasos: montar(examen, juego) });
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
    guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: `g-ex-${partida.juego}`.slice(0, 20), aciertos: r.filter((x) => x.bien).length, total: r.length });
  };

  const titulo = partida ? JUEGOS_EXAMEN[examen].find((j) => j.id === partida.juego)!.titulo : 'Exam style';
  const falladas = fin?.filter((x) => !x.bien) ?? [];
  return (
    <div className="app">
      <header className="cabecera aula compacta tono-prueba">
        <div className="cabecera-dentro">
          <div style={{ minWidth: 0 }}>
            <div className="sub">{partida ? `Exam style · ${NOMBRE_EXAMEN[examen]}` : 'Games'}</div>
            <div className="titulo">{titulo}</div>
          </div>
          <button type="button" className="btn chico sec claro mini" onClick={partida ? salirDelJuego : onSalir}>{partida ? 'Exit' : 'Back'}</button>
        </div>
      </header>
      {!partida ? (
        <main className="contenido">
          <p className="silencio">Short games shaped like the parts of the exam. Yours come first.</p>
          <div className="fichas" role="group" aria-label="Exam">
            {examenes.map((e) => <button key={e} type="button" className="ficha" aria-pressed={e === examen} onClick={() => setExamen(e)}>{NOMBRE_EXAMEN[e]}</button>)}
          </div>
          <div className="lista">
            {JUEGOS_EXAMEN[examen].map((j) => (
              <button key={j.id} type="button" className="tarjeta" onClick={() => jugar(j.id)}>
                <b>{j.titulo}</b>
                <small>{j.descripcion}</small>
                <span className="flecha" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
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
              <ul>{falladas.map(({ paso }, k) => <li key={k} lang="en"><b>{buena(paso)}</b> {paso.regla}</li>)}</ul>
            </div>
          )}
          <button type="button" className="btn" onClick={() => jugar(partida.juego)}>Play again</button>
          <button type="button" className="btn sec" onClick={salirDelJuego}>Back to Exam style</button>
        </main>
      ) : (
        <main className="contenido" key={partida.id}>
          <Serie juego={partida.juego} pasos={partida.pasos} onContestada={contestada} onFin={terminar} />
        </main>
      )}
    </div>
  );
}

/** Una detrás de otra; las falladas vuelven al final una vez (sin volver a contar). */
function Serie({ juego, pasos, onContestada, onFin }: { juego: Jugable; pasos: Paso[]; onContestada: (p: Paso, bien: boolean) => void; onFin: () => void }) {
  const [cola, setCola] = useState<{ paso: Paso; repetida?: boolean }[]>(() => pasos.map((paso) => ({ paso })));
  const [i, setI] = useState(0);
  const [dada, setDada] = useState<string | null>(null);
  const { paso, repetida } = cola[i];
  const hecho = dada === null ? null : acierta(paso, dada);
  const contestar = (respuesta: string) => {
    if (dada !== null) return;
    setDada(respuesta);
    if (repetida) return;
    const bien = acierta(paso, respuesta);
    onContestada(paso, bien);
    if (!bien) setCola((c) => [...c, { paso, repetida: true }]);
  };
  const seguir = () => {
    if (i + 1 >= cola.length) return onFin();
    setDada(null);
    setI(i + 1);
  };
  return (
    <div className="voc-juego">
      <div className="voc-avance" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={cola.length} aria-valuenow={i}>
        <span style={{ width: `${(i / cola.length) * 100}%` }} />
      </div>
      <p className="silencio pequeno">{i + 1} of {cola.length}{repetida ? ' · Once more, so it sticks' : ''}</p>
      <div className="hoja voc-pregunta est-pregunta">
        <p className="silencio">{paso.titulo}</p>
        {paso.tipo === 'verdad' ? <Verdad key={i} p={paso} dada={dada} onContestar={contestar} /> : (
          <>
            {paso.tipo === 'escribir' && paso.frases && <p className="gra-parrafo" lang="en">{paso.frases.join(' ')}</p>}
            {paso.tipo === 'escribir' && paso.arriba && <p className="voc-frase" lang="en">{paso.arriba}</p>}
            {paso.tipo === 'escribir' && paso.clave && <p className="gra-clave" lang="en">{paso.clave}</p>}
            <Hueco frase={paso.frase} relleno={dada !== null ? buena(paso) : undefined} largo={paso.frase.length > 120} />
            {paso.tipo === 'elegir' ? (
              <div className={`voc-opciones${paso.opciones.some((o) => o.length > 18) ? ' gra-opciones' : ''}`}>
                {paso.opciones.map((o) => (
                  <button key={o} type="button" lang="en" className={`voc-opcion${dada !== null && acierta(paso, o) ? ' ok' : ''}${dada === o && !hecho ? ' ko' : ''}`} disabled={dada !== null} onClick={() => contestar(o)}>{o}</button>
                ))}
              </div>
            ) : <Escribir key={i} p={paso} hecho={hecho} onContestar={contestar} />}
          </>
        )}
      </div>
      {hecho !== null && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : paso.tipo === 'verdad' && dada?.startsWith(String(paso.verdadera)) ? `${buena(paso)} is right, but that sentence doesn’t prove it. In the exam, no evidence means no marks.` : <>It was <span lang="en">“{buena(paso)}”</span></>}</b>
          {paso.tipo === 'escribir' && paso.correctas.length > 1 && <span lang="en">Also right: {paso.correctas.slice(1).map((c) => `“${c}”`).join(', ')}</span>}
          <span lang="en">{paso.regla}</span>
          <AvisoJuego key={i} vista={{ juego: `examen-${juego}`, clave: `${paso.titulo} ${paso.frase}`, pregunta: paso.tipo === 'escribir' && paso.arriba ? `${paso.arriba} ${paso.clave}: ${paso.frase}` : `${paso.titulo}: ${fraseSuelta(paso)}`, opciones: paso.tipo === 'elegir' ? paso.opciones : undefined, buena: buena(paso), respuesta: dada ?? '' }} />
        </div>
      )}
      {hecho !== null && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}

function Hueco({ frase, relleno, largo }: { frase: string; relleno?: string; largo: boolean }) {
  const [antes, despues = ''] = frase.split('___');
  return <p className={largo ? 'gra-parrafo' : 'voc-frase'} lang="en">{antes}<span className={`gra-hueco${relleno ? ' lleno' : ''}`}>{relleno ?? '?'}</span>{despues}</p>;
}

function Escribir({ p, hecho, onContestar }: { p: Extract<Paso, { tipo: 'escribir' }>; hecho: boolean | null; onContestar: (r: string) => void }) {
  const [valor, setValor] = useState('');
  const campo = useRef<HTMLInputElement>(null);
  useEffect(() => { campo.current?.focus({ preventScroll: true }); }, []);
  const n = cuantas(valor);
  const fuera = p.limite && valor.trim() !== '' && (n < p.limite[0] || n > p.limite[1]);
  return (
    <form className="gra-reescribir for-escribir" onSubmit={(e) => { e.preventDefault(); if (valor.trim() && !fuera) onContestar(valor); }}>
      <input ref={campo} className={`campo${hecho === null ? '' : hecho ? ' voc-ok' : ' voc-ko'}`} lang="en" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={valor} readOnly={hecho !== null} onChange={(e) => setValor(e.target.value)} aria-label="Write your answer" placeholder={p.clave ? `use ${p.clave.toLowerCase()}` : p.limite ? '' : 'one word'} />
      {p.limite && <small className={fuera ? 'est-fuera' : 'silencio'}>{n} {n === 1 ? 'word' : 'words'}{fuera ? ` · it must be ${p.limite[0]}–${p.limite[1]}` : ''}</small>}
      {hecho === null && <button type="submit" className="btn" disabled={!valor.trim() || !!fuera}>Check</button>}
    </form>
  );
}

/** PAU: primero verdadero o falso; después, tocar la frase del texto que lo demuestra. */
function Verdad({ p, dada, onContestar }: { p: Extract<Paso, { tipo: 'verdad' }>; dada: string | null; onContestar: (r: string) => void }) {
  const [dice, setDice] = useState<'true' | 'false' | null>(null);
  const tocada = dada === null ? null : Number(dada.split(':')[1]);
  return (
    <>
      <p className="voc-frase" lang="en">{p.frase}</p>
      <div className="fila-botones voc-vf">
        {(['true', 'false'] as const).map((v) => (
          <button key={v} type="button" className={`btn${dice === v ? '' : ' sec'}`} disabled={dada !== null} aria-pressed={dice === v} onClick={() => setDice(v)}>{v.toUpperCase()}</button>
        ))}
      </div>
      <p className="silencio">{dice === null ? 'True or false?' : dada === null ? 'Now tap the sentence that proves it.' : ''}</p>
      <div className="est-texto" lang="en">
        {p.frases.map((f, n) => (
          <button key={n} type="button" disabled={dice === null || dada !== null} className={`est-frase${dada !== null && p.pruebas.includes(n) ? ' ok' : ''}${tocada === n && !p.pruebas.includes(n) ? ' ko' : ''}`} onClick={() => onContestar(`${dice}:${n}`)}>{f}</button>
        ))}
      </div>
    </>
  );
}

/** La tarjeta de la sala de juegos. */
export function TarjetaEstilo({ perfil, onEntrar }: { perfil: Perfil; onEntrar: () => void }) {
  if (import.meta.env.MODE === 'producto') return null;
  const e = ordenExamenes(perfil)[0];
  return (
    <section className="gra-tarjeta est-tarjeta" aria-label="Exam style">
      <h2>Exam style</h2>
      <p>{JUEGOS_EXAMEN[e].map((j) => j.titulo).join(', ')}: shaped like your {NOMBRE_EXAMEN[e]}.</p>
      <button type="button" className="btn" onClick={onEntrar}>Practise like the exam</button>
    </section>
  );
}
