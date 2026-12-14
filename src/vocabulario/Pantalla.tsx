import { useRef, useState } from 'react';
import type { Perfil } from '../motor/perfiles';
import { nuevoId } from '../motor/intentos';
import { sonar } from '../motor/sonidos';
import { VOCABULARIO, type Ficha } from './datos';
import { cerrarAbierta, guardarAbierta, subirRondas } from './envio';
import { Contrarreloj, Emparejar, Escalada, Parejas, Serie } from './Juegos';
import { apuntar, JUEGOS, leerTarjetas, palabrasDeRonda, primera, progreso, rondaDelDia, sirve, type JuegoSuelto, type Paso, type TipoJuego } from './motor';
import './vocabulario.css';

const TODAS = 'todas';
const claveLista = (id: string) => `english-lab.vocabulario-lista:${id}`;

function listaGuardada(perfilId: string): string {
  try {
    const id = localStorage.getItem(claveLista(perfilId));
    return VOCABULARIO.listas.some((l) => l.id === id) ? id! : TODAS;
  } catch {
    return TODAS;
  }
}

type QueJuega = TipoJuego | 'ronda';
interface Partida { que: QueJuega; id: string; palabras: Ficha[]; pasos: Paso[] }
interface Resultado { p: Ficha; bien: boolean }

