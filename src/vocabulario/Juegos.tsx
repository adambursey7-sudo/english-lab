// Los juegos de vocabulario. `Serie` pasa preguntas sueltas una a una (la ronda del día y siete de los juegos) y vuelve
// a sacar al final las falladas; `Emparejar`, `Parejas`, `Contrarreloj`, `Escalada`, `Verdad`, `Adivina`, `Grupos` y `Lluvia` van a su aire. Todos avisan palabra a palabra
// con `onPalabra` (solo la primera vez que se contesta) y terminan con `onFin`.

import { AvisoJuego } from '../componentes/AvisoJuego';
import { opcionesFrase, respuesta } from './formas';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { callar, decir } from './audio';
import { usoConector } from './conectores';
import { vecinas, type Ficha, type Lista } from './datos';
import {
  aciertaEscrita, aciertaFormas, barajar, caeSola, CAMPAMENTOS, cartaVerdad, cercania, CIMA, colorear, enTablero, FALLOS_GRUPOS, gotaAcertada, INTENTOS_ADIVINA, montarGrupos, POR_GRUPO, ritmoLluvia, VIDAS_LLUVIA, distractores, type Color, empezarEscalada, fraseConHueco, fraseEntera, fraseSinPreposicion, opcionesFamilia, opcionesPhrasal, pistaAdivina, mismaTraduccion,
  opcionesFormas, opcionesPreposicion, pasoEscalada, tapada, verForma, piezasPhrasal, preposicionesDe, primera, type JuegoSuelto, type Paso,
} from './motor';

/** La lista que se está jugando: en una lista aparte (verbos irregulares) las opciones falsas salen de ella. */
export const ListaEnJuego = createContext<Lista | undefined>(undefined);
const useVecinas = () => {
  const lista = useContext(ListaEnJuego);
  return useCallback((p: Ficha) => vecinas(p, undefined, lista), [lista]);
};

interface Avisos {
  onPalabra: (p: Ficha, bien: boolean) => void;
  onFin: () => void;
}

function BotonesOir({ p }: { p: Ficha }) {
  return (
    <span className="voc-oir">
      <button type="button" className="btn chico sec" onClick={() => decir(p)}>Listen</button>
      <button type="button" className="btn chico sec" onClick={() => decir(p, true)}>Slower</button>
    </span>
  );
}

const ENUNCIADO: Record<JuegoSuelto, string> = {
  tarjetas: 'What does it mean? Think, then flip the card.',
  dictado: 'Write it in English',
  escuchar: 'Which word did you hear?',
  completar: 'What is missing from the sentence?',
  preposicion: 'Which preposition goes here?',
  phrasal: 'Build the phrasal verb',
  familias: 'Which word from the family fits?',
  formas: 'Write the past and the past participle',
};

// ---- Preguntas sueltas, una detrás de otra ----

export function Serie({ pasos, onPalabra, onFin }: Avisos & { pasos: Paso[] }) {
  const [cola, setCola] = useState<(Paso & { repetida?: boolean })[]>(pasos);
  const [i, setI] = useState(0);
  const [hecho, setHecho] = useState<boolean | null>(null);
  const [dada, setDada] = useState<Dada>({});
  const paso = cola[i];
  useEffect(() => callar, []);
  const contestar = (bien: boolean, d: Dada = {}) => {
    if (hecho !== null) return;
    setHecho(bien);
    setDada(d);
    if (!paso.repetida) {
      onPalabra(paso.p, bien);
      if (!bien) setCola((c) => [...c, { ...paso, repetida: true }]);
    }
  };
  const seguir = () => {
    if (i + 1 >= cola.length) return onFin();
    setHecho(null);
    setI(i + 1);
  };
  const { p, juego } = paso;
  const buena = juego === 'completar' ? (p.formas ? tapada(p) : respuesta(p)) : juego === 'formas' && p.formas ? p.formas.map(verForma).join(', ') : p.dice;
  return (
    <div className="voc-juego">
      <div className="voc-avance" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={cola.length} aria-valuenow={i}>
        <span style={{ width: `${(i / cola.length) * 100}%` }} />
      </div>
      <p className="silencio pequeno">{i + 1} of {cola.length}{paso.repetida ? ' · Once more, so it sticks' : ''}</p>
      <Pregunta key={i} p={p} juego={juego} hecho={hecho} onContestar={contestar} onSeguir={seguir} />
      {hecho !== null && juego !== 'tarjetas' && (
        <div className={`voc-respuesta ${hecho ? 'ok' : 'ko'}`} role="status">
          <b>{hecho ? 'Correct!' : <>It was <span lang="en">“{buena}”</span></>}</b>
          <span><span lang="en">{p.formas ? [p.dice, ...p.formas.map(verForma)].join(' → ') : p.dice}</span>: {p.es}</span>
          <span className="voc-ejemplo" lang="en">{fraseEntera(p)}</span>
          {usoConector(p.id) && <small lang="en">{usoConector(p.id)}</small>}
          <BotonesOir p={p} />
          <AvisoJuego key={i} vista={{ juego, clave: p.id, pregunta: `${ENUNCIADO[juego]} ${juego === 'completar' || juego === 'familias' || juego === 'preposicion' ? p.frase : ''} (${p.es})`, buena, ...dada }} />
        </div>
      )}
      {hecho !== null && juego !== 'tarjetas' && <button type="button" className="btn" autoFocus onClick={seguir}>{i + 1 >= cola.length ? 'Finish' : 'Next'}</button>}
    </div>
  );
}

/** Lo que se ofrecía y lo que se contestó, para el aviso de error. */
interface Dada { opciones?: readonly string[]; respuesta?: string }

interface PropsPregunta { p: Ficha; juego: JuegoSuelto; hecho: boolean | null; onContestar: (bien: boolean, dada?: Dada) => void; onSeguir: () => void }

