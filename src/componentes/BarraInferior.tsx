// La barra fija de abajo: de cualquier sección se salta a otra con un toque. Se esconde sola mientras se juega una
// ronda o se hace una prueba (ver `.barra-inferior` en nuevo.css), para no salirse sin querer.

export type Seccion = 'home' | 'examenes' | 'juegos' | 'palabras' | 'nuevo';

const TABS: { id: Seccion; icono: string; texto: string }[] = [
  { id: 'home', icono: '🏠', texto: 'Home' },
  { id: 'examenes', icono: '📝', texto: 'Exams' },
  { id: 'juegos', icono: '🎮', texto: 'Games' },
  { id: 'palabras', icono: '📒', texto: 'My words' },
  { id: 'nuevo', icono: '✨', texto: 'New' },
];

export function BarraInferior({ activa, onIr }: { activa: Seccion; onIr: (s: Seccion) => void }) {
  return (
    <nav className="barra-inferior" aria-label="Sections">
      {TABS.map((t) => (
        <button key={t.id} type="button" className={activa === t.id ? 'act' : ''} aria-current={activa === t.id ? 'page' : undefined} onClick={() => onIr(t.id)}>
          <span className="bi-icono" aria-hidden="true">{t.icono}</span>
          <span>{t.texto}</span>
        </button>
      ))}
    </nav>
  );
}