/** Vocabulario: la ronda del día arriba y, debajo, la sala con los once juegos. */
export function Vocabulario({ perfil, empezarRonda = false, onSalir }: { perfil: Perfil; /** Entrar ya jugando la ronda (desde el botón del inicio). */ empezarRonda?: boolean; onSalir: () => void }) {
  const [listaId, setListaId] = useState(() => listaGuardada(perfil.id));
  const lista = VOCABULARIO.listas.find((l) => l.id === listaId);
  const palabras = lista?.palabras ?? VOCABULARIO.palabras;
  const montar = (que: QueJuega): Partida => {
    const t = leerTarjetas(perfil.id);
    const id = nuevoId();
    if (que === 'ronda') return { que, id, palabras: [], pasos: rondaDelDia(palabras, t) };
    const suyas = palabrasDeRonda(que, palabras, t);
    return { que, id, palabras: suyas, pasos: suyas.map((p) => ({ p, juego: que as JuegoSuelto })) };
  };
  const [partida, setPartida] = useState<Partida | null>(() => (empezarRonda ? montar('ronda') : null));
  const [fin, setFin] = useState<Resultado[] | null>(null);
  const resultados = useRef<Resultado[]>([]);

  const jugar = (que: QueJuega) => {
    resultados.current = [];
    setFin(null);
    setPartida(montar(que));
    window.scrollTo(0, 0);
  };
  // Lo contestado cuenta aunque se salga a medias.
  const cerrar = () => {
    cerrarAbierta(perfil.id);
    void subirRondas();
    resultados.current = [];
  };
  const salir = () => { cerrar(); setFin(null); setPartida(null); window.scrollTo(0, 0); };
  const terminar = () => {
    const r = resultados.current;
    cerrar();
    setFin(r);
    sonar(r.length > 0 && r.every((x) => x.bien) ? 'perfecto' : 'terminar');
    window.scrollTo(0, 0);
  };
  const avisos = {
    onPalabra: (p: Ficha, bien: boolean) => {
      const r = resultados.current;
      r.push({ p, bien });
      apuntar(perfil.id, p.id, bien);
      if (partida) guardarAbierta(perfil.id, { id: partida.id, fecha: new Date().toISOString(), juego: partida.que, aciertos: r.filter((x) => x.bien).length, total: r.length });
    },
    onFin: terminar,
  };
  const cambiarLista = (id: string) => {
    setListaId(id);
    try { localStorage.setItem(claveLista(perfil.id), id); } catch { /* vale para esta vez */ }
  };

  const titulo = partida ? (partida.que === 'ronda' ? 'Ronda del día' : JUEGOS.find((j) => j.id === partida.que)!.titulo) : 'Vocabulario';
  const cabecera = (
    <header className="cabecera aula compacta tono-prueba">
      <div className="cabecera-dentro">
        <div style={{ minWidth: 0 }}>
          <div className="sub">{partida ? `Vocabulario · ${lista?.corto ?? 'Todas'}` : '2.º de Bachillerato'}</div>
          <div className="titulo">{titulo}</div>
        </div>
        <button type="button" className="btn chico sec claro mini" onClick={partida ? salir : onSalir}>{partida ? 'Salir' : 'Volver'}</button>
      </div>
    </header>
  );

  if (partida && fin) {
    const bien = fin.filter((x) => x.bien).length;
    const falladas = fin.filter((x) => !x.bien);
    return (
      <div className="app">
        {cabecera}
        <main className="contenido">
          <div className="hoja nota-grande">
            <div className="cifra">{bien} <span>de {fin.length}</span></div>
            <p className="silencio">{fin.length === 0 ? 'No has contestado ninguna.' : falladas.length === 0 ? 'Todas a la primera. Volverán dentro de unos días para que no se olviden.' : 'A la primera. Las falladas vuelven mañana.'}</p>
          </div>
          {falladas.length > 0 && (
            <div className="hoja voc-falladas">
              <h3>Para repasar</h3>
              <ul>{falladas.map(({ p }) => <li key={p.id}><b lang="en">{p.dice}</b> {primera(p)}</li>)}</ul>
            </div>
          )}
          <button type="button" className="btn" onClick={() => jugar(partida.que)}>Otra ronda</button>
          <button type="button" className="btn sec" onClick={salir}>Ver los juegos</button>
          <button type="button" className="btn enlace" onClick={onSalir}>Volver al inicio</button>
        </main>
      </div>
    );
  }

  if (partida) {
    return (
      <div className="app">
        {cabecera}
        <main className="contenido" key={partida.id}>
          {partida.que === 'emparejar' ? <Emparejar palabras={partida.palabras} {...avisos} />
            : partida.que === 'parejas' ? <Parejas palabras={partida.palabras} {...avisos} />
              : partida.que === 'contrarreloj' ? <Contrarreloj palabras={partida.palabras} {...avisos} />
                : partida.que === 'escalada' ? <Escalada palabras={partida.palabras} {...avisos} />
                  : <Serie pasos={partida.pasos} {...avisos} />}
        </main>
      </div>
    );
  }

  const pr = progreso(palabras, leerTarjetas(perfil.id));
  return (
    <div className="app">
      {cabecera}
      <main className="contenido">
        <section className="bloque">
          <h2>¿Qué palabras?</h2>
          <div className="fichas" role="group" aria-label="Lista de palabras">
            <button type="button" className="ficha" aria-pressed={!lista} onClick={() => cambiarLista(TODAS)}>Todas</button>
            {VOCABULARIO.listas.map((l) => <button key={l.id} type="button" className="ficha" aria-pressed={l.id === listaId} onClick={() => cambiarLista(l.id)}>{l.corto}</button>)}
          </div>
        </section>
        <section className="voc-ronda">
          <h2>Ronda del día</h2>
          <p>10 palabras con juegos mezclados. Las que falles vuelven a salir.</p>
          <Avance {...pr} />
          <button type="button" className="btn" onClick={() => jugar('ronda')}>Empezar</button>
        </section>
        <section className="bloque">
          <h2>Juegos</h2>
          <div className="lista">
            {JUEGOS.map((j) => {
              const hay = palabras.filter((p) => sirve(j.id, p)).length >= 4;
              return (
                <button key={j.id} type="button" className="tarjeta" disabled={!hay} onClick={() => jugar(j.id)}>
                  <b>{j.titulo}</b>
                  <small>{hay ? j.descripcion : 'No hay bastantes palabras de este tipo en la lista elegida'}</small>
                  <span className="flecha" aria-hidden="true">›</span>
                </button>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}

function Avance({ vistas, aprendidas, paraHoy, total }: ReturnType<typeof progreso>) {
  return (
    <div className="voc-progreso">
      <div className="voc-avance" aria-hidden="true"><span style={{ width: `${total === 0 ? 0 : (vistas / total) * 100}%` }} /></div>
      <small>Has visto {vistas} de {total}{aprendidas > 0 ? ` · ${aprendidas} aprendidas` : ''}{paraHoy > 0 ? ` · ${paraHoy} para repasar hoy` : ''}</small>
    </div>
  );
}

/** La tarjeta del inicio: la ronda en un toque y la entrada a los juegos. */
export function TarjetaVocabulario({ perfil, onRonda, onJuegos }: { perfil: Perfil; onRonda: () => void; onJuegos: () => void }) {
  // La misma lista que usará la ronda: la última que eligió en la sala.
  const lista = VOCABULARIO.listas.find((l) => l.id === listaGuardada(perfil.id));
  const [pr] = useState(() => progreso(lista?.palabras ?? VOCABULARIO.palabras, leerTarjetas(perfil.id)));
  return (
    <section className="voc-ronda" aria-label="Vocabulario">
      <h2>Vocabulario: ronda del día</h2>
      <p>10 palabras de 2.º de Bachillerato{lista ? ` (${lista.corto})` : ''}, con juegos mezclados.</p>
      <Avance {...pr} />
      <div className="fila-botones">
        <button type="button" className="btn" onClick={onRonda}>Empezar</button>
        <button type="button" className="btn sec" onClick={onJuegos}>Ver los juegos</button>
      </div>
    </section>
  );
}
