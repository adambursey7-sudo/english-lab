// La clasificación de la clase (decisión de Adam del 16/12/2026, `docs/loop-vocabulario/bocetos/clasificacion.html`:
// «una mezcla de todas»). Todo sale de lo que ya guarda el servidor: los intentos de examen y las rondas de vocabulario
// y gramática. Sin E/S: el servidor le pasa los datos y devuelve lo que ve cada alumno.
//
// - Puntos de la semana: aciertos (la mejor vez de cada ejercicio) + vocabulario y gramática hasta 60 al día
//   + 10 por cada día con al menos 5 preguntas contestadas (la constancia).
// - Tablas: general (todo junto, el vocabulario una sola vez) y una por examen; dentro, por destreza.
// - «Most improved»: lo que llevas esta semana frente a lo que solías llevar a estas alturas en las tres anteriores.
// - Trimestre: la suma de sus semanas. Medallas: los tres primeros de cada semana cerrada. Insignias personales.

export const TOPE_DIA = 60;
export const BONO_DIA = 10;
export const MIN_PREGUNTAS_DIA = 5;
export const SEMANAS_MEJORA = 3;
export const BASE_MINIMA = 10;
const MAX_SEMANAS_ATRAS = 60;
const DIA = 86_400_000;

export const CATEGORIAS = ['reading', 'listening', 'vocab', 'grammar'];
const CAT_DE_DESTREZA = { 'reading-use': 'reading', 'comprension-escrita': 'reading', prueba: 'reading', mediacion: 'reading', listening: 'listening' };

