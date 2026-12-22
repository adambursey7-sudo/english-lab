import { leerMarca, urlLogo } from '../marca';
import { useEffect, useRef, useState } from 'react';
import { Cara } from '../componentes/Cara';
import { Confirmar } from '../componentes/Confirmar';
import { apuntarFallo, buscarPerfil, comprobarPin, esperaPin, etiquetaExamenes, inicial, olvidarPerfil, pinRecordado, recordados, type Perfil, type ResultadoPin } from '../motor/perfiles';
import { entrarConUsuario, nombreVisible, recordadoPorApodo } from '../motor/apodo';

interface Props {
  onEntrar: (perfil: Perfil, pin: string) => void;
  onInvitado: () => void;
  /** Se le ha cerrado la sesión porque su PIN ya no es el que tenía guardado: se le explica. */
  pinCambiado?: boolean;
}

/**
 * Primera pantalla: cada alumno entra en su perfil con su PIN; sin cuenta se practica sin guardar nada. Quien ya entró
 * en este móvil sale arriba y entra con un toque, sin buscarse ni escribir el PIN otra vez.
 */
export function Perfiles({ onEntrar, onInvitado, pinCambiado = false }: Props) {
  const marca = leerMarca();
  const [elegido, setElegido] = useState<Perfil>();
  // Lo que escribió, si no es el nombre de nadie de la lista: puede ser el nombre que eligió («Change my name»). De quién
  // es solo lo sabe el servidor de Adam, que lo dice cuando el PIN es el bueno.
  const [usuario, setUsuario] = useState<string>();
  const [texto, setTexto] = useState('');
  const [noHay, setNoHay] = useState(false);
  const [guardados, setGuardados] = useState(recordados);
  const [quitar, setQuitar] = useState<Perfil>();
  const buscar = (e: React.FormEvent) => {
    e.preventDefault();
    const hallado = buscarPerfil(texto);
    if (!hallado) {
      const conocido = recordadoPorApodo(texto);
      if (conocido) return onEntrar(conocido.perfil, conocido.pin);
      const escrito = texto.replace(/\s+/g, ' ').trim();
      if (escrito.replace(/[^\p{L}\p{N}]/gu, '').length < 3 || escrito.length > 16) return setNoHay(true);
      return setUsuario(escrito);
    }
    // Si este móvil ya lo conoce, entra sin PIN; el servidor lo comprueba después por detrás (App.tsx).
    const pin = pinRecordado(hallado.id);
    if (pin) onEntrar(hallado, pin);
    else setElegido(hallado);
  };

  if (elegido) return <TecladoPin perfil={elegido} onBien={onEntrar} onVolver={() => setElegido(undefined)} />;
  if (usuario) return <TecladoPin usuario={usuario} onBien={onEntrar} onVolver={() => setUsuario(undefined)} />;

  return (
    <div className="app">
      <header className="cabecera aula">
        <div className="cabecera-dentro">
          <div className="marca">
            {urlLogo(marca) && <img className="logo" src={urlLogo(marca)} alt={marca.logoAlt} width="60" height="70" />}
            <div>
              <div className="sub">{marca.nombre}</div>
              <div className="titulo">¿Quién eres?</div>
              <div className="racha">{guardados.length > 0 ? 'Toca tu usuario para entrar' : 'Busca tu usuario y entra con el PIN que te dio Adam'}</div>
            </div>
          </div>
        </div>
      </header>

      <main className="contenido inicio">
        {pinCambiado && <p className="aviso-pin mal" role="status">Tu PIN ha cambiado. Pídele el nuevo a Adam y vuelve a entrar: no has perdido nada de lo que tenías hecho.</p>}
        {guardados.length > 0 && (
          <section className="recordados" aria-label="Usuarios que ya han entrado aquí">
            {guardados.map(({ perfil, pin }) => (
              <div key={perfil.id} className="recordado">
                <button type="button" className={`perfil tono-${perfil.examen === 'pau' ? 'prueba' : 'reading-use'}`} onClick={() => onEntrar(perfil, pin)}>
                  <span className="avatar" aria-hidden="true"><Cara perfil={perfil} /></span>
                  <span><b>{nombreVisible(perfil)}</b><br /><span className="silencio pequeno">Entrar sin PIN</span></span>
                  <span className="flecha" aria-hidden="true">›</span>
                </button>
                <button type="button" className="btn enlace" aria-label={`Quitar a ${nombreVisible(perfil)} de aquí`} onClick={() => setQuitar(perfil)}>Quitar</button>
              </div>
            ))}
          </section>
        )}
        <form className="buscar-usuario" onSubmit={buscar}>
          <label htmlFor="buscar-usuario"><b>{guardados.length > 0 ? 'Buscar otro usuario' : 'Buscar usuario'}</b></label>
          <input id="buscar-usuario" type="text" autoComplete="off" autoCapitalize="words" placeholder="Tu nombre o el usuario que elegiste" value={texto} onChange={(e) => { setTexto(e.target.value); setNoHay(false); }} />
          <button type="submit" className="btn">Buscar</button>
          {noHay && <p className="aviso-pin mal" role="status">No encuentro ese usuario. Revisa cómo está escrito o pídeselo a Adam.</p>}
        </form>

        <section className="invitado-entrar">
          <button type="button" className="btn sec" onClick={onInvitado}>Entrar sin cuenta</button>
          <p className="silencio pequeno">Puedes practicar igual, pero no se guarda tu progreso ni ves las notas de Adam.</p>
        </section>
      </main>
      {quitar && (
        <Confirmar
          titulo={`¿Quitar a ${nombreVisible(quitar)} de aquí?`}
          seguro={{ texto: 'No, dejarlo', alPulsar: () => setQuitar(undefined) }}
          otro={{ texto: 'Quitar', alPulsar: () => { olvidarPerfil(quitar.id); setGuardados(recordados()); setQuitar(undefined); } }}
        >
          <p>La próxima vez tendrá que escribir su PIN. No se borra nada de lo que tiene hecho.</p>
        </Confirmar>
      )}
    </div>
  );
}

