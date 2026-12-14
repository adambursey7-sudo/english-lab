import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import type { Ejercicio, Respuestas } from '../banco/tipos';
import { etiquetaParte } from '../banco/tipos';
import { MODO_CLASE } from '../marca';
import { consejosAyudante, fallosExplicados, pistaDe, queHayQueHacer } from '../motor/ayudante';
import { hayDiccionario } from '../motor/diccionario';
import { AvatarAyudante, EscenarioAyudante } from './AvatarAyudante';
import { PanelDiccionario, usePalabraMarcada } from './Diccionario';

type Props =
  | {
      /** Haciendo el ejercicio: qué hay que hacer, pistas (si se practica una parte suelta), consejos y diccionario. */
      fase: 'antes';
      ejercicio: Ejercicio;
      conPistas: boolean;
      /** La pregunta en la que está el alumno (para ofrecer primero su pista). */
      activo: number | null;
    }
  | {
      /** Ya corregido: explica cada fallo entero, además del diccionario. */
      fase: 'despues';
      lista: Ejercicio[];
      respuestas: Record<string, Respuestas>;
    };

type Vista = 'menu' | 'hacer' | 'pista' | 'consejos' | 'fallos' | 'diccionario';
type Marcada = { palabra: string; contexto: string };

const NOMBRE = MODO_CLASE ? 'Kate y Luke' : 'Tu ayudante';
const recorta = (t: string, max: number) => (t.length > max ? t.slice(0, max - 1) + '…' : t);

/**
 * El ayudante flotante, abajo a la derecha: un toque abre sus opciones. Si el alumno tiene una palabra marcada en el
 * texto, el botón se ofrece a explicarla y va directo al diccionario (lo que antes hacía el botón «Diccionario»).
 * Todo lo demás sale de lo que la app ya trae guardado (`motor/ayudante.ts`), sin servidor.
 */
export function Ayudante(props: Props) {
  const [vista, setVista] = useState<Vista | null>(null);
  const [marcadaAlAbrir, setMarcadaAlAbrir] = useState<Marcada | null>(null);
  const conDiccionario = hayDiccionario();
  const marcada = usePalabraMarcada(conDiccionario && vista === null);
  const cerrar = () => setVista(null);

  useEffect(() => {
    if (vista === null) return;
    const alPulsar = (e: KeyboardEvent) => { if (e.key === 'Escape') setVista(null); };
    document.addEventListener('keydown', alPulsar);
    return () => document.removeEventListener('keydown', alPulsar);
  }, [vista]);

  const abrir = () => {
    setMarcadaAlAbrir(marcada);
    setVista(marcada ? 'diccionario' : 'menu');
  };

  return (
    <div className={`ayudante${props.fase === 'antes' ? ' sobre-pie' : ''}`}>
      {vista === null && (
        <button
          type="button"
          className={`ayudante-boton${marcada ? ' con-palabra' : ''}`}
          // Al tocarlo, el móvil quita la selección antes del clic: la palabra se guarda al abrir, no se vuelve a leer.
          onPointerDown={(e) => e.preventDefault()}
          onClick={abrir}
          aria-label={marcada ? `¿Qué significa ${marcada.palabra}?` : `Pedir ayuda a ${NOMBRE}`}
        >
          {marcada && <span className="ayudante-globo">¿Qué es «{recorta(marcada.palabra, 18)}»?</span>}
          <AvatarAyudante />
        </button>
      )}
      {vista === 'diccionario' && createPortal(<PanelDiccionario inicial={marcadaAlAbrir} onCerrar={cerrar} />, document.body)}
      {vista !== null && vista !== 'diccionario' && createPortal(
        // En la clase de Kate salen ella y Luke de pie sobre la página, con un bocadillo encima; en la versión de venta, un panel normal.
        <div className={MODO_CLASE ? 'ayudante-velo' : 'diccionario-velo'} onClick={cerrar}>
          <div className={`ayudante-panel ${MODO_CLASE ? 'ayudante-globazo' : 'diccionario-panel'}`} role="dialog" aria-label={NOMBRE} onClick={(e) => e.stopPropagation()}>
            <div className="diccionario-cabeza">
              {!MODO_CLASE && <AvatarAyudante lado={44} />}
              <h2>{MODO_CLASE && vista === 'menu' ? pregunta(props) : NOMBRE}</h2>
              {vista !== 'menu' && <button type="button" className="btn chico sec" onClick={() => setVista('menu')}>Volver</button>}
              <button type="button" className="btn chico sec" onClick={cerrar}>Cerrar</button>
            </div>
            <div key={vista} className={MODO_CLASE ? 'ayudante-globazo-dentro' : 'ayudante-dentro'}>
              {vista === 'menu' && <Menu {...props} conDiccionario={conDiccionario} ir={setVista} />}
              {vista === 'hacer' && props.fase === 'antes' && (
                <Bocadillo titulo="Qué hay que hacer">
                  <ul>{queHayQueHacer(props.ejercicio).map((l) => <li key={l}>{l}</li>)}</ul>
                </Bocadillo>
              )}
              {vista === 'pista' && props.fase === 'antes' && <Pistas ejercicio={props.ejercicio} activo={props.activo} />}
              {vista === 'consejos' && <Consejos ejercicio={props.fase === 'antes' ? props.ejercicio : props.lista[0]} />}
              {vista === 'fallos' && props.fase === 'despues' && <Fallos lista={props.lista} respuestas={props.respuestas} />}
            </div>
          </div>
          {MODO_CLASE && <div className="ayudante-suelo" onClick={(e) => e.stopPropagation()}><EscenarioAyudante /></div>}
        </div>,
        document.body,
      )}
    </div>
  );
}

