import { EXAMENES, ETIQUETA_EXAMEN, NOMBRES_EXAMEN, type Examen } from '../banco/tipos';
import { sha256 } from './sha256';

/** Un alumno de Adam: su nombre, el examen que prepara (el que se abre por defecto) y la huella de su PIN. */
export interface Perfil {
  id: string;
  nombre: string;
  examen: Examen;
  /** Si prepara más de uno (Alba: B1 y B2), todos, con `examen` el primero. Si falta, solo `examen`. */
  examenes?: Examen[];
  /** sha256 de `english-lab:<id>:<PIN>`; el PIN de 4 cifras lo da Adam y se cambia con `node scripts/pin.mjs`. */
  pin: string;
  /** Foto redonda en `public/img/` (opcional; si falta, sale la inicial). Adam decidió publicarlas (29/10). */
  foto?: string;
  /** Adam: ve la parte de profesor y no compite en la clasificación. */
  profe?: true;
}

/**
 * Los alumnos (29/10/2026). El progreso de cada uno se guarda aparte en el móvil con su id. El PIN es un candado
 * sencillo para que nadie entre en el perfil de otro: la app no tiene servidor y el repo es público.
 */
// En la versión de producto no hay alumnos: la lista queda vacía y el minificador quita los datos del paquete.
export const PERFILES: Perfil[] = import.meta.env.MODE === 'producto' ? [] : [
  { id: 'eduardo', nombre: 'Eduardo', examen: 'c1', pin: '3574df32b00dcf72020feb3f58962cafefc62ab4e458b86db6c456c1448982fa' },
  { id: 'gabriela', nombre: 'Gabriela', examen: 'c1', pin: '33e1b7047a2b091869f79833b2fea1554a2b3c07e252cae6ce483bc3ace7cd3e' },
  { id: 'adam', nombre: 'Adam', examen: 'c1', profe: true, pin: '97712cda8fec868a35dfca9d7edaef7948d9ecd430625ec69a59c71ea66b8859' },
  { id: 'josito', nombre: 'Josito', examen: 'pau', foto: 'perfil-josito.jpg', pin: '0512b2cbc0140857bf9194d238549e0e0f2d5208781c7957e9d445d82e15e056' },
  { id: 'laurita', nombre: 'Laurita', examen: 'pau', foto: 'perfil-laurita.jpg', pin: '50bbf9689ff85f26db13a397d9967c3394c574ea17eb51bf126d3bcc43390a6a' },
  { id: 'maria', nombre: 'María', examen: 'pau', foto: 'perfil-maria.jpg', pin: '6ee6c012193a4670182be25642d37ef8ca709b079a5e3548c055d0e27e386ccd' },
  { id: 'aroa', nombre: 'Aroa', examen: 'pau', foto: 'perfil-aroa.jpg', pin: 'd82551e641f71547880c4964467bee263c237adf5575df046fd284598fdfc9e2' },
  { id: 'alba', nombre: 'Alba', examen: 'b1', examenes: ['b1', 'b2'], pin: '62bf07e23547c31938e0a9c4a88684a2e22b2163a71fa1463e66ea0514e26339' },
  { id: 'maria-l', nombre: 'María L', examen: 'b1', examenes: ['b1', 'b2'], pin: '5bb30d9380c08cd3566d431facd5ab60bc62950f3fb29df3c9f40a1fe53b802d' },
  { id: 'claudia', nombre: 'Claudia', examen: 'b1', examenes: ['b1', 'b2', 'pau'], pin: '657b7a1491e51a9b3459a4990a499123fb69ae2effab2a5b1451d67e51b98d32' },
  { id: 'sergio', nombre: 'Sergio', examen: 'b2', pin: '6ec60d8062bc57620033f630d348aaa97182d5b05ca3e0bc7a0c160e4097b9fa' },
  { id: 'javi', nombre: 'Javi', examen: 'c1', examenes: ['c1', 'pau'], pin: '27bc8ab621b731289538d3283f763b6bfb82e31b200343631a3e0912f723314d' },
];

// La sesión guarda `<id>:<PIN>` y se vuelve a comprobar al abrir: con solo el id cualquiera podía escribirlo a mano
// y entrar sin PIN. Las sesiones antiguas (solo el id) no pasan y piden el PIN una vez.
const CLAVE = 'english-lab.sesion';
const FALLOS = 'english-lab.fallos-pin';
/** Claves de versiones anteriores que ya no se usan. */
const VIEJAS = ['english-lab.perfil'];

export function perfilDe(id: string | null | undefined): Perfil | undefined {
  return PERFILES.find((p) => p.id === id);
}