const dos = (n) => String(n).padStart(2, '0');
export const diaDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`; };
const inicioDia = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
export const lunesDe = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7)).getTime(); };
/** El lunes `n` semanas antes (o después) de `lunes`, sin líos con el cambio de hora. */
const otroLunes = (lunes, n) => { const d = new Date(lunes); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 7 * n).getTime(); };

/** Trimestres del curso: septiembre-diciembre, enero-marzo y abril-agosto. Empieza el lunes de la semana del día 1. */
export function trimestreDe(t) {
  const d = new Date(t);
  const m = d.getMonth();
  const [inicio, nombre] = m >= 8 ? [new Date(d.getFullYear(), 8, 1), 'Term 1 (September to December)'] : m <= 2 ? [new Date(d.getFullYear(), 0, 1), 'Term 2 (January to March)'] : [new Date(d.getFullYear(), 3, 1), 'Term 3 (April to August)'];
  return { desde: lunesDe(inicio.getTime()), nombre };
}

/**
 * Lo que ha hecho un alumno, en una sola lista: cada parte de examen y cada ronda es un «hecho».
 * @param intentos lo que da `intentosDe` del servidor (id, fecha, partes con examen, destreza, ejercicio, aciertos, total)
 * @param rondas las rondas de vocabulario y gramática (fecha, juego, aciertos, total; la gramática lleva juego `g-…`)
 */
export function hechosDe(intentos, rondas) {
  const hechos = [];
  for (const i of intentos) {
    const t = Date.parse(i.fecha);
    if (!Number.isFinite(t)) continue;
    for (const p of i.partes) {
      if (!(p.total > 0)) continue; // writing y speaking no se corrigen solos: no puntúan
      hechos.push({ t, tipo: 'examen', examen: p.examen, cat: CAT_DE_DESTREZA[p.destreza] ?? 'reading', ejercicio: p.ejercicio, intento: i.id, aciertos: p.aciertos, total: p.total, contestadas: Math.max(0, p.total - (Number(p.vacias) || 0)) });
    }
  }
  for (const r of rondas) {
    const t = Date.parse(r.fecha);
    if (!Number.isFinite(t) || !(r.total > 0)) continue;
    const gram = String(r.juego ?? '').startsWith('g-');
    hechos.push({ t, tipo: 'ronda', cat: gram ? 'grammar' : 'vocab', juego: String(r.juego ?? ''), aciertos: Math.min(r.aciertos, r.total), total: r.total, contestadas: r.total });
  }
  return hechos.sort((a, b) => a.t - b.t);
}

/** Los hechos agrupados por semana (clave: el lunes), para no recorrer todo cada vez. */
function porSemana(hechos) {
  const m = new Map();
  for (const h of hechos) {
    const l = lunesDe(h.t);
    if (!m.has(l)) m.set(l, []);
    m.get(l).push(h);
  }
  return m;
}

/** ¿Cuenta este hecho en la tabla? `todo` es la general. Las rondas cuentan en la general y en los exámenes del alumno. */
const cuenta = (h, tabla, suyos) => (h.tipo === 'examen' ? tabla === 'todo' || h.examen === tabla : tabla === 'todo' || suyos.has(tabla));

/** Puntos de una tabla entre `desde` y `hasta` (los hechos ya son de una semana o menos). */
export function puntosEntre(hechos, tabla, suyos, desde, hasta) {
  const mejor = new Map(); // ejercicio → { aciertos, cat }
  const usado = new Map(); // día → puntos de vocabulario y gramática ya contados
  const preguntasDia = new Map();
  const cat = { reading: 0, listening: 0, vocab: 0, grammar: 0 };
  let aciertos = 0;
  let preguntas = 0;
  for (const h of hechos) {
    if (h.t < desde || h.t >= hasta || !cuenta(h, tabla, suyos)) continue;
    const dia = diaDe(h.t);
    // El +10 del día pide 5 preguntas CONTESTADAS: un ejercicio entregado en blanco no cuenta (Adam, 23/12).
    preguntasDia.set(dia, (preguntasDia.get(dia) ?? 0) + (h.contestadas ?? h.total));
    aciertos += h.aciertos;
    preguntas += h.total;
    if (h.tipo === 'examen') {
      const antes = mejor.get(h.ejercicio);
      if (!antes || h.aciertos > antes.aciertos) mejor.set(h.ejercicio, { aciertos: h.aciertos, cat: h.cat });
    } else {
      const ya = usado.get(dia) ?? 0;
      const suma = Math.min(h.aciertos, TOPE_DIA - ya);
      if (suma > 0) { usado.set(dia, ya + suma); cat[h.cat] += suma; }
    }
  }
  for (const m of mejor.values()) cat[m.cat] += m.aciertos;
  const dias = [...preguntasDia.values()].filter((n) => n >= MIN_PREGUNTAS_DIA).length;
  const base = cat.reading + cat.listening + cat.vocab + cat.grammar;
  return { puntos: base + dias * BONO_DIA, base, dias, cat, aciertos, preguntas };
}

/** Puestos con los empates en el mismo número: 1, 2, 2, 4. */
export const conPuesto = (lista, clave = 'puntos') => lista.map((p) => ({ ...p, puesto: 1 + lista.filter((q) => q[clave] > p[clave]).length }));
const ordenar = (lista, clave = 'puntos') => lista.sort((a, b) => b[clave] - a[clave] || a.nombre.localeCompare(b.nombre, 'es'));

/**
 * Todo lo de la clase, calculado una vez (el servidor lo guarda hasta que entra algo nuevo o cambia el día).
 * @param alumnos [{ id, nombre, suyos: Set<examen>, hechos }] sin el profesor
 * @param examenes los exámenes que hay (cada uno con su tabla)
 */
export function calcular(alumnos, examenes, ahora = Date.now()) {
  const lunes = lunesDe(ahora);
  const hoy = inicioDia(ahora);
  const trimestre = trimestreDe(ahora);
  const semanas = new Map(alumnos.map((a) => [a.id, porSemana(a.hechos)]));
  const de = (a, l) => semanas.get(a.id).get(l) ?? [];
  const primero = Math.min(...alumnos.map((a) => a.hechos[0]?.t ?? Infinity));
  const desdeHistoria = Number.isFinite(primero) ? Math.max(lunesDe(primero), otroLunes(lunes, -MAX_SEMANAS_ATRAS)) : lunes;
  const tablas = {};
  let medallasGeneral = new Map();

  for (const tabla of ['todo', ...examenes]) {
    const fila = (a, l, hasta) => puntosEntre(de(a, l), tabla, a.suyos, l, hasta);

    // Esta semana, y cómo iba ayer para las flechas (el lunes no hay flechas: todos empiezan de cero).
    const semana = ordenar(alumnos.map((a) => ({ id: a.id, nombre: a.nombre, ...fila(a, lunes, ahora + 1) })).filter((p) => p.puntos > 0));
    let ayer = null;
    if (hoy > lunes) {
      const ant = conPuesto(ordenar(alumnos.map((a) => ({ id: a.id, nombre: a.nombre, puntos: fila(a, lunes, hoy).puntos })).filter((p) => p.puntos > 0)));
      ayer = new Map(ant.map((p) => [p.id, p.puesto]));
    }
    const conHoy = conPuesto(semana);
    for (const p of conHoy) p.cambio = ayer === null ? null : ayer.has(p.id) ? ayer.get(p.id) - p.puesto : 'nuevo';

    const porDestreza = {};
    for (const c of CATEGORIAS) porDestreza[c] = ordenar(semana.filter((p) => p.cat[c] > 0).map((p) => ({ id: p.id, nombre: p.nombre, puntos: p.cat[c] })));

    // Quién más mejora: frente a las tres semanas anteriores en el mismo momento de la semana.
    const hecho = ahora + 1 - lunes;
    const mejora = ordenar(alumnos.map((a) => {
      const ahoraP = semana.find((p) => p.id === a.id)?.puntos ?? 0;
      let suma = 0;
      for (let k = 1; k <= SEMANAS_MEJORA; k++) { const l = otroLunes(lunes, -k); suma += fila(a, l, l + hecho).puntos; }
      const antes = Math.round(suma / SEMANAS_MEJORA);
      return { id: a.id, nombre: a.nombre, ahora: ahoraP, antes, mejora: antes >= BASE_MINIMA ? Math.round(((ahoraP - antes) / antes) * 100) : null };
    }).filter((p) => p.mejora !== null && p.ahora > 0), 'mejora'); // quien aún no ha empezado la semana no sale con un −100 %

    // Semanas cerradas: medallas, la semana pasada y el trimestre.
    const medallas = new Map(alumnos.map((a) => [a.id, { oro: 0, plata: 0, bronce: 0 }]));
    const termino = new Map(alumnos.map((a) => [a.id, { puntos: 0, podios: 0 }]));
    let pasada = [];
    for (let l = desdeHistoria; l <= lunes; l = otroLunes(l, 1)) {
      const abierta = l === lunes;
      const tabla1 = conPuesto(ordenar(alumnos.map((a) => ({ id: a.id, nombre: a.nombre, puntos: abierta ? semana.find((p) => p.id === a.id)?.puntos ?? 0 : fila(a, l, otroLunes(l, 1)).puntos })).filter((p) => p.puntos > 0)));
      if (l >= trimestre.desde) for (const p of tabla1) { const t = termino.get(p.id); t.puntos += p.puntos; if (!abierta && p.puesto <= 3) t.podios++; }
      if (abierta) continue;
      for (const p of tabla1) if (p.puesto <= 3) medallas.get(p.id)[['oro', 'plata', 'bronce'][p.puesto - 1]]++;
      if (l === otroLunes(lunes, -1)) pasada = tabla1.filter((p) => p.puesto <= 3).map((p) => ({ id: p.id, nombre: p.nombre, puesto: p.puesto, puntos: p.puntos }));
    }
    const trimestreLista = ordenar(alumnos.map((a) => ({ id: a.id, nombre: a.nombre, ...termino.get(a.id) })).filter((p) => p.puntos > 0));
    if (tabla === 'todo') medallasGeneral = medallas;

    tablas[tabla] = {
      semana: conHoy.map((p) => ({ id: p.id, nombre: p.nombre, puntos: p.puntos, dias: p.dias, acierto: p.preguntas ? Math.round((p.aciertos / p.preguntas) * 100) : 0, cambio: p.cambio, medallas: medallas.get(p.id) })),
      porDestreza,
      mejora,
      trimestre: trimestreLista,
      pasada,
    };
  }
  return { desde: diaDe(lunes), hasta: diaDe(otroLunes(lunes, 1)), hoy: diaDe(ahora), trimestre: { nombre: trimestre.nombre, desde: diaDe(trimestre.desde) }, tablas, semanas, medallas: medallasGeneral, lunes, trimestreDesde: trimestre.desde };
}

/** Días seguidos con algo hecho: los que lleva ahora (hoy o hasta ayer) y su mejor racha. */
export function rachas(hechos, ahora = Date.now()) {
  const dias = [...new Set(hechos.map((h) => inicioDia(h.t)))].sort((a, b) => a - b);
  let mejor = 0;
  let seguidos = 0;
  let anterior = null;
  for (const d of dias) {
    seguidos = anterior !== null && diaDe(d - DIA / 2) === diaDe(anterior) ? seguidos + 1 : 1;
    mejor = Math.max(mejor, seguidos);
    anterior = d;
  }
  const hoy = inicioDia(ahora);
  const vivo = anterior !== null && (diaDe(anterior) === diaDe(hoy) || diaDe(anterior) === diaDe(hoy - DIA / 2));
  return { actual: vivo ? seguidos : 0, mejor };
}

/** Las insignias de un alumno: cada una con si la tiene y cuánto le falta. */
export function insigniasDe(hechos, medallasTodas, ahora = Date.now()) {
  const r = rachas(hechos, ahora);
  const aciertos = hechos.reduce((s, h) => s + h.aciertos, 0);
  const partesPorIntento = new Map();
  for (const h of hechos) if (h.tipo === 'examen') partesPorIntento.set(h.intento, (partesPorIntento.get(h.intento) ?? 0) + 1);
  const masPartes = Math.max(0, ...partesPorIntento.values());
  const juegos = new Set(hechos.filter((h) => h.cat === 'vocab').map((h) => h.juego)).size;
  const temas = new Set(hechos.filter((h) => h.cat === 'grammar').map((h) => h.juego)).size;
  const examenes = new Set(hechos.filter((h) => h.tipo === 'examen').map((h) => h.examen)).size;
  const podios = medallasTodas.oro + medallasTodas.plata + medallasTodas.bronce;
  const una = (id, nombre, llevo, meta) => ({ id, nombre, hecha: llevo >= meta, llevo: Math.min(llevo, meta), meta });
  return {
    racha: r.actual,
    mejorRacha: r.mejor,
    insignias: [
      una('racha5', '5 days in a row', r.mejor, 5),
      una('aciertos100', '100 right answers', aciertos, 100),
      una('examen', 'A full exam in one go', masPartes, 4),
      una('juegos', '10 different games', juegos, 10),
      una('gramatica', '4 grammar topics', temas, 4),
      una('podio', 'On the podium', podios, 1),
      una('examenes', '3 different exams', examenes, 3),
      una('oro', 'Win a week', medallasTodas.oro, 1),
      una('racha30', '30 days in a row', r.mejor, 30),
      una('aciertos1000', '1,000 right answers', aciertos, 1000),
    ],
  };
}

/** Lo que ve un alumno: sin ids de los demás, con «yo» marcado, sus semanas del trimestre y sus insignias. */
export function vistaPara(todo, alumno, hechos, suyos, ahora = Date.now()) {
  const marca = (lista) => lista.map(({ id, ...resto }) => ({ ...resto, yo: id === alumno }));
  const tablas = {};
  const grupos = {};
  for (const [nombre, t] of Object.entries(todo.tablas)) {
    const porDestreza = {};
    for (const c of CATEGORIAS) porDestreza[c] = marca(t.porDestreza[c]);
    tablas[nombre] = { semana: marca(t.semana), porDestreza, mejora: marca(t.mejora), trimestre: marca(t.trimestre), pasada: marca(t.pasada) };
    // Para las versiones de la app que aún esperan la tabla de antes (solo nombre, puntos y yo).
    if (nombre !== 'todo') grupos[nombre] = tablas[nombre].semana.map((p) => ({ nombre: p.nombre, puntos: p.puntos, yo: p.yo }));
  }
  // Las insignias de podio cuentan las medallas de la general, aunque esta semana aún no tenga puntos.
  const medallas = todo.medallas.get(alumno) ?? { oro: 0, plata: 0, bronce: 0 };
  // Sus semanas del trimestre en la general, para la gráfica.
  const semanas = [];
  const porS = todo.semanas.get(alumno) ?? porSemana(hechos);
  for (let l = todo.trimestreDesde; l <= todo.lunes; l = otroLunes(l, 1)) {
    const fin = l === todo.lunes ? ahora + 1 : otroLunes(l, 1);
    semanas.push({ desde: diaDe(l), puntos: puntosEntre(porS.get(l) ?? [], 'todo', suyos, l, fin).puntos });
  }
  return { version: 2, desde: todo.desde, hasta: todo.hasta, hoy: todo.hoy, trimestre: todo.trimestre, tablas, grupos, yo: { semanas, ...insigniasDe(hechos, medallas, ahora) } };
}
