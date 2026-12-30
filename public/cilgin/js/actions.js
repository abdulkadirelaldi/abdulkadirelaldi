// Kurbağanın duruşları. Her eylem, hedef duruşu zamana göre değiştirir; yumuşatmayı yaylar yapar.
export const NEUTRAL = Object.freeze({
  x: 0, y: 0, z: 0, squash: 0, rx: 0, ry: 0, rz: 0, hx: 0, hy: 0, hz: 0, open: 0, smile: 1, width: 0.46,
  lidL: 0, lidR: 0, armL: 0, armR: 0, outL: 0, outR: 0, blush: 0.35, sac: 0, footL: 0, footR: 0,
});
const S = Math.sin, bump = (t, a, b) => (t > a && t < b ? S(((t - a) / (b - a)) * Math.PI) : 0);
const lids = (p, v) => { p.lidL = p.lidR = v; };
const arms = (p, up, out = 0) => { p.armL = p.armR = up; p.outL = p.outR = out; };

export const ACTIONS = {
  dokun: { time: 0.9, pose(p, t) { p.squash = -0.2 * bump(t, 0, 0.45); p.hx = 0.25 * bump(t, 0, 0.6); lids(p, 0.85 * bump(t, 0, 0.7)); p.open = 0.45 * bump(t, 0.1, 0.8); p.smile = 0.2; } },
  sersem: { time: 3.2, stars: true, pose(p, t) { p.rz = 0.13 * S(t * 4); p.hz = 0.28 * S(t * 4 - 0.6); p.hx = 0.1 * S(t * 7); lids(p, 0.45); p.open = 0.25; p.smile = -0.3; p.width = 0.3; } },
  gidikla: { time: 1.7, pose(p, t) { p.squash = 0.05 * S(t * 26); p.rz = 0.06 * S(t * 19); p.hx = -0.22; lids(p, 0.92); p.open = 0.6 + 0.3 * S(t * 26); arms(p, 0.35 + 0.12 * S(t * 24), -0.25); p.blush = 1; p.footL = 0.3 * Math.max(0, S(t * 22)); p.footR = 0.3 * Math.max(0, -S(t * 22)); } },
  zipla: { time: 1.0, pose(p, t) { p.squash = -0.24 * bump(t, 0, 0.25) + 0.2 * bump(t, 0.2, 0.55) - 0.2 * bump(t, 0.65, 0.95); p.y = 0.75 * bump(t, 0.2, 0.7); p.open = 0.7 * bump(t, 0.15, 0.8); arms(p, 0.9 * bump(t, 0.15, 0.8), 0.7 * bump(t, 0.15, 0.8)); p.footL = p.footR = 0.6 * bump(t, 0.2, 0.7); } },
  goz: { time: 1.1, pose(p, t) { p.lidL = bump(t, 0, 1) > 0.15 ? 1 : 0; p.hz = -0.2; p.hy = 0.25; p.smile = 0.1; p.open = 0.2 * bump(t, 0.1, 0.7); p.armL = 0.95; } },
  sev: { time: 1.6, pose(p, t) { lids(p, 0.95); p.hz = 0.16 * S(t * 5); p.hx = -0.12; p.smile = 1.5; p.width = 0.52; p.blush = 1; p.squash = 0.03 * S(t * 9); } },
  op: { time: 2.4, pose(p, t) { const k = bump(t, 0, 1.5); p.z = 0.75 * k; p.rx = 0.16 * k; p.hx = -0.12 * k; p.blush = 1; if (t < 1.1) { p.width = 0.13; p.open = 0.3; p.smile = 0; lids(p, 1); } else { p.smile = 1.5; p.width = 0.54; p.hz = 0.2 * S(t * 6); lids(p, t < 1.8 ? 0.6 : 0); arms(p, 0.8, -0.5); } } },
  virakla: { time: 1.5, pose(p, t) { const k = Math.max(bump(t, 0.05, 0.6), bump(t, 0.7, 1.3)); p.sac = k; p.hx = -0.16 * k; p.squash = 0.05 * k; p.open = 0.1 * k; p.smile = 0.7; } },
  yut: { time: 1.5, pose(p, t) { p.open = t < 0.5 ? 0 : 0.3 * Math.abs(S(t * 13)); p.smile = 1.3; p.width = 0.5; p.squash = 0.09 * bump(t, 0.9, 1.4); lids(p, 0.7 * bump(t, 0.3, 1.2)); p.sac = 0.35 * bump(t, 0.9, 1.4); } },
  gegir: { time: 1.6, pose(p, t) { p.squash = -0.1 * bump(t, 0, 0.5); p.open = 0.95 * bump(t, 0.3, 1.2); p.width = 0.36; p.smile = 0; p.hx = -0.25 * bump(t, 0.2, 1.3); p.blush = t > 1 ? 1 : 0.4; p.armR = t > 0.9 ? 0.95 : 0; } },
  dans: { time: 9.6, pose(p, t) {
    const b = t * (124 / 60) * Math.PI, part = Math.floor(t / 2.4) % 4; // iki vuruşta bir tam salınım
    p.squash = 0.09 * S(b * 2); p.open = 0.3 + 0.2 * S(b * 2); p.smile = 1.3; p.width = 0.52; p.blush = 0.8;
    p.footL = 0.5 * Math.max(0, S(b)); p.footR = 0.5 * Math.max(0, -S(b));
    if (part === 0) { p.x = 0.16 * S(b); p.rz = -0.14 * S(b); p.hz = 0.2 * S(b); arms(p, 0.75, 0.5); }
    if (part === 1) { p.armL = 0.55 + 0.45 * S(b); p.armR = 0.55 - 0.45 * S(b); p.hy = 0.4 * S(b); }
    if (part === 2) { p.ry = Math.min(1, (t % 2.4) / 2) * Math.PI * 2; p.y = 0.12 * Math.abs(S(b)); arms(p, 0.9, 0.8); }
    if (part === 3) { p.y = 0.3 * Math.abs(S(b)); arms(p, 1, 0.35 * S(b * 2)); lids(p, 0.8); }
  } },
};

export function targetPose(name, t, clock) {
  const p = { ...NEUTRAL };
  p.squash = 0.018 * S(clock * 2.1); p.hx = 0.02 * S(clock * 2.1 - 0.7); p.hz = 0.025 * S(clock * 0.7); // nefes
  const a = ACTIONS[name];
  if (a && t < a.time) a.pose(p, t);
  return p;
}

const STIFF = { open: 900, lidL: 700, lidR: 700, sac: 260, ry: 420 };
/** Yaylı geçiş: hafif taşma karaktere canlılık verir. */
export function springStep(state, target, dt) {
  const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps;
  for (const k in target) {
    const s = (state[k] ??= { v: target[k], d: 0 }), stiff = STIFF[k] ?? 210, damp = 2 * Math.sqrt(stiff) * (STIFF[k] ? 0.95 : 0.62);
    if (k === 'ry' && Math.abs(s.v - target[k]) > Math.PI) s.v += Math.round((target[k] - s.v) / (2 * Math.PI)) * 2 * Math.PI;
    for (let i = 0; i < steps; i++) { s.d += ((target[k] - s.v) * stiff - s.d * damp) * h; s.v += s.d * h; }
  }
  return state;
}
