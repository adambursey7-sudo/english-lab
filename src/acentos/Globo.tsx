// El globo de «Accents»: se gira con el dedo, se acerca con dos dedos o con los botones, y cada sitio lleva su dibujo.
// El lienzo pinta el mundo; los sitios son botones de verdad encima. Las cuentas, en bola.ts.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { BotonAudio, Credito } from './Audio';
import { SITIOS, sitioPorId, type SitioId } from './datos';
import { arrastrar, girar, GRADOS, leerMundo, matriz, paisEn, proyectar, volar, type Pais, type PaisCrudo, type Vista } from './bola';
import { Bandera, DE_PAIS, Emblema, PAIS_DE, type LugarId } from './Emblema';
import { Icono } from './Iconos';
import mundoCrudo from './mundo.json';
import { HABLAN, INGLES, paisCortoPorId, PAISES_CORTOS, PAPELES, SIN_DATO, TRAMOS } from './paises';
import { primeraDe } from './voces';

// Rojo o naranja donde el inglés es lengua del país; en el resto, un azul según cuánta gente lo habla, o gris sin datos fiables
// (paises.ts, con leyenda debajo). El mar va en crema para no confundirse.
const colorDe = (clave: string) => (clave === 'ATA' ? '#fff' : (INGLES[clave] && PAPELES[INGLES[clave].papel].color) ?? (TRAMOS[HABLAN[clave]] ?? SIN_DATO).color);

export type { LugarId };
const lugarPorId = (id: string) => sitioPorId(id) ?? paisCortoPorId(id);
const LUGARES = [...SITIOS, ...PAISES_CORTOS];

const ISLAS: SitioId[] = ['edi', 'new', 'man', 'bir', 'car', 'bel', 'dub'];
const A_LA_IZQUIERDA: SitioId[] = ['bel', 'dub', 'car'];
/** El Atlántico, con Nueva York a un lado y las islas al otro. */
const INICIO = { lon: -38, lat: 32 };
const CENTRO_ISLAS = { lon: -3.5, lat: 53.75 };
/** Desde aquí (píxeles por grado) los siete sitios de las islas caben sueltos sin pisarse. */
const SUELTOS = 40;
/** Las islas enteras con sus nombres, según lo que mida el globo. */
const cercaDe = (lado: number) => Math.max(SUELTOS, Math.min(47, lado * 0.135));
const MAXIMA = 75;

type Caja = [x1: number, y1: number, x2: number, y2: number];
/** Dónde queda el nombre de un dibujo según el lado, desde su centro (medidas de acentos.css). */
const LADOS: Record<string, (w: number) => Caja> = {
  abajo: (w) => [-w / 2, 18, w / 2, 41], arriba: (w) => [-w / 2, -41, w / 2, -18], der: (w) => [19, -12, 19 + w, 12], izq: (w) => [-19 - w, -12, -19, 12],
};
const pisa = (a: Caja, b: Caja) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

let mundo: Pais[] | null = null;
const elMundo = () => (mundo ??= leerMundo(mundoCrudo as unknown as PaisCrudo[]));

const ESTRELLAS = Array.from({ length: 90 }, (_, i) => { const r = (n: number) => { const s = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return s - Math.floor(s); }; return [r(1), r(2), 0.4 + r(3) * 1.1, 0.3 + r(4) * 0.6]; });

