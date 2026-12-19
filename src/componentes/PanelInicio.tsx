// Lo visual del inicio: cifras del alumno, gráfico de la semana y novedades. Sin lógica propia: todo llega calculado.
import { useState, type ReactNode } from 'react';
import { enviarIdea } from '../motor/avisos';
import type { DiaActividad } from '../motor/actividad';
import { NOVEDADES } from '../nuevo/novedades';
import type { Seccion } from './BarraInferior';

export interface Cifras { racha: number; semana: number; palabrasHoy: number; metrosTeide: number; objetivoPalabras: number }

export function Cifras({ c }: { c: Cifras }) {
  const trozos = [
    { icono: '🔥', n: c.racha, texto: c.racha === 1 ? 'day streak' : 'days streak' },
    { icono: '📝', n: c.semana, texto: 'exercises this week' },
    { icono: '📒', n: `${Math.min(c.palabrasHoy, c.objetivoPalabras)}/${c.objetivoPalabras}`, texto: 'words today' },
    { icono: '⛰️', n: `${c.metrosTeide} m`, texto: 'up the Teide' },
  ];
  return (
    <div className="cifras" role="list">
      {trozos.map((t) => (
        <div key={t.texto} className="cifra-chip" role="listitem">
          <span aria-hidden="true">{t.icono}</span>
          <b>{t.n}</b>
          <small>{t.texto}</small>
        </div>
      ))}
    </div>
  );
}

/** Siete barras: ejercicios (color fuerte) y palabras (color suave) de cada día. */
export function GraficoSemana({ dias }: { dias: DiaActividad[] }) {
  const total = (d: DiaActividad) => d.ejercicios * 5 + d.palabras;
  const tope = Math.max(10, ...dias.map(total));
  const hechos = dias.filter((d) => total(d) > 0).length;
  return (
    <section className="grafico-semana" aria-label="Your week">
      <div className="gs-cab">
        <h2>Your week</h2>
        <small>{hechos === 0 ? 'Nothing yet. Today is a good day to start.' : `${hechos} of 7 days with practice`}</small>
      </div>
      <div className="gs-barras" role="img" aria-label={dias.map((d) => `${d.letra}: ${d.ejercicios} exercises, ${d.palabras} words`).join('; ')}>
        {dias.map((d) => (
          <div key={d.dia} className={`gs-col${d.hoy ? ' hoy' : ''}`}>
            <div className="gs-pila">
              <span className="gs-pal" style={{ height: `${(d.palabras / tope) * 100}%` }} />
              <span className="gs-eje" style={{ height: `${((d.ejercicios * 5) / tope) * 100}%` }} />
            </div>
            <small>{d.letra}</small>
          </div>
        ))}
      </div>
      <p className="gs-leyenda"><span className="p1" /> Exercises <span className="p2" /> Words</p>
    </section>
  );
}

export function Novedades({ onIr }: { onIr: (s: Seccion) => void }) {
  return (
    <section className="novedades" aria-label="What’s new">
      <h2>What’s new</h2>
      <div className="nov-fila">
        {NOVEDADES.map((n) => (
          <button key={n.id} type="button" className={`nov-tarjeta ${n.tono}`} onClick={() => onIr(n.destino)}>
            <span className="nov-icono" aria-hidden="true">{n.icono}</span>
            <b>{n.titulo}</b>
            <small>{n.texto}</small>
          </button>
        ))}
      </div>
    </section>
  );
}

