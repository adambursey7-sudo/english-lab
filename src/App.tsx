import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { reintentarAvisos } from './motor/avisos';
import { subirPendientes } from './motor/intentos';
import { Profesor } from './pantallas/Profesor';
import { BANCO } from './banco';
import { borrarBorrador, guardarBorrador, leerBorrador, tieneRespuestas } from './motor/borrador';
import type { Destreza, Ejercicio, Respuestas } from './banco/tipos';
import { Consejos } from './pantallas/Consejos';
import { apuntarVistos } from './motor/examen';
import { comprobarPin, credencialesActivas, elegirPerfil, examenesDe, olvidarPerfil, perfilActivo, salirPerfil, type Perfil } from './motor/perfiles';
import { Inicio } from './pantallas/Inicio';
import { subirRondas } from './vocabulario/envio';
import { veVocabulario } from './vocabulario/motor';
import { Vocabulario, type QueAbrir } from './vocabulario/Pantalla';
import { Gramatica } from './gramatica/Pantalla';
import { Nuevo } from './nuevo/Nuevo';
import { BarraInferior, type Seccion } from './componentes/BarraInferior';
import { PantallaEjercicio } from './pantallas/Ejercicio';
import { Resultado } from './pantallas/Resultado';
import { MisResultados } from './pantallas/MisResultados';
import { Perfiles } from './pantallas/Perfiles';
import { Imprimir } from './pantallas/Imprimir';
import { Crear } from './pantallas/Crear';
import { Editor } from './pantallas/Editor';
import { Licencia } from './pantallas/Licencia';
import { Aula } from './pantallas/Aula';
import { Hacer } from './pantallas/Hacer';
import { PaginaAudio } from './pantallas/PaginaAudio';
import type { Examen } from './banco/tipos';
import { Intro } from './componentes/Intro';
import { Asistente } from './componentes/Asistente';
import { aplicarColor, ES_PRODUCTO, MODO_CLASE, marcaConfigurada } from './marca';

type Estado =
  | { pantalla: 'inicio' }
  | { pantalla: 'resultados' }
  | { pantalla: 'vocabulario'; abrir: QueAbrir }
  | { pantalla: 'gramatica'; /** Desde dónde se entró, para volver ahí. */ desde?: 'nuevo' }
  | { pantalla: 'nuevo'; abrir?: string }
  | { pantalla: 'ejercicio'; lista: Ejercicio[]; i: number; respuestas: Record<string, Respuestas>; inicios: Record<string, number> }
  | { pantalla: 'resultado'; lista: Ejercicio[]; respuestas: Record<string, Respuestas>; /** Ya apuntado y con el pop-up visto (se vuelve de Consejos). */ visto?: boolean; /** Revisión de un intento guardado: de cuándo era. */ revision?: string; /** El profesor ve el intento de un alumno: su nombre. */ deQuien?: string; /** Segundos en cada ejercicio. */ tiempos?: Record<string, number> }
  | { pantalla: 'consejos'; destreza?: Destreza; parte?: number; atras: Estado };

/** Rutas por hash que viven fuera del flujo normal: el cuadernillo imprimible y la página de audio del QR. */
type Ruta = { tipo: 'imprimir'; examen: Examen; numero: number; modo: 'cuadernillo' | 'clave' } | { tipo: 'audio'; examen: Examen; numero: number } | { tipo: 'mezcla'; ids: string[] } | { tipo: 'crear' } | { tipo: 'editor' } | { tipo: 'licencia' } | { tipo: 'aula' } | { tipo: 'hacer'; payload: string } | { tipo: 'profe'; abrir?: { alumno: string; id: string } };

