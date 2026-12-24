// El globo de «Accents»: se gira con el dedo, se acerca con dos dedos o con los botones, y cada sitio lleva su dibujo.
// El lienzo pinta el mundo; los sitios son botones de verdad encima. Las cuentas, en bola.ts.
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { BotonAudio, Credito } from './Audio';
import { SITIOS, sitioPorId, type SitioId } from './datos';
import { arrastrar, girar, GRADOS, leerMundo, matriz, proyectar, volar, type Pais, type PaisCrudo, type Vista } from './bola';
import { Icono } from './Iconos';
import mundoCrudo from './mundo.json';
import { muestraDeVoz, vocesDe } from './voces';

// Colores vivos y de sobra distintos; los países con acento llevan el suyo.
const COLORES = ['#fff', '#ffd166', '#f78c6b', '#8bd17c', '#c9a0ee', '#f7a1c4', '#7ddcc3', '#ffb35c'];
const PROPIOS: Record<string, string> = { USA: '#4f6df5', IRL: '#1fae4f', England: '#ffc400', Scotland: '#9b4df0', Wales: '#f0304f', 'N. Ireland': '#14b8c4', AUS: '#ff7a1a', ATA: '#fff' };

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
    halo.addColorStop(0, '#8fdcffcc');
    halo.addColorStop(1, '#8fdcff00');
    c.fillStyle = halo;
    c.beginPath(); c.arc(cx, cy, R * 1.12, 0, 7); c.fill();
  }
  c.save();
  c.beginPath(); c.arc(cx, cy, R, 0, 7); c.clip();
  const mar = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.05, cx, cy, R);
  mar.addColorStop(0, '#6fd3f7');
  mar.addColorStop(1, '#1c84cf');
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
    c.fillStyle = PROPIOS[p.clave] ?? COLORES[p.color] ?? COLORES[1];
    c.fill(cara, 'evenodd');
    c.stroke(borde);
  }
  if (!tapa) {
    const sombra = c.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.55, cx, cy, R * 1.02);
    sombra.addColorStop(0, '#0a1a4a00');
    sombra.addColorStop(1, '#0a1a4a59');
    c.fillStyle = sombra;
    c.fillRect(0, 0, ancho, alto);
  }
  c.restore();
}

export function Globo({ sellos, elegido, onElegir, onAbrir }: { sellos: SitioId[]; elegido: SitioId | null; onElegir: (id: SitioId | null) => void; onAbrir: (id: SitioId) => void }) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const bola = useRef<HTMLDivElement>(null);
  const pines = useRef(new Map<string, HTMLButtonElement>());
  const mando = useRef<{ ir: (v: Partial<Vista>) => void; islas: () => void; acercar: (k: number) => void; entero: () => void } | null>(null);
  const [cerca, setCerca] = useState(false);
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
    let cuadro = 0, antes = 0, visible = true, eraCerca = false;

    const limitar = (e: number) => Math.max(minima, Math.min(MAXIMA, e));
    const pedir = () => { if (!cuadro && visible) cuadro = requestAnimationFrame(paso); };
    const colocar = () => {
      const sueltos = v.escala >= SUELTOS;
      if (sueltos !== eraCerca) { eraCerca = sueltos; setCerca(sueltos); }
      const d = Math.min(v.escala * GRADOS * 2, 4000);
      bola.current!.style.width = bola.current!.style.height = `${d}px`;
      for (const [id, b] of pines.current) {
        const s = id === 'islas' ? CENTRO_ISLAS : sitioPorId(id)!;
        const p = proyectar(v, s.lon, s.lat);
        const toca = id === 'islas' ? !sueltos : sueltos || !ISLAS.includes(id as SitioId);
        const ver = toca && p.delante && Math.abs(p.x) < ancho / 2 + 20 && Math.abs(p.y) < alto / 2 + 20;
        b.style.visibility = ver ? 'visible' : 'hidden';
        b.style.transform = `translate(${(ancho / 2 + p.x).toFixed(1)}px, ${(alto / 2 + p.y).toFixed(1)}px) translate(-50%, -50%)`;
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
    mando.current = { ir, islas: () => ir({ ...CENTRO_ISLAS, escala: cercaDe(Math.min(ancho, alto)) }), acercar: (k) => { const base = vuelo?.b ?? v; ir({ ...base, escala: base.escala * k }); }, entero: () => ir({ ...INICIO, escala: minima }) };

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
        const s = inicial.current && sitioPorId(inicial.current);
        if (s) v = { ...(ISLAS.includes(s.id) ? CENTRO_ISLAS : { lon: s.lon, lat: s.lat }), escala: ISLAS.includes(s.id) ? cercaDe(Math.min(ancho, alto)) : minima * 2 };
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
  const tocar = (id: SitioId) => {
    onElegir(id);
    const s = sitioPorId(id)!;
    if (!ISLAS.includes(id)) mando.current?.ir({ lon: s.lon, lat: s.lat, escala: 6 });
  };
  const s = elegido ? sitioPorId(elegido)! : null;
  const voz = useMemo(() => (s ? muestraDeVoz(vocesDe(s.id)[0], 2, s.nombre) : null), [s]);

  return (
    <div className="ace-mundo">
      <div className="ace-mapa" ref={caja}>
        <canvas ref={lienzo} aria-hidden="true" />
        <div className="ace-bola" ref={bola} />
        <button type="button" ref={pin('islas')} className="ace-pin grupo" onClick={() => { onElegir(null); mando.current?.islas(); }}>
          <i>{ISLAS.length}</i><span>UK &amp; Ireland</span>
        </button>
        {SITIOS.map((x) => (
          <button key={x.id} type="button" ref={pin(x.id)} data-sitio={x.id} aria-pressed={elegido === x.id} className={`ace-pin${A_LA_IZQUIERDA.includes(x.id) ? ' izq' : ISLAS.includes(x.id) ? '' : ' abajo'}${elegido === x.id ? ' act' : ''}`} style={{ '--c': x.color } as CSSProperties} onClick={() => tocar(x.id)}>
            <i><Icono sitio={x.id} />{sellos.includes(x.id) && <b title="Stamp won">✓</b>}</i><span>{x.nombre}</span>
          </button>
        ))}
      </div>
      <div className="ace-mandos">
        <button type="button" aria-label="Zoom in" onClick={() => mando.current?.acercar(2)}>+</button>
        <button type="button" aria-label="Zoom out" onClick={() => mando.current?.acercar(0.5)}>−</button>
        <button type="button" aria-label="See the whole world" onClick={() => { onElegir(null); mando.current?.entero(); }}>🌍</button>
      </div>
      {s && voz ? (
        <div className="hoja ace-ficha" style={{ '--c': s.color } as CSSProperties}>
          <div className="ace-ficha-cab">
            <span className="ace-logo"><Icono sitio={s.id} /></span>
            <p><b>{s.nombre}</b><small>{s.acento}</small></p>
          </div>
          <p lang="en">{s.famoso}.</p>
          <BotonAudio key={s.id} muestra={voz} texto="Hear the accent" />
          <Credito m={voz} />
          <button type="button" className="btn" onClick={() => onAbrir(s.id)}>Explore {s.nombre}</button>
        </div>
      ) : (
        <p className="silencio pequeno ace-guia">{cerca ? 'Tap a place to hear it.' : 'Spin the world with your finger. One place is on the other side!'}</p>
      )}
    </div>
  );
}
