import { useEffect, useState } from 'react';
import { NOMBRES_EXAMEN, type Examen } from '../banco/tipos';
import type { Perfil } from '../motor/perfiles';
import {
  CATEGORIAS, clasificacionGuardada, conPuesto, pedirClasificacion,
  type Categoria, type ClaveTabla, type Clasificacion as Tabla, type FilaSemana, type Medallas, type Puesto,
} from './envio';
import './vocabulario.css';

// La clasificación de la clase, elegida por Adam el 16/12 («una mezcla de todas»): podio y lista con barras, flechas
// desde ayer, «te faltan X para pasar a…», tabla general y por examen, por destreza, quién más mejora, el trimestre,
// medallas de las semanas cerradas, insignias propias y la montaña. Las reglas están en servidor/clasificacion.mjs.

const VISIBLES = 6;
type Vista = 'semana' | 'mejora' | 'trimestre' | 'insignias';
type Fila = Puesto & Partial<Pick<FilaSemana, 'dias' | 'acierto' | 'cambio' | 'medallas'>> & { detalle?: string; derecha?: string };

const VISTAS: [Vista, string][] = [['semana', 'This week'], ['mejora', 'Most improved'], ['trimestre', 'This term'], ['insignias', 'My badges']];
const NOMBRE_CAT: Record<Categoria, string> = { reading: 'Reading', listening: 'Listening', vocab: 'Vocabulary', grammar: 'Grammar' };
const nombreTabla = (c: ClaveTabla) => (c === 'todo' ? 'All exams' : NOMBRES_EXAMEN[c]);
const plural = (n: number, una: string, varias = `${una}s`) => `${n} ${n === 1 ? una : varias}`;

/** Días que quedan de la semana, contando hoy («2026-12-21» es el lunes siguiente). */
function diasQuedan(hasta: string, ahora = new Date()): number {
  const [a, m, d] = hasta.split('-').map(Number);
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  return Math.max(1, Math.round((new Date(a, m - 1, d).getTime() - hoy.getTime()) / 86_400_000));
}

/** La clasificación del inicio. `examen` es el que está mirando: la tabla de ese examen sale junto a la general. */
export function Clasificacion({ perfil, examen, grande = false }: { perfil: Perfil; examen: Examen; grande?: boolean }) {
  const [tabla, setTabla] = useState<Tabla | null>(() => clasificacionGuardada(perfil.id));
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'sin-conexion'>('cargando');
  const [vista, setVista] = useState<Vista>('semana');
  const [clave, setClave] = useState<ClaveTabla>('todo');
  const [cat, setCat] = useState<Categoria | null>(null);
  const [montana, setMontana] = useState(false);
  const [toda, setToda] = useState(grande);

  useEffect(() => {
    let vivo = true;
    const pedir = () => void pedirClasificacion().then((t) => {
      if (!vivo) return;
      if (t) setTabla(t);
      setEstado(t ? 'lista' : 'sin-conexion');
    });
    pedir();
    window.addEventListener('online', pedir);
    return () => { vivo = false; window.removeEventListener('online', pedir); };
  }, [perfil.id]);
  // Si cambia de examen arriba, la tabla de examen le sigue; la general se queda.
  useEffect(() => setClave((c) => (c === 'todo' ? c : examen)), [examen]);

  const claves: ClaveTabla[] = ['todo', ...(Object.keys(tabla?.tablas ?? {}) as ClaveTabla[]).filter((c) => c !== 'todo' && (c === examen || (tabla?.tablas[c]?.semana.length ?? 0) > 0))];
  if (!claves.includes(examen)) claves.splice(1, 0, examen);
  const t = tabla?.tablas[clave];

  return (
    <section className="voc-tabla clas" aria-label="Leaderboard">
      <div className="clas-cab">
        <h2>Leaderboard</h2>
        {tabla && vista === 'semana' && <span className="clas-quedan">{diasQuedan(tabla.hasta) === 1 ? 'Last day of the week' : `${diasQuedan(tabla.hasta)} days left`}</span>}
      </div>

      <div className="clas-vistas" role="group" aria-label="What to show">
        {VISTAS.map(([v, texto]) => <button key={v} type="button" aria-pressed={vista === v} onClick={() => { setVista(v); setToda(false); }}>{texto}</button>)}
      </div>

      {vista !== 'insignias' && (
        <div className="clas-pildoras clas-fichas" role="group" aria-label="Table">
          {claves.map((c) => <button key={c} type="button" aria-pressed={clave === c} onClick={() => { setClave(c); setToda(false); }}>{nombreTabla(c)}</button>)}
        </div>
      )}

      {!tabla ? (
        <p className="silencio">{estado === 'cargando' ? 'Loading…' : 'It couldn’t load right now. Your points are saved and will upload on their own.'}</p>
      ) : vista === 'insignias' ? (
        <Insignias tabla={tabla} />
      ) : !t ? (
        <p className="silencio">No points yet this week. You could be the first name on the list!</p>
      ) : vista === 'semana' ? (
        <Semana t={t} cat={cat} setCat={setCat} montana={montana} setMontana={setMontana} toda={toda} setToda={setToda} profe={!!perfil.profe} />
      ) : vista === 'mejora' ? (
        <>
          <p className="silencio pequeno">Your points this week compared with what you usually had by this time in the last 3 weeks. You appear once you’ve had at least 10 points by now in those weeks.</p>
          <Lista filas={t.mejora.map((p) => ({ nombre: p.nombre, yo: p.yo, puntos: p.mejora, detalle: `${p.ahora} now, usually ${p.antes}`, derecha: `${p.mejora > 0 ? '+' : p.mejora < 0 ? '−' : ''}${Math.abs(p.mejora)} %` }))} toda={toda} setToda={setToda} vacio="Nobody to compare yet: it needs a few weeks of practice." barras={false} />
        </>
      ) : (
        <Trimestre tabla={tabla} t={t.trimestre} toda={toda} setToda={setToda} general={clave === 'todo'} />
      )}

      {estado === 'sin-conexion' && tabla && <p className="silencio pequeno">No connection: this is the last one saved.</p>}
      <details className="clas-reglas">
        <summary>How points work</summary>
        <ul>
          <li>One point per right answer. In each exercise only your best try counts.</li>
          <li>Vocabulary and grammar add up to 60 a day.</li>
          <li>+10 for every day you answer at least 5 questions: practising a little every day pays.</li>
          <li>The week starts again on Monday. The top three of each week get a medal, and the term adds all the weeks up.</li>
          <li>Writing and speaking don’t count here: Adam marks them.</li>
        </ul>
      </details>
    </section>
  );
}