export function rutaDe(hash: string): Ruta | null {
  if (ES_PRODUCTO && /^#\/crear\/?$/.test(hash)) return { tipo: 'crear' };
  if (ES_PRODUCTO && /^#\/mis-ejercicios\/?$/.test(hash)) return { tipo: 'editor' };
  if (ES_PRODUCTO && /^#\/licencia\/?$/.test(hash)) return { tipo: 'licencia' };
  if (ES_PRODUCTO && /^#\/aula\/?$/.test(hash)) return { tipo: 'aula' };
  // Parte de profesor (solo en la versión de clase): la lista, o el intento al que lleva el botón de un correo.
  const profe = MODO_CLASE ? /^#\/profe(?:\/intento\/([a-z0-9-]{1,40})\/([a-z0-9]{8,40}))?\/?$/.exec(hash) : null;
  if (profe) return { tipo: 'profe', abrir: profe[1] ? { alumno: profe[1], id: profe[2] } : undefined };
  const hacer = /^#\/hacer\/([\w-]{20,4000})\/?$/.exec(hash);
  if (hacer) return { tipo: 'hacer', payload: hacer[1] };
  const mezcla = /^#\/audio\/mezcla\/([\w.~-]{1,400})\/?$/.exec(hash);
  if (mezcla) return { tipo: 'mezcla', ids: mezcla[1].split('~') };
  const m = /^#\/(imprimir|audio)\/(b1can|b2can|b1|b2|c1|pau)\/(\d+)(\/clave)?\/?$/.exec(hash);
  if (!m) return null;
  const examen = m[2] as Examen;
  const numero = Number(m[3]);
  if (m[1] === 'audio') return { tipo: 'audio', examen, numero };
  return { tipo: 'imprimir', examen, numero, modo: m[4] ? 'clave' : 'cuadernillo' };
}

export function App() {
  const [estado, setEstado] = useState<Estado>({ pantalla: 'inicio' });
  // El inicio (cuatro botones) o la sala de exámenes; se recuerda al volver de hacer una parte.
  const [vista, setVista] = useState<'inicio' | 'examenes'>('inicio');
  const [toques, setToques] = useState(0);
  const [ruta, setRuta] = useState<Ruta | null>(() => rutaDe(window.location.hash));
  // Quién practica en este móvil (cada alumno entra con su PIN y tiene su progreso); si no ha dicho quién es, se le
  // pregunta. El modo invitado no se recuerda: la próxima vez vuelve a salir «¿Quién eres?».
  const [perfil, setPerfil] = useState<Perfil | undefined>(MODO_CLASE ? perfilActivo : undefined);
  const [invitado, setInvitado] = useState(!MODO_CLASE);
  useEffect(() => {
    const alCambiar = () => setRuta(rutaDe(window.location.hash));
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);
  // La intro (vídeo con música) sale cada vez que se abre la app, en el móvil y en el ordenador.
  // Si se entra por el cuadernillo o la página de audio (QR), al volver a la app no hay intro.
  const [intro, setIntro] = useState(() => MODO_CLASE && rutaDe(window.location.hash) === null);
  // Primera vez de una academia (solo en producto): nombre, logo y color antes de empezar.
  const [asistente, setAsistente] = useState(() => ES_PRODUCTO && !marcaConfigurada());
  useEffect(() => aplicarColor(), []);
  // Lo que se quedó sin subir al PC del profesor (intentos y avisos de error) se manda al abrir la app y al volver la red.
  const perfilActual = perfil?.id;
  // La sesión guardada se comprueba con el servidor al abrir, al entrar y al volver la red: si el PIN ya no es ese (Adam lo cambió),
  // se cierra y se pide el nuevo. Si el servidor no contesta, se sigue dentro: el progreso está en el móvil.
  const [pinCambiado, setPinCambiado] = useState(false);
  useEffect(() => {
    const c = perfilActual ? credencialesActivas() : undefined;
    if (!c) return;
    let vivo = true;
    let ultima = 0;
    const revisar = () => {
      // Al volver a la app también (un móvil la deja abierta días), pero no más de una vez por minuto.
      if (document.visibilityState === 'hidden' || Date.now() - ultima < 60_000) return;
      ultima = Date.now();
      void comprobarPin(c.id, c.pin).then((r) => {
        if (!vivo || r !== 'mal') return;
        // Ese PIN ya no vale: el móvil deja de recordarlo, o volvería a entrar con él y a salir.
        olvidarPerfil(c.id);
        setPerfil(undefined);
        setInvitado(false);
        setPinCambiado(true);
      });
    };
    revisar();
    window.addEventListener('online', revisar);
    document.addEventListener('visibilitychange', revisar);
    return () => {
      vivo = false;
      window.removeEventListener('online', revisar);
      document.removeEventListener('visibilitychange', revisar);
    };
  }, [perfilActual]);
  useEffect(() => {
    if (!perfilActual) return;
    const subir = () => { void subirPendientes(); void reintentarAvisos(); void subirRondas(); };
    subir();
    window.addEventListener('online', subir);
    return () => window.removeEventListener('online', subir);
  }, [perfilActual]);
  const paso = estado.pantalla === 'ejercicio' ? estado.i : -1;

  // Si el alumno cierra la app a mitad de un ejercicio, se guarda lo contestado y el reloj para que pueda seguir.
  const perfilId = perfil?.id;
  useEffect(() => {
    if (estado.pantalla !== 'ejercicio' || !tieneRespuestas(estado.respuestas)) return;
    guardarBorrador(perfilId, { ids: estado.lista.map((e) => e.id), i: estado.i, respuestas: estado.respuestas, inicios: estado.inicios });
  }, [estado, perfilId]);
  const borrador = useMemo(
    () => (estado.pantalla === 'inicio' ? leerBorrador(perfilId, (id) => BANCO.some((e) => e.id === id)) : undefined),
    [estado.pantalla, perfilId],
  );

  // Cada pantalla nueva empieza arriba del todo (si no, se hereda el scroll de la anterior).
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [estado.pantalla, paso, perfil, invitado]);

  // Un alumno solo abre el cuadernillo de su examen (el audio del QR sigue abierto: se usa desde el papel).
  // Si no es el suyo, se quita el enlace de la barra y se queda en su inicio.
  const cuadernilloAjeno = ruta?.tipo === 'imprimir' && !examenesDe(perfil).includes(ruta.examen);
  useEffect(() => {
    if (!cuadernilloAjeno) return;
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setRuta(null);
  }, [cuadernilloAjeno]);

  // La parte de profesor no es para alumnos ni invitados: si llegan con esa dirección, se quita y siguen en lo suyo.
  const profeAjeno = ruta?.tipo === 'profe' && (invitado || (perfil !== undefined && !perfil.profe));
  useEffect(() => {
    if (!profeAjeno) return;
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setRuta(null);
  }, [profeAjeno]);

  if (ruta?.tipo === 'crear') return <Crear />;
  if (ruta?.tipo === 'editor') return <Editor />;
  if (ruta?.tipo === 'licencia') return <Licencia />;
  if (ruta?.tipo === 'aula') return <Aula />;
  if (ruta?.tipo === 'hacer') return <Hacer payload={ruta.payload} />;
  if (ruta?.tipo === 'imprimir' && !cuadernilloAjeno) return <Imprimir examen={ruta.examen} numero={ruta.numero} modo={ruta.modo} />;
  if (ruta?.tipo === 'mezcla') return <PaginaAudio ids={ruta.ids} />;
  if (ruta?.tipo === 'audio') return <PaginaAudio examen={ruta.examen} numero={ruta.numero} />;

  if (asistente) return <Asistente onListo={() => setAsistente(false)} />;

  if (intro) {
    return <Intro onFin={() => setIntro(false)} />;
  }

  if (!perfil && !invitado) {
    return (
      <Perfiles
        pinCambiado={pinCambiado}
        onEntrar={(p, pin) => {
          elegirPerfil(p, pin);
          setPinCambiado(false);
          setPerfil(p);
          setEstado({ pantalla: 'inicio' });
        }}
        onInvitado={() => {
          setInvitado(true);
          setEstado({ pantalla: 'inicio' });
        }}
      />
    );
  }

  const cambiarPerfil = () => {
    if (!MODO_CLASE) return;
    salirPerfil();
    setPerfil(undefined);
    setInvitado(false);
  };
  const empezar = (lista: Ejercicio[]) => {
    borrarBorrador(perfilId);
    setEstado({ pantalla: 'ejercicio', lista, i: 0, respuestas: {}, inicios: {} });
  };
  const continuar = () => {
    if (!borrador) return;
    const lista = borrador.ids.map((id) => BANCO.find((e) => e.id === id)).filter((e): e is Ejercicio => e !== undefined);
    setEstado({ pantalla: 'ejercicio', lista, i: borrador.i, respuestas: borrador.respuestas, inicios: borrador.inicios });
  };

  // Parte de profesor: solo con el perfil de profesor (y, dentro, la clave del ordenador). A los demás no se les abre.
  const salirDeProfe = () => {
    history.replaceState(null, '', window.location.pathname + window.location.search);
    setRuta(null);
    setEstado({ pantalla: 'inicio' });
  };
  if (ruta?.tipo === 'profe' && perfil?.profe && estado.pantalla !== 'resultado') {
    return (
      <Profesor
        perfil={perfil}
        abrir={ruta.abrir}
        onInicio={salirDeProfe}
        hayEjercicio={(id) => BANCO.some((e) => e.id === id)}
        onVer={(intento) => {
          const lista = intento.partes.map((p) => BANCO.find((e) => e.id === p.ejercicio)).filter((e): e is Ejercicio => e !== undefined);
          // Ya abierto: si vuelve a la lista no se abre otra vez solo.
          if (ruta.abrir) { history.replaceState(null, '', `${window.location.pathname}${window.location.search}#/profe`); setRuta({ tipo: 'profe' }); }
          if (lista.length === 0) return;
          const faltan = intento.partes.length - lista.length;
          const dia = new Date(intento.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' });
          setEstado({ pantalla: 'resultado', lista, respuestas: Object.fromEntries(intento.partes.map((p) => [p.ejercicio, p.respuestas])), visto: true, deQuien: intento.nombre, revision: faltan > 0 ? `${dia} (${faltan === 1 ? 'falta una parte' : `faltan ${faltan} partes`} que esta versión de la app no tiene)` : dia });
        }}
      />
    );
  }

  // Cada toque en la barra empieza la sección desde su primera pantalla (también si ya se estaba en ella).
  const ir = (s: Seccion) => {
    setToques((n) => n + 1);
    setVista(s === 'examenes' ? 'examenes' : 'inicio');
    setEstado(s === 'juegos' ? { pantalla: 'vocabulario', abrir: 'juegos' } : s === 'palabras' ? { pantalla: 'vocabulario', abrir: 'registro' } : s === 'nuevo' ? { pantalla: 'nuevo' } : { pantalla: 'inicio' });
    window.scrollTo(0, 0);
  };
  const activa: Seccion = estado.pantalla === 'vocabulario' ? (estado.abrir === 'registro' ? 'palabras' : 'juegos') : estado.pantalla === 'nuevo' || estado.pantalla === 'gramatica' ? 'nuevo' : vista === 'examenes' ? 'examenes' : 'home';
  const conBarra = (pantalla: ReactNode) => (perfil ? <>{pantalla}<BarraInferior activa={activa} onIr={ir} /></> : pantalla);

  if (estado.pantalla === 'gramatica' && perfil && veVocabulario(perfil)) {
    return conBarra(<Gramatica key={toques} perfil={perfil} onSalir={() => setEstado(estado.desde === 'nuevo' ? { pantalla: 'nuevo' } : { pantalla: 'inicio' })} />);
  }
  if (estado.pantalla === 'nuevo' && perfil && veVocabulario(perfil)) {
    return conBarra(<Nuevo key={toques} perfil={perfil} abrir={estado.abrir} onSalir={() => setEstado({ pantalla: 'inicio' })} onGramatica={() => setEstado({ pantalla: 'gramatica', desde: 'nuevo' })} />);
  }
  if (estado.pantalla === 'vocabulario' && perfil && veVocabulario(perfil)) {
    return conBarra(<Vocabulario key={`${toques}-${estado.abrir}`} perfil={perfil} abrir={estado.abrir} onSalir={() => setEstado({ pantalla: 'inicio' })} />);
  }

  // «Mi progreso» y el vocabulario son solo de quien tiene cuenta.
  if (estado.pantalla === 'inicio' || estado.pantalla === 'vocabulario' || estado.pantalla === 'gramatica' || estado.pantalla === 'nuevo' || (estado.pantalla === 'resultados' && !perfil)) {
    return conBarra(
      <Inicio
        perfil={perfil}
        borrador={borrador ? { titulo: BANCO.find((e) => e.id === borrador.ids[borrador.i])?.nombreParte ?? '', i: borrador.i + 1, total: borrador.ids.length } : undefined}
        onContinuar={continuar}
        onDescartar={() => {
          borrarBorrador(perfilId);
          setEstado({ pantalla: 'inicio' });
        }}
        onEmpezar={empezar} onResultados={() => setEstado({ pantalla: 'resultados' })}
        onVocabulario={(abrir) => setEstado({ pantalla: 'vocabulario', abrir })}
        onNuevo={(abrir) => setEstado({ pantalla: 'nuevo', abrir })}
        vista={vista}
        onIr={ir}
        onCambiarPerfil={cambiarPerfil}
        onConsejos={() => setEstado({ pantalla: 'consejos', atras: { pantalla: 'inicio' } })}
      />,
    );
  }

  if (estado.pantalla === 'consejos') {
    return <Consejos destreza={estado.destreza} parte={estado.parte} onVolver={() => setEstado(estado.atras)} />;
  }

  if (estado.pantalla === 'resultados') {
    if (!perfil) return null;
    return <MisResultados perfil={perfil} onInicio={() => setEstado({ pantalla: 'inicio' })} onEmpezar={empezar} onRevisar={(ejercicio, r) => setEstado({ pantalla: 'resultado', lista: [ejercicio], respuestas: { [ejercicio.id]: r.respuestas ?? {} }, visto: true, revision: new Date(r.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) })} />;
  }

  if (estado.pantalla === 'ejercicio') {
    const ejercicio = estado.lista[estado.i];
    const ultimo = estado.i === estado.lista.length - 1;
    return (
      <PantallaEjercicio
        key={ejercicio.id}
        ejercicio={ejercicio}
        posicion={{ i: estado.i + 1, total: estado.lista.length }}
        respuestas={estado.respuestas[ejercicio.id] ?? {}}
        inicio={estado.inicios[ejercicio.id]}
        onInicio={(t) => setEstado((e) => (e.pantalla !== 'ejercicio' || e.inicios[ejercicio.id] !== undefined ? e : { ...e, inicios: { ...e.inicios, [ejercicio.id]: t } }))}
        onCambia={(n, valor) =>
          setEstado((e) =>
            e.pantalla !== 'ejercicio' ? e : { ...e, respuestas: { ...e.respuestas, [ejercicio.id]: { ...(e.respuestas[ejercicio.id] ?? {}), [n]: valor } } },
          )
        }
        onSiguiente={() => {
          if (ultimo) {
            apuntarVistos(estado.lista.map((e) => e.id));
            borrarBorrador(perfilId);
            // Cuánto estuvo en cada ejercicio: desde que lo abrió hasta que abrió el siguiente (o hasta ahora, el último).
            const ahora = Date.now();
            const tiempos: Record<string, number> = {};
            estado.lista.forEach((e, k) => {
              const desde = estado.inicios[e.id];
              const hasta = estado.inicios[estado.lista[k + 1]?.id ?? ''] ?? ahora;
              // Si cerró la app a medias y siguió horas después, ese tiempo no vale: se deja sin tiempo antes que dar uno falso.
              const segundos = desde === undefined ? 0 : Math.max(0, Math.round((hasta - desde) / 1000));
              if (segundos > 0 && segundos <= e.minutos * 60 * 3) tiempos[e.id] = segundos;
            });
            setEstado({ pantalla: 'resultado', lista: estado.lista, respuestas: estado.respuestas, tiempos });
          } else {
            setEstado({ ...estado, i: estado.i + 1 });
          }
        }}
        onSalir={() => {
          borrarBorrador(perfilId);
          setEstado({ pantalla: 'inicio' });
        }}
      />
    );
  }

  return (
    <Resultado
      lista={estado.lista}
      respuestas={estado.respuestas}
      onRepetir={() => setEstado({ pantalla: 'ejercicio', lista: estado.lista, i: 0, respuestas: {}, inicios: {} })}
      onInicio={() => setEstado({ pantalla: 'inicio' })}
      onConsejos={(destreza, parte) => setEstado({ pantalla: 'consejos', destreza, parte, atras: { ...estado, visto: true } })}
      visto={estado.visto}
      revision={estado.revision}
      deQuien={estado.deQuien}
      tiempos={estado.tiempos}
      onEmpezar={(lista) => (lista.length > 0 ? empezar(lista) : setEstado({ pantalla: 'inicio' }))}
    />
  );
}
