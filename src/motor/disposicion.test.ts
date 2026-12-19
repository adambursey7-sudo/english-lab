import { describe, expect, it } from 'vitest';
import { alternarOculto, mover, normalizar, PREDETERMINADA } from './disposicion';

describe('disposición del inicio', () => {
  it('arregla lo guardado: quita lo raro y repetido y añade lo que falta', () => {
    expect(normalizar({ orden: ['clasificacion', 'x', 'clasificacion', 'hoy'], ocultos: ['semana', 'y'] })).toEqual({ orden: ['clasificacion', 'hoy', 'semana', 'novedades'], ocultos: ['semana'] });
    expect(normalizar('basura')).toEqual(PREDETERMINADA);
  });
  it('sube y baja cambiando de sitio con el vecino, sin salirse', () => {
    const d = mover(PREDETERMINADA, 'clasificacion', -1);
    expect(d.orden).toEqual(['hoy', 'semana', 'clasificacion', 'novedades']);
    expect(mover(PREDETERMINADA, 'hoy', -1)).toBe(PREDETERMINADA);
    expect(mover(PREDETERMINADA, 'clasificacion', 1)).toBe(PREDETERMINADA);
  });
  it('salta por encima de los cuadros que no se ven', () => {
    const d = mover(PREDETERMINADA, 'novedades', -1, ['hoy', 'novedades', 'clasificacion']);
    expect(d.orden).toEqual(['novedades', 'semana', 'hoy', 'clasificacion']);
  });
  it('esconde y vuelve a mostrar', () => {
    const d = alternarOculto(PREDETERMINADA, 'semana');
    expect(d.ocultos).toEqual(['semana']);
    expect(alternarOculto(d, 'semana').ocultos).toEqual([]);
  });
});