function Semana({ t, cat, setCat, montana, setMontana, toda, setToda, profe }: {
  t: NonNullable<Tabla['tablas']['todo']>; cat: Categoria | null; setCat: (c: Categoria | null) => void;
  montana: boolean; setMontana: (m: boolean) => void; toda: boolean; setToda: (t: boolean) => void; profe: boolean;
}) {
  const filas: Fila[] = cat
    ? t.porDestreza[cat]
    : t.semana.map((p) => ({ ...p, detalle: `${plural(p.dias, 'day')} practising, ${p.acierto} % right` }));
  return (
    <>
      <div className="clas-pildoras clas-cats" role="group" aria-label="Skill">
        <button type="button" aria-pressed={cat === null} onClick={() => setCat(null)}>All</button>
        {CATEGORIAS.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{NOMBRE_CAT[c]}</button>)}
      </div>
      {!profe && !cat && <Aviso filas={t.semana} />}
      {t.pasada.length > 0 && !cat && (
        <p className="clas-pasada"><b>Last week:</b> {t.pasada.map((p, i) => <span key={i} className={p.yo ? 'yo' : undefined}><span className={`clas-med m${p.puesto}`} aria-label={`place ${p.puesto}`}>{p.puesto}</span>{p.nombre}</span>)}</p>
      )}
      {filas.length > 0 && (
        <button type="button" className="btn enlace clas-forma" onClick={() => setMontana(!montana)}>{montana ? 'Show the podium' : 'Show the climb'}</button>
      )}
      {filas.length > 0 && (montana ? <Montana filas={filas} /> : <Podio filas={filas} />)}
      <Lista filas={filas} desde={montana ? 0 : 3} toda={toda} setToda={setToda} vacio={cat ? `No ${NOMBRE_CAT[cat].toLowerCase()} points this week yet.` : 'No points yet this week. You could be the first name on the list!'} />
    </>
  );
}

