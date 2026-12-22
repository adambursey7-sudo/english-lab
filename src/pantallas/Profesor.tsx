import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { NOMBRES_DESTREZA, etiquetaParte } from '../banco/tipos';
import { Punto, claseEstado } from '../componentes/EstadoExamen';
import { codigoExamen } from '../motor/codigos';
import { colorDeNota } from '../motor/marcas';
import { MOTIVOS } from '../motor/avisos';
import { perfilDe } from '../motor/perfiles';
import { avisoRevisado, claveRecordada, decidirNombre, guardarClaveProfe, leerClaveProfe, notaDe, pedirAvisos, pedirIntento, pedirIntentos, pedirNombres, textoDuracion, type AvisoRecibido, type IntentoEntero, type IntentoResumen, type NombreElegido } from '../motor/profe';
import type { Perfil } from '../motor/perfiles';
import { JUEGOS } from '../vocabulario/motor';

interface Props {
  perfil: Perfil;
  /** Si se llega por el botón de un correo: el intento que hay que abrir. */
  abrir?: { alumno: string; id: string };
  onInicio: () => void;
  /** Ver un intento tal como lo ve el alumno. */
  onVer: (intento: IntentoEntero) => void;
  /** ¿Tiene esta versión de la app ese ejercicio? (un móvil con la app sin actualizar puede no tener un examen nuevo). */
  hayEjercicio: (id: string) => boolean;
}

type Estado = 'pide-clave' | 'cargando' | 'lista' | 'sin-servidor';

/** «Examen C1-003 · Reading, Part 2» o «… · Reading entero». */
function tituloDe(i: IntentoResumen): string {
  const p = i.partes[0];
  if (!p) return 'Ejercicio';
  const examen = p.numero ? codigoExamen(p.examen, p.numero) : p.examen.toUpperCase();
  const destrezas = [...new Set(i.partes.map((x) => NOMBRES_DESTREZA[x.destreza]))].join(' y ');
  return i.partes.length === 1 ? `${examen} · ${destrezas} · ${etiquetaParte(p.examen, p.parte)}` : `${examen} · ${destrezas} · ${i.partes.length} partes`;
}

/** «juego-completar-tell» → «Juego: Complete the sentence». */
function nombreJuego(id: string): string {
  const que = id.split('-')[1];
  if (que === 'gramatica') return 'Gramática';
  if (que === 'examen') return `Exam style: ${id.split('-')[2] ?? ''}`;
  if (que === 'formacion') return 'Word formation';
  if (que === 'verbos') return 'Verbos irregulares';
  return `Juego: ${JUEGOS.find((j) => j.id === que)?.titulo ?? que}`;
}