/** Marcas de agua de las baldosas: un dibujo grande y suave en la esquina, no un icono suelto. */
export function IconoMarca({ tipo }: { tipo: 'diana' | 'birrete' | 'nota' | 'lapiz' }) {
  const c = { viewBox: '0 0 64 64', fill: 'none', stroke: 'currentColor', strokeWidth: 3.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (tipo) {
    case 'diana':
      return <svg {...c}><circle cx="30" cy="34" r="22" /><circle cx="30" cy="34" r="13" /><circle cx="30" cy="34" r="4" fill="currentColor" /><path d="M30 34L56 8M48 8h8v8" /></svg>;
    case 'birrete':
      return <svg {...c}><path d="M32 10L4 24l28 14 28-14z" /><path d="M14 31v13c0 5 8 9 18 9s18-4 18-9V31" /><path d="M58 25v18" /></svg>;
    case 'nota':
      return <svg {...c}><path d="M24 48V14l28-6v34" /><circle cx="17" cy="48" r="7" fill="currentColor" /><circle cx="45" cy="42" r="7" fill="currentColor" /></svg>;
    case 'lapiz':
      return <svg {...c}><path d="M10 54l4-14L42 12l10 10-28 28z" /><path d="M36 18l10 10M14 40l10 10" /></svg>;
  }
}

/** Una baldosa de media anchura: la etiqueta, un título corto, una pastilla opcional y la marca de agua. */
export function Baldosa({ tono, etiqueta, titulo, pastilla, marca, onClick, href }: { tono: string; etiqueta: string; titulo: string; pastilla?: string; marca: ReactNode; onClick?: () => void; href?: string }) {
  const dentro = (
    <>
      <span className="bal-marca" aria-hidden="true">{marca}</span>
      <small>{etiqueta}</small>
      <b>{titulo}</b>
      <span className="bal-pie">
        {pastilla && <span className="bal-pastilla">{pastilla}</span>}
        <span className="bal-flecha" aria-hidden="true">›</span>
      </span>
    </>
  );
  return href
    ? <a className={`baldosa ${tono}`} href={href}>{dentro}</a>
    : <button type="button" className={`baldosa ${tono}`} onClick={onClick}>{dentro}</button>;
}

/** Envuelve un cuadro del inicio: al personalizar, enseña el asa para arrastrar, el tamaño y esconder. Si no, lo deja tal cual. */
export function CuadroEditable({ id, nombre, editando, oculto, grande, arrastrando, onArrastrar, onMover, onGrande, onOculto, children }: { id: string; nombre: string; editando: boolean; oculto: boolean; grande: boolean; arrastrando: boolean; onArrastrar: (ev: React.PointerEvent) => void; onMover: (p: -1 | 1) => void; onGrande: () => void; onOculto: () => void; children: ReactNode }) {
  const clase = grande ? 'cuadro tam-grande' : 'cuadro';
  if (!editando) return <div className={clase}>{children}</div>;
  return (
    <div className={`cuadro-edit ${grande ? 'tam-grande' : ''}${oculto ? ' oculto' : ''}${arrastrando ? ' arrastrando' : ''}`} data-cuadro={id}>
      <div className="ce-barra">
        <button type="button" className="ce-asa" onPointerDown={onArrastrar} onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); onMover(-1); } else if (e.key === 'ArrowDown') { e.preventDefault(); onMover(1); } }} aria-label={`Drag ${nombre}. Arrow keys also move it.`}>
          <span aria-hidden="true">⠿</span> <b>{nombre}</b>
        </button>
        <span>
          <button type="button" className="btn chico sec" onClick={onGrande} aria-pressed={grande}>{grande ? 'Smaller' : 'Bigger'}</button>
          <button type="button" className="btn chico sec" onClick={onOculto} aria-pressed={oculto}>{oculto ? 'Show' : 'Hide'}</button>
        </span>
      </div>
      <div className="ce-contenido" inert>{children}</div>
    </div>
  );
}

/** «Quiero ver esto»: el alumno propone un cuadro nuevo y le llega a Adam. */
export function ProponerCuadro() {
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState('');
  const [estado, setEstado] = useState<'' | 'enviando' | 'llegado' | 'pendiente'>('');
  const enviar = async () => {
    if (!texto.trim() || estado === 'enviando') return;
    setEstado('enviando');
    setEstado((await enviarIdea(texto)) ? 'llegado' : 'pendiente');
    setTexto('');
  };
  if (!abierto) return <button type="button" className="btn chico enlace" onClick={() => setAbierto(true)}>Suggest a box</button>;
  return (
    <div className="proponer">
      <label htmlFor="idea-inicio">What would you like to see on your home screen?</label>
      <textarea id="idea-inicio" rows={3} maxLength={500} value={texto} onChange={(e) => { setTexto(e.target.value); setEstado(''); }} placeholder="e.g. my mistakes of the week, a verb of the day…" />
      <div className="fila-botones">
        <button type="button" className="btn chico" disabled={!texto.trim() || estado === 'enviando'} onClick={() => void enviar()}>Send to Adam</button>
        <button type="button" className="btn chico sec" onClick={() => { setAbierto(false); setEstado(''); }}>Close</button>
      </div>
      {estado === 'llegado' && <p className="silencio pequeno" role="status">Sent. Thank you!</p>}
      {estado === 'pendiente' && <p className="silencio pequeno" role="status">Saved. It will go as soon as there is a connection.</p>}
    </div>
  );
}
