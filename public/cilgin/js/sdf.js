// Yumuşak birleşen organik biçimler: mesafe fonksiyonları + "surface nets" ile ağ üretimi.
export const ellipsoid = (cx, cy, cz, rx, ry, rz) => (x, y, z) => {
  const a = (x - cx) / rx, b = (y - cy) / ry, c = (z - cz) / rz, k0 = Math.hypot(a, b, c), k1 = Math.hypot(a / rx, b / ry, c / rz);
  return k1 < 1e-9 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
export const ball = (cx, cy, cz, r) => (x, y, z) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const capsule = (a, b, ra, rb = ra) => {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
  return (x, y, z) => {
    const p = [x - a[0], y - a[1], z - a[2]], t = Math.min(1, Math.max(0, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / dd));
    return Math.hypot(p[0] - d[0] * t, p[1] - d[1] * t, p[2] - d[2] * t) - (ra + (rb - ra) * t);
  };
};
/** Parçaları k yarıçapında yumuşatarak birleştirir. */
export const blend = (k, ...parts) => (x, y, z) => {
  let d = parts[0](x, y, z);
  for (let i = 1; i < parts.length; i++) { const e = parts[i](x, y, z), h = Math.max(0, k - Math.abs(d - e)) / k; d = Math.min(d, e) - (h * h * k) / 4; }
  return d;
};

/** f(x,y,z)=0 yüzeyini ağa çevirir. box: [min, max], cell: hücre boyu. */
export function surfaceNets(f, [min, max], cell) {
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / cell) + 1), [nx, ny, nz] = n;
  const at = (i, j, k) => i + nx * (j + ny * k), grid = new Float32Array(nx * ny * nz), cells = new Int32Array(nx * ny * nz).fill(-1);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) grid[at(i, j, k)] = f(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
  const positions = [], normals = [], index = [], e = cell * 0.3;
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sx = 0, sy = 0, sz = 0, count = 0;
    const v = (a, b, c) => grid[at(i + a, j + b, k + c)];
    const edge = (a, b, c, d, g, h) => { const p = v(a, b, c), q = v(d, g, h); if (p < 0 !== q < 0) { const t = p / (p - q); sx += a + (d - a) * t; sy += b + (g - b) * t; sz += c + (h - c) * t; count++; } };
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { edge(0, a, b, 1, a, b); edge(a, 0, b, a, 1, b); edge(a, b, 0, a, b, 1); }
    if (!count) continue;
    let p = [min[0] + (i + sx / count) * cell, min[1] + (j + sy / count) * cell, min[2] + (k + sz / count) * cell], g;
    for (let it = 0; it < 2; it++) { // noktayı gerçek yüzeye çek
      const d = f(...p); g = [f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2]), f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2]), f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)];
      const l = Math.hypot(...g) || 1; g = g.map((c) => c / l); p = p.map((c, m) => c - g[m] * d * 0.8);
    }
    cells[at(i, j, k)] = positions.length / 3; positions.push(...p); normals.push(...g);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = grid[at(i, j, k)] < 0;
    const quad = (o, a, b, c, d) => { if (s !== o < 0) index.push(...(s ? [a, b, c, a, c, d] : [a, c, b, a, d, c])); };
    quad(grid[at(i + 1, j, k)], cells[at(i, j - 1, k - 1)], cells[at(i, j, k - 1)], cells[at(i, j, k)], cells[at(i, j - 1, k)]);
    quad(grid[at(i, j + 1, k)], cells[at(i - 1, j, k - 1)], cells[at(i - 1, j, k)], cells[at(i, j, k)], cells[at(i, j, k - 1)]);
    quad(grid[at(i, j, k + 1)], cells[at(i - 1, j - 1, k)], cells[at(i, j - 1, k)], cells[at(i, j, k)], cells[at(i - 1, j, k)]);
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), index };
}