function Pregunta({ p, juego, hecho, onContestar, onSeguir }: PropsPregunta) {
  const alAire = juego === 'tarjetas' || juego === 'escuchar' || juego === 'dictado';
  useEffect(() => { if (alAire) decir(p); else callar(); }, [p, alAire]);
  const contestar = (bien: boolean, dada?: Dada) => { if (!alAire) decir(p); onContestar(bien, dada); };
  return (
    <div className="hoja voc-pregunta">
      <p className="silencio">{ENUNCIADO[juego]}</p>
      {juego === 'tarjetas' && <Tarjeta p={p} onContestar={(bien) => { onContestar(bien); }} hecho={hecho} onSeguir={onSeguir} />}
      {juego === 'dictado' && <Escribir p={p} hecho={hecho} onContestar={contestar} />}
      {juego === 'phrasal' && <Montar p={p} hecho={hecho} onContestar={contestar} />}
      {juego === 'formas' && <TresFormas p={p} hecho={hecho} onContestar={contestar} />}
      {(juego === 'escuchar' || juego === 'completar' || juego === 'preposicion' || juego === 'familias') && <Elegir p={p} juego={juego} hecho={hecho} onContestar={contestar} />}
    </div>
  );
}

function Tarjeta({ p, hecho, onContestar, onSeguir }: Omit<PropsPregunta, 'juego'>) {
  const [vuelta, setVuelta] = useState(false);
  // Aquí contesta él mismo: no hay nada que enseñar después, así que pasa a la siguiente.
  useEffect(() => { if (hecho !== null) onSeguir(); }, [hecho]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <p className="voc-grande" lang="en">{p.dice}</p>
      <BotonesOir p={p} />
      {vuelta ? (
        <>
          <p className="voc-significado">{p.es}</p>
          <p className="silencio" lang="en">{p.def}</p>
          <p className="voc-ejemplo" lang="en">{fraseEntera(p)}</p>
          <div className="fila-botones">
            <button type="button" className="btn sec" onClick={() => onContestar(false)}>I didn't know it</button>
            <button type="button" className="btn" onClick={() => onContestar(true)}>I knew it</button>
          </div>
        </>
      ) : <button type="button" className="btn" autoFocus onClick={() => setVuelta(true)}>Flip the card</button>}
    </>
  );
}

function Escribir({ p, hecho, onContestar }: Omit<PropsPregunta, 'juego' | 'onSeguir'>) {
  const [valor, setValor] = useState('');
  return (
    <form className="voc-escribir" onSubmit={(e) => { e.preventDefault(); if (valor.trim() && hecho === null) onContestar(aciertaEscrita(p, valor), { respuesta: valor }); }}>
      <p className="voc-significado">{p.es}</p>
      <BotonesOir p={p} />
      <input className={`campo${hecho === null ? '' : hecho ? ' voc-ok' : ' voc-ko'}`} lang="en" autoFocus autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={valor} readOnly={hecho !== null} onChange={(e) => setValor(e.target.value)} aria-label="Type the word in English" placeholder="Type what you hear" />
      {hecho === null && <button type="submit" className="btn" disabled={!valor.trim()}>Check</button>}
    </form>
  );
}

function Elegir({ p, juego, hecho, onContestar }: Omit<PropsPregunta, 'onSeguir'>) {
  const [elegida, setElegida] = useState<string | null>(null);
  const vecinasDe = useVecinas();
  const opciones = useMemo(() => {
    if (juego === 'preposicion') return opcionesPreposicion(p).opciones;
    if (juego === 'familias') return opcionesFamilia(p);
    // Un verbo irregular en su frase: se elige la forma que va (went), no el verbo.
    if (juego === 'completar' && p.formas) return opcionesFormas(p);
    if (juego === 'completar') return opcionesFrase(p, undefined, vecinasDe(p));
    return barajar([p, ...distractores(p, vecinasDe(p), undefined, true)]).map((q) => q.dice);
  }, [p, juego, vecinasDe]);
  const vale = (o: string) => (juego === 'preposicion' ? preposicionesDe(p).includes(o) : juego === 'completar' ? o === (p.formas ? tapada(p) : respuesta(p)) : o === p.dice);
  return (
    <>
      {juego === 'escuchar' ? <BotonesOir p={p} /> : (
        <>
          <p className="voc-frase" lang="en">{juego === 'preposicion' ? fraseSinPreposicion(p) : fraseConHueco(p)}</p>
          <p className="silencio">{primera(p)}</p>
        </>
      )}
      <div className="voc-opciones">
        {opciones.map((o) => (
          <button key={o} type="button" lang="en" className={`voc-opcion${hecho !== null && vale(o) ? ' ok' : ''}${elegida === o && !vale(o) ? ' ko' : ''}`} disabled={hecho !== null} onClick={() => { setElegida(o); onContestar(vale(o), { opciones, respuesta: o }); }}>{o}</button>
        ))}
      </div>
    </>
  );
}

function Montar({ p, hecho, onContestar }: Omit<PropsPregunta, 'juego' | 'onSeguir'>) {
  const buena = piezasPhrasal(p);
  const { verbos, particulas } = useMemo(() => opcionesPhrasal(p), [p]);
  const [verbo, setVerbo] = useState<string | null>(null);
  const [particula, setParticula] = useState<string | null>(null);
  const elegir = (v: string | null, x: string | null) => {
    setVerbo(v);
    setParticula(x);
    if (v && x) onContestar(v === buena.verbo && x === buena.particula, { opciones: [...verbos, ...particulas], respuesta: `${v} ${x}` });
  };
  const pieza = (texto: string, suya: boolean, marcada: boolean, alTocar: () => void) => (
    <button key={texto} type="button" lang="en" aria-pressed={marcada} disabled={hecho !== null} onClick={alTocar} className={`voc-opcion${hecho !== null && suya ? ' ok' : ''}${hecho !== null && marcada && !suya ? ' ko' : ''}`}>{texto}</button>
  );
  return (
    <>
      <p className="voc-significado">{p.es}</p>
      <p className="voc-montado" lang="en" aria-live="polite">{verbo ?? '…'} {particula ?? '…'}</p>
      <div className="voc-dos">
        <div className="voc-columna" role="group" aria-label="Verb">{verbos.map((v) => pieza(v, v === buena.verbo, v === verbo, () => elegir(v, particula)))}</div>
        <div className="voc-columna" role="group" aria-label="Particle">{particulas.map((x) => pieza(x, x === buena.particula, x === particula, () => elegir(verbo, x)))}</div>
      </div>
    </>
  );
}