function pregunta(props: Props): string {
  if (props.fase === 'antes') return '¿En qué te ayudo?';
  return fallosExplicados(props.lista, props.respuestas).length > 0 ? '¿Vemos qué ha pasado?' : '¿Qué quieres mirar?';
}

function Bocadillo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="ayudante-bocadillo">
      <div className="eyebrow">{titulo}</div>
      {children}
    </div>
  );
}

function Menu(props: Props & { conDiccionario: boolean; ir: (v: Vista) => void }) {
  const { ir, conDiccionario } = props;
  const ejercicio = props.fase === 'antes' ? props.ejercicio : props.lista.length === 1 ? props.lista[0] : undefined;
  const hayConsejos = ejercicio !== undefined && consejosAyudante(ejercicio).length > 0;
  const nFallos = props.fase === 'despues' ? fallosExplicados(props.lista, props.respuestas).length : 0;
  return (
    <>
      {!MODO_CLASE && <p className="ayudante-saludo">{pregunta(props)}</p>}
      <div className="ayudante-opciones">
        {props.fase === 'antes' && <button type="button" className="btn sec" onClick={() => ir('hacer')}>¿Qué hay que hacer aquí?</button>}
        {props.fase === 'antes' && props.conPistas && <button type="button" className="btn sec" onClick={() => ir('pista')}>Dame una pista</button>}
        {props.fase === 'despues' && nFallos > 0 && (
          <button type="button" className="btn sec" onClick={() => ir('fallos')}>Explícame {nFallos === 1 ? 'mi fallo' : `mis ${nFallos} fallos`}</button>
        )}
        {hayConsejos && <button type="button" className="btn sec" onClick={() => ir('consejos')}>Consejos para esta parte</button>}
        {conDiccionario && <button type="button" className="btn sec" onClick={() => ir('diccionario')}>¿Qué significa una palabra?</button>}
      </div>
      {props.fase === 'antes' && !props.conPistas && (
        <p className="silencio pequeno">En un examen completo no doy pistas de las respuestas: es un simulacro. Si practicas esta parte suelta, te ayudo con cada pregunta.</p>
      )}
      {conDiccionario
        ? <p className="silencio pequeno">Truco: mantén el dedo sobre una palabra del texto para marcarla y tócame. Te digo qué significa en esa frase y te la guardo en «Mis palabras».</p>
        : <p className="silencio pequeno">Con tu cuenta también te explico las palabras que no entiendas.</p>}
    </>
  );
}

function Pistas({ ejercicio, activo }: { ejercicio: Ejercicio; activo: number | null }) {
  const [n, setN] = useState(() => (ejercicio.items.some((i) => i.n === activo) ? (activo as number) : ejercicio.items[0]?.n));
  const item = ejercicio.items.find((i) => i.n === n);
  if (!item) return null;
  const pista = pistaDe(ejercicio, item);
  return (
    <>
      {ejercicio.items.length > 1 && (
        <div className="letras" role="group" aria-label="Pregunta">
          {ejercicio.items.map((i) => (
            <button key={i.n} type="button" className="letra-btn" aria-pressed={i.n === n} onClick={() => setN(i.n)}>{i.n}</button>
          ))}
        </div>
      )}
      <Bocadillo titulo={ejercicio.items.length > 1 ? `Pista de la ${n}` : 'Pista'}>
        <p>{pista.texto}</p>
      </Bocadillo>
      <p className="silencio pequeno">
        {pista.propia ? 'No te digo la respuesta: inténtalo y, al corregir, te lo explico entero.' : 'Para esta pregunta solo te puedo dar un consejo general. Al corregir te la explico entera.'}
      </p>
    </>
  );
}

function Consejos({ ejercicio }: { ejercicio: Ejercicio | undefined }) {
  if (!ejercicio) return null;
  return (
    <>
      {consejosAyudante(ejercicio).map((c) => (
        <Bocadillo key={c.parte} titulo={c.titulo}>
          <ul>{c.puntos.map((p) => <li key={p}>{p}</li>)}</ul>
        </Bocadillo>
      ))}
    </>
  );
}

function Fallos({ lista, respuestas }: { lista: Ejercicio[]; respuestas: Record<string, Respuestas> }) {
  const fallos = fallosExplicados(lista, respuestas);
  return (
    <div className="ayudante-fallos">
      {fallos.map((f, k) => (
        <details key={`${f.ejercicio.id}-${f.n}`} className="ayudante-fallo" open={k === 0}>
          <summary>
            <b>{lista.length > 1 ? `${etiquetaParte(f.ejercicio.examen, f.ejercicio.parte)} · ` : ''}Pregunta {f.n}</b>
            <span>{f.tuya ? `Pusiste: ${recorta(f.tuya, 60)}` : 'Sin contestar'}</span>
          </summary>
          {f.porQue && <p><b>Por qué no vale:</b> {f.porQue}</p>}
          {f.regla && <p><b>Para la próxima:</b> {f.regla}</p>}
          <p><b>La buena:</b> {f.buena}</p>
          {f.correcto && <p className="silencio">{f.correcto}</p>}
        </details>
      ))}
    </div>
  );
}
