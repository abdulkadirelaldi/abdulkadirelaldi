// Hareketler: her eylem, geçen süreye göre hedef poz verir; yaylar yumuşatır.
import { POSE } from './frog.js';
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ramp = (t, a, b) => { const x = clamp((t - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
/** 0→1→0 zarfı */
const env = (t, a, b, c, d) => ramp(t, a, b) * (1 - ramp(t, c, d));

const HEART = { hLx: -0.085, hLy: 1.3, hLz: 0.36, hRx: 0.085, hRy: 1.3, hRz: 0.36, wLz: 1.45, wRz: -1.45, wLx: 0.2, wRx: 0.2 };
const mix = (p, q, k) => { for (const n in q) p[n] += (q[n] - p[n]) * k; };

/** ad: [süre, (poz, t, k) => void] */
export const MOVES = {
  selam: [2.1, (p, t) => { const k = env(t, 0, 0.3, 1.7, 2.1); mix(p, { hRx: 0.62 + 0.1 * Math.sin(t * 13), hRy: 1.78, hRz: 0.2, wRz: 2.5 + 0.3 * Math.sin(t * 13), hz: 0.12, open: 0.35, lean: -0.05 }, k); }],
  gidikla: [1.5, (p, t) => { const k = env(t, 0, 0.12, 1.2, 1.5), w = Math.sin(t * 21); mix(p, { hLx: -0.12, hLy: 1.12, hLz: 0.27, hRx: 0.12, hRy: 1.06, hRz: 0.29, wLz: 0.9, wRz: -0.9, lean: 0.07 * w, hz: -0.1 * w, bend: 0.22, dip: 0.12 + 0.03 * w, open: 0.55 + 0.12 * w, lidL: 0.72, lidR: 0.72, low: 0.9 }, k); }],
  zipla: [1.25, (p, t) => { const c = env(t, 0, 0.18, 0.2, 0.3), a = clamp((t - 0.24) / 0.56, 0, 1), y = 4 * a * (1 - a) * 0.42, l = env(t, 0.78, 0.86, 0.92, 1.2); p.y = y; const f = y / 0.42; mix(p, { hLx: -0.66, hLy: 1.75, hRx: 0.66, hRy: 1.75, wLz: -2.3, wRz: 2.3, open: 0.6, fLz: -0.14, fRz: -0.14, fLy: 0.24, fRy: 0.24, dip: 0.02 }, f); p.dip += 0.26 * c + 0.2 * l; p.bend += 0.25 * c + 0.12 * l; }],
  goz: [0.9, (p, t, o) => { const k = env(t, 0, 0.07, 0.5, 0.9), L = o.side < 0; p[L ? 'lidL' : 'lidR'] += k; mix(p, { hz: L ? -0.14 : 0.14, hy: L ? 0.25 : -0.25, hx: -0.1, z: -0.06 }, k); }],
  op: [3.1, (p, t) => { const k = env(t, 0, 0.45, 0.85, 1.15), h = env(t, 1.0, 1.4, 2.7, 3.1); mix(p, { z: 0.75, hx: 0.12, bend: 0.12, lidL: 1, lidR: 1, open: 0.1, hLz: 0.1, hRz: 0.1 }, k); mix(p, { ...HEART, hz: 0.26, lean: 0.07, open: 0.35, low: 0.6, fRx: 0.38, fRy: 0.42, fRz: 0.05 }, h); }],
  kalp: [2.4, (p, t) => { const h = env(t, 0, 0.35, 2, 2.4); mix(p, { ...HEART, hz: -0.24 + 0.04 * Math.sin(t * 5), lean: -0.06, open: 0.4, low: 0.6, fLx: -0.38, fLy: 0.42, fLz: 0.05 }, h); }],
  dans: [8, (p, t) => { const k = env(t, 0, 0.35, 7.6, 8), b = (t * 100) / 60, s = Math.sin(b * Math.PI), c = Math.abs(Math.sin(b * Math.PI)), up = Math.floor(b / 4) % 2; mix(p, { hipX: 0.1 * s, hipZ: 0.12 * s, lean: -0.1 * s, hz: 0.13 * s, dip: 0.05 + 0.09 * c, open: 0.25, low: 0.5, ry: 0.22 * Math.sin(b * Math.PI * 0.5), ...(up ? { hLx: -0.52, hLy: 1.62 + 0.24 * s, hRx: 0.52, hRy: 1.62 - 0.24 * s, wLz: -2, wRz: 2 } : { hLx: -0.36 - 0.14 * s, hLy: 1.2 + 0.1 * c, hLz: 0.24, hRx: 0.36 - 0.14 * s, hRy: 1.2 + 0.1 * c, hRz: 0.24 }) }, k); }],
  ye: [1.7, (p, t) => { const c = env(t, 0.05, 0.15, 1.15, 1.25), s = env(t, 1.2, 1.35, 1.45, 1.7); mix(p, { open: 0.12 + 0.12 * Math.sin(t * 19), lidL: 0.5, lidR: 0.5, low: 0.9, hz: 0.05 * Math.sin(t * 9) }, c); mix(p, { hx: -0.18, puff: 0.5, lidL: 0.8, lidR: 0.8 }, s); }],
  hayir: [1.1, (p, t) => { const k = env(t, 0, 0.12, 0.9, 1.1); mix(p, { hy: 0.4 * Math.sin(t * 13), lidL: 0.55, lidR: 0.55, hRx: 0.4, hRy: 1.42, hRz: 0.34, wRz: 2.6 }, k); }],
  esne: [2.3, (p, t) => { const k = env(t, 0, 0.6, 1.5, 2.2); mix(p, { open: 1, lidL: 0.95, lidR: 0.95, hx: -0.22, hRx: 0.2, hRy: 1.66, hRz: 0.5, wRz: 1.8, hLx: -0.6, hLy: 1.5, wLz: -1.6, bend: -0.12 }, k); }],
  silkelen: [1.3, (p, t) => { const k = env(t, 0, 0.12, 0.95, 1.3), w = Math.sin(t * 34); mix(p, { hy: 0.35 * w, turn: -0.3 * w, lidL: 1, lidR: 1, hLx: -0.55, hRx: 0.55, hLy: 1.15, hRy: 1.15, dip: 0.1 }, k); }],
};

export class Mover {
  constructor(reduced) { this.reduced = reduced; this.p = { ...POSE }; this.v = Object.fromEntries(Object.keys(POSE).map((k) => [k, 0])); this.action = null; this.t = 0; this.blink = 1.6; this.clock = 0; }
  play(name, opt = {}) { this.action = name; this.t = 0; this.opt = opt; }
  get busy() { return this.action !== null; }
  /** ctx: { room, mood: { enerji, tok, temiz }, pet, near, scrub, sleep, sac } */
  step(dt, ctx) {
    this.clock += dt; const c = this.clock, q = { ...POSE }, still = this.reduced ? 0.35 : 1;
    q.breath = Math.sin(c * 2.1); q.dip += 0.012 * Math.sin(c * 2.1); q.hipX = 0.018 * Math.sin(c * 0.7) * still; q.hipZ = 0.025 * Math.sin(c * 0.7) * still; q.hz = 0.035 * Math.sin(c * 0.9 + 1) * still; q.hy = 0.05 * Math.sin(c * 0.43) * still; q.hLy += 0.012 * q.breath; q.hRy += 0.012 * q.breath;
    if (ctx.room === 'mutfak') Object.assign(q, { hLx: -0.42, hLy: 1.0, hLz: 0.36, hRx: 0.42, hRy: 1.0, hRz: 0.36, wLx: -1.1, wRx: -1.1 });
    if (ctx.room === 'banyo') { q.y = 0.36; q.z = 0.05; q.dip += 0.27; Object.assign(q, { hLx: -0.52, hLy: 0.95, hRx: 0.52, hRy: 0.95 }); }
    if (ctx.tired) { q.lidL = q.lidR = 0.44; q.hx += 0.1; q.bend += 0.1; q.dip += 0.04; }
    if (ctx.sad) { q.hx += 0.09; q.bend += 0.07; q.lidL += 0.12; q.lidR += 0.12; }
    if (ctx.pet) { q.lidL = q.lidR = 0.93; q.low = 0.8; q.hz += 0.16 * ctx.pet.x; q.hx = 0.06; q.dip += 0.03; }
    if (ctx.near > 0) { q.open = 0.85 * ctx.near; q.hx -= 0.1 * ctx.near; q.lidL = q.lidR = 0; }
    if (ctx.scrub) mix(q, { lidL: 0.85, lidR: 0.85, low: 0.7, hz: 0.14 * Math.sin(c * 5), hLx: -0.6, hLy: 1.55, hRx: 0.6, hRy: 1.55, wLz: -1.6, wRz: 1.6 }, 1);
    if (this.action) { this.t += dt; const [len, f] = MOVES[this.action]; if (this.t >= len) { const d = this.opt.done; this.action = null; d?.(); } else f(q, this.t, this.opt); }
    if (ctx.sleep) { Object.assign(q, POSE, { x: 0, y: 0.6, z: 0.36, rx: -1.32, lidL: 1, lidR: 1, low: 0, hx: 0.86, hz: 0.1 + 0.02 * Math.sin(c * 0.8), dip: 0, breath: 1.6 * Math.sin(c * 1.3), open: 0.05 + 0.04 * Math.sin(c * 1.3) }); }
    this.blink -= dt; if (this.blink < 0) this.blink = 1.8 + Math.random() * 3.2; const shut = this.blink < 0.13 ? 1 : 0;
    for (const k in q) { // kritik altı yay: hafif taşma canlılık verir
      const K = k === 'y' ? 900 : k.startsWith('lid') ? 700 : k === 'open' ? 420 : 170, D = 2 * Math.sqrt(K) * (k.startsWith('lid') || k === 'y' ? 1 : 0.72); let t = q[k]; if (shut && k.startsWith('lid')) t = 1;
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { this.v[k] += ((t - this.p[k]) * K - this.v[k] * D) * h; this.p[k] += this.v[k] * h; }
    }
    return this.p;
  }
  /** Oda değişince yaylar eski yerden savrulmasın. */
  snap(ctx) { for (let i = 0; i < 90; i++) this.step(1 / 60, ctx); }
}
export { TAU };
