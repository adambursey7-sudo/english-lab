import { useEffect, useState } from 'react';
import { NOMBRES_EXAMEN, type Examen } from '../banco/tipos';
import type { Perfil } from '../motor/perfiles';
import { clasificacionGuardada, conPuesto, pedirClasificacion, type Clasificacion as Tabla } from './envio';
import './vocabulario.css';

const VISIBLES = 5;

/** La clasificación de la semana del examen que está mirando: salen todos los que han hecho algo de ese examen. */
export function Clasificacion({ perfil, examen }: { perfil: Perfil; examen: Examen }) {
  const [tabla, setTabla] = useState<Tabla | null>(() => clasificacionGuardada(perfil.id));
  const [estado, setEstado] = useState<'cargando' | 'lista' | 'sin-conexion'>('cargando');
  const [toda, setToda] = useState(false);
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

  const grupo = tabla?.grupos[examen];
  const lista = conPuesto(grupo ?? []);
  const yo = lista.find((p) => p.yo);
  const arriba = toda ? lista : lista.slice(0, VISIBLES);
  return (
    <section className="voc-tabla" aria-label={`Leaderboard: ${NOMBRES_EXAMEN[examen]}`}>
      <h2>Leaderboard · {NOMBRES_EXAMEN[examen]}</h2>
      <p className="silencio pequeno">This week: one point per right answer. Only your best try at each exercise counts, and vocabulary adds up to 60 a day in the tables of your own exams. It starts again from zero on Monday.</p>
      {lista.length > 0 ? (
        <ol>
          {arriba.map((p, i) => <Fila key={i} p={p} />)}
          {yo && !arriba.includes(yo) && <Fila p={yo} />}
        </ol>
      ) : (
        <p className="silencio">{estado === 'cargando' ? 'Loading…' : estado === 'lista' ? 'No points yet this week. You could be the first name on the list!' : 'It couldn’t load right now. Your points are saved and will upload on their own.'}</p>
      )}
      {lista.length > VISIBLES && <button type="button" className="btn enlace" onClick={() => setToda(!toda)}>{toda ? 'Show less' : 'Show all'}</button>}
      {lista.length > 0 && estado === 'sin-conexion' && <p className="silencio pequeno">No connection: this is the last one saved.</p>}
    </section>
  );
}

function Fila({ p }: { p: { nombre: string; puntos: number; yo: boolean; puesto: number } }) {
  return (
    <li className={p.yo ? 'yo' : undefined}>
      <span className={`voc-puesto p${p.puesto}`}>{p.puesto}</span>
      <span>{p.nombre}{p.yo ? ' (you)' : ''}</span>
      <b>{p.puntos}</b>
    </li>
  );
}
