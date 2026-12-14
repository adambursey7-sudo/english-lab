import { MODO_CLASE, PROFE } from '../marca';
import { AvisoConexion } from '../componentes/AvisoConexion';
import { useEffect, useRef, useState } from 'react';
import type { Destreza, Ejercicio, Respuestas } from '../banco/tipos';
import { apuntarResultado, intentosDe, leerHistorial, respuestasCorregibles } from '../motor/historial';
import { encolarIntento, montarIntento } from '../motor/intentos';
import { Ayudante } from '../componentes/Ayudante';
import { EstadoEnvio } from '../componentes/EstadoEnvio';
import { sonar } from '../motor/sonidos';
import { estaGuardada, fraseConSolucion, guardarPalabra, limpiarPalabra } from '../motor/diccionario';
import { URL_SERVIDOR } from '../config';
import { InsigniaVez } from '../componentes/InsigniaVez';
import { NOMBRES_EXAMEN, etiquetaParte } from '../banco/tipos';
import { TextoHuecos } from '../componentes/TextoHuecos';
import { FRASES_VINETA, alternativasDe, bandaDe, comunesDe, corrigeEjercicio, letra, partesVerdaderoFalso, textoRespuesta, vinetaDe, type ItemCorregido } from '../motor/corregir';
import { ResultadoRedaccion, ResultadoReplica } from '../componentes/Redaccion';
import { compartir, textoEjercicioParaCompartir } from '../motor/entregas';
import { perfilActivo } from '../motor/perfiles';
import { montarExamen, practicarParte } from '../motor/examen';
import { partesDe } from '../banco';
import { anclaFallo, fallosDe, type Fallo } from '../motor/fallos';

interface Props {
  lista: Ejercicio[];
  respuestas: Record<string, Respuestas>;
  onRepetir: () => void;
  onInicio: () => void;
  /** Empezar otra lista (otro de esta parte, la siguiente parte, otro examen completo). */
  onEmpezar: (lista: Ejercicio[]) => void;
  /** Abrir los consejos de la parte (solo C1). */
  onConsejos?: (destreza: Destreza, parte: number) => void;
  /** Ya se apuntó y se vio el pop-up (se vuelve de Consejos): no repetir ninguna de las dos cosas. */
  visto?: boolean;
  /** Se está revisando un intento de otro día (desde «Mis ejercicios»): no se apunta nada y se dice de cuándo era. */
  revision?: string;
  /** El profesor está viendo el intento de un alumno: su nombre de pila. */
  deQuien?: string;
  /** Segundos que estuvo en cada ejercicio (para el registro del intento). */
  tiempos?: Record<string, number>;
}

