export type Modo = 'boton' | 'panel';
export interface Escenario {
  monta(caja: HTMLElement, modo: Modo, opciones?: { quieto?: boolean }): void;
  desmonta(caja: HTMLElement): void;
  /** Hacen la siguiente escena de los dos. */
  toca(): void;
  alFallar(f: () => void): void;
}
export function creaEscenario(base: string): Promise<Escenario>;
