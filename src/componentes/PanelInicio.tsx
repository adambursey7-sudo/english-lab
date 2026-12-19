// Lo visual del inicio: cifras del alumno, gráfico de la semana y novedades. Sin lógica propia: todo llega calculado.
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