/** Lo que le falta para pasar al de delante, o lo que saca al de detrás. */
function Aviso({ filas }: { filas: FilaSemana[] }) {
  const con = conPuesto(filas);
  const yo = con.find((p) => p.yo);
  if (!yo) return <p className="clas-aviso">Answer 5 questions today to get on the list: practising is worth 10 points.</p>;
  const delante = con.filter((p) => p.puntos > yo.puntos).at(-1);
  if (!delante) {
    const detras = con.find((p) => p.puntos < yo.puntos);
    return <p className="clas-aviso">{detras ? `You’re first, ${plural(yo.puntos - detras.puntos, 'point')} ahead of ${detras.nombre}.` : 'You’re first!'}</p>;
  }
  const faltan = delante.puntos - yo.puntos + 1;
  return <p className="clas-aviso">{plural(faltan, 'point')} to pass {delante.nombre}.{faltan <= 10 ? ' One round of the day gives you up to 10.' : ''}</p>;
}

function Podio({ filas }: { filas: Fila[] }) {
  const con = conPuesto(filas).slice(0, 3);
  // En el podio, el primero en el centro: 2, 1, 3.
  const orden = [con[1], con[0], con[2]];
  return (
    <div className="clas-podio" aria-hidden="true">
      {orden.map((p, i) => p ? (
        <div key={i} className={`clas-escalon e${i === 1 ? 1 : i === 0 ? 2 : 3}${p.yo ? ' yo' : ''}`}>
          <span className="clas-cara">{p.nombre.slice(0, 1)}</span>
          <b>{p.nombre}</b>
          <span>{p.derecha ?? p.puntos}</span>
          <span className="clas-num">{p.puesto}</span>
        </div>
      ) : <div key={i} />)}
    </div>
  );
}

/** Cada alumno sube la montaña según sus puntos; la cima es el primero. */
function Montana({ filas }: { filas: Fila[] }) {
  const max = Math.max(1, ...filas.map((p) => p.puntos));
  const puestos: { x: number; y: number }[] = [];
  const puntos = filas.slice(0, 12).map((p, i) => {
    let y = 280 - (p.puntos / max) * 220;
    // El primero en la cima; los demás, a un lado y a otro. Si choca con otra bolita, se aparta hacia fuera (y, sin
    // sitio en la ladera, un poco hacia abajo).
    const lado = i % 2 === 1 ? 1 : -1;
    let separa = i === 0 ? 0 : 22;
    let x = 150;
    for (let intento = 0; intento < 30; intento++) {
      const hueco = (290 - y) * 0.52 - 16; // la ladera se estrecha al subir
      x = 150 + lado * Math.min(hueco, separa);
      if (!puestos.some((q) => Math.hypot(q.x - x, q.y - y) < 30)) break;
      if (separa < hueco) separa += 14; else y = Math.min(276, y + 10);
    }
    puestos.push({ x, y });
    return { ...p, x, y };
  });
  return (
    <svg className="clas-montana" viewBox="0 0 300 300" role="img" aria-label="The climb: everyone on the mountain by points">
      <polygon points="10,290 150,30 290,290" className="m-ladera" />
      <polygon points="126,74 150,30 174,74 160,66 150,78 138,66" className="m-nieve" />
      {puntos.map((p, i) => (
        <g key={i} className={p.yo ? 'm-yo' : undefined}>
          <circle cx={p.x} cy={p.y} r={p.yo ? 15 : 13} />
          <text x={p.x} y={p.y + 4}>{p.nombre.slice(0, 2)}</text>
        </g>
      ))}
    </svg>
  );
}

function Lista({ filas, desde = 0, toda, setToda, vacio, barras = true }: { filas: Fila[]; desde?: number; toda: boolean; setToda: (t: boolean) => void; vacio: string; barras?: boolean }) {
  if (filas.length === 0) return <p className="silencio">{vacio}</p>;
  const con = conPuesto(filas);
  const resto = con.slice(desde);
  const max = Math.max(1, ...filas.map((p) => p.puntos));
  const yo = resto.find((p) => p.yo);
  const visibles = toda ? resto : resto.slice(0, VISIBLES);
  return (
    <>
      {resto.length > 0 && (
        <ol className="clas-lista" start={desde + 1}>
          {visibles.map((p, i) => <FilaClas key={i} p={p} max={max} barras={barras} />)}
          {yo && !visibles.includes(yo) && <FilaClas p={yo} max={max} barras={barras} />}
        </ol>
      )}
      {resto.length > VISIBLES && <button type="button" className="btn enlace" onClick={() => setToda(!toda)}>{toda ? 'Show less' : 'Show all'}</button>}
    </>
  );
}