/** El alumno que entró con su PIN en este móvil, o undefined si no hay sesión válida. */
export function perfilActivo(): Perfil | undefined {
  try {
    for (const k of VIEJAS) localStorage.removeItem(k);
    const [id, pin] = (localStorage.getItem(CLAVE) ?? '').split(':');
    const perfil = perfilDe(id);
    return perfil && pin && pinCorrecto(perfil, pin) ? perfil : undefined;
  } catch {
    return undefined;
  }
}

/** Id y PIN de la sesión, para identificarse ante el servidor de entregas del PC de Adam. */
export function credencialesActivas(): { id: string; pin: string } | undefined {
  const perfil = perfilActivo();
  if (!perfil) return undefined;
  try {
    const [, pin] = (localStorage.getItem(CLAVE) ?? '').split(':');
    return pin ? { id: perfil.id, pin } : undefined;
  } catch {
    return undefined;
  }
}

export function huellaPin(id: string, pin: string): string {
  return sha256(`english-lab:${id}:${pin}`);
}

export function pinCorrecto(perfil: Perfil, pin: string): boolean {
  return perfil.pin !== '' && huellaPin(perfil.id, pin) === perfil.pin;
}

/** Tras 3 fallos seguidos hay que esperar 30 s (y otros 30 por cada fallo más). Devuelve los segundos que faltan. */
export function esperaPin(ahora = Date.now()): number {
  const { veces, ultimo } = leerFallos();
  if (veces < 3) return 0;
  return Math.max(0, Math.ceil((ultimo + (veces - 2) * 30_000 - ahora) / 1000));
}

export function apuntarFallo(ahora = Date.now()): void {
  try {
    localStorage.setItem(FALLOS, JSON.stringify({ veces: leerFallos().veces + 1, ultimo: ahora }));
  } catch {
    // Sin almacenamiento no se cuenta la espera.
  }
}

function leerFallos(): { veces: number; ultimo: number } {
  try {
    const f = JSON.parse(localStorage.getItem(FALLOS) ?? 'null') as { veces?: unknown; ultimo?: unknown } | null;
    return { veces: typeof f?.veces === 'number' ? f.veces : 0, ultimo: typeof f?.ultimo === 'number' ? f.ultimo : 0 };
  } catch {
    return { veces: 0, ultimo: 0 };
  }
}

/** Entra con su perfil (el PIN ya comprobado) y se queda dentro en este móvil hasta que pulse «Salir». */
export function elegirPerfil(perfil: Perfil, pin: string): void {
  try {
    localStorage.setItem(CLAVE, `${perfil.id}:${pin}`);
    localStorage.removeItem(FALLOS);
  } catch {
    // Sin almacenamiento: se le volverá a preguntar la próxima vez.
  }
}

export function salirPerfil(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // nada que quitar
  }
}

/**
 * Exámenes que se ofrecen (decisión de Adam, 14/12/2026): todos a todo el mundo. A cada alumno le salen primero los que
 * prepara, y la app se le abre en el suyo.
 */
export function examenesDe(perfil: Perfil | undefined): Examen[] {
  if (!perfil || perfil.profe) return [...EXAMENES];
  return [...new Set([...examenesPropios(perfil), ...EXAMENES])];
}

/** Los exámenes que prepara el alumno (puede entrar en todos: `examenesDe`). */
export function examenesPropios(perfil: Perfil): Examen[] {
  return perfil.examenes ?? [perfil.examen];
}

/** Perfiles de un examen, en el orden de la lista. */
export function perfilesDe(examen: Examen): Perfil[] {
  return PERFILES.filter((p) => examenesPropios(p).includes(examen));
}

/** Examen o exámenes del alumno para la cabecera: «Cambridge B1 Preliminary» o «Cambridge B1 + B2». */
export function etiquetaExamenes(perfil: Perfil): string {
  const propios = examenesPropios(perfil);
  if (propios.length === 1) return NOMBRES_EXAMEN[propios[0]];
  const cambridge = propios.every((x) => x !== 'pau');
  return `${cambridge ? 'Cambridge ' : ''}${propios.map((x) => ETIQUETA_EXAMEN[x]).join(' + ')}`;
}

/** Lo de dentro del círculo del alumno: su foto o, si no tiene, su inicial. */
export function caraDe(perfil: Perfil): { foto?: string; letra: string } {
  return { foto: perfil.foto && `${import.meta.env.BASE_URL}img/${perfil.foto}`, letra: inicial(perfil.nombre) };
}

export function inicial(nombre: string): string {
  return nombre.trim().charAt(0).toUpperCase();
}