const AVISO_PIN: Record<Exclude<ResultadoPin, 'bien'>, string> = {
  mal: 'Ese no es. Prueba otra vez.',
  espera: 'Demasiados intentos con este usuario. Espera un rato o avisa a Adam.',
  'sin-servidor': 'Ahora no se puede comprobar tu PIN: no hay conexión con el ordenador de Adam. Prueba en un rato o entra sin cuenta.',
};

/** El teclado del PIN: de un alumno de la lista (`perfil`) o de quien escribió el nombre que eligió (`usuario`). */
function TecladoPin({ perfil, usuario = '', onBien, onVolver }: { perfil?: Perfil; usuario?: string; onBien: (perfil: Perfil, pin: string) => void; onVolver: () => void }) {
  const [pin, setPinVisible] = useState('');
  // El PIN de verdad va en una referencia: dos teclas seguidas antes de pintar no se pisan.
  const actual = useRef('');
  const setPin = (valor: string | ((p: string) => string)) => {
    actual.current = typeof valor === 'function' ? valor(actual.current) : valor;
    setPinVisible(actual.current);
  };
  // Lo último que contestó el servidor de Adam, que es quien sabe el PIN (la app no lo lleva).
  const [fallo, setFallo] = useState<Exclude<ResultadoPin, 'bien'> | null>(null);
  const mal = fallo === 'mal';
  const [comprobando, setComprobando] = useState(false);
  const ocupado = useRef(false);
  const vivo = useRef(true);
  useEffect(() => {
    vivo.current = true;
    return () => { vivo.current = false; };
  }, []);
  const [espera, setEspera] = useState(() => esperaPin());

  // Cuenta atrás tras varios fallos seguidos.
  useEffect(() => {
    if (espera === 0) return;
    const t = window.setTimeout(() => setEspera(esperaPin()), 1000);
    return () => window.clearTimeout(t);
  }, [espera]);

  const pulsar = (cifra: string) => {
    if (espera > 0 || ocupado.current || actual.current.length >= 4) return;
    const nuevo = actual.current + cifra;
    setFallo(null);
    setPin(nuevo);
    if (nuevo.length < 4) return;
    ocupado.current = true;
    setComprobando(true);
    const comprobar = perfil ? comprobarPin(perfil.id, nuevo).then((resultado) => ({ resultado, perfil })) : entrarConUsuario(usuario, nuevo);
    void comprobar.then(({ resultado: r, perfil: quien }) => {
      if (!vivo.current) return;
      ocupado.current = false;
      setComprobando(false);
      if (r === 'bien' && quien) return onBien(quien, nuevo);
      if (r === 'mal') apuntarFallo();
      setPin('');
      setFallo(r === 'bien' ? 'sin-servidor' : r);
      setEspera(esperaPin());
    });
  };
  const borrar = () => { if (!ocupado.current) setPin((p) => p.slice(0, -1)); };

  // En el ordenador también vale el teclado.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) pulsar(e.key);
      else if (e.key === 'Backspace') borrar();
      else if (e.key === 'Escape') onVolver();
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const tono = perfil?.examen === 'pau' ? 'prueba' : 'reading-use';
  return (
    <div className="app">
      <header className="cabecera aula">
        <div className="cabecera-dentro">
          <div className="marca">
            <span className={`avatar-grande tono-${tono}`} aria-hidden="true">{perfil ? <Cara perfil={perfil} /> : inicial(usuario)}</span>
            <div>
              <div className="sub">English Lab{perfil ? ` · ${etiquetaExamenes(perfil)}` : ''}</div>
              <div className="titulo">Hola, {perfil ? perfil.nombre : usuario}</div>
              <div className="racha">Escribe tu PIN de 4 números</div>
            </div>
          </div>
          <button type="button" className="btn chico sec claro cambiar-perfil mini" onClick={onVolver}>Volver</button>
        </div>
      </header>

      <main className={`contenido pin tono-${tono}`}>
        <div className={`puntos${mal ? ' mal' : ''}`} aria-live="polite" aria-label={`${pin.length} de 4 números`}>
          {[0, 1, 2, 3].map((i) => <span key={i} className={i < pin.length ? 'lleno' : ''} />)}
        </div>
        <p className={`aviso-pin${fallo && !comprobando ? ' mal' : ''}`} role="status">
          {comprobando ? 'Comprobando…' : espera > 0 ? `Demasiados intentos. Espera ${espera} s.` : fallo === 'mal' && !perfil ? 'Ese usuario o ese PIN no valen. Mira si tu usuario está bien escrito.' : fallo ? AVISO_PIN[fallo] : ' '}
        </p>
        <div className="teclado" role="group" aria-label="Teclado del PIN">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((c) => (
            <button key={c} type="button" disabled={espera > 0} onClick={() => pulsar(c)}>{c}</button>
          ))}
          <span />
          <button type="button" disabled={espera > 0} onClick={() => pulsar('0')}>0</button>
          <button type="button" className="borrar" aria-label="Borrar" onClick={borrar}>⌫</button>
        </div>
        <p className="silencio pequeno centrado">¿No te acuerdas? Pídeselo a Adam.</p>
      </main>
    </div>
  );
}
