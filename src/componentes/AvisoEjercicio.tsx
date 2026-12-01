import { sonar } from '../motor/sonidos';
import { useState } from 'react';
import type { Ejercicio } from '../banco/tipos';
import { MOTIVOS, enviarAviso, estadoAviso, type MotivoAviso } from '../motor/avisos';

interface Props {
  ejercicio: Ejercicio;
  n: number;
  respuesta: string;
}

/** Bandera junto al número de cada pregunta: avisa a Adam de que la pregunta o su corrección parecen estar mal. */
export function AvisoEjercicio({ ejercicio, n, respuesta }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoAviso>('respuesta-mal');
  const [comentario, setComentario] = useState('');
  const [estado, setEstado] = useState<'nuevo' | 'enviando' | 'llegado' | 'pendiente'>(() => estadoAviso(ejercicio.id, n));

  const enviar = async () => {
    setEstado('enviando');
    const llegado = await enviarAviso(ejercicio, n, motivo, comentario, respuesta);
    setEstado(llegado ? 'llegado' : 'pendiente');
    if (llegado) sonar('enviado');
    setAbierto(false);
  };
  const avisado = estado === 'llegado' || estado === 'pendiente';

  return (
    <div className="aviso">
      <button
        type="button"
        className={`bandera${avisado ? ' puesta' : ''}`}
        aria-label={avisado ? `Pregunta ${n}: aviso enviado` : `Avisar de un error en la pregunta ${n}`}
        title={avisado ? 'Aviso enviado' : 'Avisar de un error'}
        aria-expanded={abierto}
        onClick={() => setAbierto((v) => !v)}
      >
        <span aria-hidden="true">⚑</span>
      </button>
      {abierto && (
        <div className="aviso-panel" role="group" aria-label={`Avisar de un error en la pregunta ${n}`}>
          <b>¿Qué pasa con la pregunta {n}?</b>
          {MOTIVOS.map((m) => (
            <label key={m.id} className="aviso-motivo">
              <input type="radio" name={`motivo-${ejercicio.id}-${n}`} checked={motivo === m.id} onChange={() => setMotivo(m.id)} /> {m.texto}
            </label>
          ))}
          <textarea className="campo" rows={2} maxLength={500} placeholder="Cuéntalo en una frase (opcional)" value={comentario} onChange={(e) => setComentario(e.target.value)} />
          <div className="aviso-botones">
            <button type="button" className="btn" disabled={estado === 'enviando'} onClick={enviar}>{estado === 'enviando' ? 'Enviando…' : 'Enviar aviso'}</button>
            <button type="button" className="btn sec" onClick={() => setAbierto(false)}>Cancelar</button>
          </div>
        </div>
      )}
      {!abierto && estado === 'llegado' && <span className="aviso-nota">Aviso enviado, gracias.</span>}
      {!abierto && estado === 'pendiente' && <span className="aviso-nota">Guardado; se enviará cuando haya conexión con el ordenador de Adam.</span>}
    </div>
  );
}