function pintar(c: CanvasRenderingContext2D, ancho: number, alto: number, v: Vista) {
  const cx = ancho / 2, cy = alto / 2, R = v.escala * GRADOS;
  c.fillStyle = '#101b3f';
  c.fillRect(0, 0, ancho, alto);
  c.fillStyle = '#fff';
  for (const [x, y, r, a] of ESTRELLAS) { c.globalAlpha = a; c.beginPath(); c.arc(x * ancho, y * alto, r, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  const tapa = R > Math.hypot(ancho, alto) / 2;
  if (!tapa) {
    const halo = c.createRadialGradient(cx, cy, R * 0.98, cx, cy, R * 1.12);
    halo.addColorStop(0, '#ffe9b8b3');
    halo.addColorStop(1, '#ffe9b800');
    c.fillStyle = halo;
    c.beginPath(); c.arc(cx, cy, R * 1.12, 0, 7); c.fill();
  }
  c.save();
  c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  const mar = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
  mar.addColorStop(0, '#fff8e8');
  mar.addColorStop(0.8, '#fbefd3');
  mar.addColorStop(1, '#e8d3a2');
  c.fillStyle = mar;
  c.fillRect(0, 0, ancho, alto);

  const m = matriz(v);
  // Lo que se ve, como ángulo desde el centro: los países de fuera ni se miran.
  const visto = tapa ? Math.asin(Math.min(1, Math.hypot(ancho, alto) / 2 / R)) : Math.PI / 2;
  c.lineJoin = 'round';
  c.lineWidth = v.escala > 12 ? 1.6 : 0.8;
  c.strokeStyle = '#ffffffd9';
  for (const p of elMundo()) {
    if (Math.acos(Math.min(1, Math.max(-1, girar(m, p.centro)[2]))) > visto + p.radio) continue;
    const cara = new Path2D(), borde = new Path2D();
    for (const { puntos, corte } of p.anillos) {
      const n = corte.length;
      const xs = new Float32Array(n), ys = new Float32Array(n), dentro = new Uint8Array(n);
      let alguno = false;
      for (let i = 0; i < n; i++) {
        // Lo mismo que girar(), sin crear una lista por punto: son miles en cada cuadro.
        const a = puntos[i * 3], b = puntos[i * 3 + 1], d = puntos[i * 3 + 2];
        let x = m[0] * a + m[1] * b + m[2] * d, y = m[3] * a + m[4] * b + m[5] * d;
        if (m[6] * a + m[7] * b + m[8] * d > 0) { dentro[i] = 1; alguno = true; }
        // Lo que cae en la otra cara se lleva al borde de la bola, para que la mancha cierre bien.
        else { const h = Math.hypot(x, y) || 1; x /= h; y /= h; }
        xs[i] = cx + x * R; ys[i] = cy - y * R;
      }
      if (!alguno) continue;
      for (let i = 0; i < n; i++) {
        if (i) cara.lineTo(xs[i], ys[i]); else cara.moveTo(xs[0], ys[0]);
        const j = (i + 1) % n;
        if (dentro[i] && dentro[j] && !corte[i]) { borde.moveTo(xs[i], ys[i]); borde.lineTo(xs[j], ys[j]); }
      }
      cara.closePath();
    }
    c.fillStyle = colorDe(p.clave);
    c.fill(cara, 'evenodd');
    c.stroke(borde);
  }
  // Sin sombra encima de los países: cambiaría los tonos, y el tono es el dato.
  c.restore();
}

export function Globo({ sellos, elegido, onElegir, onAbrir }: { sellos: SitioId[]; elegido: LugarId | null; onElegir: (id: LugarId | null) => void; onAbrir: (id: SitioId) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const bola = useRef<HTMLDivElement>(null);
  const pines = useRef(new Map<string, HTMLButtonElement>());
  const mando = useRef<{ ir: (v: Partial<Vista>) => void; islas: () => void; acercar: (k: number) => void; entero: () => void; pais: (x: number, y: number) => string | null } | null>(null);
  const [cerca, setCerca] = useState(false);
  const [pais, setPais] = useState<string | null>(null);
  const inicial = useRef(elegido);

  useEffect(() => {
    const el = caja.current!, cv = lienzo.current!, c = cv.getContext('2d')!;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ancho = 0, alto = 0, minima = 2.5;
    let v: Vista = { ...INICIO, escala: 0 };
    let vuelo: { a: Vista; b: Vista; t0: number; ms: number } | null = null;
    let inercia: [number, number] | null = null;
    // Gira solo, despacio, hasta que se toca por primera vez.
    let paseo = !quieto && !inicial.current;
    const anchos = new Map<string, number>();
    let cuadro = 0, antes = 0, visible = true, eraCerca = false;

    const limitar = (e: number) => Math.max(minima, Math.min(MAXIMA, e));
    const pedir = () => { if (!cuadro && visible) cuadro = requestAnimationFrame(paso); };
    const colocar = () => {
      const sueltos = v.escala >= SUELTOS;
      if (sueltos !== eraCerca) { eraCerca = sueltos; setCerca(sueltos); }
      const d = Math.min(v.escala * GRADOS * 2, 4000);
      bola.current!.style.width = bola.current!.style.height = `${d}px`;
      const vistos: { id: string; b: HTMLButtonElement; x: number; y: number }[] = [];
      for (const [id, b] of pines.current) {
        const s = id === 'islas' ? CENTRO_ISLAS : lugarPorId(id)!;
        const p = proyectar(v, s.lon, s.lat);
        const toca = id === 'islas' ? !sueltos : sueltos || !ISLAS.includes(id as SitioId);
        const ver = toca && p.delante && Math.abs(p.x) < ancho / 2 + 20 && Math.abs(p.y) < alto / 2 + 20;
        b.style.visibility = ver ? 'visible' : 'hidden';
        if (ver) vistos.push({ id, b, x: ancho / 2 + p.x, y: alto / 2 + p.y });
        b.style.transform = `translate(${(ancho / 2 + p.x).toFixed(1)}px, ${(alto / 2 + p.y).toFixed(1)}px) translate(-50%, -50%)`;
      }
      // Cada nombre busca un lado libre, empezando por el que ya tenía; si no cabe en ninguno, espera a que se acerque.
      const ocupado = vistos.map(({ x, y }): Caja => [x - 20, y - 20, x + 20, y + 20]);
      for (const { id, b, x, y } of [...vistos].sort((q, r) => Number(r.id === 'islas') - Number(q.id === 'islas'))) {
        if (ISLAS.includes(id as SitioId)) continue;
        if (!anchos.get(id)) anchos.set(id, (b.lastElementChild as HTMLElement).offsetWidth);
        const w = anchos.get(id)!, propio = ocupado[vistos.findIndex((q) => q.id === id)];
        const cabe = (lado: string) => {
          const [x1, y1, x2, y2] = LADOS[lado](w), c: Caja = [x + x1, y + y1, x + x2, y + y2];
          return c[0] >= 0 && c[1] >= 0 && c[2] <= ancho && c[3] <= alto && !ocupado.some((o) => o !== propio && pisa(c, o)) ? c : null;
        };
        const lados = id === 'islas' ? ['arriba'] : [b.dataset.lado ?? 'abajo', 'abajo', 'arriba', 'der', 'izq'];
        const lado = lados.find((l) => l in LADOS && cabe(l)) ?? (id === 'islas' ? 'arriba' : 'nada');
        if (b.dataset.lado !== lado) b.dataset.lado = lado;
        const c = lado !== 'nada' && cabe(lado);
        if (c) ocupado.push(c);
      }
    };
    const paso = (t: number) => {
      cuadro = 0;
      const dt = Math.min(50, antes ? t - antes : 16);
      antes = t;
      let sigue = false;
      if (vuelo) {
        const k = Math.min(1, (t - vuelo.t0) / vuelo.ms);
        v = volar(vuelo.a, vuelo.b, Math.max(0, k));
        if (k >= 1) vuelo = null; else sigue = true;
      } else if (inercia) {
        v = arrastrar(v, inercia[0] * dt, inercia[1] * dt);
        const f = Math.exp(-dt / 260);
        inercia = [inercia[0] * f, inercia[1] * f];
        if (Math.hypot(...inercia) < 0.02) inercia = null; else sigue = true;
      } else if (paseo) {
        v = { ...v, lon: v.lon - dt * 0.004 };
        sigue = true;
      }
      const dpr = Math.min(2, devicePixelRatio || 1);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      pintar(c, ancho, alto, v);
      colocar();
      if (sigue) pedir(); else antes = 0;
    };
    const ir = (d: Partial<Vista>) => {
      paseo = false; inercia = null;
      const b = { ...v, ...d };
      b.escala = limitar(b.escala);
      if (quieto) { v = b; vuelo = null; } else vuelo = { a: v, b, t0: performance.now(), ms: 1100 };
      pedir();
    };
    mando.current = { ir, islas: () => ir({ ...CENTRO_ISLAS, escala: cercaDe(Math.min(ancho, alto)) }), acercar: (k) => { const base = vuelo?.b ?? v; ir({ ...base, escala: base.escala * k }); }, entero: () => ir({ ...INICIO, escala: minima }), pais: (x, y) => { const r = el.getBoundingClientRect(); return paisEn(elMundo(), v, x - r.left - ancho / 2, y - r.top - alto / 2, (c) => c in INGLES); } };

    const medir = () => {
      const nuevo = el.clientWidth, h = el.clientHeight;
      if (!nuevo || !h) return;
      const dpr = Math.min(2, devicePixelRatio || 1);
      const entera = v.escala <= minima * 1.01;
      ancho = nuevo; alto = h;
      cv.width = Math.round(ancho * dpr); cv.height = Math.round(alto * dpr);
      minima = (Math.min(ancho, alto) * 0.45) / GRADOS;
      if (!v.escala) {
        v.escala = minima;
        // Al volver de la ficha de un sitio, el globo sigue donde estaba.
        const s = inicial.current && lugarPorId(inicial.current);
        const isla = !!s && ISLAS.includes(s.id as SitioId);
        if (s) v = { ...(isla ? CENTRO_ISLAS : { lon: s.lon, lat: s.lat }), escala: isla ? cercaDe(Math.min(ancho, alto)) : minima * 2 };
      } else v = { ...v, escala: entera ? minima : limitar(v.escala) };
      pedir();
    };
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    medir();
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { antes = 0; pedir(); } });
    io.observe(el);

    // Dedos: uno gira, dos acercan. Un toque corto en un sitio sigue siendo un clic.
    const dedos = new Map<number, [number, number]>();
    let recorrido = 0, ultimo = 0, vel: [number, number] = [0, 0], tapar = false;
    const baja = (e: PointerEvent) => {
      // Con el dedo no siempre llega un clic tras arrastrar: el toque siguiente empieza de cero, también en los botones.
      if (!dedos.size) tapar = false;
      if (e.button || !(e.target as Element).closest('.ace-bola, .ace-pin')) return;
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 1) recorrido = 0;
      paseo = false; inercia = null; vel = [0, 0]; ultimo = e.timeStamp;
    };
    const mueve = (e: PointerEvent) => {
      const d = dedos.get(e.pointerId);
      if (!d) return;
      const dx = e.clientX - d[0], dy = e.clientY - d[1];
      recorrido += Math.hypot(dx, dy);
      if (recorrido < 6 && dedos.size === 1) return;
      if (!tapar) { tapar = true; for (const id of dedos.keys()) el.setPointerCapture(id); }
      vuelo = null;
      if (dedos.size === 1) {
        v = arrastrar(v, dx, dy);
        const dt = Math.max(1, e.timeStamp - ultimo);
        vel = [vel[0] * 0.6 + (dx / dt) * 0.4, vel[1] * 0.6 + (dy / dt) * 0.4];
      } else {
        const otro = [...dedos].find(([id]) => id !== e.pointerId)![1];
        const era = Math.hypot(d[0] - otro[0], d[1] - otro[1]), es = Math.hypot(e.clientX - otro[0], e.clientY - otro[1]);
        v = arrastrar({ ...v, escala: limitar((v.escala * es) / Math.max(1, era)) }, dx / 2, dy / 2);
        vel = [0, 0];
      }
      ultimo = e.timeStamp;
      dedos.set(e.pointerId, [e.clientX, e.clientY]);
      pedir();
    };
    const sube = (e: PointerEvent) => {
      if (!dedos.delete(e.pointerId) || dedos.size) return;
      if (tapar && !quieto && e.type === 'pointerup' && e.timeStamp - ultimo < 60 && Math.hypot(...vel) > 0.05) { inercia = vel; pedir(); }
    };
    // Tras arrastrar, el navegador aún manda un clic: no debe abrir el sitio de debajo.
    const clic = (e: MouseEvent) => { if (tapar && e.detail) { e.stopPropagation(); e.preventDefault(); } tapar = false; };
    // La rueda baja la página; el globo solo se acerca con el gesto de pellizco del panel táctil (o Ctrl).
    const rueda = (e: WheelEvent) => { if (!e.ctrlKey) return; e.preventDefault(); paseo = false; vuelo = null; v = { ...v, escala: limitar(v.escala * Math.exp(-e.deltaY * 0.01)) }; pedir(); };
    el.addEventListener('pointerdown', baja);
    el.addEventListener('pointermove', mueve);
    window.addEventListener('pointerup', sube);
    window.addEventListener('pointercancel', sube);
    el.addEventListener('click', clic, true);
    el.addEventListener('wheel', rueda, { passive: false });
    return () => {
      cancelAnimationFrame(cuadro);
      visible = false;
      ro.disconnect(); io.disconnect();
      el.removeEventListener('pointerdown', baja);
      el.removeEventListener('pointermove', mueve);
      window.removeEventListener('pointerup', sube);
      window.removeEventListener('pointercancel', sube);
      el.removeEventListener('click', clic, true);
      el.removeEventListener('wheel', rueda);
    };
  }, []);

  const pin = (id: string) => (b: HTMLButtonElement | null) => { if (b) pines.current.set(id, b); else pines.current.delete(id); };
  const elegir = (id: LugarId | null) => { setPais(null); onElegir(id); };
  const tocar = (id: LugarId) => {
    elegir(id);
    const s = lugarPorId(id)!;
    if (!ISLAS.includes(id as SitioId)) mando.current?.ir({ lon: s.lon, lat: s.lat, escala: 6 });
  };
  const tocarMapa = (x: number, y: number) => {
    const clave = mando.current?.pais(x, y) ?? null;
    if (clave && DE_PAIS[clave]) return tocar(DE_PAIS[clave]);
    onElegir(null);
    setPais(clave);
  };
  const s = elegido ? sitioPorId(elegido) ?? null : null;
  const corto = elegido ? paisCortoPorId(elegido) ?? null : null;
  const lugar = s ?? corto;
  const voz = useMemo(() => (s ? primeraDe(s.id, s.nombre) : corto?.muestra ?? null), [s, corto]);

  return (
    <div className="ace-mundo">
      <div className="ace-mapa" ref={caja}>
        <canvas ref={lienzo} aria-hidden="true" />
        <div className="ace-bola" ref={bola} onClick={(e) => tocarMapa(e.clientX, e.clientY)} />
        <button type="button" ref={pin('islas')} className="ace-pin grupo" onClick={() => { elegir(null); mando.current?.islas(); }}>
          <i>{ISLAS.length}</i><span>UK &amp; Ireland</span>
        </button>
        {LUGARES.map((x) => (
          <button key={x.id} type="button" ref={pin(x.id)} data-sitio={x.id} aria-pressed={elegido === x.id} className={`ace-pin${A_LA_IZQUIERDA.includes(x.id as SitioId) ? ' izq' : ''}${elegido === x.id ? ' act' : ''}`} style={{ '--c': x.color } as CSSProperties} onClick={() => tocar(x.id)}>
            <i>{DE_PAIS[PAIS_DE[x.id]] ? <Bandera clave={PAIS_DE[x.id]} /> : <Icono sitio={x.id} />}{sellos.includes(x.id as SitioId) && <b title="Stamp won">✓</b>}</i><span>{x.nombre}</span>
          </button>
        ))}
      </div>
      <div className="ace-mandos">
        <button type="button" aria-label="Zoom in" onClick={() => mando.current?.acercar(2)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => mando.current?.acercar(0.5)}>−</button>
        <button type="button" aria-label="See the whole world" onClick={() => { elegir(null); mando.current?.entero(); }}>🌍</button>
      </div>
      <ul className="ace-leyenda" aria-label="Countries where English is their own language">
        {[PAPELES.principal, PAPELES.oficial].map((t) => <li key={t.titulo}><i style={{ background: t.color }} aria-hidden="true" />{t.titulo}</li>)}
      </ul>
      <p className="silencio pequeno ace-guia">Everywhere else, darker blue = more people speak English:</p>
      <ul className="ace-leyenda" aria-label="How many people speak English in the other countries">
        {[...TRAMOS, SIN_DATO].map((t) => <li key={t.titulo}><i style={{ background: t.color }} aria-hidden="true" />{t.titulo}</li>)}
      </ul>
      <p className="silencio pequeno ace-guia">These are rough figures from different years; some include creoles. Main sources: Eurobarometer 2023 and Wikipedia.</p>
      {lugar ? (
        <div className="hoja ace-ficha" style={{ '--c': lugar.color } as CSSProperties}>
          <div className="ace-ficha-cab">
            <Emblema lugar={lugar.id} />
            <p><b>{lugar.nombre}</b><small>{lugar.acento}</small></p>
          </div>
          <Uso clave={PAIS_DE[lugar.id]} />
          <div className="ace-famoso">{DE_PAIS[PAIS_DE[lugar.id]] && <Icono sitio={lugar.id} />}<p lang="en">{lugar.famoso}.</p></div>
          {corto && <p lang="en">{corto.intro}</p>}
          {voz && <><BotonAudio key={lugar.id} muestra={voz} texto="Hear the accent" />{corto && <p className="voc-frase" lang="en">“{voz.texto}”</p>}<Credito m={voz} /></>}
          {s && <Claves sonidos={s.sonidos.slice(0, 2).map((x) => ({ titulo: x.titulo }))} gramatica={s.gramatica.slice(0, 1).map((g) => g.ejemplos[0])} palabras={s.palabras.slice(0, 3)} />}
          {corto && <Claves sonidos={corto.sonidos} gramatica={corto.gramatica} palabras={corto.palabras} />}
          {s && <button type="button" className="btn" onClick={() => onAbrir(s.id)}>Explore {s.nombre}</button>}
        </div>
      ) : pais ? (
        <div className="hoja ace-ficha" style={{ '--c': colorDe(pais) } as CSSProperties} role="status">
          <div className="ace-ficha-cab"><span className="ace-logo"><Bandera clave={pais} /></span><p><b>{INGLES[pais].nombre.replace(/^the /, 'The ')}</b></p></div>
          <Uso clave={pais} />
          <p lang="en">{PAPELES[INGLES[pais].papel].frase}</p>
        </div>
      ) : (
        <p className="silencio pequeno ace-guia">{cerca ? 'Tap a place to hear it.' : 'Spin the world with your finger. Tap a flag or a picture to hear the accent, or any coloured country to see how it uses English.'}</p>
      )}
    </div>
  );
}

