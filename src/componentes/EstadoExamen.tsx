import { etiquetaParte, nombreDestreza, type Ejercicio } from '../banco/tipos';
import { textoIntentos, type Color, type EstadoExamen, type EstadoPapel, type MarcaGrupo } from '../motor/marcas';

/** Clases del color de una marca: `est-verde`, `est-amarillo`, `est-rojo` o `est-gris`, y `est-sin` si está sin hacer. */
export function claseEstado(m: { color: Color; hecho?: boolean; hechas?: number }): string {
  const sinHacer = m.hecho === false || m.hechas === 0;
  return `est-${m.color}${sinHacer ? ' est-sin' : ''}`;
}

/** El punto de color. Va siempre junto a sus palabras: lleno = hecho, medio = a medias, hueco = sin hacer. */
export function Punto() {
  return <i className="punto" aria-hidden="true" />;
}

/** «31 de 56 · hecho 2 veces», «3 de 8 partes hechas» o «Sin hacer». */
export function textoGrupo(m: MarcaGrupo): string {
  return m.veces > 1 ? `${m.texto} · hecho ${m.veces} veces` : m.texto;
}

/** Las partes de un papel, una por fila, con su color, su resultado y sus intentos. Tocar una la abre. */
export function FilasParte({ papel, onEmpezar }: { papel: EstadoPapel; onEmpezar: (lista: Ejercicio[]) => void }) {
  return (
    <ul className="filas-parte">
      {papel.partes.map(({ ejercicio, marca }) => (
        <li key={ejercicio.id}>
          <button type="button" className={`fila-parte ${claseEstado(marca)}`} onClick={() => onEmpezar([ejercicio])}>
            <Punto />
            <span className="nombre">{etiquetaParte(ejercicio.examen, ejercicio.parte)} · {ejercicio.nombreParte}</span>
            <span className="como">
              {marca.texto}
              {marca.intentos > 0 && ` · ${textoIntentos(marca.intentos)}`}
              {marca.ultima && ` · la última, ${marca.ultima.aciertos} de ${marca.ultima.total}`}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Todas las partes del examen en una tira de cuadritos (un grupo por papel): el examen entero de un vistazo. */
export function Tira({ estado }: { estado: EstadoExamen }) {
  return (
    <span className="tira" aria-hidden="true">
      {estado.papeles.map((p) => (
        <span key={p.destreza} className="tira-papel" title={`${nombreDestreza(estado.examen, p.destreza)}: ${p.marca.texto}`}>
          {p.partes.map(({ ejercicio, marca }) => <i key={ejercicio.id} className={claseEstado(marca)} />)}
        </span>
      ))}
    </span>
  );
}
