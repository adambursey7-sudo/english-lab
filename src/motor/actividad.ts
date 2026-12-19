// Lo hecho en los últimos siete días, para el gráfico del inicio: ejercicios de examen y palabras de vocabulario por día.
import type { Dias } from '../vocabulario/motor';

export interface DiaActividad { dia: string; letra: string; ejercicios: number; palabras: number; hoy: boolean }

const LETRAS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const claveDia = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Siete días acabando hoy, el más viejo primero. */
export function actividadSemana(historial: readonly { fecha: string }[], dias: Dias, ahora: Date = new Date()): DiaActividad[] {
  const salida: DiaActividad[] = [];
  for (let k = 6; k >= 0; k--) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() - k);
    const dia = claveDia(d);
    salida.push({
      dia,
      letra: LETRAS[d.getDay()],
      ejercicios: historial.filter((r) => claveDia(new Date(r.fecha)) === dia).length,
      palabras: dias[dia]?.total ?? 0,
      hoy: k === 0,
    });
  }
  return salida;
}