function cuando(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Parte de profesor: los intentos de todos los alumnos, los nuevos arriba. Tocar uno lo abre como lo ve el alumno. */
export function Profesor({ perfil, abrir, onInicio, onVer, hayEjercicio }: Props) {
  const [clave, setClave] = useState(leerClaveProfe);
  const [escrita, setEscrita] = useState('');
  const [estado, setEstado] = useState<Estado>(() => (leerClaveProfe() ? 'cargando' : 'pide-clave'));
  const [aviso, setAviso] = useState('');
  const [intentos, setIntentos] = useState<IntentoResumen[]>([]);
  const [avisos, setAvisos] = useState<AvisoRecibido[]>([]);
  // Los nombres que han elegido los alumnos («Change my name»): aquí se ve quién es quién y se les puede quitar.
  const [nombres, setNombres] = useState<NombreElegido[]>([]);
  const [alumno, setAlumno] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [recordar, setRecordar] = useState(claveRecordada);

  const ver = useCallback(async (c: string, deAlumno: string, id: string, resumen?: IntentoResumen) => {
    // Si esta versión de la app no tiene ninguno de sus ejercicios, no se abre (ni se marca como visto).
    if (resumen && !resumen.partes.some((p) => hayEjercicio(p.ejercicio))) {
      setAviso('Ese examen no está en esta versión de la app. Cierra la app y vuelve a abrirla para actualizarla.');
      return;
    }
    setAviso('Abriendo…');
    const r = await pedirIntento(c, deAlumno, id);
    if (typeof r === 'string') {
      setAviso(r === 'no-existe' ? 'Ese intento ya no está en el ordenador.' : r === 'clave-mala' ? 'La clave no vale.' : 'El ordenador no responde. Prueba en un momento.');
      return;
    }
    setAviso('');
    onVer(r);
  }, [onVer, hayEjercicio]);

  const cargar = useCallback(async (c: string, guardarla = recordar) => {
    // La clave que se está probando se recuerda ya, para que «Probar otra vez» no pregunte con una vacía.
    setClave(c);
    setEstado('cargando');
    const r = await pedirIntentos(c);
    if (r === 'clave-mala') {
      guardarClaveProfe('');
      setClave('');
      setAviso('Esa clave no vale. Mírala otra vez en el archivo.');
      return setEstado('pide-clave');
    }
    if (typeof r === 'string') return setEstado('sin-servidor');
    guardarClaveProfe(c, guardarla);
    setIntentos(r);
    setEstado('lista');
    const a = await pedirAvisos(c);
    if (typeof a !== 'string') setAvisos(a);
    const n = await pedirNombres(c);
    if (typeof n !== 'string') setNombres(n);
  }, [recordar]);

  const decidir = async (deQuien: string, accion: 'quitar' | 'permitir') => {
    const r = await decidirNombre(clave, deQuien, accion);
    if (typeof r === 'string') return setAviso('No se ha podido cambiar. Prueba en un momento.');
    setAviso('');
    // Los intentos llevan el nombre: se piden otra vez para que salgan con el de ahora.
    void cargar(clave);
  };

  const revisado = async (id: string) => {
    const r = await avisoRevisado(clave, id);
    if (typeof r === 'string' && r !== 'no-existe') return setAviso('No se ha podido quitar el aviso. Prueba en un momento.');
    setAvisos((l) => l.filter((a) => a.id !== id));
  };

  useEffect(() => {
    if (clave) void cargar(clave);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Si se llegó desde un correo, el intento se abre solo en cuanto hay clave.
  useEffect(() => {
    if (!abrir || abierto || estado !== 'lista') return;
    setAbierto(true);
    void ver(clave, abrir.alumno, abrir.id, intentos.find((i) => i.alumno === abrir.alumno && i.id === abrir.id));
  }, [abrir, abierto, estado, clave, ver, intentos]);

  const entrar = (ev: FormEvent) => {
    ev.preventDefault();
    setAviso('');
    if (escrita.trim()) void cargar(escrita.trim());
  };

  const alumnos = [...new Map(intentos.map((i) => [i.alumno, i.nombre])).entries()];
  const lista = alumno ? intentos.filter((i) => i.alumno === alumno) : intentos;
  const nuevos = intentos.filter((i) => !i.visto).length;
  const conNota = lista.map(notaDe).filter((n) => n.total > 0);
  const media = conNota.length === 0 ? null : Math.round((conNota.reduce((s, n) => s + n.aciertos / n.total, 0) / conNota.length) * 100);

  return (
    <div className="app">
      <header className="cabecera aula compacta">
        <div className="cabecera-dentro">
          <div style={{ minWidth: 0 }}>
            <div className="sub">English Lab · {perfil.nombre}</div>
            <div className="titulo">Parte de profesor</div>
          </div>
          <button type="button" className="btn chico sec claro" onClick={onInicio}>Inicio</button>
        </div>
      </header>

      <main className="contenido resultados">
        {estado === 'pide-clave' && (
          <form className="hoja profe-clave" onSubmit={entrar}>
            <h3>Clave del ordenador</h3>
            <p className="silencio">Está en el archivo clave-adam.txt de la carpeta english-lab-entregas de tu PC. Se pide una vez en cada móvil u ordenador.</p>
            <input className="campo" type="password" autoComplete="off" aria-label="Clave del ordenador" value={escrita} onChange={(e) => setEscrita(e.target.value)} />
            <label className="profe-recordar">
              <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} /> Recordar en este dispositivo (solo si es tuyo)
            </label>
            <button type="submit" className="btn">Entrar</button>
            {aviso && <p className="aviso-revision" role="alert">{aviso}</p>}
          </form>
        )}

        {estado === 'cargando' && <p className="silencio">Pidiendo los intentos al ordenador…</p>}

        {estado === 'sin-servidor' && (
          <div className="hoja">
            <h3>El ordenador no responde</h3>
            <p className="silencio">Los intentos están guardados en tu PC. Comprueba que está encendido y con el servidor de English Lab abierto.</p>
            <button type="button" className="btn" onClick={() => void cargar(clave)}>Probar otra vez</button>
          </div>
        )}

        {estado === 'lista' && (
          <>
            {aviso && <p className="aviso-revision" role="status">{aviso}</p>}
            {avisos.length > 0 && (
              <section className="bloque">
                <h2>⚑ Posibles errores · {avisos.length}</h2>
                <div className="lista">
                  {avisos.map((a) => (
                    <article key={a.id} className="hoja aviso-recibido">
                      <b>{a.ejercicio.startsWith('juego-') ? nombreJuego(a.ejercicio) : a.ejercicio === 'idea-inicio' ? 'Idea para el inicio' : `Examen ${a.numero || ''} · parte ${a.parte} · pregunta ${a.n}`}</b>
                      <small className="silencio">{perfilDe(a.alumno)?.nombre ?? a.alumno} · {cuando(a.fecha)}{a.ejercicio !== 'idea-inicio' && ` · ${MOTIVOS.find((m) => m.id === a.motivo)?.texto ?? a.motivo}`}</small>
                      {a.comentario && a.comentario.split(' · ').map((t, k) => <p key={k}>{t}</p>)}
                      {a.respuesta && <p>Contestó: <b lang="en">{a.respuesta}</b></p>}
                      {!a.ejercicio.startsWith('juego-') && a.ejercicio !== 'idea-inicio' && <small className="silencio">{a.ejercicio}</small>}
                      <button type="button" className="btn chico sec" onClick={() => void revisado(a.id)}>Ya revisado</button>
                    </article>
                  ))}
                </div>
              </section>
            )}
            {nombres.length > 0 && (
              <section className="bloque">
                <h2>Nombres elegidos · {nombres.length}</h2>
                <p className="silencio pequeno">Es lo que ven sus compañeros en la clasificación. Tú ves siempre quién es quién.</p>
                <div className="lista">
                  {nombres.map((n) => (
                    <article key={n.alumno} className="hoja aviso-recibido nombre-elegido">
                      <b>{n.vetado ? n.real : `${n.nombre} (${n.real})`}</b>
                      <small className="silencio">{n.vetado ? 'Se lo quitaste: sale con su nombre y no puede elegir otro.' : `Lo eligió el ${cuando(n.fecha)}`}</small>
                      {n.vetado
                        ? <button type="button" className="btn chico sec" onClick={() => void decidir(n.alumno, 'permitir')}>Dejarle elegir otra vez</button>
                        : <button type="button" className="btn chico sec peligro" onClick={() => void decidir(n.alumno, 'quitar')}>Quitárselo</button>}
                    </article>
                  ))}
                </div>
              </section>
            )}
            {intentos.length === 0 ? (
              <div className="hoja vacio">
                <h3>Todavía no hay intentos</h3>
                <p className="silencio">Cuando un alumno corrija un ejercicio con su cuenta, aparecerá aquí y te llegará un correo.</p>
              </div>
            ) : (
              <section className="bloque">
                <h2>Intentos{nuevos > 0 ? ` · ${nuevos} por ver` : ''}</h2>
                <div className="fichas" role="group" aria-label="Alumno">
                  <button type="button" className="ficha mini" aria-pressed={alumno === ''} onClick={() => setAlumno('')}>Todos</button>
                  {alumnos.map(([id, nombre]) => (
                    <button key={id} type="button" className="ficha mini" aria-pressed={alumno === id} onClick={() => setAlumno(id)}>{nombre}</button>
                  ))}
                </div>
                <p className="silencio pequeno">
                  {lista.length} {lista.length === 1 ? 'intento' : 'intentos'}
                  {media !== null && ` · media de aciertos, ${media} %`}
                </p>
                <div className="lista">
                  {lista.map((i) => {
                    const nota = notaDe(i);
                    const examen = i.partes[0]?.examen ?? 'c1';
                    const marca = nota.total > 0 ? { color: colorDeNota(nota, examen), hecho: true } : { color: 'amarillo' as const, hecho: true };
                    const vacias = i.partes.reduce((s, p) => s + p.vacias, 0);
                    return (
                      <button key={`${i.alumno}-${i.id}`} type="button" className={`tarjeta intento-profe ${claseEstado(marca)}`} onClick={() => void ver(clave, i.alumno, i.id, i)}>
                        <b>{i.nombre} · {tituloDe(i)}</b>
                        <small>
                          {cuando(i.fecha)}
                          {textoDuracion(i.segundos) && ` · ${textoDuracion(i.segundos)}`}
                          {vacias > 0 && ` · ${vacias} sin contestar`}
                        </small>
                        <span className="estado"><Punto />{nota.total > 0 ? `${nota.aciertos} de ${nota.total}` : 'Para corregir tú'}</span>
                        {!i.visto && <span className="mejor regular">Nuevo</span>}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
