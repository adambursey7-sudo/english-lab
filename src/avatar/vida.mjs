// Lo que hace que parezca vivo: parpadeo y mirada que salta de un punto a otro. (De los mismos números que los héroes: nada de la malla.)
const suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export class Parpado { sig = 1.5; t = 0; paso(dt) { this.t += dt; const q = this.t - this.sig; if (q > .32) { this.sig = this.t + (Math.random() < .15 ? .1 : 2 + Math.random() * 4); return 0; } return q < 0 ? 0 : q < .08 ? suave(0, .08, q) : q < .12 ? 1 : 1 - suave(.12, .32, q); } }
export class Mirada {
  x = 0; y = 0; sx = 0; sy = 0; t = 0; sig = 1;
  paso(dt, mx, my, lejos = 1) { this.t += dt; if (this.t > this.sig) { const mira = Math.random() < .25; this.sig = this.t + (mira ? .5 + Math.random() * .8 : .25 + Math.random() * 1.6); const k = (mira ? .45 : .09) * lejos; this.sx = (Math.random() - .5) * 2 * k; this.sy = (Math.random() - .5) * k; } const r = 1 - Math.exp(-dt * 45), tope = (v) => Math.max(-1, Math.min(1, v)); this.x += (tope(mx + this.sx) - this.x) * r; this.y += (tope(my + this.sy) - this.y) * r; }
}
// Cada letra, la forma que se ve en la boca: [abre, ancha, redonda, cierra, muerde]
export const FORMA = { a: [1, .2, 0, 0, 0], á: [1, .2, 0, 0, 0], e: [.55, .75, 0, 0, 0], é: [.6, .75, 0, 0, 0], i: [.35, 1, 0, 0, 0], í: [.35, 1, 0, 0, 0], y: [.3, .8, 0, 0, 0], o: [.65, 0, .85, 0, 0], ó: [.7, 0, .85, 0, 0], u: [.35, 0, 1, 0, 0], ú: [.35, 0, 1, 0, 0], m: [0, 0, 0, 1, 0], b: [0, 0, 0, 1, 0], p: [0, 0, 0, 1, 0], f: [.1, 0, 0, 0, 1], v: [0, 0, 0, .9, 0] };
export const CALLA = [0, 0, 0, 0, 0], OTRA = [.28, .2, 0, 0, 0], LETRA = .062;
