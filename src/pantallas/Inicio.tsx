import { ES_PRODUCTO, leerMarca, urlLogo } from '../marca';
import { MenuApp } from '../componentes/MenuApp';
import { flushSync } from 'react-dom';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import { destrezasDe, partesDe } from '../banco';
import { DESTREZAS_DE as DESTREZAS, NOMBRES_DESTREZA, NOMBRES_EXAMEN, etiquetaParte, nombreDestreza, type Destreza, type Ejercicio, type Examen } from '../banco/tipos';
import { Instalar } from '../componentes/Instalar';
import { minutosDe, montarExamen, montarExamenNumero, numerosExamen, practicarParte } from '../motor/examen';
import { hechosEstaSemana, leerHistorial, mejorDeParte, paraMejorar, rachaDias, resumenDestreza, siguienteNumero } from '../motor/historial';
import { claseDeNota, estadoExamen, indexar } from '../motor/marcas';
import { FilasParte, Punto, claseEstado, textoGrupo } from '../componentes/EstadoExamen';
import { codigoExamen, leerCodigo } from '../motor/codigos';
import { cargarNotas, leerNotasGuardadas, mediaNotas, notasDe, sobreDiez, textoNota, type NotasProfe } from '../motor/notas';
import { Cara } from '../componentes/Cara';
import { examenesDe, type Perfil } from '../motor/perfiles';
import { nombreVisible, pedirApodo } from '../motor/apodo';
import { CambiarNombre } from '../componentes/CambiarNombre';
import { Clasificacion } from '../vocabulario/Clasificacion';
import type { QueAbrir } from '../vocabulario/Pantalla';
import { grupoAHoy } from '../nuevo/Nuevo';
import '../nuevo/nuevo.css';
import type { Seccion } from '../componentes/BarraInferior';
import { Baldosa, Cifras, CuadroEditable, GraficoSemana, IconoMarca, Novedades, ProponerCuadro } from '../componentes/PanelInicio';
import { alternarGrande, alternarOculto, colocar, guardarDisposicion, leerDisposicion, mover, NOMBRE_CUADRO, PREDETERMINADA, type Cuadro, type Disposicion } from '../motor/disposicion';
import { actividadSemana } from '../motor/actividad';
import { leerDias, POR_RONDA_DIA } from '../vocabulario/motor';
import { deHoy, teide } from '../vocabulario/registro';

/** Una frase corta por destreza para la tarjeta. */
const LEMA: Record<Destreza, string> = {
  'reading-use': 'Textos, huecos y transformaciones',
  writing: 'Essay y una tarea a elegir',
  listening: 'Cuatro partes con audio',
  speaking: 'Con reloj y micro',
  'comprension-escrita': 'Tres textos y 25 preguntas',
  mediacion: 'Resumir en inglés un texto dado',
  prueba: 'Texto, diálogo, situaciones y redacción',
};

/** El B1 no tiene transformaciones ni essay: su Reading y su Writing se explican distinto. */
function lemaDe(examen: Examen, destreza: Destreza): string {
  if (examen === 'b1' && destreza === 'reading-use') return 'Textos cortos, emparejar y huecos';
  if (examen === 'b1' && destreza === 'writing') return 'Un email y una tarea a elegir';
  return LEMA[destreza];
}

interface Props {
  /** Sin perfil = modo invitado: se practica igual, pero no se guarda nada ni hay notas de Adam. */
  perfil?: Perfil;
  onEmpezar: (lista: Ejercicio[]) => void;
  onResultados: () => void;
  onCambiarPerfil: () => void;
  onConsejos: () => void;
  /** Vocabulario: directo a la ronda del día, a la sala de juegos o al registro «My words». */
  onVocabulario: (abrir: QueAbrir) => void;
  /** Something new: temas nuevos de Kate (verbos irregulares, gramática…). `abrir` = una familia de verbos concreta. */
  onNuevo: (abrir?: string) => void;
  /** Qué se ve: el inicio con los cuatro botones o la sala de exámenes. */
  vista: 'inicio' | 'examenes';
  /** Saltar a otra sección (la barra de abajo y las tarjetas de novedades usan lo mismo). */
  onIr: (s: Seccion) => void;
  /** Un ejercicio que se dejó a medias (cerró la app): se ofrece seguir donde estaba o descartarlo. */
  borrador?: { titulo: string; i: number; total: number };
  onContinuar?: () => void;
  onDescartar?: () => void;
}

