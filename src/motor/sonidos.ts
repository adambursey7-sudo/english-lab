/**
 * Sonidos propios de la app, hechos por el navegador (Web Audio): no hay archivos que descargar ni licencias. Pocos y
 * discretos, solo para momentos que lo merecen: terminar un ejercicio, una parte perfecta, guardar una palabra y un
 * envío que ha llegado. Nunca anuncian un fallo, nunca suenan sin que el alumno haya tocado algo (todos salen de un
 * toque), ni encima de un audio de Listening, ni mientras se graba un Speaking. Se apagan con el interruptor del
 * inicio y la app lo recuerda.
 */
export type Sonido = 'terminar' | 'perfecto' | 'guardar' | 'enviado';

const CLAVE = 'english-lab.sonidos';
const VOLUMEN = 0.07;

/** Notas de cada sonido: [frecuencia en Hz, inicio en s, duración en s]. Todas suben: nada suena a «error». */
export const NOTAS: Record<Sonido, [number, number, number][]> = {
  terminar: [[523.25, 0, 0.16], [659.25, 0.1, 0.22]],
  perfecto: [[523.25, 0, 0.14], [659.25, 0.09, 0.14], [783.99, 0.18, 0.14], [1046.5, 0.27, 0.32]],
  guardar: [[880, 0, 0.12]],
  enviado: [[659.25, 0, 0.12], [987.77, 0.08, 0.18]],
};

export function sonidosActivos(): boolean {
  try {
    return localStorage.getItem(CLAVE) !== 'no';
  } catch {
    return true;
  }
}

export function activarSonidos(si: boolean): void {
  try {
    localStorage.setItem(CLAVE, si ? 'si' : 'no');
  } catch {
    // Sin almacenamiento: vale para esta vez.
  }
  apagadoAhora = !si;
}
let apagadoAhora = false;

let grabaciones = 0;
/**
 * El Speaking avisa de que empieza a grabar: mientras tanto no suena nada. Devuelve la función que avisa de que ha
 * terminado (cuenta cada grabación, por si hay dos ejercicios de Speaking en pantalla).
 */
export function empiezaGrabacion(): () => void {
  grabaciones++;
  let terminada = false;
  return () => {
    if (terminada) return;
    terminada = true;
    grabaciones--;
  };
}

/** ¿Hay algo sonando o grabando ahora mismo? Entonces la app se calla. */
export function hayQueCallar(doc: Document = document): boolean {
  if (grabaciones > 0) return true;
  if ([...doc.querySelectorAll('audio, video')].some((m) => !(m as HTMLMediaElement).paused)) return true;
  try {
    if (typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) return true;
  } catch {
    // Sin voz del móvil: nada que comprobar.
  }
  return false;
}

let contexto: AudioContext | null = null;

/** Toca un sonido si están activos y no hay nada sonando. Siempre se llama desde un toque del alumno. */
export function sonar(que: Sonido): void {
  if (apagadoAhora || !sonidosActivos() || hayQueCallar()) return;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    contexto ??= new Ctx();
    const c = contexto;
    if (c.state === 'suspended') void c.resume();
    const t0 = c.currentTime + 0.02;
    for (const [frecuencia, inicio, duracion] of NOTAS[que]) {
      const osc = c.createOscillator();
      const vol = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = frecuencia;
      // Entrada rápida y salida suave: un «tin», no un pitido.
      vol.gain.setValueAtTime(0.0001, t0 + inicio);
      vol.gain.exponentialRampToValueAtTime(VOLUMEN, t0 + inicio + 0.015);
      vol.gain.exponentialRampToValueAtTime(0.0001, t0 + inicio + duracion);
      osc.connect(vol).connect(c.destination);
      osc.start(t0 + inicio);
      osc.stop(t0 + inicio + duracion + 0.02);
    }
  } catch {
    // Si el navegador no deja, la app sigue igual, sin sonido.
  }
}
