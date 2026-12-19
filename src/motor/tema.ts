// Modo claro u oscuro: «auto» sigue al móvil; los otros dos lo fuerzan. Se recuerda en el móvil y lo leen los CSS con `data-tema`.
export type Tema = 'auto' | 'claro' | 'oscuro';
const CLAVE = 'english-lab.tema';
export const TEMAS_APP: { id: Tema; texto: string }[] = [{ id: 'auto', texto: 'Auto' }, { id: 'claro', texto: 'Light' }, { id: 'oscuro', texto: 'Dark' }];

export function leerTema(): Tema {
  try {
    const t = localStorage.getItem(CLAVE);
    return t === 'claro' || t === 'oscuro' ? t : 'auto';
  } catch {
    return 'auto';
  }
}

export function aplicarTema(t: Tema = leerTema()): void {
  const raiz = document.documentElement;
  if (t === 'auto') delete raiz.dataset.tema;
  else raiz.dataset.tema = t === 'claro' ? 'light' : 'dark';
}

export function guardarTema(t: Tema): void {
  try {
    localStorage.setItem(CLAVE, t);
  } catch {
    // Sin almacenamiento: vale hasta cerrar la app.
  }
  aplicarTema(t);
}
