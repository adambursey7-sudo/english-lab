// El audio de la sala de acentos: uno solo a la vez en toda la sala.
import { useEffect, useRef, useState } from 'react';
import type { Muestra } from './datos';

let sonando: HTMLAudioElement | null = null;

/** Hace sonar varias pistas seguidas (o para lo que suene, con null). */
export function reproducir(pistas: string[] | null): void {
  sonando?.pause();
  sonando = null;
  if (!pistas?.length) return;
  const [primera, ...resto] = pistas;
  const a = new Audio(primera);
  sonando = a;
  // El iPhone solo deja sonar lo que nace de un toque: se aprovecha el mismo reproductor para la siguiente.
  a.onended = () => {
    const sig = resto.shift();
    if (!sig || sonando !== a) return;
    a.src = sig;
    a.play().catch(() => {});
  };
  a.play().catch(() => {});
}

export function useAudio(url: string) {
  const [estado, setEstado] = useState<'parado' | 'cargando' | 'suena' | 'error'>('parado');
  const audio = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => { audio.current?.pause(); }, []);
  const tocar = () => {
    if (estado === 'suena' || estado === 'cargando') { audio.current?.pause(); setEstado('parado'); return; }
    if (!audio.current) {
      const a = new Audio(url);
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
  return { estado, tocar };
}

export function BotonAudio({ muestra, texto }: { muestra: Muestra; texto: string }) {
  const { estado, tocar } = useAudio(`${import.meta.env.BASE_URL}${muestra.archivo}`);
  return (
    <button type="button" className={`ace-oir ${estado}`} onClick={tocar}>
      <i aria-hidden="true">{estado === 'suena' || estado === 'cargando' ? '■' : '▶'}</i>
      <span>{texto}<small>{estado === 'error' ? 'Can’t play it now. Check your connection.' : estado === 'cargando' ? 'Loading…' : estado === 'suena' ? 'Tap to stop' : 'Tap to listen'}</small></span>
    </button>
  );
}

export function Credito({ m }: { m: Muestra }) {
  return <p className="ace-credito">Recording: {m.autor} · {m.licencia} · <a href={m.enlace} target="_blank" rel="noopener noreferrer">source</a></p>;
}