/** Three forms: se ve el verbo y se escriben el pasado y el participio. Bien solo si están bien los dos. */
function TresFormas({ p, hecho, onContestar }: Omit<PropsPregunta, 'juego' | 'onSeguir'>) {
  const [pasado, setPasado] = useState('');
  const [participio, setParticipio] = useState('');
  const [nota, setNota] = useState<{ pasado: boolean; participio: boolean } | null>(null);
  const listo = pasado.trim() !== '' && participio.trim() !== '';
  const clase = (bien: boolean | undefined) => `campo${bien === undefined ? '' : bien ? ' voc-ok' : ' voc-ko'}`;
  const comprobar = () => {
    if (!listo || hecho !== null) return;
    const n = aciertaFormas(p, pasado, participio);
    setNota(n);
    onContestar(n.pasado && n.participio, { respuesta: `${pasado}, ${participio}` });
  };
  const campo = (valor: string, cambiar: (v: string) => void, bien: boolean | undefined, etiqueta: string, foco: boolean) => (
    <input className={clase(bien)} lang="en" autoFocus={foco} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} value={valor} readOnly={hecho !== null} onChange={(e) => cambiar(e.target.value)} aria-label={etiqueta} placeholder={etiqueta} />
  );
  return (
    <form className="voc-escribir" onSubmit={(e) => { e.preventDefault(); comprobar(); }}>
      <p className="voc-grande" lang="en">{p.dice}</p>
      <p className="voc-significado">{primera(p)}</p>
      <div className="voc-formas">
        {campo(pasado, setPasado, nota?.pasado, 'Past simple', true)}
        {campo(participio, setParticipio, nota?.participio, 'Past participle', false)}
      </div>
      {hecho === null && <button type="submit" className="btn" disabled={!listo}>Check</button>}
    </form>
  );
}

/** Llama a `f` dentro de un rato, salvo que antes se salga del juego. */
function useLuego() {
  const relojes = useRef<number[]>([]);
  useEffect(() => () => { relojes.current.forEach((r) => window.clearTimeout(r)); callar(); }, []);
  return (f: () => void, ms: number) => { relojes.current.push(window.setTimeout(f, ms)); };
}

// ---- Emparejar, contra el reloj ----

