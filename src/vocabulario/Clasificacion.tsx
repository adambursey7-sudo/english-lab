import { useEffect, useState } from 'react';
import { NOMBRES_EXAMEN, type Examen } from '../banco/tipos';
import type { Perfil } from '../motor/perfiles';
import { clasificacionGuardada, conPuesto, pedirClasificacion, type Clasificacion as Tabla } from './envio';
import './vocabulario.css';

const VISIBLES = 5;

/** La clasificación de la semana del examen que está mirando. Cada alumno recibe solo las de los exámenes que prepara. */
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
  if (tabla && !grupo) return null; // un examen que no es de nadie de la clase (los de Canarias)
  const lista = conPuesto(grupo ?? []);
  const yo = lista.find((p) => p.yo);
  const arriba = toda ? lista : lista.slice(0, VISIBLES);
  return (
    <section className="voc-tabla" aria-label={`Clasificación de ${NOMBRES_EXAMEN[examen]}`}>
      <h2>Clasificación · {NOMBRES_EXAMEN[examen]}</h2>
      <p className="silencio pequeno">Esta semana, un punto por acierto. De cada ejercicio cuenta tu mejor vez{examen === 'pau' ? ' y el vocabulario suma hasta 60 al día' : ''}. El lunes empieza de cero.</p>
      {lista.length > 0 ? (
        <ol>
          {arriba.map((p, i) => <Fila key={i} p={p} />)}
          {yo && !arriba.includes(yo) && <Fila p={yo} />}
        </ol>
      ) : (
        <p className="silencio">{estado === 'cargando' ? 'Cargando…' : estado === 'lista' ? 'Aún no hay puntos esta semana. ¡Puedes ser el primer nombre de la lista!' : 'No se ha podido cargar ahora. Tus puntos se guardan y subirán solos.'}</p>
      )}
      {lista.length > VISIBLES && <button type="button" className="btn enlace" onClick={() => setToda(!toda)}>{toda ? 'Ver menos' : 'Ver todos'}</button>}
      {lista.length > 0 && estado === 'sin-conexion' && <p className="silencio pequeno">Sin conexión con la clase: es la última que se guardó.</p>}
    </section>
  );
}

function Fila({ p }: { p: { nombre: string; puntos: number; yo: boolean; puesto: number } }) {
  return (
    <li className={p.yo ? 'yo' : undefined}>
      <span className={`voc-puesto p${p.puesto}`}>{p.puesto}</span>
      <span>{p.nombre}{p.yo ? ' (tú)' : ''}</span>
      <b>{p.puntos}</b>
    </li>
  );
}