export function Resultado({ lista, respuestas, onRepetir, onInicio, onEmpezar, onConsejos, visto, revision, deQuien, tiempos }: Props) {
  // Lo que había apuntado antes de esta corrección (se lee una vez, antes de apuntar la de ahora).
  const apuntado = useRef(false);
  /** El intento de esta corrección, si se ha mandado al profesor (para decir si ha llegado). */
  const [intentoId, setIntentoId] = useState<string>();
  /** Se ha quitado la ventana de la nota: la barra vuelve a crecer para que se vea. */
  const [veloFuera, setVeloFuera] = useState(false);
  const [antes] = useState(() => (revision ? [] : leerHistorial()));
  const corregidos = lista.map((e) => corrigeEjercicio(e, respuestas[e.id] ?? {}));
  const fallos = fallosDe(corregidos);
  const aciertos = corregidos.reduce((n, c) => n + c.aciertos, 0);
  const total = corregidos.reduce((n, c) => n + c.total, 0);
  const porcentaje = total === 0 ? 0 : Math.round((aciertos / total) * 100);
  const pendientes = corregidos.reduce((n, c) => n + c.pendientes, 0);
  const soloLibre = total === 0;
  // Nada contestado en toda la corrección: se enseña, pero no cuenta como intento en su progreso.
  const todoVacio = lista.every((e) => e.items.every((i) => (respuestas[e.id]?.[i.n] ?? '').trim() === ''));
  const primero = lista[0];
  const examen = primero?.examen ?? 'c1';
  const destreza = primero?.destreza ?? 'reading-use';
  const banda = bandaDe(examen, porcentaje);
  // Qué se puede hacer después: si era una parte suelta, otra de esa parte y la siguiente; si era un examen, otro.
  const unaParte = lista.length === 1;
  const siguiente = unaParte ? partesDe(examen, destreza).find((p) => p.parte > primero.parte) : undefined;
  const otraDeEsta = unaParte && partesDe(examen, destreza).some((p) => p.parte === primero.parte && p.cuantos > 1);

  // Se apunta una vez por corrección, al entrar en la pantalla (el inicio enseña el progreso con esto).
  useEffect(() => {
    if (visto || revision || todoVacio || apuntado.current) return;
    apuntado.current = true;
    // El intento entero: se apunta en el móvil (cada ejercicio con lo que contestó) y se deja en la cola para subir al
    // PC del profesor; si ahora no hay conexión, sube solo más tarde.
    const intento = montarIntento(corregidos, respuestas, tiempos);
    apuntarResultado(corregidos.map((c, k) => ({ id: c.ejercicio.id, aciertos: c.aciertos, total: c.total, respuestas: respuestasCorregibles(c.ejercicio, respuestas[c.ejercicio.id] ?? {}), intento: intento.id, segundos: intento.partes[k].segundos, vacias: intento.partes[k].vacias })));
    sonar(total > 0 && aciertos === total ? 'perfecto' : 'terminar');
    if (perfilActivo()) {
      encolarIntento(intento);
      if (URL_SERVIDOR) setIntentoId(intento.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="app">
      <AvisoConexion />
      {!soloLibre && !todoVacio && !visto && !revision && (MODO_CLASE || fallos.length > 0) && (
        <ResumenPopup vineta={MODO_CLASE ? vinetaDe(porcentaje) : undefined} fallos={fallos} onVerTodo={() => irAlFallo(fallos[0]?.ancla)} onFuera={() => setVeloFuera(true)} />
      )}
      <header className={`cabecera aula compacta tono-${destreza}`}>
        <div className="cabecera-dentro">
          <div>
            <div className="sub">{NOMBRES_EXAMEN[examen]}{unaParte ? ` · ${etiquetaParte(examen, primero.parte)}` : ' · examen completo'}</div>
            <div className="titulo">Corrección</div>
          </div>
          {!soloLibre && <span className="banda-nota">{banda.etiqueta}</span>}
        </div>
      </header>

      <main className="contenido">
        {revision && <p className="aviso-revision">{deQuien ? `Intento de ${deQuien}, del ${revision}. Lo ves como lo ve ${deQuien}; aquí no se apunta nada.` : `Estás viendo tu intento de ${revision}. Aquí no se apunta nada nuevo.`}</p>}
        {soloLibre ? (
          <div className="hoja nota-grande">
            <div className="cifra" style={{ fontSize: 28 }}>{todoVacio ? 'Sin contestar' : pendientes > 0 ? 'Guardado' : 'Terminado'}</div>
            <p className="silencio">
              {todoVacio
                ? 'No has escrito ni hecho nada en esta parte. Abajo tienes el modelo, y puedes repetirla cuando quieras.'
                : pendientes > 0
                ? 'Esta parte no se corrige sola. Para que ' + PROFE + ' te la corrija y te ponga nota, pulsa «Enviar a ' + PROFE + '» debajo de tu texto. Mientras, compárala con el modelo.'
                : 'Esta parte no se corrige sola. Lee «Cómo hacerlo bien» y repítela cuando quieras.'}
            </p>
          </div>
        ) : (
          <div className="hoja nota-grande">
            {MODO_CLASE && (
              <div className="vineta-nota">
                <img src={`${import.meta.env.BASE_URL}img/nota-${vinetaDe(porcentaje)}.jpg`} alt={FRASES_VINETA[vinetaDe(porcentaje)]} />
              </div>
            )}
            <div className="cifra">
              {aciertos} <span>de {total}</span>
              <span className="porcentaje">{porcentaje} %</span>
            </div>
            <div className="barra" aria-hidden="true"><div key={veloFuera ? 'vista' : 'tapada'} style={{ width: `${porcentaje}%` }} /></div>
            <p><b>{banda.etiqueta}.</b> <span className="silencio">{banda.detalle}</span></p>
            {todoVacio ? <p className="silencio">No has contestado nada, así que esta corrección no se ha apuntado en tu progreso. Puedes repetirla cuando quieras.</p> : <p className="silencio">{frase(porcentaje)}</p>}
            {pendientes > 0 && <p className="silencio pequeno">Además hay {pendientes} {pendientes === 1 ? 'texto' : 'textos'} para que corrija {PROFE}.</p>}
          </div>
        )}

        {intentoId && <EstadoEnvio intentoId={intentoId} />}

        {corregidos.map((c) => (
          <section key={c.ejercicio.id} style={{ display: 'grid', gap: 12 }}>
            <h2>
              {etiquetaParte(c.ejercicio.examen, c.ejercicio.parte)} · {c.ejercicio.nombreParte}
              {c.total > 0 && <span className="silencio"> · {c.aciertos}/{c.total}</span>}
            </h2>
            {!revision && perfilActivo() && (() => {
              // Con `visto` ya se apuntó esta vez (se vuelve de Consejos): los de antes son uno menos.
              const previos = intentosDe(antes, c.ejercicio.id);
              const aqui = visto ? previos.slice(0, -1) : previos;
              return <InsigniaVez ejercicio={c.ejercicio} vez={aqui.length + 1} previos={[...aqui, { id: c.ejercicio.id, fecha: '', aciertos: c.aciertos, total: c.total }]} />;
            })()}

            {c.ejercicio.texto && (
              <div className="hoja">
                <TextoHuecos
                  texto={c.ejercicio.texto}
                  titulo={c.ejercicio.titulo}
                  hueco={(n) => {
                    const ic = c.items.find((x) => x.item.n === n);
                    if (!ic) return null;
                    const it = ic.item;
                    // Réplica del diálogo (PAU): texto libre, no hay bien ni mal; en el hueco va lo que escribió, recortado.
                    if (it.tipo === 'redaccion') {
                      const escrito = ic.respuesta.trim();
                      return <span className="hueco libre"><span className="num">{n}</span>{escrito ? (escrito.length > 34 ? `${escrito.slice(0, 32).trimEnd()}…` : escrito) : '……'}</span>;
                    }
                    const conLetra = it.tipo === 'opciones' || it.tipo === 'emparejar';
                    const tuya = conLetra ? (ic.respuesta === '' ? '' : letra(Number(ic.respuesta))) : ic.respuesta;
                    const buena = it.tipo === 'opciones' || it.tipo === 'emparejar' ? letra(it.correcta) : ic.solucion;
                    // Si acertó con otra respuesta aceptada («much» en vez de «everything»), se ve la suya.
                    if (ic.correcto) return <span className="hueco ok"><span className="num">{n}</span>{conLetra ? buena : textoRespuesta(ic).trim()}</span>;
                    return (
                      <>
                        {tuya && <span className="hueco ko"><span className="num">{n}</span>{tuya}</span>}
                        <span className={`hueco ok${tuya ? '' : ' vacio'}`}>{!tuya && <span className="num">{n}</span>}{buena}</span>
                      </>
                    );
                  }}
                />
              </div>
            )}

            {c.ejercicio.audio && (
              <details className="hoja plegable">
                <summary>Ver la transcripción</summary>
                <div className="transcripcion">
                  {c.ejercicio.audio.guion.map((l, i) =>
                    'quien' in l ? (
                      <p key={i}>
                        <b>{c.ejercicio.audio?.hablantes.find((h) => h.id === l.quien)?.descripcion ?? l.quien}:</b> {l.texto}
                      </p>
                    ) : null,
                  )}
                </div>
              </details>
            )}

            {c.ejercicio.secciones && (
              <details className="hoja plegable">
                <summary>Volver a leer los textos</summary>
                {c.ejercicio.secciones.map((s) => (
                  <section key={s.letra} className="seccion">
                    <div className="seccion-cabeza"><span className="letra-grande">{s.letra}</span>{s.titulo && <b>{s.titulo}</b>}</div>
                    <div className="texto">{s.texto.split(/\n\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>
                  </section>
                ))}
              </details>
            )}

            {c.ejercicio.items.some((i) => i.tipo === 'redaccion' && i.tipoTexto === 'dialogue') && (
              <EnviarDialogo ejercicio={c.ejercicio} respuestas={respuestas[c.ejercicio.id] ?? {}} />
            )}

            <div className="items">
              {c.items.map((ic) => {
                if (ic.item.tipo === 'redaccion' && ic.item.tipoTexto === 'dialogue') {
                  return <ResultadoReplica key={ic.item.n} item={ic.item} texto={ic.respuesta} />;
                }
                if (ic.item.tipo === 'redaccion') {
                  if (c.ejercicio.elegir !== undefined && ic.respuesta.trim() === '') return null;
                  return <ResultadoRedaccion key={ic.item.n} ejercicio={c.ejercicio} item={ic.item} texto={ic.respuesta} />;
                }
                if (ic.item.tipo === 'hablar') {
                  return (
                    <div key={ic.item.n} className="resultado-item pendiente">
                      <div className="fila"><span className="num" style={{ fontWeight: 700 }}>{ic.item.n}</span><span>{ic.item.pregunta ?? c.ejercicio.nombreParte}</span><span className="silencio">{ic.respuesta === 'hecho' ? 'hecha' : 'sin hacer'}</span></div>
                      {ic.item.modelo && <p className="explica">{ic.item.modelo}</p>}
                    </div>
                  );
                }
                return <ResultadoItem key={ic.item.n} ic={ic} comunes={comunesDe(c.ejercicio, ic.item)} ancla={anclaFallo(c.ejercicio.id, ic.item.n)} texto={deQuien ? undefined : c.ejercicio.texto} />;
              })}
            </div>
          </section>
        ))}

        {deQuien ? (
          <div className="acciones">
            <button className="btn" onClick={onInicio}>Volver a los intentos</button>
          </div>
        ) : (
        <div className="acciones">
          {onConsejos && examen === 'c1' && destreza !== 'prueba' && (
            <button type="button" className="btn sec" onClick={() => onConsejos(destreza, unaParte ? primero.parte : 0)}>
              {unaParte ? `Consejos para ${etiquetaParte(examen, primero.parte)}` : 'Consejos para este papel'}
            </button>
          )}
          {siguiente ? (
            <button className="btn" onClick={() => onEmpezar(practicarParte(examen, destreza, siguiente.parte))}>
              Siguiente parte · {etiquetaParte(examen, siguiente.parte)}
            </button>
          ) : unaParte ? (
            <button className="btn" onClick={onInicio}>Volver al inicio</button>
          ) : (
            <button className="btn" onClick={() => onEmpezar(montarExamen(examen, destreza))}>Otro examen completo</button>
          )}
          <div className="fila-botones">
            {otraDeEsta && <button className="btn sec" onClick={() => onEmpezar(practicarParte(examen, destreza, primero.parte))}>Otro de esta parte</button>}
            <button className="btn sec" onClick={onRepetir}>Repetir</button>
            {(siguiente || !unaParte) && <button className="btn sec" onClick={onInicio}>Inicio</button>}
          </div>
        </div>
        )}
      </main>
      <Ayudante fase="despues" lista={lista} respuestas={respuestas} />
    </div>
  );
}

/** Lleva la vista al primer fallo de la corrección (el resumen del pop-up dice qué, aquí está el porqué completo). */
function irAlFallo(ancla?: string) {
  if (!ancla) return;
  window.setTimeout(() => document.getElementById(ancla)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 450);
}

/**
 * Al terminar: Kate recortada baja desde arriba (solo en la versión de clase) y, si hubo fallos, debajo va un resumen
 * corto de por qué falló cada uno. Sin fallos se va sola a los 4 s; con fallos se queda hasta que se cierra, y
 * «Ver las correcciones» baja al primero (la pantalla de debajo tiene todas, con su explicación entera).
 */
function ResumenPopup({ vineta, fallos, onVerTodo, onFuera }: { vineta?: 1 | 2 | 3 | 4 | 5; fallos: Fallo[]; onVerTodo: () => void; onFuera?: () => void }) {
  const [fase, setFase] = useState<'dentro' | 'saliendo' | 'fuera'>('dentro');
  const conFallos = fallos.length > 0;
  useEffect(() => {
    if (fase === 'dentro' && !conFallos) {
      const t = window.setTimeout(() => setFase('saliendo'), 4000);
      return () => window.clearTimeout(t);
    }
    if (fase === 'saliendo') {
      const t = window.setTimeout(() => { setFase('fuera'); onFuera?.(); }, 400);
      return () => window.clearTimeout(t);
    }
  }, [fase, conFallos]);
  if (fase === 'fuera') return null;
  const cerrar = () => setFase('saliendo');
  const mostrados = fallos.slice(0, MAX_EN_POPUP);
  return (
    <div className={`kate-velo${fase === 'saliendo' ? ' saliendo' : ''}${conFallos ? ' con-fallos' : ''}`} onClick={cerrar}>
      {vineta && !conFallos && (
        <button type="button" className="kate-popup" aria-label="Cerrar">
          <img src={`${import.meta.env.BASE_URL}img/vineta-${vineta}.png`} alt={FRASES_VINETA[vineta]} />
        </button>
      )}
      {/* Con fallos no va la Kate pequeña: la viñeta grande de la corrección ya se ve arriba, detrás del velo. */}
      {conFallos && (
        <div className="resumen-fallos" role="dialog" aria-label="Por qué fallaste" onClick={(e) => e.stopPropagation()}>
          <h2>{fallos.length === 1 ? 'Un fallo' : `${fallos.length} fallos`}: esto es lo que pasó</h2>
          <ul>
            {mostrados.map((f) => (
              <li key={f.ancla}>
                <div className="que"><b>{f.parte} · {f.n}</b> <span className="tuya">{f.tuya || 'sin contestar'}</span> → <span className="buena">{f.buena}</span></div>
                {f.motivo && <div className="porque">{f.motivo}</div>}
              </li>
            ))}
          </ul>
          {fallos.length > mostrados.length && <p className="silencio pequeno">… y {fallos.length - mostrados.length} más, abajo.</p>}
          <div className="fila-botones">
            <button type="button" className="btn" onClick={() => { cerrar(); onVerTodo(); }}>Ver las correcciones</button>
            <button type="button" className="btn sec" onClick={cerrar}>Cerrar</button>
          </div>
        </div>
      )}
    </div>
  );
}

const MAX_EN_POPUP = 3;

/** Diálogo de la PAU: un solo botón para mandarle a Adam todas las réplicas juntas. */
function EnviarDialogo({ ejercicio, respuestas }: { ejercicio: Ejercicio; respuestas: Respuestas }) {
  const [aviso, setAviso] = useState('');
  const escritas = ejercicio.items.filter((i) => i.tipo === 'redaccion' && (respuestas[i.n] ?? '').trim() !== '').length;
  if (escritas === 0) return <p className="silencio pequeno">No has escrito ninguna réplica. Abajo tienes una respuesta modelo para cada hueco.</p>;
  const enviar = async () => {
    const que = await compartir(textoEjercicioParaCompartir(ejercicio, respuestas, perfilActivo()?.nombre), 'English Lab · diálogo');
    setAviso(que === 'compartido' ? 'Enviado.' : que === 'copiado' ? 'Texto copiado y WhatsApp abierto: pégalo en el chat de ' + PROFE + '.' : 'No se pudo compartir: copia el texto a mano.');
  };
  return (
    <div className="fila" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
      <button type="button" className="btn chico" onClick={enviar}>Enviar el diálogo a {PROFE}</button>
      <span className="silencio pequeno">{aviso || `${escritas} de ${ejercicio.items.length} réplicas. Compáralas con el modelo mientras ${PROFE} las corrige.`}</span>
    </div>
  );
}

/**
 * La palabra buena de un fallo que se puede guardar en «Mis palabras» (con su frase del texto y la explicación del
 * examen como significado; no gasta diccionario). Solo palabras sueltas de huecos, no frases de Reading o Listening.
 */
function palabraGuardable(ic: ItemCorregido, texto?: string): { palabra: string; contexto: string; nota: string } | null {
  if (ic.correcto || !ic.evaluable || !perfilActivo()) return null;
  if (ic.item.tipo !== 'opciones' && ic.item.tipo !== 'palabra') return null;
  const palabra = limpiarPalabra(ic.solucion);
  if (!palabra || palabra !== ic.solucion.trim() || palabra.length < 4) return null;
  const origen = ic.item.tipo === 'palabra' && ic.item.frase ? ic.item.frase : texto;
  if (!origen || !origen.includes(`{{${ic.item.n}}}`)) return null;
  return { palabra, contexto: fraseConSolucion(origen, ic.item.n, palabra), nota: 'explicacion' in ic.item ? ic.item.explicacion ?? '' : '' };
}

function GuardarPalabra({ p }: { p: { palabra: string; contexto: string; nota: string } }) {
  const [hecho, setHecho] = useState(() => estaGuardada(p.palabra, p.contexto));
  if (hecho) return <span className="guardar-palabra hecho" role="status">✓ «{p.palabra}» está en Mis palabras</span>;
  return (
    <button type="button" className="btn chico sec guardar-palabra" onClick={() => { guardarPalabra({ palabra: p.palabra, contexto: p.contexto, nota: p.nota }); setHecho(true); sonar('guardar'); }}>
      + Guardar «{p.palabra}» en Mis palabras
    </button>
  );
}

function ResultadoItem({ ic, comunes = [], ancla, texto }: { ic: ItemCorregido; comunes?: string[]; ancla?: string; texto?: string }) {
  const guardable = palabraGuardable(ic, texto);
  const tuya = textoRespuesta(ic, comunes);
  const buena = ic.item.tipo === 'opciones' ? `${letra(ic.item.correcta)} ${ic.solucion}` : ic.solucion;
  const alternativas = alternativasDe(ic.item);
  // Verdadero/falso: acertar TRUE/FALSE sin la prueba (o con una prueba que no vale) no puntúa en la PAU; se avisa.
  const matizVF = ic.item.tipo === 'verdaderoFalso' && !ic.correcto && partesVerdaderoFalso(ic.respuesta).valor === ic.item.correcta
    ? (partesVerdaderoFalso(ic.respuesta).prueba.trim() === '' ? 'TRUE/FALSE bien, pero sin prueba copiada no puntúa.' : 'TRUE/FALSE bien, pero la prueba copiada no es la que lo demuestra.')
    : '';
  return (
    <div id={ancla} className={`resultado-item${ic.correcto ? '' : ' mal'}`}>
      {ic.item.pregunta && ic.item.tipo !== 'emparejar' && <p className="pregunta">{ic.item.pregunta}</p>}
      {ic.item.pregunta && ic.item.tipo === 'emparejar' && !/^Gap \d+$/.test(ic.item.pregunta) && <p className="pregunta">{ic.item.pregunta}</p>}
      {ic.item.tipo === 'verdaderoFalso' && <p className="afirmacion">{ic.item.afirmacion}</p>}
      {matizVF && <span className="matiz">{matizVF}</span>}
      <div className="fila">
        <span className="num" style={{ fontWeight: 700 }}>{ic.item.n}</span>
        <span className={`marca ${ic.correcto ? 'ok' : 'ko'}`}>{ic.correcto ? '✓' : '✗'}</span>
        {!ic.correcto && <span className="tuya">{tuya || 'sin contestar'}</span>}
        <span className="buena">{buena}</span>
        {alternativas.length > 0 && <span className="silencio pequeno">también: {alternativas.join(' · ')}</span>}
      </div>
      {ic.item.tipo === 'transformacion' && (
        <p className="silencio pequeno">{ic.item.inicio} <b>{ic.solucion}</b> {ic.item.fin}</p>
      )}
      {ic.item.tipo === 'palabra' && ic.item.frase && (
        <p className="silencio pequeno">{ic.item.frase.replace(`{{${ic.item.n}}}`, '____')}</p>
      )}
      {'explicacion' in ic.item && ic.item.explicacion && (
        ic.correcto ? (
          <details className="explica-plegable">
            <summary>Por qué</summary>
            <p className="explica">{ic.item.explicacion}</p>
          </details>
        ) : (
          <p className="explica">{ic.item.explicacion}</p>
        )
      )}
      {guardable && <GuardarPalabra p={guardable} />}
    </div>
  );
}

function frase(p: number): string {
  if (p === 100) return 'Perfecto. Ni un fallo.';
  if (p >= 80) return 'Muy bien. Revisa los fallos: en el examen de verdad, esto es nota de aprobado holgado.';
  if (p >= 60) return 'Bien. Estás en la zona de aprobado; lee las explicaciones de los fallos.';
  if (p >= 40) return 'Flojo. Vuelve a hacer esta parte después de leer las explicaciones.';
  return 'Toca repasar. Lee cada explicación con calma y repite el ejercicio.';
}