export function Emparejar({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const derecha = useMemo(() => barajar(palabras), [palabras]);
  const [elegida, setElegida] = useState<{ id: string; lado: 'en' | 'es' } | null>(null);
  const [hechas, setHechas] = useState<string[]>([]);
  const [mal, setMal] = useState<string[]>([]);
  const [segundos, setSegundos] = useState(0);
  const falladas = useRef(new Set<string>());
  const luego = useLuego();
  const acabado = hechas.length === palabras.length;
  useEffect(() => {
    if (acabado) return;
    const r = window.setInterval(() => setSegundos((s) => s + 1), 1000);
    return () => window.clearInterval(r);
  }, [acabado]);
  const tocar = (p: Ficha, lado: 'en' | 'es') => {
    if (lado === 'en') decir(p);
    if (!elegida || elegida.lado === lado) return setElegida({ id: p.id, lado });
    setElegida(null);
    const inglesa = palabras.find((q) => q.id === (lado === 'en' ? p.id : elegida.id))!;
    if (elegida.id === p.id) {
      if (!falladas.current.has(p.id)) onPalabra(inglesa, true);
      setHechas((h) => [...h, p.id]);
    } else {
      // La que no se sabía es la inglesa que tenía delante.
      if (!falladas.current.has(inglesa.id)) onPalabra(inglesa, false);
      falladas.current.add(inglesa.id);
      setSegundos((s) => s + 1);
      setMal([`${elegida.lado}-${elegida.id}`, `${lado}-${p.id}`]);
      luego(() => setMal([]), 450);
    }
  };
  const boton = (p: Ficha, lado: 'en' | 'es') => (
    <button key={p.id} type="button" lang={lado} disabled={hechas.includes(p.id)} aria-pressed={elegida?.id === p.id && elegida.lado === lado} className={`voc-opcion${hechas.includes(p.id) ? ' ok' : ''}${mal.includes(`${lado}-${p.id}`) ? ' ko' : ''}`} onClick={() => tocar(p, lado)}>{lado === 'en' ? p.dice : primera(p)}</button>
  );
  return (
    <div className="voc-juego">
      <div className="voc-marcador"><span>Match each word with its meaning</span><b>{segundos} s</b></div>
      <div className="voc-dos">
        <div className="voc-columna">{palabras.map((p) => boton(p, 'en'))}</div>
        <div className="voc-columna">{derecha.map((p) => boton(p, 'es'))}</div>
      </div>
      {acabado ? (
        <>
          <p className="voc-respuesta ok" role="status"><b>Done in {segundos} seconds</b></p>
          <button type="button" className="btn" autoFocus onClick={onFin}>Finish</button>
        </>
      ) : <p className="silencio pequeno">Each mistake adds one second.</p>}
    </div>
  );
}

// ---- Parejas (cartas boca abajo) ----

export function Parejas({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const cartas = useMemo(() => barajar(palabras.flatMap((p) => [{ clave: `en-${p.id}`, p, en: true }, { clave: `es-${p.id}`, p, en: false }])), [palabras]);
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [hechas, setHechas] = useState<string[]>([]);
  const vistas = useRef(new Set<string>());
  const falladas = useRef(new Set<string>());
  const luego = useLuego();
  const tocar = (c: (typeof cartas)[number]) => {
    if (abiertas.length === 2 || abiertas.includes(c.clave) || hechas.includes(c.p.id)) return;
    if (c.en) decir(c.p);
    const ahora = [...abiertas, c.clave];
    setAbiertas(ahora);
    if (ahora.length === 2) {
      const a = cartas.find((x) => x.clave === ahora[0])!;
      if (a.p.id === c.p.id) {
        if (!falladas.current.has(c.p.id)) onPalabra(c.p, true);
        setHechas((h) => [...h, c.p.id]);
        setAbiertas([]);
      } else {
        // Solo es fallo si ya había visto la pareja de la primera carta y aun así levantó otra: lo demás es suerte.
        if (vistas.current.has(`${a.en ? 'es' : 'en'}-${a.p.id}`) && !falladas.current.has(a.p.id)) {
          falladas.current.add(a.p.id);
          onPalabra(a.p, false);
        }
        luego(() => setAbiertas([]), 1100);
      }
    }
    vistas.current.add(c.clave);
  };
  return (
    <div className="voc-juego">
      <p className="silencio">Find each word and its translation.</p>
      <div className="voc-cartas">
        {cartas.map((c, k) => {
          const visible = abiertas.includes(c.clave) || hechas.includes(c.p.id);
          return <button key={c.clave} type="button" className={`voc-carta${visible ? ' abierta' : ''}${hechas.includes(c.p.id) ? ' ok' : ''}`} lang={visible && c.en ? 'en' : undefined} aria-label={visible ? undefined : `Card ${k + 1}, face down`} onClick={() => tocar(c)}>{visible ? (c.en ? c.p.dice : primera(c.p)) : '?'}</button>;
        })}
      </div>
      {hechas.length === palabras.length && <button type="button" className="btn" autoFocus onClick={onFin}>Finish</button>}
    </div>
  );
}

// ---- Contrarreloj ----

const SEGUNDOS = 60;

const claveRecord = (perfilId: string) => `english-lab.record-contrarreloj:${perfilId}`;
function leerRecord(perfilId?: string): number {
  if (!perfilId) return 0;
  try { return Math.max(0, Number(localStorage.getItem(claveRecord(perfilId))) || 0); } catch { return 0; }
}

/** La pista: el corredor avanza con cada acierto y la otra marca es su mejor minuto hasta hoy. */
function Pista({ aciertos, record }: { aciertos: number; record: number }) {
  const largo = Math.max(10, record, aciertos) + 2;
  const sitio = (n: number) => `calc(${(n / largo) * 100}% - ${(n / largo) * 34}px)`;
  return (
    <div className="voc-carrera" role="img" aria-label={record ? `You: ${aciertos}. Your best: ${record}` : `You: ${aciertos}`}>
      <div className="carril"><span className="corredor yo" style={{ left: sitio(aciertos) }}>You</span></div>
      <div className="carril">{record > 0 ? <span className="corredor mejor" style={{ left: sitio(record) }}>Best</span> : <small>First race: set your best!</small>}</div>
    </div>
  );
}

export function Contrarreloj({ palabras, perfilId, onPalabra, onFin }: Avisos & { palabras: Ficha[]; perfilId?: string }) {
  const vecinasDe = useVecinas();
  const [i, setI] = useState(0);
  const [quedan, setQuedan] = useState(SEGUNDOS);
  const [aciertos, setAciertos] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [record] = useState(() => leerRecord(perfilId));
  const luego = useLuego();
  const p = palabras[i];
  const acabado = quedan <= 0 || !p;
  useEffect(() => {
    if (acabado && perfilId && aciertos > record) try { localStorage.setItem(claveRecord(perfilId), String(aciertos)); } catch { /* sin sitio: no pasa nada */ }
  }, [acabado]); // eslint-disable-line react-hooks/exhaustive-deps
  // Con la hora de final, no restando de uno en uno: si el móvil se duerme, el reloj sigue siendo verdad.
  useEffect(() => {
    const fin = Date.now() + SEGUNDOS * 1000;
    const r = window.setInterval(() => setQuedan(Math.max(0, Math.ceil((fin - Date.now()) / 1000))), 250);
    return () => window.clearInterval(r);
  }, []);
  const opciones = useMemo(() => (p ? barajar([p, ...distractores(p, vecinasDe(p))]) : []), [p, vecinasDe]);
  if (acabado) {
    return (
      <div className="voc-juego">
        <p className="voc-respuesta ok" role="status"><b>{palabras[i] ? 'Time is up!' : aciertos === palabras.length ? 'You did them all!' : 'No words left!'}</b><span>{aciertos} right {aciertos === 1 ? 'answer' : 'answers'} in one minute{aciertos > record && record > 0 ? '. New best!' : record > 0 ? `. Your best: ${record}` : ''}</span></p>
        <Pista aciertos={aciertos} record={record} />
        <button type="button" className="btn" autoFocus onClick={onFin}>See how you did</button>
      </div>
    );
  }
  const elegir = (q: Ficha) => {
    const bien = q.id === p.id;
    setElegida(q.id);
    onPalabra(p, bien);
    if (bien) setAciertos((a) => a + 1);
    // Al fallar se queda un momento más, para que dé tiempo a ver la buena.
    luego(() => { setElegida(null); setI((n) => n + 1); }, bien ? 220 : 1000);
  };
  return (
    <div className="voc-juego">
      <div className="voc-marcador"><span>{aciertos} right</span><b className={quedan <= 10 ? 'poco' : ''}>{quedan} s</b></div>
      <Pista aciertos={aciertos} record={record} />
      <div className="hoja voc-pregunta">
        <p className="voc-significado">{primera(p)}</p>
        <div className="voc-opciones">
          {opciones.map((q) => (
            <button key={q.id} type="button" lang="en" disabled={elegida !== null} className={`voc-opcion${elegida !== null && q.id === p.id ? ' ok' : ''}${elegida === q.id && q.id !== p.id ? ' ko' : ''}`} onClick={() => elegir(q)}>{q.dice}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- La escalada ----

/** Por dónde sube: un punto por cada 100 metros, de la salida a la cima. */
const RUTA: [number, number][] = [[48, 190], [84, 176], [116, 162], [150, 150], [184, 136], [176, 114], [204, 100], [232, 86], [222, 64], [242, 44], [246, 26]];
const FIGURA = 'M0 -10V-3M0 -3l-5 6M0 -3l5 6M-6 -10L6 -6';

// El dibujo sigue por los lados más allá del marco: en una pantalla ancha se ve más paisaje, no una montaña cortada.
function Montana({ altura, campamento }: { altura: number; campamento: number }) {
  const [x, y] = RUTA[altura];
  return (
    <svg className="voc-monte" viewBox="0 0 360 200" preserveAspectRatio="xMidYMax meet" role="img" aria-label={`Mountain: you are at ${altura * 100} of ${CIMA * 100} metres`}>
      <circle cx="52" cy="40" r="16" fill="#f3d27c" />
      <path d="M-400 200V186L-40 180 60 96 120 150 190 80 300 170 420 110 760 186V200Z" fill="#8fa98a" />
      <path d="M-400 200V192L40 186 130 140 250 22 340 150 760 190V200Z" fill="#46683a" />
      <path d="M250 22 205 66 224 59 237 72 253 58 268 70 281 66Z" fill="#fffaf0" />
      <polyline points={RUTA.map((r) => r.join()).join(' ')} fill="none" stroke="#d2dfbd" strokeWidth="2.5" strokeDasharray="4 5" />
      {CAMPAMENTOS.map((k) => <path key={k} d={`M${RUTA[k][0] + 8} ${RUTA[k][1] + 5}l11 -17 11 17z`} fill={campamento >= k ? '#f3d27c' : '#b4472b'} stroke="#26321f" strokeWidth="1.5" strokeLinejoin="round" />)}
      <path d="M254 27V2l16 6-16 6" fill="#b4472b" stroke="#b4472b" strokeWidth="2" strokeLinejoin="round" />
      <g className="voc-montanero" style={{ transform: `translate(${x}px, ${y}px)` }}>
        <path d={FIGURA} fill="none" stroke="#26321f" strokeWidth="6.5" strokeLinecap="round" />
        <path d={FIGURA} fill="none" stroke="#f3d27c" strokeWidth="3.5" strokeLinecap="round" />
        <circle cy="-15" r="5" fill="#fffaf0" stroke="#26321f" strokeWidth="1.5" />
      </g>
    </svg>
  );
}

export function Escalada({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const vecinasDe = useVecinas();
  const [e, setE] = useState(() => empezarEscalada(palabras));
  const [p, setP] = useState(palabras[0]);
  const [elegida, setElegida] = useState<string | null>(null);
  const [aviso, setAviso] = useState<ReactNode>('Each right answer climbs 100 metres. Camps keep your height safe.');
  const [preguntas, setPreguntas] = useState(0);
  const contestadas = useRef(new Set<string>());
  const luego = useLuego();
  const opciones = useMemo(() => barajar([p, ...distractores(p, vecinasDe(p))]), [p, vecinasDe]);
  if (e.altura >= CIMA && elegida === null) {
    return (
      <div className="voc-juego">
        <Montana {...e} />
        <p className="voc-respuesta ok" role="status"><b>Summit! {CIMA * 100} metres</b><span>You made it in {preguntas} questions.</span></p>
        <button type="button" className="btn" autoFocus onClick={onFin}>See how you did</button>
      </div>
    );
  }
  const elegir = (q: Ficha) => {
    const bien = q.id === p.id;
    const sigue = pasoEscalada(e, bien);
    decir(p);
    // Como en los demás juegos, para el repaso y los puntos solo cuenta la primera vez que sale cada palabra.
    if (!contestadas.current.has(p.id)) { contestadas.current.add(p.id); onPalabra(p, bien); }
    setElegida(q.id);
    setPreguntas((n) => n + 1);
    setE(sigue);
    if (bien) setAviso(sigue.altura >= CIMA ? 'Summit!' : sigue.campamento > e.campamento ? 'Camp reached: you can’t fall below here now.' : 'Correct: 100 metres higher.');
    else setAviso(<>It was <span lang="en">“{p.dice}”</span>: {primera(p)}. {sigue.altura < e.altura ? 'You slip down 100 metres.' : e.altura === 0 ? 'You are still at the start.' : 'Your camp holds you: you don’t slip.'}</>);
    // Al fallar se queda un momento más, para que dé tiempo a ver la buena.
    luego(() => { setElegida(null); setP(sigue.cola[0]); }, bien ? 500 : 1300);
  };
  const meta = CAMPAMENTOS.find((k) => k > e.altura);
  return (
    <div className="voc-juego">
      <div className="voc-marcador"><span>{meta ? `Next camp: ${meta * 100} m` : `Summit: ${CIMA * 100} m`}</span><b>{e.altura * 100} m</b></div>
      <Montana {...e} />
      <p className="silencio pequeno voc-aviso" aria-live="polite">{aviso}</p>
      <div className="hoja voc-pregunta">
        <p className="voc-significado">{primera(p)}</p>
        <div className="voc-opciones">
          {opciones.map((q) => (
            <button key={q.id} type="button" lang="en" disabled={elegida !== null} className={`voc-opcion${elegida !== null && q.id === p.id ? ' ok' : ''}${elegida === q.id && q.id !== p.id ? ' ko' : ''}`} onClick={() => elegir(q)}>{q.dice}</button>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---- True or false ----

export function Verdad({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const vecinasDe = useVecinas();
  const [i, setI] = useState(0);
  const [racha, setRacha] = useState(0);
  const [mejor, setMejor] = useState(0);
  const [aciertos, setAciertos] = useState(0);
  const [dijo, setDijo] = useState<boolean | null>(null);
  const luego = useLuego();
  const p = palabras[i];
  const carta = useMemo(() => (p ? cartaVerdad(p, undefined, vecinasDe(p)) : null), [p, vecinasDe]);
  if (!p || !carta) {
    return (
      <div className="voc-juego">
        <p className="voc-respuesta ok" role="status"><b>{aciertos} of {palabras.length} right</b><span>Best streak: {mejor}</span></p>
        <button type="button" className="btn" autoFocus onClick={onFin}>See how you did</button>
      </div>
    );
  }
  const bien = dijo !== null && dijo === carta.verdad;
  const contestar = (si: boolean) => {
    if (dijo !== null) return;
    const ok = si === carta.verdad;
    setDijo(si);
    decir(p);
    onPalabra(p, ok);
    if (ok) { setAciertos((a) => a + 1); setRacha((r) => { setMejor((m) => Math.max(m, r + 1)); return r + 1; }); } else setRacha(0);
    // Al fallar se queda un momento más, para que dé tiempo a leer la buena.
    luego(() => { setDijo(null); setI((n) => n + 1); }, ok ? 650 : 1800);
  };
  return (
    <div className="voc-juego">
      <div className="voc-marcador"><span>{i + 1} of {palabras.length}</span><b>{racha > 0 ? `🔥 ${racha}` : 'Streak: 0'}</b></div>
      <div className={`hoja voc-pregunta voc-verdad${dijo === null ? '' : bien ? ' ok' : ' ko'}`}>
        <p className="voc-grande" lang="en">{p.dice}</p>
        <p className="voc-significado">= {carta.es}</p>
        <p className="silencio" aria-live="polite">
          {dijo === null ? 'Does the word match the meaning?' : bien ? 'Correct!' : <>Wrong: <span lang="en">{p.dice}</span> = {primera(p)}</>}
        </p>
      </div>
      <div className="fila-botones voc-vf">
        <button type="button" className="btn sec voc-falso" disabled={dijo !== null} onClick={() => contestar(false)}>✗ False</button>
        <button type="button" className="btn voc-cierto" disabled={dijo !== null} onClick={() => contestar(true)}>✓ True</button>
      </div>
    </div>
  );
}

// ---- Guess the word ----

const TECLADO = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
const PESO: Record<Color, number> = { no: 1, otra: 2, bien: 3 };

export function Adivina({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const [i, setI] = useState(0);
  const [intentos, setIntentos] = useState<string[]>([]);
  const [actual, setActual] = useState('');
  const [aviso, setAviso] = useState('');
  const p = palabras[i];
  const objetivo = p.dice.toLowerCase();
  const pista = useMemo(() => pistaAdivina(p), [p]);
  // Otra palabra que se traduce igual y tiene las mismas letras también vale: el alumno no tenía forma de distinguirlas.
  const otras = useMemo(() => mismaTraduccion(p).map((q) => q.dice.toLowerCase()).filter((d) => d.length === objetivo.length && d !== objetivo), [p, objetivo]);
  const vale = (x: string | undefined) => x !== undefined && (x === objetivo || otras.includes(x));
  const acertada = vale(intentos.at(-1));
  const acabada = acertada || intentos.length >= INTENTOS_ADIVINA;
  const ultima = i + 1 >= palabras.length;
  // El mejor color que ha salido de cada letra, para pintar el teclado.
  const teclas = useMemo(() => {
    const m: Record<string, Color> = {};
    for (const x of intentos) colorear(objetivo, x).forEach((c, k) => { if (!m[x[k]] || PESO[c] > PESO[m[x[k]]]) m[x[k]] = c; });
    return m;
  }, [intentos, objetivo]);
  const pulsar = (k: string) => {
    if (acabada) return;
    setAviso('');
    if (k === 'borrar') return setActual((a) => a.slice(0, -1));
    if (k === 'enter') {
      if (actual.length < objetivo.length) return setAviso(`The word has ${objetivo.length} letters.`);
      const todos = [...intentos, actual];
      setIntentos(todos);
      setActual('');
      if (vale(actual) || todos.length >= INTENTOS_ADIVINA) { decir(p); onPalabra(p, vale(actual)); }
      return;
    }
    if (/^[a-z]$/.test(k)) setActual((a) => (a.length < objetivo.length ? a + k : a));
  };
  // También con el teclado del ordenador.
  const ref = useRef(pulsar);
  ref.current = pulsar;
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key === 'Backspace' ? 'borrar' : e.key === 'Enter' ? 'enter' : e.key.toLowerCase();
      if (k === 'borrar' || k === 'enter' || /^[a-z]$/.test(k)) { if (k === 'enter' && (e.target as HTMLElement).tagName === 'BUTTON') return; e.preventDefault(); ref.current(k); }
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, []);
  useEffect(() => callar, []);
  const seguir = () => {
    if (ultima) return onFin();
    setIntentos([]);
    setActual('');
    setI(i + 1);
  };
  const filas = Array.from({ length: INTENTOS_ADIVINA }, (_, f) => intentos[f] ?? (f === intentos.length ? actual : ''));
  return (
    <div className="voc-juego">
      <div className="voc-marcador"><span>Word {i + 1} of {palabras.length}</span><b>{Math.min(intentos.length + (acabada ? 0 : 1), INTENTOS_ADIVINA)}/{INTENTOS_ADIVINA}</b></div>
      <p className="voc-significado voc-pista">{primera(p)}</p>
      {pista && <p className="silencio pequeno voc-pista-def"><span>Hint: </span><span lang="en">{pista}</span></p>}
      <div className="voc-rejilla" role="grid" aria-label={`${objetivo.length} letters`} style={{ ['--letras' as string]: objetivo.length }}>
        {filas.map((x, f) => {
          const colores = intentos[f] ? colorear(objetivo, intentos[f]) : [];
          return (
            <div key={f} className="voc-fila-letras" role="row">
              {Array.from({ length: objetivo.length }, (_, k) => <span key={k} role="gridcell" className={`voc-letra${colores[k] ? ` ${colores[k]}` : ''}`}>{x[k] ?? ''}</span>)}
            </div>
          );
        })}
      </div>
      {acabada ? (
        <>
          <div className={`voc-respuesta ${acertada ? 'ok' : 'ko'}`} role="status">
            <b>{acertada ? (intentos.at(-1) !== objetivo ? <>That works too! We were thinking of <span lang="en">“{p.dice}”</span></> : intentos.length === 1 ? 'First try!' : `Got it in ${intentos.length} tries!`) : <>It was <span lang="en">“{p.dice}”</span></>}</b>
            <span><span lang="en">{p.dice}</span>: {p.es}</span>
            <span className="voc-ejemplo" lang="en">{fraseEntera(p)}</span>
            <BotonesOir p={p} />
          </div>
          <button type="button" className="btn" autoFocus onClick={seguir}>{ultima ? 'Finish' : 'Next word'}</button>
        </>
      ) : (
        <>
          <p className="silencio pequeno" aria-live="polite">{aviso || 'Green: right place · Yellow: in the word, wrong place · Grey: not in the word'}</p>
          <div className="voc-teclado">
            {TECLADO.map((fila, n) => (
              <div key={fila}>
                {/* Las teclas no se quedan con el foco: si no, un Enter del teclado del ordenador volvería a pulsar la última. */}
                {n === 2 && <button type="button" className="ancha" onMouseDown={(e) => e.preventDefault()} onClick={() => pulsar('enter')}>Enter</button>}
                {[...fila].map((k) => <button key={k} type="button" className={teclas[k] ?? ''} onMouseDown={(e) => e.preventDefault()} onClick={() => pulsar(k)}>{k}</button>)}
                {n === 2 && <button type="button" className="ancha" aria-label="Delete" onMouseDown={(e) => e.preventDefault()} onClick={() => pulsar('borrar')}>⌫</button>}
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ---- Four groups ----

export function Grupos({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const [tablero] = useState(() => montarGrupos(palabras));
  const [orden, setOrden] = useState(() => barajar(tablero?.grupos.flatMap((g) => g.palabras) ?? []));
  const [elegidas, setElegidas] = useState<Ficha[]>([]);
  const [resueltos, setResueltos] = useState<number[]>([]);
  const [fallos, setFallos] = useState(0);
  const [aviso, setAviso] = useState('');
  const [mal, setMal] = useState(false);
  // Las que han estado en un intento fallado no cuentan como sabidas, aunque luego salga su grupo.
  const dudosas = useRef(new Set<string>());
  const probados = useRef(new Set<string>());
  const luego = useLuego();
  if (!tablero) {
    return (
      <div className="voc-juego">
        <p className="voc-respuesta ko" role="status"><b>Not enough words in this list for four groups.</b></p>
        <button type="button" className="btn" autoFocus onClick={onFin}>Back</button>
      </div>
    );
  }
  const { grupos } = tablero;
  const perdido = fallos >= FALLOS_GRUPOS;
  const acabado = perdido || resueltos.length === grupos.length;
  const resuelto = (p: Ficha) => resueltos.some((k) => grupos[k].palabras.includes(p));
  const tocar = (p: Ficha) => {
    if (acabado) return;
    setAviso('');
    if (elegidas.includes(p)) return setElegidas(elegidas.filter((q) => q !== p));
    if (elegidas.length >= POR_GRUPO) return;
    if (tablero.tipo !== 'finales') decir(p);
    setElegidas([...elegidas, p]);
  };
  const enviar = () => {
    if (elegidas.length !== POR_GRUPO || acabado) return;
    const clave = elegidas.map((p) => p.id).sort().join('|');
    if (probados.current.has(clave)) return setAviso('You already tried that group.');
    probados.current.add(clave);
    const k = grupos.findIndex((g) => elegidas.every((p) => g.palabras.includes(p)));
    if (k >= 0) {
      for (const p of grupos[k].palabras) onPalabra(p, !dudosas.current.has(p.id));
      setResueltos([...resueltos, k]);
      setElegidas([]);
      setAviso(resueltos.length + 1 === grupos.length ? '' : 'Correct!');
      return;
    }
    for (const p of elegidas) dudosas.current.add(p.id);
    const quedan = FALLOS_GRUPOS - fallos - 1;
    setFallos(fallos + 1);
    setMal(true);
    luego(() => setMal(false), 500);
    if (quedan === 0) {
      // Se acabó: lo que no ha salido cuenta como no sabido y se enseñan todos los grupos.
      for (const [n, g] of grupos.entries()) if (!resueltos.includes(n)) for (const p of g.palabras) onPalabra(p, false);
      setElegidas([]);
      setAviso('');
      return;
    }
    setAviso(cercania(grupos, elegidas) === POR_GRUPO - 1 ? 'One away…' : 'Not a group.');
  };
  // Los resueltos arriba, en el orden en que salieron; al perder, también los que faltaban.
  const arriba = acabado ? [...resueltos, ...grupos.map((_, n) => n).filter((n) => !resueltos.includes(n))] : resueltos;
  return (
    <div className="voc-juego">
      <div className="voc-marcador">
        <span>{tablero.tipo === 'finales' ? 'Which ending goes with each word?' : tablero.tipo === 'usos' ? 'Sort them by what they do: contrast, give a reason…' : 'Sort the words into four groups.'}</span>
        <b aria-label={`${FALLOS_GRUPOS - fallos} mistakes left`}>{'●'.repeat(FALLOS_GRUPOS - fallos)}{'○'.repeat(fallos)}</b>
      </div>
      {arriba.map((k) => (
        <div key={k} className={`voc-grupo${resueltos.includes(k) ? '' : ' perdido'}`}>
          <b>{grupos[k].titulo}</b>
          <span lang="en">{grupos[k].palabras.map((p) => p.dice).join(', ')}</span>
        </div>
      ))}
      {!acabado && (
        <>
          <div className={`voc-tablero${mal ? ' mal' : ''}`} role="group" aria-label="Words">
            {orden.filter((p) => !resuelto(p)).map((p) => (
              <button key={p.id} type="button" lang="en" aria-pressed={elegidas.includes(p)} className={`voc-casilla${enTablero(tablero, p).split(' ').some((x) => x.length > 9) ? ' larga' : ''}`} onClick={() => tocar(p)}>{enTablero(tablero, p)}</button>
            ))}
          </div>
          <p className="silencio pequeno voc-aviso" aria-live="polite">{aviso || (fallos > 0 ? `${FALLOS_GRUPOS - fallos} ${FALLOS_GRUPOS - fallos === 1 ? 'mistake' : 'mistakes'} left` : 'Pick four words and press Submit.')}</p>
          <div className="voc-botones-grupos">
            <button type="button" className="btn sec" onClick={() => setOrden(barajar(orden))}>Shuffle</button>
            <button type="button" className="btn sec" disabled={elegidas.length === 0} onClick={() => setElegidas([])}>Deselect</button>
            <button type="button" className="btn" disabled={elegidas.length !== POR_GRUPO} onClick={enviar}>Submit</button>
          </div>
        </>
      )}
      {acabado && (
        <>
          <p className={`voc-respuesta ${perdido ? 'ko' : 'ok'}`} role="status">
            <b>{perdido ? 'Out of mistakes!' : fallos === 0 ? 'Perfect! No mistakes.' : `Solved with ${fallos} ${fallos === 1 ? 'mistake' : 'mistakes'}.`}</b>
            <span>{perdido ? 'Here are the four groups.' : 'Well done!'}</span>
          </p>
          <button type="button" className="btn" autoFocus onClick={onFin}>See how you did</button>
        </>
      )}
    </div>
  );
}

// ---- Word rain ----

interface Gota { id: number; p: Ficha; x: number; nace: number; cae: number; y: number }
interface Caida { id: number; p: Ficha; x: number }

/**
 * El reloj del juego solo corre con la pantalla a la vista: cada fotograma suma lo que ha pasado, con un tope, así que si
 * el móvil se apaga o cambia de app la lluvia se para y no caen todas de golpe al volver.
 */
export function Lluvia({ palabras, onPalabra, onFin }: Avisos & { palabras: Ficha[] }) {
  const [empezado, setEmpezado] = useState(false);
  const [, setFotograma] = useState(0);
  const [escrito, setEscrito] = useState('');
  const [salvadas, setSalvadas] = useState(0);
  const [vidas, setVidas] = useState(VIDAS_LLUVIA);
  const [caidas, setCaidas] = useState<Caida[]>([]);
  const [acabado, setAcabado] = useState(false);
  const gotas = useRef<Gota[]>([]);
  const cola = useRef<Ficha[]>([...palabras]);
  const reloj = useRef({ t: 0, siguiente: 0, soltadas: 0, vidas: VIDAS_LLUVIA, id: 0 });
  const campo = useRef<HTMLInputElement>(null);
  const luego = useLuego();
  // El bucle de la animación se monta una vez: que avise siempre con la última versión.
  const avisar = useRef(onPalabra);
  avisar.current = onPalabra;

  useEffect(() => {
    if (!empezado || acabado) return;
    let antes = performance.now();
    let pedido = 0;
    const paso = (ahora: number) => {
      const r = reloj.current;
      r.t += Math.min(100, ahora - antes);
      antes = ahora;
      // Soltar la siguiente cuando toca, o ya si no hay ninguna en el aire.
      if ((r.t >= r.siguiente || gotas.current.length === 0) && cola.current.length > 0) {
        const k = cola.current.findIndex((p) => caeSola(p, gotas.current.map((g) => g.p)));
        if (k >= 0) {
          const [p] = cola.current.splice(k, 1);
          const { cae, cada } = ritmoLluvia(r.soltadas++);
          // Lejos de la última que cayó, para que no se tapen.
          const ultima = gotas.current.at(-1)?.x ?? 50;
          let x = 12 + Math.random() * 56;
          if (Math.abs(x - ultima) < 22) x = x > 40 ? x - 30 : x + 30;
          gotas.current.push({ id: ++r.id, p, x, nace: r.t, cae, y: 0 });
          r.siguiente = r.t + cada;
        }
      }
      const llegan: Gota[] = [];
      for (const g of gotas.current) {
        g.y = (r.t - g.nace) / g.cae;
        if (g.y >= 1) llegan.push(g);
      }
      if (llegan.length > 0) {
        gotas.current = gotas.current.filter((g) => !llegan.includes(g));
        for (const g of llegan) avisar.current(g.p, false);
        r.vidas = Math.max(0, r.vidas - llegan.length);
        setVidas(r.vidas);
        setCaidas((c) => [...c, ...llegan.map((g) => ({ id: g.id, p: g.p, x: g.x }))]);
        for (const g of llegan) luego(() => setCaidas((c) => c.filter((x) => x.id !== g.id)), 1600);
      }
      if (r.vidas === 0 || (cola.current.length === 0 && gotas.current.length === 0)) {
        // Las que seguían en el aire al perder cuentan como no sabidas, igual que en el total del final.
        for (const g of gotas.current) avisar.current(g.p, false);
        gotas.current = [];
        setAcabado(true);
        return;
      }
      setFotograma((n) => n + 1);
      pedido = requestAnimationFrame(paso);
    };
    pedido = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(pedido);
  }, [empezado, acabado]); // eslint-disable-line react-hooks/exhaustive-deps

  const escribir = (v: string, final = false) => {
    const g = gotaAcertada(gotas.current, v, final);
    if (!g) return final ? false : setEscrito(v);
    // En cuanto está bien escrita se va, sin pulsar Enter.
    gotas.current = gotas.current.filter((x) => x !== g);
    avisar.current(g.p, true);
    decir(g.p);
    setSalvadas((n) => n + 1);
    setEscrito('');
    return true;
  };
  const empezar = () => {
    // Ya activado y dentro del toque, para que el móvil abra el teclado.
    flushSync(() => setEmpezado(true));
    campo.current?.focus();
  };

  if (acabado) {
    const total = palabras.length - cola.current.length;
    return (
      <div className="voc-juego">
        <p className={`voc-respuesta ${vidas > 0 ? 'ok' : 'ko'}`} role="status">
          <b>{vidas > 0 ? 'The rain has stopped!' : 'Out of lives!'}</b>
          <span>You saved {salvadas} of {total} {total === 1 ? 'word' : 'words'}.</span>
        </p>
        <button type="button" className="btn" autoFocus onClick={onFin}>See how you did</button>
      </div>
    );
  }
  return (
    <div className="voc-juego">
      <div className="voc-marcador">
        <span>{salvadas} saved</span>
        <b aria-label={`${vidas} lives left`}>{'♥'.repeat(vidas)}<span className="voc-vida-perdida">{'♥'.repeat(VIDAS_LLUVIA - vidas)}</span></b>
      </div>
      <div className="voc-cielo">
        {!empezado && (
          <div className="voc-cielo-inicio">
            <p>Meanings fall from the sky. Type each word in English before it hits the ground.</p>
            <button type="button" className="btn" onClick={empezar}>Start</button>
          </div>
        )}
        {gotas.current.map((g) => (
          <span key={g.id} className="voc-gota" style={{ left: `${g.x}%`, top: `calc(${g.y} * (100% - 44px))` }}>{primera(g.p)}</span>
        ))}
        {caidas.map((c) => (
          <span key={c.id} className="voc-gota caida" lang="en" style={{ left: `${c.x}%` }}>{c.p.dice}</span>
        ))}
        <div className="voc-suelo" />
      </div>
      <form className="voc-escribir-lluvia" onSubmit={(e) => { e.preventDefault(); if (escrito.trim() && !escribir(escrito, true)) { setEscrito(''); campo.current?.classList.add('mal'); luego(() => campo.current?.classList.remove('mal'), 400); } }}>
        <input ref={campo} className="campo" lang="en" autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go" aria-label="Type the word in English" placeholder="Type it in English" value={escrito} disabled={!empezado} onChange={(e) => escribir(e.target.value)} />
      </form>
    </div>
  );
}