/** El papel del inglés en el país y cuánta gente lo habla, con su color del globo. */
function Uso({ clave }: { clave: string }) {
  const tramo = TRAMOS[HABLAN[clave]];
  return (
    <p className="ace-papel" lang="en"><i style={{ background: colorDe(clave) }} aria-hidden="true" /><span>{PAPELES[INGLES[clave].papel].titulo}<small>{tramo ? `Speak English: ${tramo.titulo.replace(/^[A-Z]/, (x) => x.toLowerCase())} of people` : SIN_DATO.titulo}</small></span></p>
  );
}

/** Lo que hay que saber de cómo hablan allí, de un vistazo. */
function Claves({ sonidos, gramatica, palabras }: { sonidos: { titulo: string; explica?: string }[]; gramatica: { local: string; estandar: string }[]; palabras: { palabra: string; significa: string; es: string }[] }) {
  return (
    <dl className="ace-claves" lang="en">
      <dt>Sounds</dt>
      {sonidos.map((x) => <dd key={x.titulo}><b>{x.titulo}</b>{x.explica && <> {x.explica}</>}</dd>)}
      <dt>Grammar</dt>
      {gramatica.map((x) => <dd key={x.local}><b>{x.local}</b> = {x.estandar}</dd>)}
      <dt>Words</dt>
      {palabras.map((x) => <dd key={x.palabra}><b>{x.palabra}</b> = {x.significa} <span lang="es" className="silencio">({x.es})</span></dd>)}
    </dl>
  );
}
