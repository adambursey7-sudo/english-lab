// Lo que identifica a cada lugar: los países llevan su bandera; las ciudades, su dibujo con la bandera pequeña al lado (Adam, 24/12/2026).
// Banderas: circle-flags 2.8.3 de HatScripts (licencia MIT), copiadas en banderas.json por clave del mapa para que vayan sin conexión.
import banderas from './banderas.json';
import type { SitioId } from './datos';
import { Icono } from './Iconos';
import type { PaisId } from './paises';

/** Un sitio completo (con juegos) o un país en corto. */
export type LugarId = SitioId | PaisId;
/** Países que en el globo son un solo sitio: tocar el país es tocar su bandera. */
export const DE_PAIS: Record<string, LugarId> = { CAN: 'can', AUS: 'aus', NZL: 'nzl', IND: 'ind', ZAF: 'zaf', JAM: 'jam', NGA: 'nga', KEN: 'ken', SGP: 'sgp', PHL: 'phl' };
/** El país del mapa de cada sitio: de ahí salen su color, su bandera y el papel del inglés. */
export const PAIS_DE = { ...Object.fromEntries(Object.entries(DE_PAIS).map(([clave, id]) => [id, clave])), ny: 'USA', bir: 'England', man: 'England', new: 'England', dub: 'IRL', edi: 'Scotland', bel: 'N. Ireland', car: 'Wales' } as Record<LugarId, string>;

// Como imagen suelta y no dentro de la página: los dibujos repiten nombres internos y se estropearían unos a otros.
export function Bandera({ clave, chica }: { clave: string; chica?: boolean }) {
  const svg = (banderas as Record<string, string>)[clave];
  return svg ? <img className={`ace-bandera${chica ? ' chica' : ''}`} src={`data:image/svg+xml,${encodeURIComponent(svg)}`} alt="" draggable={false} /> : null;
}

export function Emblema({ lugar }: { lugar: LugarId }) {
  const clave = PAIS_DE[lugar];
  return <span className="ace-logo">{DE_PAIS[clave] ? <Bandera clave={clave} /> : <><Icono sitio={lugar} /><Bandera clave={clave} chica /></>}</span>;
}