function FilaClas({ p, max, barras }: { p: Fila & { puesto: number }; max: number; barras: boolean }) {
  return (
    <li className={p.yo ? 'yo' : undefined}>
      <span className={`voc-puesto p${p.puesto}`}>{p.puesto}</span>
      <span className="clas-quien">
        <span className="clas-nombre">{p.nombre}{p.yo ? ' (you)' : ''}{p.medallas && <MedallasDe m={p.medallas} />}</span>
        {p.detalle && <small>{p.detalle}</small>}
        {barras && <span className="clas-barra"><i style={{ width: `${Math.max(3, (p.puntos / max) * 100)}%` }} /></span>}
      </span>
      <span className="clas-derecha">
        <b>{p.derecha ?? p.puntos}</b>
        <Cambio c={p.cambio} />
      </span>
    </li>
  );
}

function Cambio({ c }: { c: FilaSemana['cambio'] | undefined }) {
  if (c === undefined || c === null) return null;
  if (c === 'nuevo') return <small className="clas-nuevo">new</small>;
  if (c === 0) return null;
  return <small className={c > 0 ? 'clas-sube' : 'clas-baja'} aria-label={`${Math.abs(c)} ${c > 0 ? 'up' : 'down'} since yesterday`}>{c > 0 ? '▲' : '▼'}{Math.abs(c)}</small>;
}

function MedallasDe({ m }: { m: Medallas }) {
  const hay = ([['oro', 1, 'gold'], ['plata', 2, 'silver'], ['bronce', 3, 'bronze']] as const).filter(([k]) => m[k] > 0);
  if (hay.length === 0) return null;
  return (
    <span className="clas-medallas" aria-label={hay.map(([k, , n]) => `${m[k]} ${n}`).join(', ')}>
      {hay.map(([k, n]) => <span key={k} className={`clas-med m${n}`}>{m[k]}</span>)}
    </span>
  );
}

function Trimestre({ tabla, t, toda, setToda, general }: { tabla: Tabla; t: NonNullable<Tabla['tablas']['todo']>['trimestre']; toda: boolean; setToda: (t: boolean) => void; general: boolean }) {
  // Sus semanas, desde la primera con puntos.
  const semanas = tabla.yo.semanas;
  const primera = semanas.findIndex((s) => s.puntos > 0);
  const mias = primera < 0 ? [] : semanas.slice(primera);
  const max = Math.max(1, ...mias.map((s) => s.puntos));
  const paso = mias.length > 1 ? 280 / (mias.length - 1) : 0;
  return (
    <>
      <p className="silencio pequeno">{tabla.trimestre.nombre}: all the weeks of the term added up.</p>
      {general && mias.length > 1 && (
        <figure className="clas-evolucion">
          <svg viewBox="0 0 300 70" role="img" aria-label={`Your points week by week: ${mias.map((s) => s.puntos).join(', ')}`}>
            <polyline points={mias.map((s, i) => `${10 + i * paso},${62 - (s.puntos / max) * 52}`).join(' ')} />
            {mias.map((s, i) => <circle key={i} cx={10 + i * paso} cy={62 - (s.puntos / max) * 52} r="3" />)}
          </svg>
          <figcaption className="silencio pequeno">Your weeks this term</figcaption>
        </figure>
      )}
      <Lista filas={t.map((p) => ({ ...p, detalle: p.podios ? `${plural(p.podios, 'week')} in the top 3` : undefined }))} toda={toda} setToda={setToda} vacio="No points this term yet." />
    </>
  );
}

function Insignias({ tabla }: { tabla: Tabla }) {
  const { insignias, racha, mejorRacha } = tabla.yo;
  const siguiente = insignias.filter((i) => !i.hecha).sort((a, b) => b.llevo / b.meta - a.llevo / a.meta)[0];
  return (
    <>
      <p className="clas-aviso">
        {racha > 0 ? `${plural(racha, 'day')} in a row. ` : 'Practise today to start a streak. '}
        {mejorRacha > racha ? `Your best: ${mejorRacha}.` : ''}
      </p>
      <ul className="clas-insignias">
        {insignias.map((i) => (
          <li key={i.id} className={i.hecha ? 'hecha' : undefined}>
            <span className="clas-chapa" aria-hidden="true">{i.hecha ? '✓' : `${Math.floor((i.llevo / i.meta) * 100)}%`}</span>
            <b>{i.nombre}</b>
            {!i.hecha && <small>{i.llevo} of {i.meta}</small>}
          </li>
        ))}
      </ul>
      {siguiente && <p className="silencio pequeno">Next: {siguiente.nombre.toLowerCase()} ({siguiente.llevo} of {siguiente.meta}).</p>}
    </>
  );
}
