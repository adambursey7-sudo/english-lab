// Las dos pantallas de la sala que no son partidas: «The same sentence» (la misma frase en todos los sitios) y
// «Your turn» (grabarse y compararse, sin nota). La voz del alumno no sale del móvil. Pedido de Adam del 23/12/2026.
import { useEffect, useRef, useState } from 'react';
import { BotonAudio, Credito, reproducir, useAudio } from './Audio';
import { SITIOS, sitioPorId, type SitioId } from './datos';
import { COMUNES, comunesDe, conComunes, muestraDeVoz, vocesDe } from './voces';

/** Lo que se puede copiar de un sitio: las frases comunes de su primera voz o, si no las leyó nadie, las propias de todas. */
function frasesDe(sitio: SitioId) {
  const voces = vocesDe(sitio);
  const comunes = comunesDe(voces[0]).map((f) => ({ n: f.n, texto: f.texto, clave: f.clave[sitio], voz: voces[0] }));
  return comunes.length ? comunes : voces.flatMap((voz) => voz.propias.map(([n, texto]) => ({ n, texto, clave: undefined, voz })));
}

/** La frase con la palabra clave marcada. */
function Frase({ texto, palabra }: { texto: string; palabra?: string }) {
  const i = palabra ? texto.indexOf(palabra) : -1;
  return <p className="voc-frase ace-frase" lang="en">“{i < 0 ? texto : <>{texto.slice(0, i)}<mark>{palabra}</mark>{texto.slice(i + palabra!.length)}</>}”</p>;
}

function ElegirFrase({ i, total = COMUNES.length, onElegir }: { i: number; total?: number; onElegir: (i: number) => void }) {
  const mover = (d: number) => onElegir((i + d + total) % total);
  return (
    <div className="ace-elegir">
      <button type="button" className="btn chico sec" aria-label="Previous sentence" onClick={() => mover(-1)}>‹</button>
      <span className="silencio pequeno">Sentence {i + 1} of {total}</span>
      <button type="button" className="btn chico sec" aria-label="Next sentence" onClick={() => mover(1)}>›</button>
    </div>
  );
}

function BotonSitio({ sitio, n, voz, activo, onTocar }: { sitio: SitioId; n: number; voz: number; activo: boolean; onTocar: () => void }) {
  const s = sitioPorId(sitio)!;
  const m = muestraDeVoz(vocesDe(sitio)[voz], n, s.nombre);
  const { estado, tocar } = useAudio(`${import.meta.env.BASE_URL}${m.archivo}`);
  const suena = estado === 'suena' || estado === 'cargando';
  return (
    <button type="button" className={`ace-voz${activo ? ' act' : ''}`} style={{ ['--c' as string]: s.color }} aria-pressed={activo} onClick={() => { onTocar(); tocar(); }}>
      <i aria-hidden="true">{suena ? '■' : '▶'}</i>
      <span>{s.nombre}<small>{estado === 'error' ? 'Can’t play it now' : vocesDe(sitio).length > 1 ? `Voice ${voz + 1} of ${vocesDe(sitio).length}` : '1 voice'}</small></span>
    </button>
  );
}

const SIN_COMUNES = SITIOS.filter((s) => !conComunes(s.id)).map((s) => s.nombre.replace(/^The /, 'the '));

export function MismaFrase() {
  const [i, setI] = useState(0);
  const [sel, setSel] = useState<{ sitio: SitioId; voz: number } | null>(null);
  const f = COMUNES[i];
  const clave = sel ? f.clave[sel.sitio] : undefined;
  const total = sel ? vocesDe(sel.sitio).length : 0;
  return (
    <>
      <p className="silencio">Same words, different places. Tap a place and compare.</p>
      <div className="hoja ace-comparar">
        <ElegirFrase i={i} onElegir={(n) => { setI(n); setSel(null); }} />
        <Frase texto={f.texto} palabra={clave?.[0]} />
        <div className="ace-pista" role="status" lang="en">
          {sel && clave ? <><b>{sitioPorId(sel.sitio)!.nombre}.</b> {clave[1]}</> : 'Tap a place to hear it and see what to listen for.'}
        </div>
      </div>
      <div className="ace-voces" key={f.n}>
        {SITIOS.filter((s) => vocesDe(s.id).every((v) => comunesDe(v).includes(f))).map((s) => {
          const voz = sel?.sitio === s.id ? sel.voz : 0;
          return <BotonSitio key={`${s.id}-${voz}`} sitio={s.id} n={f.n} voz={voz} activo={sel?.sitio === s.id} onTocar={() => setSel({ sitio: s.id, voz })} />;
        })}
      </div>
      {sel && total > 1 && <button type="button" className="btn sec" onClick={() => setSel({ sitio: sel.sitio, voz: (sel.voz + 1) % total })}>Another voice from {sitioPorId(sel.sitio)!.nombre}</button>}
      <p className="silencio pequeno">Not everyone from a place has a strong accent. The notes say what many people there do: can you hear it in this person?</p>
      {SIN_COMUNES.length > 0 && <p className="silencio pequeno">{SIN_COMUNES.join(' and ')} aren’t here: the people in those recordings read other sentences.</p>}
      <Credito m={muestraDeVoz(vocesDe('dub')[0], f.n, '')} />
    </>
  );
}

