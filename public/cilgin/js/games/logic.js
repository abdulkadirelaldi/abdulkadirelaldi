// Oyunların ekrandan bağımsız kuralları.
export const shuffle = (a, rnd = Math.random) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };

// ---- Üçle: tek boyutlu dizi, w sütun
export function matches(g, w) {
  const h = g.length / w, hit = new Set(), scan = (n, m, at) => { for (let a = 0; a < n; a++) { let run = 1; for (let b = 1; b <= m; b++) { if (b < m && g[at(a, b)] !== null && g[at(a, b)] === g[at(a, b - 1)]) run++; else { if (run >= 3) for (let k = 1; k <= run; k++) hit.add(at(a, b - k)); run = 1; } } } };
  scan(h, w, (r, c) => r * w + c); scan(w, h, (c, r) => r * w + c); return hit;
}
export const near = (a, b, w) => (Math.abs(a - b) === w ? true : Math.abs(a - b) === 1 && Math.floor(a / w) === Math.floor(b / w));
export const swapped = (g, a, b) => { const r = [...g]; [r[a], r[b]] = [r[b], r[a]]; return r; };
export const isValid = (g, w, a, b) => near(a, b, w) && g[a] !== g[b] && matches(swapped(g, a, b), w).size > 0;
export function hint(g, w) { for (let i = 0; i < g.length; i++) for (const j of [i + 1, i + w]) if (j < g.length && isValid(g, w, i, j)) return [i, j]; return null; }
export function board(w, h, kinds, rnd = Math.random) { for (;;) { const g = []; for (let i = 0; i < w * h; i++) { let k; do k = Math.floor(rnd() * kinds); while ((i % w > 1 && g[i - 1] === k && g[i - 2] === k) || (i >= 2 * w && g[i - w] === k && g[i - 2 * w] === k)); g.push(k); } if (hint(g, w)) return g; } }
/** Eşleşenleri kaldırır, üsttekileri düşürür. from[i]: i'ye gelen taşın eski satırı (yeni taşlarda eksi). */
export function collapse(g, w, hit, kinds, rnd = Math.random) {
  const h = g.length / w, out = Array(g.length), from = Array(g.length);
  for (let c = 0; c < w; c++) { let to = h - 1; for (let r = h - 1; r >= 0; r--) if (!hit.has(r * w + c)) { out[to * w + c] = g[r * w + c]; from[to * w + c] = r; to--; } const n = to + 1; for (; to >= 0; to--) { out[to * w + c] = Math.floor(rnd() * kinds); from[to * w + c] = to - n; } } return { grid: out, from };
}

// ---- Kaydırmalı bulmaca: 0..n²-2 parçalar, n²-1 boşluk
export const solved = (p) => p.every((v, i) => v === i);
export const movable = (p, n) => { const e = p.indexOf(n * n - 1); return p.map((_, i) => i).filter((i) => near(i, e, n)); };
export function slide(p, n, i) { const e = p.indexOf(n * n - 1); return near(i, e, n) ? swapped(p, i, e) : p; }
/** Çözülmüş hâlden rastgele geri giderek karıştırır; bu yüzden her zaman çözülebilir. */
export function scramble(n, steps, rnd = Math.random) { let p = Array.from({ length: n * n }, (_, i) => i), last = -1; for (let k = 0; k < steps || solved(p); k++) { const e = p.indexOf(n * n - 1), m = movable(p, n).filter((i) => i !== last); p = slide(p, n, m[Math.floor(rnd() * m.length)]); last = e; } return p; }

export const REWARD = { esbul: (moves) => Math.max(8, 34 - moves), ucle: (score) => Math.min(40, 5 + Math.floor(score / 6)), kaydir: (moves) => Math.max(10, 40 - Math.floor(moves / 4)) };
