import { useState } from 'react';
import { enviarAvisoJuego, estadoAviso, idAvisoJuego, type MotivoAviso } from '../motor/avisos';
import { sonar } from '../motor/sonidos';

/** Lo que salió en pantalla: sin esto, Adam no podría repetir la pregunta (las opciones cambian cada vez). */
export interface PreguntaVista {
  /** Juego o tema: «completar», «gramatica-modales», «verbos». */
  juego: string;
  /** Lo que identifica la pregunta dentro del juego (la palabra o la frase). */
  clave: string;
  pregunta: string;
  opciones?: readonly string[];
  /** La que la app da por buena. */
  buena: string;
  respuesta?: string;
}

const MOTIVOS: { id: MotivoAviso; texto: string }[] = [
  { id: 'respuesta-mal', texto: 'My answer should be right' },
  { id: 'pregunta-rara', texto: 'Something is wrong with the question or the options' },
  { id: 'audio-texto', texto: 'The audio or the translation is wrong' },
  { id: 'otro', texto: 'Something else' },
];

/** La bandera de los juegos, la gramática y los verbos. `corta`: solo el icono, para las listas de «To review». */
export function AvisoJuego({ vista, corta = false }: { vista: PreguntaVista; corta?: boolean }) {
  const id = idAvisoJuego(vista.juego, vista.clave);
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState<MotivoAviso>('respuesta-mal');
  const [comentario, setComentario] = useState('');
  const [estado, setEstado] = useState<'nuevo' | 'enviando' | 'llegado' | 'pendiente'>(() => estadoAviso(id, 1));
  const avisado = estado === 'llegado' || estado === 'pendiente';
  const enviar = async () => {
    setEstado('enviando');
    const llegado = await enviarAvisoJuego(id, vista, motivo, comentario);
    setEstado(llegado ? 'llegado' : 'pendiente');
    if (llegado) sonar('enviado');
    setAbierto(false);
  };
  const etiqueta = avisado ? 'Reported' : 'Report a mistake';
  return (
    <div className={`aviso aviso-juego${corta ? ' corta' : ''}`}>
      <button type="button" className={`bandera${avisado ? ' puesta' : ''}`} aria-label={corta ? `${etiqueta}: ${vista.clave}` : undefined} aria-expanded={abierto} onClick={() => setAbierto((v) => !v)}>
        <span aria-hidden="true">⚑</span>{!corta && <span> {etiqueta}</span>}
      </button>
      {abierto && (
        <div className="aviso-panel" role="group" aria-label="Report a mistake">
          <b>What’s wrong?</b>
          {MOTIVOS.map((m) => (
            <label key={m.id} className="aviso-motivo">
              <input type="radio" name={`motivo-${id}`} checked={motivo === m.id} onChange={() => setMotivo(m.id)} /> {m.texto}
            </label>
          ))}
          <textarea className="campo" rows={2} maxLength={180} aria-label="Tell us more (optional)" placeholder="Tell us more (optional)" value={comentario} onChange={(e) => setComentario(e.target.value)} />
          <div className="aviso-botones">
            <button type="button" className="btn chico" disabled={estado === 'enviando'} onClick={() => void enviar()}>{estado === 'enviando' ? 'Sending…' : 'Send'}</button>
            <button type="button" className="btn chico sec" onClick={() => setAbierto(false)}>Cancel</button>
          </div>
        </div>
      )}
      {!abierto && avisado && <span className="aviso-nota" role="status">{estado === 'llegado' ? 'Sent. Thank you!' : 'Saved. It will be sent when Adam’s computer is on.'}</span>}
    </div>
  );
}
