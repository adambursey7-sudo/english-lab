import { useEffect, useMemo, useState } from 'react';
import { BANCO } from '../banco';
import { DESTREZAS_DE as DESTREZAS, NOMBRES_DESTREZA, NOMBRES_EXAMEN, etiquetaParte, nombreDestreza, type Ejercicio } from '../banco/tipos';
import { bandaDe } from '../motor/corregir';
import { practicarParte } from '../motor/examen';
import { MisPalabras } from '../componentes/MisPalabras';
import { PendientesEnvio } from '../componentes/EstadoEnvio';
import { codigoEjercicio, codigoExamen } from '../motor/codigos';
import { claseDeNota, estadoExamen, indexar, marcaEjercicio, numerosDe, textoIntentos } from '../motor/marcas';
import { FilasParte, Punto, Tira, claseEstado, textoGrupo } from '../componentes/EstadoExamen';
import { borrarHistorial, fichasDeEjercicios, leerHistorial, paraMejorar, resumenDestreza, type ParteParaMejorar, type Registro } from '../motor/historial';
import { cargarNotas, fechaNota, leerNotasGuardadas, mediaNotas, notasDe, sobreDiez, textoNota, tituloNota, type NotaProfe, type NotasProfe } from '../motor/notas';
import { examenesDe, examenesPropios, type Perfil } from '../motor/perfiles';
import { nombreVisible } from '../motor/apodo';

interface Props {
  perfil: Perfil;
  onInicio: () => void;
  /** Practicar una parte desde «Para mejorar». */
  onEmpezar: (lista: Ejercicio[]) => void;
  /** Volver a ver los errores de un intento guardado. */
  onRevisar: (ejercicio: Ejercicio, registro: Registro) => void;
}

const TEXTO_ESTADO: Record<ParteParaMejorar['estado'], string> = {
  floja: 'Floja: repásala',
  regular: 'Regular: una vez más',
  'sin-hacer': 'Aún sin hacer',
  bien: 'Va bien',
};

