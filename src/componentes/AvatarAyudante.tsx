import { MODO_CLASE } from '../marca';

/**
 * La cara del ayudante dentro de su círculo (64 px en el botón flotante). AQUÍ irán Kate y Luke animados cuando estén
 * terminados: basta con cambiar lo que devuelve este componente, que recibe el tamaño del círculo. De momento, en la
 * clase de Kate se ve su cara recortada del logo redondo; en la versión de venta, un signo de pregunta.
 */
export function AvatarAyudante({ lado = 64 }: { lado?: number }) {
  return (
    <span className="ayudante-avatar" style={{ width: lado, height: lado }} aria-hidden="true">
      {MODO_CLASE ? <img src={`${import.meta.env.BASE_URL}img/logo-redondo.png`} alt="" width={lado} height={lado} /> : <span className="ayudante-signo">?</span>}
    </span>
  );
}