export function Inicio({ perfil, onEmpezar, onResultados, onCambiarPerfil, onConsejos, onNuevo, vista: vistaPedida, onIr, borrador, onContinuar, onDescartar }: Props) {
  const marca = leerMarca();
  // Sin cuenta (invitado o versión de venta) solo hay exámenes: no hay botones que repartir.
  const vista = perfil ? vistaPedida : 'examenes';
  const verbosHoy = useMemo(() => (perfil ? grupoAHoy(perfil.id) : undefined), [perfil]);
  const examenes = examenesDe(perfil);
  const [examen, setExamen] = useState<Examen>(perfil?.examen ?? 'c1');
  const [destrezaElegida, setDestreza] = useState<Destreza>(DESTREZAS[perfil?.examen ?? 'c1'][0]);
  const [historial] = useState(() => (perfil ? leerHistorial(perfil.id) : []));
  // Cómo se le saluda: el nombre que eligió («Change my name»), puesto al día con lo que diga el servidor de Adam.
  const [miNombre, setMiNombre] = useState(() => (perfil ? nombreVisible(perfil) : ''));
  const [cambiaNombre, setCambiaNombre] = useState(false);
  useEffect(() => {
    if (!perfil || perfil.profe) return;
    let vivo = true;
    void pedirApodo().then(() => { if (vivo) setMiNombre(nombreVisible(perfil)); });
    return () => { vivo = false; };
  }, [perfil]);
  const [notas, setNotas] = useState<NotasProfe>(leerNotasGuardadas);
  /** Qué examen completo: un número concreto o 'azar' (una parte de cada, al azar). */
  const [numeroElegido, setNumero] = useState<number | 'azar' | undefined>(undefined);
  const [codigoTexto, setCodigoTexto] = useState('');
  const [avisoCodigo, setAvisoCodigo] = useState('');
  // Al cambiar de examen, la destreza tiene que existir en él (la PAU solo tiene «prueba»).
  const destreza = DESTREZAS[examen].includes(destrezaElegida) ? destrezaElegida : DESTREZAS[examen][0];
  const disponibles = destrezasDe(examen);
  const partes = partesDe(examen, destreza);
  const numeros = numerosExamen(examen, destreza);
  // Sin elegir nada, se ofrece el primer examen que todavía no ha hecho entero (todos los alumnos van en el mismo orden).
  const sugerido = siguienteNumero(historial, examen, destreza, numeros);
  const numero = numeroElegido === 'azar' ? 'azar' : numeroElegido !== undefined && numeros.includes(numeroElegido) ? numeroElegido : (sugerido ?? 'azar');
  const examenCompleto = numero === 'azar' ? montarExamen(examen, destreza) : montarExamenNumero(examen, destreza, numero);
  const semana = hechosEstaSemana(historial);
  const misNotas = useMemo(() => (perfil ? notasDe(notas, perfil.id) : []), [notas, perfil]);
  // Cómo lleva cada examen numerado (solo con cuenta): el color y las palabras del examen entero, de cada papel y de cada parte.
  const indice = useMemo(() => indexar(historial), [historial]);
  const claveNumeros = numeros.join(',');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const estados = useMemo(() => new Map(perfil ? numeros.map((n) => [n, estadoExamen(indice, examen, n, misNotas)] as const) : []), [perfil, indice, examen, claveNumeros, misNotas]);
  const estado = numero === 'azar' ? undefined : estados.get(numero);
  const papel = estado?.papeles.find((p) => p.destreza === destreza);
  const racha = rachaDias(historial);
  const dias = useMemo(() => (perfil ? leerDias(perfil.id) : {}), [perfil]);
  const actividad = useMemo(() => actividadSemana(historial, dias), [historial, dias]);
  const cifras = { racha, semana, palabrasHoy: deHoy(dias), metrosTeide: teide(dias).metros, objetivoPalabras: POR_RONDA_DIA };
  // Lo primero de «Para mejorar» que no vaya ya bien: lo que toca hoy.
  const toca = perfil ? paraMejorar(historial, examen).find((p) => p.estado !== 'bien') : undefined;
  const ultimaNota = misNotas[0]; // vienen de la más nueva a la más vieja

  /** Buscar un examen por su código (C1-003): cambia a su examen y su destreza y lo deja elegido. */
  const buscarCodigo = (ev: FormEvent) => {
    ev.preventDefault();
    const c = leerCodigo(codigoTexto, examen);
    if (!c) return setAvisoCodigo('No entiendo ese código. Escribe algo como C1-003 o PAU-002.');
    if (!examenes.includes(c.examen)) return setAvisoCodigo(`${codigoExamen(c.examen, c.numero)} no es de tu examen.`);
    const d = DESTREZAS[c.examen].find((x) => numerosExamen(c.examen, x).includes(c.numero));
    if (!d) return setAvisoCodigo(`${codigoExamen(c.examen, c.numero)} todavía no existe.`);
    setAvisoCodigo('');
    setExamen(c.examen);
    setDestreza(d);
    setNumero(c.numero);
  };

  // Las notas de Adam se bajan al abrir (si no hay red, quedan las de la última vez).
  useEffect(() => {
    if (!perfil) return;
    let vivo = true;
    cargarNotas().then((n) => {
      if (vivo) setNotas(n);
    });
    return () => {
      vivo = false;
    };
  }, [perfil]);

  // Cada alumno ordena su inicio: qué cuadros salen y en qué orden (se guarda en su móvil).
  const [disposicion, setDisposicion] = useState(() => (perfil ? leerDisposicion(perfil.id) : PREDETERMINADA));
  const [editando, setEditando] = useState(false);
  const cambiarDisposicion = (d: Disposicion) => { setDisposicion(d); if (perfil) guardarDisposicion(perfil.id, d); };
  // Arrastrar: el bloque sigue al dedo y los demás se apartan con una animación. Se escucha en la ventana (si no, al
  // recolocar el bloque el dedo se «suelta»).
  const [arrastrando, setArrastrando] = useState<Cuadro | null>(null);
  const arrastrar = (c: Cuadro, ev: React.PointerEvent) => {
    ev.preventDefault();
    const buscar = (id: string) => document.querySelector<HTMLElement>(`[data-cuadro="${id}"]`);
    const r0 = buscar(c)?.getBoundingClientRect();
    if (!r0) return;
    const agarre = ev.clientY - r0.top;
    let y = ev.clientY;
    let actual = disposicion;
    setArrastrando(c);
    // Pone el bloque bajo el dedo, pase lo que pase con el resto de la lista.
    const sigue = () => {
      const el = buscar(c);
      if (!el) return;
      el.style.transform = 'none';
      const arriba = el.getBoundingClientRect().top;
      el.style.transform = `translateY(${y - agarre - arriba}px) scale(1.02)`;
    };
    const mueve = (e: PointerEvent) => {
      y = e.clientY;
      if (y < 90) window.scrollBy(0, -14); else if (y > window.innerHeight - 110) window.scrollBy(0, 14);
      const ids = actual.orden.filter((x) => visibles.includes(x));
      const iPropio = ids.indexOf(c);
      const destino = ids.find((x, k) => {
        if (x === c) return false;
        const r = buscar(x)?.getBoundingClientRect();
        if (!r) return false;
        const medio = r.top + r.height / 2;
        return k < iPropio ? y < medio && y > r.top - 4 : y > medio && y < r.bottom + 4;
      });
      if (destino) {
        const antes = new Map(ids.filter((x) => x !== c).map((x) => [x, buscar(x)?.getBoundingClientRect().top ?? 0]));
        actual = colocar(actual, c, destino);
        flushSync(() => setDisposicion(actual));
        // Los demás bloques se deslizan de su sitio viejo al nuevo.
        for (const [x, top] of antes) {
          const el = buscar(x);
          const dy = el ? top - el.getBoundingClientRect().top : 0;
          if (el && Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }], { duration: 180, easing: 'ease-out' });
        }
      }
      sigue();
    };
    const suelta = () => {
      window.removeEventListener('pointermove', mueve);
      window.removeEventListener('pointerup', suelta);
      window.removeEventListener('pointercancel', suelta);
      const el = buscar(c);
      if (el) {
        const dy = parseFloat(/translateY\((-?[\d.]+)px/.exec(el.style.transform)?.[1] ?? '0');
        el.style.transform = '';
        if (Math.abs(dy) > 1) el.animate([{ transform: `translateY(${dy}px) scale(1.02)` }, { transform: 'none' }], { duration: 160, easing: 'ease-out' });
      }
      setArrastrando(null);
      if (perfil) guardarDisposicion(perfil.id, actual);
    };
    window.addEventListener('pointermove', mueve);
    window.addEventListener('pointerup', suelta);
    window.addEventListener('pointercancel', suelta);
    sigue();
  };
  // Lo de hoy en baldosas de media anchura, con poco texto y una marca de agua (decisión de Adam del 19/12).
  const hoyNodo = perfil && (toca || ultimaNota || verbosHoy || (perfil.profe && !ES_PRODUCTO)) && perfil ? (
    <section className="baldosas" aria-label="Today">
            {toca && (
              <Baldosa tono={`tono-${toca.destreza}`} etiqueta="Today" titulo={`${NOMBRES_DESTREZA[toca.destreza]} · ${etiquetaParte(toca.examen, toca.parte)}`} pastilla={toca.mejor ? `Best ${toca.mejor.aciertos}/${toca.mejor.total}` : 'New'} marca={<IconoMarca tipo="diana" />} onClick={() => onEmpezar(practicarParte(toca.examen, toca.destreza, toca.parte))} />
            )}
            {perfil.profe && !ES_PRODUCTO && (
              <Baldosa tono="t-profe" etiqueta="Teacher" titulo="Your students" pastilla="Attempts" marca={<IconoMarca tipo="birrete" />} href="#/profe" />
            )}
            {verbosHoy && (
              <Baldosa tono="t-verbos" etiqueta="Review" titulo={verbosHoy.titulo} pastilla="6 verbs" marca={<IconoMarca tipo="nota" />} onClick={() => onNuevo(verbosHoy.id)} />
            )}
            {ultimaNota && (
              <Baldosa tono={`tono-${ultimaNota.destreza}`} etiqueta={misNotas.length === 1 ? 'Adam’s note' : `Adam’s notes · ${misNotas.length}`} titulo={`${NOMBRES_DESTREZA[ultimaNota.destreza]} ${textoNota(sobreDiez(ultimaNota))}/10`} marca={<IconoMarca tipo="lapiz" />} onClick={onResultados} />
            )}
          </section>
  ) : null;
  const nodos: Record<Cuadro, ReactNode> = {
    hoy: hoyNodo,
    semana: <GraficoSemana dias={actividad} />,
    novedades: <Novedades onIr={onIr} />,
    // Reglas de la clasificación en servidor/clasificacion.mjs.
    clasificacion: perfil ? <Clasificacion key={`${perfil.id}:${miNombre}`} perfil={perfil} examen={examen} grande={disposicion.grandes.includes('clasificacion')} /> : null,
  };
  // Fuera del modo de editar, los escondidos y los vacíos no salen.
  const visibles = disposicion.orden.filter((c) => nodos[c] !== null && (editando || !disposicion.ocultos.includes(c)));

  return (
    <div className="app">
      {perfil && vista === 'examenes' ? (
        <header className="cabecera aula compacta tono-reading-use">
          <div className="cabecera-dentro">
            <div style={{ minWidth: 0 }}>
              <div className="sub">English Lab</div>
              <div className="titulo">Exams</div>
            </div>
            <button type="button" className="btn chico sec claro mini" onClick={() => onIr('home')}>Back</button>
          </div>
        </header>
      ) : perfil ? (
        <header className="cabecera aula con-cuenta">
          <div className="cabecera-dentro">
            <div className="marca">
              <span className={`avatar-grande tono-${perfil.examen === 'pau' ? 'prueba' : 'reading-use'}`} aria-hidden="true">
                <Cara perfil={perfil} />
                <span className="insignia">★</span>
              </span>
              <div>
                <div className="titulo">Hola, {miNombre}</div>
                <button type="button" className="racha" onClick={onResultados}>
                  {historial.length === 0 ? 'Your progress will show up here.' : 'My progress'}
                  <span className="racha-enlace">›</span>
                </button>
              </div>
            </div>
            <MenuApp onPersonalizar={vista === 'inicio' ? () => { setEditando(true); window.scrollTo(0, 0); } : undefined} onProgreso={onResultados} onNombre={perfil.profe ? undefined : () => setCambiaNombre(true)} onSalir={onCambiarPerfil} />
          </div>
          <Cifras c={cifras} />
        </header>
      ) : (
        <header className="cabecera aula invitado">
          <div className="cabecera-dentro">
            <div className="marca">
              {urlLogo(marca) && <img className="logo" src={urlLogo(marca)} alt={marca.logoAlt} width="60" height="70" />}
              <div>
                <div className="sub">{marca.nombre}</div>
                <div className="titulo">{ES_PRODUCTO ? 'Exámenes de inglés' : 'Modo invitado'}</div>
                {!ES_PRODUCTO && <div className="racha">Lo que hagas aquí no se guarda</div>}
              </div>
            </div>
            <MenuApp onSalir={ES_PRODUCTO ? undefined : onCambiarPerfil} textoSalir="Sign in" />
          </div>
        </header>
      )}

      <main className="contenido inicio">
        {vista === 'inicio' && borrador && (
          <section className="panel-alumno" aria-label="Ejercicio a medias">
            <div className="retomar">
              <small>Lo dejaste a medias</small>
              <b>{borrador.titulo}{borrador.total > 1 ? ` · ${borrador.i} de ${borrador.total}` : ''}</b>
              <span className="silencio">Tus respuestas y el reloj siguen como los dejaste.</span>
              <span className="retomar-botones">
                <button type="button" className="btn chico" onClick={onContinuar}>Seguir</button>
                <button type="button" className="btn chico sec" onClick={onDescartar}>Descartar</button>
              </span>
            </div>
          </section>
        )}
        {vista === 'examenes' && examenes.length > 1 && (
          <div className="fichas" role="group" aria-label="Examen">
            {examenes.map((e) => (
              <button key={e} className="ficha" aria-pressed={examen === e} onClick={() => setExamen(e)}>
                {NOMBRES_EXAMEN[e]}
              </button>
            ))}
          </div>
        )}

        {/* El inicio es visual y cada alumno ordena sus cuadros (decisión de Adam del 19/12); las secciones van en la barra de abajo. */}
        {vista === 'inicio' && perfil && editando && (
          <div className="barra-edicion" role="status">
            <span>Hold ⠿ and drag the blocks</span>
            <button type="button" className="btn chico" onClick={() => setEditando(false)}>Done</button>
          </div>
        )}
        {vista === 'inicio' && perfil && (
          <>
            {visibles.map((c) => (
              <CuadroEditable key={c} id={c} nombre={NOMBRE_CUADRO[c]} editando={editando} oculto={disposicion.ocultos.includes(c)} grande={disposicion.grandes.includes(c)} arrastrando={arrastrando === c} onArrastrar={(ev) => arrastrar(c, ev)} onMover={(p) => cambiarDisposicion(mover(disposicion, c, p, visibles))} onGrande={() => cambiarDisposicion(alternarGrande(disposicion, c))} onOculto={() => cambiarDisposicion(alternarOculto(disposicion, c))}>
                {nodos[c]}
              </CuadroEditable>
            ))}
            <div className="personalizar">
              {editando && <button type="button" className="btn chico sec" onClick={() => cambiarDisposicion(PREDETERMINADA)}>Reset</button>}
              <button type="button" className="btn chico sec" onClick={() => setEditando((e) => !e)}>{editando ? 'Done' : 'Customize'}</button>
            </div>
            {editando && <div className="personalizar"><ProponerCuadro /></div>}
          </>
        )}

        {vista === 'examenes' && (
          <>
        <form className="buscar-codigo" onSubmit={buscarCodigo}>
          <input type="text" inputMode="text" autoCapitalize="characters" autoComplete="off" spellCheck={false} placeholder="Buscar examen por código: C1-003" aria-label="Código del examen" value={codigoTexto} onChange={(e) => { setCodigoTexto(e.target.value); setAvisoCodigo(''); }} />
          <button type="submit" className="btn chico sec">Buscar</button>
          {avisoCodigo && <span className="aviso" role="alert">{avisoCodigo}</span>}
        </form>

        {ES_PRODUCTO && (
          <a className="btn" href="#/crear" style={{ textAlign: 'center', textDecoration: 'none' }}>Crear un examen nuevo para imprimir</a>
        )}
        {ES_PRODUCTO && <p className="silencio pequeno" style={{ textAlign: 'center' }}><a href="#/aula" style={{ color: 'inherit' }}>Mi clase</a> · <a href="#/licencia" style={{ color: 'inherit' }}>Licencia</a></p>}

        {examenCompleto.length > 0 && (
          <section className={`examen-completo tono-${destreza}`}>
            <div>
              <h2>Examen completo{numero !== 'azar' && <> · <span className="codigo">{codigoExamen(examen, numero)}</span></>}</h2>
              <p className="silencio">
                {nombreDestreza(examen, destreza)}: {examenCompleto.length === 1 ? 'una parte' : `${examenCompleto.length} partes seguidas`}, {minutosDe(examenCompleto)} min. Como el día del examen; se corrige al final.
              </p>
              {papel && <p className={`estado ${claseEstado(papel.marca)}`}><Punto />{textoGrupo(papel.marca)}</p>}
            </div>
            <button className="btn chico" onClick={() => onEmpezar(examenCompleto)}>Empezar</button>
            {numeros.length > 1 && (
              <div className="numeros fichas" role="group" aria-label="Qué examen">
                {numeros.map((n) => {
                  const m = estados.get(n)?.papeles.find((p) => p.destreza === destreza)?.marca;
                  return (
                    <button key={n} className={`ficha mini codigo${m ? ` ${claseEstado(m)}` : ''}`} aria-pressed={numero === n} aria-label={m ? `${codigoExamen(examen, n)}: ${m.texto}` : undefined} onClick={() => setNumero(n)}>
                      {m && <Punto />}{codigoExamen(examen, n)}
                    </button>
                  );
                })}
                <button className="ficha mini" aria-pressed={numero === 'azar'} onClick={() => setNumero('azar')}>Mezcla</button>
              </div>
            )}
            {estado && papel && numero !== 'azar' && (
              <div className="partes-examen">
                <h3>Cómo llevas el examen {codigoExamen(examen, numero)}</h3>
                {estado.papeles.length > 1 && (
                  <div className="papeles" role="group" aria-label={`Papeles del examen ${codigoExamen(examen, numero)}`}>
                    {estado.papeles.map((p) => (
                      <button key={p.destreza} type="button" className={`papel ${claseEstado(p.marca)}`} aria-pressed={p.destreza === destreza} onClick={() => setDestreza(p.destreza)}>
                        <Punto />
                        <b>{nombreDestreza(examen, p.destreza)}</b>
                        <small>{textoGrupo(p.marca)}</small>
                      </button>
                    ))}
                  </div>
                )}
                <FilasParte papel={papel} onEmpezar={onEmpezar} />
                <p className="silencio pequeno leyenda-estado">Verde: perfecto. Amarillo: a medias. Rojo: mal o sin hacer. Toca una parte para hacerla.</p>
              </div>
            )}
            {numero !== 'azar' && (
              <a className="enlace-pdf" href={`#/imprimir/${examen}/${numero}`} target="_blank" rel="noopener">
                Cuadernillo en PDF del examen {codigoExamen(examen, numero)} <span className="silencio">(todas las partes, para hacerlo en papel)</span>
              </a>
            )}
          </section>
        )}

        <section className="bloque">
          <h2>Elige qué practicar</h2>
          <div className={`destrezas${DESTREZAS[examen].length === 1 ? ' una' : ''}`} role="group" aria-label="Parte del examen">
            {DESTREZAS[examen].map((d) => {
              const r = resumenDestreza(historial, examen, d);
              const hay = disponibles.includes(d);
              const deAdam = mediaNotas(misNotas.filter((n) => n.examen === examen && n.destreza === d));
              return (
                <button key={d} className={`ficha destreza tono-${d}`} aria-pressed={destreza === d} disabled={!hay} onClick={() => setDestreza(d)}>
                  <span className="icono" aria-hidden="true"><IconoDestreza destreza={d} /></span>
                  <b>{nombreDestreza(examen, d)}</b>
                  <small>{hay ? lemaDe(examen, d) : 'En preparación'}</small>
                  {hay && perfil && (
                    <>
                      <span className="progreso" aria-hidden="true"><span style={{ width: `${r.partes === 0 ? 0 : (r.hechas / r.partes) * 100}%` }} /></span>
                      <small className="dato">
                        {r.hechas === 0 ? `${r.partes} ${r.partes === 1 ? 'parte' : 'partes'} por hacer` : `${r.hechas} de ${r.partes} hechas`}
                        {r.media !== null && ` · media ${r.media} %`}
                        {deAdam !== null && ` · Adam: ${textoNota(deAdam)}/10`}
                      </small>
                    </>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {partes.length === 0 ? (
          <div className="hoja">
            <h3>Aún no hay ejercicios aquí</h3>
            <p className="silencio">Estamos preparando esta parte. Mientras, prueba con otra.</p>
          </div>
        ) : (
          <section className="bloque">
            <h2>Una parte suelta</h2>
            {perfil && <p className="silencio pequeno">Un ejercicio de esa parte, de cualquier examen. Al lado, tu mejor nota en esa parte.</p>}
            <div className="lista">
              {partes.map((p) => {
                const mejor = mejorDeParte(historial, examen, destreza, p.parte);
                return (
                  <button key={p.parte} className="tarjeta" onClick={() => onEmpezar(practicarParte(examen, destreza, p.parte))}>
                    <b>{etiquetaParte(examen, p.parte)} · {p.nombreParte}</b>
                    <small>{p.minutos} min · {p.cuantos} {p.cuantos === 1 ? 'ejercicio' : 'ejercicios'}</small>
                    {mejor && perfil ? (
                      <span className={`mejor ${claseDeNota(mejor, examen)}`}>{mejor.aciertos}/{mejor.total}</span>
                    ) : (
                      <span className="flecha" aria-hidden="true">›</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {examenes.includes('c1') && (
          <button type="button" className="tarjeta" onClick={onConsejos}>
            <b>Consejos para el examen</b>
            <small>Qué hacer en cada parte, según Cambridge</small>
            <span className="flecha" aria-hidden="true">›</span>
          </button>
        )}

          </>
        )}

        {vista === 'inicio' && <Instalar />}
      </main>
      {perfil && cambiaNombre && <CambiarNombre perfil={perfil} onCerrar={() => { setCambiaNombre(false); setMiNombre(nombreVisible(perfil)); }} />}
    </div>
  );
}

/** Iconos propios, un trazo por destreza. */
function IconoDestreza({ destreza }: { destreza: Destreza }) {
  const comun = { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  switch (destreza) {
    case 'reading-use':
    case 'comprension-escrita':
      return <svg {...comun}><path d="M3 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H3z" /><path d="M21 5h-7a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h7z" /></svg>;
    case 'writing':
    case 'mediacion':
      return <svg {...comun}><path d="M4 20h4l10-10-4-4L4 16z" /><path d="M12.5 7.5l4 4" /></svg>;
    case 'listening':
      return <svg {...comun}><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="3" y="14" width="4" height="6" rx="1.5" /><rect x="17" y="14" width="4" height="6" rx="1.5" /></svg>;
    case 'speaking':
      return <svg {...comun}><path d="M4 5h16v10H9l-5 4z" /><path d="M8 9h8M8 12h5" /></svg>;
    case 'prueba':
      return <svg {...comun}><path d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /><path d="M9 12h6M9 16h6" /></svg>;
  }
}