const MAX_SEGUNDOS = 20;

function avisoMicro(e: unknown): string {
  const nombre = (e as { name?: string })?.name ?? '';
  if (nombre === 'NotAllowedError' || nombre === 'SecurityError') return 'The microphone is blocked. Allow it in your phone’s settings and try again.';
  if (nombre === 'NotFoundError' || nombre === 'OverconstrainedError') return 'I can’t find a microphone on this device.';
  if (nombre === 'NotReadableError' || nombre === 'AbortError') return 'Another app is using the microphone. Close it and try again.';
  return 'This browser can’t record. You can still listen and repeat out loud.';
}

export function TuTurno({ inicial }: { inicial: SitioId | null }) {
  const [sitio, setSitio] = useState<SitioId>(inicial ?? 'dub');
  const [i, setI] = useState(0);
  const [grabando, setGrabando] = useState(false);
  const [mia, setMia] = useState<string | null>(null);
  const [aviso, setAviso] = useState('');
  const grabadora = useRef<MediaRecorder | null>(null);
  const url = useRef<string | null>(null);
  const viva = useRef(true);
  const pidiendo = useRef(false);
  const frases = frasesDe(sitio);
  const n = Math.min(i, frases.length - 1);
  const f = frases[n];
  const s = sitioPorId(sitio)!;
  const muestra = muestraDeVoz(f.voz, f.n, `Someone from ${s.nombre}`);

  const olvidar = () => { if (url.current) URL.revokeObjectURL(url.current); url.current = null; setMia(null); };
  const soltar = () => {
    const g = grabadora.current;
    grabadora.current = null;
    if (g && g.state !== 'inactive') { g.onstop = null; g.stream.getTracks().forEach((t) => t.stop()); g.stop(); }
    setGrabando(false);
  };
  const cambiar = (hacer: () => void) => { reproducir(null); soltar(); olvidar(); hacer(); };

  // Al salir se suelta el micro (si no, el iPhone sigue con el punto naranja) y se borra la grabación.
  useEffect(() => {
    viva.current = true;
    return () => { viva.current = false; reproducir(null); soltar(); if (url.current) URL.revokeObjectURL(url.current); };
  }, []);
  useEffect(() => {
    if (!grabando) return;
    const t = setTimeout(() => grabadora.current?.stop(), MAX_SEGUNDOS * 1000);
    return () => clearTimeout(t);
  }, [grabando]);

  const grabar = async () => {
    if (grabando) { grabadora.current?.stop(); return; }
    if (pidiendo.current) return;
    pidiendo.current = true;
    reproducir(null);
    setAviso('');
    let flujo: MediaStream | undefined;
    try {
      if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) throw new Error('sin-grabadora');
      flujo = await navigator.mediaDevices.getUserMedia({ audio: true });
      const pistas = flujo.getTracks();
      if (!viva.current) { pistas.forEach((t) => t.stop()); return; }
      const tipo = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));
      const g = new MediaRecorder(flujo, tipo ? { mimeType: tipo } : undefined);
      const trozos: Blob[] = [];
      g.ondataavailable = (e) => trozos.push(e.data);
      g.onstop = () => {
        pistas.forEach((t) => t.stop());
        olvidar();
        url.current = URL.createObjectURL(new Blob(trozos, { type: g.mimeType }));
        setMia(url.current);
        setGrabando(false);
      };
      grabadora.current = g;
      g.start();
      setGrabando(true);
    } catch (e) {
      flujo?.getTracks().forEach((t) => t.stop());
      setAviso(avisoMicro(e));
    } finally { pidiendo.current = false; }
  };

  return (
    <>
      <p className="silencio">Copy a local, just for fun. There’s no mark, and your own accent is fine too.</p>
      <div className="nue-pasos" role="group" aria-label="Place">
        {SITIOS.map((x) => <button key={x.id} type="button" aria-pressed={x.id === sitio} className={`ficha mini${x.id === sitio ? ' act' : ''}`} onClick={() => cambiar(() => setSitio(x.id))}>{x.nombre}</button>)}
      </div>
      <div className="hoja ace-comparar">
        <ElegirFrase i={n} total={frases.length} onElegir={(k) => cambiar(() => setI(k))} />
        <Frase texto={f.texto} palabra={f.clave?.[0]} />
        {f.clave && <p className="ace-pista" lang="en">{f.clave[1]}</p>}
        <BotonAudio key={muestra.id} muestra={muestra} texto={`1. Listen to ${s.nombre}`} />
        <button type="button" className={`btn${grabando ? ' peligro' : ''}`} onClick={() => void grabar()}>{grabando ? '■ Stop recording' : mia ? '2. Record again' : '2. Record yourself'}</button>
        {aviso && <p className="ace-aviso" role="alert">{aviso}</p>}
        {mia && <button type="button" className="btn sec" onClick={() => reproducir([`${import.meta.env.BASE_URL}${muestra.archivo}`, mia])}>3. Listen to both: {s.nombre}, then you</button>}
      </div>
      <p className="silencio pequeno">Your voice stays on this phone. It’s deleted when you leave this page.</p>
      <Credito m={muestra} />
    </>
  );
}