/** Progreso del alumno: resumen por destreza, dónde mejorar, las notas que pone Adam y todo lo hecho, por días. */
export function MisResultados({ perfil, onInicio, onEmpezar, onRevisar }: Props) {
  const [historial, setHistorial] = useState<Registro[]>(() => leerHistorial(perfil.id));
  const [notas, setNotas] = useState<NotasProfe>(leerNotasGuardadas);
  const [cargando, setCargando] = useState(true);
  const [confirmar, setConfirmar] = useState(false);
  const porId = new Map<string, Ejercicio>(BANCO.map((e) => [e.id, e]));
  const dias = agruparPorDia(historial);
  const fichas = fichasDeEjercicios(historial, (id) => porId.get(id));
  const misNotas = notasDe(notas, perfil.id);
  const indice = useMemo(() => indexar(historial), [historial]);
  const examenes = examenesDe(perfil).filter((x) => examenesPropios(perfil).includes(x) ||historial.some((r) => porId.get(r.id)?.examen === x) || misNotas.some((n) => n.examen === x));
  const mejorar = examenes.flatMap((x) => paraMejorar(historial, x));
  const pendientes = mejorar.filter((p) => p.estado !== 'bien');
  const vacio = historial.length === 0 && misNotas.length === 0;

  useEffect(() => {
    let vivo = true;
    cargarNotas().then((n) => {
      if (!vivo) return;
      setNotas(n);
      setCargando(false);
    });
    return () => {
      vivo = false;
    };
  }, []);

  const borrar = () => {
    borrarHistorial(perfil.id);
    setHistorial([]);
    setConfirmar(false);
  };

  return (
    <div className="app">
      <header className="cabecera aula compacta">
        <div className="cabecera-dentro">
          <div style={{ minWidth: 0 }}>
            <div className="sub">English Lab · {nombreVisible(perfil)}</div>
            <div className="titulo">Mi progreso</div>
          </div>
          <button type="button" className="btn chico sec claro" onClick={onInicio}>Inicio</button>
        </div>
      </header>

      <main className="contenido resultados">
        <PendientesEnvio />
        {vacio ? (
          <div className="hoja vacio">
            <h3>Aún no hay nada apuntado, {nombreVisible(perfil)}</h3>
            <p className="silencio">Cuando corrijas un ejercicio saldrá aquí con su nota, y verás en qué puedes mejorar. Las notas de Adam de tus speaking y writing también aparecerán aquí.</p>
            <button type="button" className="btn" onClick={onInicio}>Empezar a practicar</button>
          </div>
        ) : null}
        {/* «Mis palabras» sale aunque no haya corregido nada: puede haber buscado palabras sin terminar un ejercicio. */}
        {vacio && <MisPalabras />}
        {vacio ? null : (
          <>
            {examenes.map((x) => (
              <section key={x} className="bloque">
                <h2>{NOMBRES_EXAMEN[x]}</h2>
                <div className={`destrezas${DESTREZAS[x].length === 1 ? ' una' : ''}`}>
                  {DESTREZAS[x].map((d) => {
                    const r = resumenDestreza(historial, x, d);
                    const deAdam = mediaNotas(misNotas.filter((n) => n.examen === x && n.destreza === d));
                    if (r.hechas === 0 && deAdam === null) return null;
                    const banda = r.media === null ? null : bandaDe(x, r.media);
                    return (
                      <div key={d} className={`ficha destreza resumen tono-${d}`}>
                        <b>{nombreDestreza(x, d)}</b>
                        <small>{r.hechas} de {r.partes} {r.partes === 1 ? 'parte hecha' : 'partes hechas'}</small>
                        <span className="progreso" aria-hidden="true"><span style={{ width: `${r.partes === 0 ? 0 : (r.hechas / r.partes) * 100}%` }} /></span>
                        {r.media !== null && banda && <small className="dato">mejores notas: {r.media}&nbsp;% · {banda.etiqueta}</small>}
                        {deAdam !== null && <small className="dato">nota de Adam: {textoNota(deAdam)}/10</small>}
                        {r.media === null && deAdam === null && <small className="dato">se corrige con Adam</small>}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}

            <section className="bloque">
              <h2>Para mejorar</h2>
              {pendientes.length === 0 ? (
                <p className="silencio">Todas las partes que se corrigen solas van bien (70 % o más). ¡Sigue así!</p>
              ) : (
                <>
                  <p className="silencio pequeno">De peor a mejor. Toca una para practicarla ahora.</p>
                  <div className="lista">
                    {pendientes.slice(0, 6).map((p) => (
                      <button key={`${p.examen}-${p.destreza}-${p.parte}`} type="button" className={`tarjeta mejorar ${p.estado} tono-${p.destreza}`} onClick={() => onEmpezar(practicarParte(p.examen, p.destreza, p.parte))}>
                        <b>{etiquetaParte(p.examen, p.parte)} · {p.nombreParte}</b>
                        <small>
                          {NOMBRES_DESTREZA[p.destreza]}{examenes.length > 1 ? ` · ${NOMBRES_EXAMEN[p.examen]}` : ''} · {TEXTO_ESTADO[p.estado]}
                          {p.veces > 0 && ` · ${p.veces} ${p.veces === 1 ? 'vez' : 'veces'}`}
                        </small>
                        {p.mejor ? (
                          <span className={`mejor ${claseDeNota(p.mejor, p.examen)}`}>{p.mejor.aciertos}/{p.mejor.total}</span>
                        ) : (
                          <span className="flecha" aria-hidden="true">›</span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>

            <section className="bloque">
              <h2>Notas de Adam</h2>
              {misNotas.length === 0 ? (
                <p className="silencio">{cargando ? 'Mirando si hay notas nuevas…' : 'Aún no tienes notas de Adam. Cuando corrija tu writing o tu speaking, aparecerán aquí.'}</p>
              ) : (
                <div className="lista">
                  {misNotas.map((n, i) => (
                    <TarjetaNota key={`${n.fecha}-${n.destreza}-${i}`} nota={n} conExamen={examenes.length > 1} />
                  ))}
                </div>
              )}
            </section>

            <MisPalabras />

            <section className="bloque">
              <h2>Mis exámenes</h2>
              <p className="silencio pequeno">Verde: perfecto. Amarillo: a medias. Rojo: mal o sin hacer. Cada cuadrito es una parte. Toca un examen para ver sus partes.</p>
              {examenes.map((x) => {
                const fila = (n: number) => {
                  const est = estadoExamen(indice, x, n, misNotas);
                  return (
                    <details key={n} className={`examen-fila ${claseEstado(est.marca)}`}>
                      <summary>
                        <Punto />
                        <span className="codigo">{codigoExamen(x, n)}</span>
                        <span className="como">{textoGrupo(est.marca)}</span>
                        <Tira estado={est} />
                      </summary>
                      {est.papeles.map((pp) => (
                        <div key={pp.destreza} className="papel-detalle">
                          {est.papeles.length > 1 && <p className={`papel-cabeza ${claseEstado(pp.marca)}`}><Punto /><b>{nombreDestreza(x, pp.destreza)}</b><span>{textoGrupo(pp.marca)}</span></p>}
                          <FilasParte papel={pp} onEmpezar={onEmpezar} />
                        </div>
                      ))}
                    </details>
                  );
                };
                // Los empezados a la vista; los que aún no ha tocado, plegados (si no, la lista se come la pantalla).
                const numeros = numerosDe(x);
                const empezados = numeros.filter((n) => estadoExamen(indice, x, n, misNotas).marca.hechas > 0);
                const sinEmpezar = numeros.filter((n) => !empezados.includes(n));
                return (
                  <div key={x} className="examenes-tipo">
                    {examenes.length > 1 && <h3>{NOMBRES_EXAMEN[x]}</h3>}
                    {empezados.map(fila)}
                    {sinEmpezar.length > 0 && (
                      <details className="plegable sin-empezar">
                        <summary>{empezados.length === 0 ? `Ver los ${sinEmpezar.length} exámenes` : `Sin empezar (${sinEmpezar.length === 1 ? '1 examen' : `${sinEmpezar.length} exámenes`})`}</summary>
                        {sinEmpezar.map(fila)}
                      </details>
                    )}
                  </div>
                );
              })}
            </section>


            {fichas.length > 0 && (
              <section className="bloque">
                <h2>Mis intentos</h2>
                <p className="silencio pequeno">Cada ejercicio con todos sus intentos. El color dice cómo te ha ido: verde, perfecto; amarillo, a medias; rojo, mal. Toca «Ver» para ver qué contestaste cada vez.</p>
                <div className="lista">
                  {fichas.slice(0, 40).map((f) => {
                    const marca = marcaEjercicio(f.intentos, f.ejercicio, misNotas);
                    return (
                    <div key={f.ejercicio.id} className={`tarjeta quieta ejercicio-hecho ${claseEstado(marca)} tono-${f.ejercicio.destreza}`}>
                      <b><span className="codigo">{codigoEjercicio(f.ejercicio)}</span> · {f.ejercicio.nombreParte}</b>
                      <small>{NOMBRES_EXAMEN[f.ejercicio.examen]} · {NOMBRES_DESTREZA[f.ejercicio.destreza]}</small>
                      <span className="estado"><Punto />{marca.texto} · {textoIntentos(marca.intentos)}</span>
                      {f.recordatorio && f.intentos.length > 1 && <span className="recordatorio">{f.recordatorio}</span>}
                      {f.revisables.length > 1 && (
                        <ul className="intentos-lista">
                          {f.revisables.slice(-6).map(({ vez, registro }) => (
                            <li key={`${registro.fecha}-${vez}`}>
                              <span>{vez}.º intento · {diaCorto(registro.fecha)} · <b>{registro.aciertos} de {registro.total}</b></span>
                              <button type="button" className="btn chico sec" aria-label={`Ver el intento ${vez}`} onClick={() => onRevisar(f.ejercicio, registro)}>Ver</button>
                            </li>
                          ))}
                        </ul>
                      )}
                      <span className="acciones-ejercicio">
                        {f.revisables.length === 1 && <button type="button" className="btn chico sec" onClick={() => onRevisar(f.ejercicio, f.revisables[0].registro)}>Ver mis errores</button>}
                        <button type="button" className="btn chico sec" onClick={() => onEmpezar([f.ejercicio])}>Repetir</button>
                      </span>
                    </div>
                    );
                  })}
                </div>
                {fichas.length > 40 && <p className="silencio pequeno">Se enseñan los 40 últimos.</p>}
              </section>
            )}

            {historial.length > 0 && (
              <section className="bloque">
                <h2>Todo lo hecho</h2>
                {dias.map((dia) => (
                  <div key={dia.clave} className="dia">
                    <div className="eyebrow">{dia.etiqueta}</div>
                    <div className="lista">
                      {dia.registros.map((r, i) => {
                        const e = porId.get(r.id);
                        const nota = r.total === 0 ? null : r;
                        return (
                          <div key={`${r.id}-${r.fecha}-${i}`} className={`tarjeta quieta${e ? ` tono-${e.destreza}` : ''}`}>
                            <b>{e ? `${etiquetaParte(e.examen, e.parte)} · ${e.nombreParte}` : 'Ejercicio retirado del banco'}</b>
                            <small>{e ? `${NOMBRES_EXAMEN[e.examen]} · ${NOMBRES_DESTREZA[e.destreza]}` : ''}{e?.examenNumero ? ` · ${codigoEjercicio(e).split(' · ')[0]}` : ''} · {hora(r.fecha)}</small>
                            {nota === null ? (
                              <span className="mejor neutro">enviado</span>
                            ) : (
                              <span className={`mejor ${claseDeNota(r, e?.examen ?? perfil.examen)}`}>{r.aciertos}/{r.total}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {historial.length > 0 && (
              <div className="acciones">
                {confirmar ? (
                  <div className="fila-botones">
                    <button type="button" className="btn sec peligro" onClick={borrar}>Sí, borrar todo</button>
                    <button type="button" className="btn sec" onClick={() => setConfirmar(false)}>No</button>
                  </div>
                ) : (
                  <button type="button" className="btn enlace" onClick={() => setConfirmar(true)}>Borrar mi historial de este móvil</button>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/** Una nota de Adam: qué era, la nota y su comentario. */
function TarjetaNota({ nota, conExamen }: { nota: NotaProfe; conExamen: boolean }) {
  const diez = sobreDiez(nota);
  const sobre = nota.sobre && nota.sobre > 0 ? nota.sobre : 10;
  return (
    <div className={`tarjeta quieta nota-profe tono-${nota.destreza}`}>
      <b>{tituloNota(nota)}</b>
      <small>{conExamen ? `${NOMBRES_EXAMEN[nota.examen]} · ` : ''}{fechaNota(nota.fecha)}</small>
      <span className={`mejor ${diez >= 7 ? 'bien' : diez >= 5 ? 'regular' : 'mal'}`}>{textoNota(nota.nota)}/{sobre}</span>
      {nota.comentario && <p className="comentario">{nota.comentario}</p>}
    </div>
  );
}

interface Dia {
  clave: string;
  etiqueta: string;
  registros: Registro[];
}

/** Agrupa el historial por día (los más recientes primero) con una etiqueta legible: «Hoy», «Ayer» o la fecha. */
export function agruparPorDia(historial: Registro[], ahora = new Date()): Dia[] {
  const dias = new Map<string, Dia>();
  const hoy = claveDia(ahora);
  const ayer = claveDia(new Date(ahora.getTime() - 24 * 3600 * 1000));
  for (const r of [...historial].reverse()) {
    const fecha = new Date(r.fecha);
    if (Number.isNaN(fecha.getTime())) continue;
    const clave = claveDia(fecha);
    const dia = dias.get(clave) ?? {
      clave,
      etiqueta: clave === hoy ? 'Hoy' : clave === ayer ? 'Ayer' : fecha.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }),
      registros: [],
    };
    dia.registros.push(r);
    dias.set(clave, dia);
  }
  return [...dias.values()];
}

function claveDia(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function diaCorto(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
}

function hora(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}
