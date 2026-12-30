// Çılgın'ın modeli ve iskeleti.
import * as THREE from '../vendor/three.module.min.js';
import { ellipsoid, ball, capsule, blend, surfaceNets } from './sdf.js';

const PINK = new THREE.Color('#ff5fa6'), DEEP = new THREE.Color('#e23586'), CREAM = new THREE.Color('#ffd3e2');
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const both = (f) => [f(-1), f(1)];
const EYE = [0.41, 0.72, 0.16];

export const HEAD_SDF = blend(0.16,
  ellipsoid(0, 0.3, 0.06, 0.8, 0.44, 0.58), ellipsoid(0, 0.2, 0.3, 0.56, 0.3, 0.4),
  ...both((s) => ellipsoid(s * 0.5, 0.16, 0.22, 0.27, 0.22, 0.3)), ...both((s) => ball(s * EYE[0], 0.68, 0.06, 0.25)));
export const BODY_SDF = blend(0.2,
  ellipsoid(0, 0.62, 0, 0.58, 0.64, 0.5), ellipsoid(0, 0.42, 0.14, 0.52, 0.42, 0.46), ...both((s) => ellipsoid(s * 0.58, 0.34, 0.06, 0.29, 0.33, 0.46)));
const FOOT_SDF = blend(0.09, ellipsoid(0, 0.06, 0.12, 0.15, 0.065, 0.26), ...[-1, 0, 1].flatMap((i) => [capsule([0, 0.055, 0.2], [i * 0.17, 0.05, 0.46 - Math.abs(i) * 0.07], 0.05), ball(i * 0.18, 0.065, 0.48 - Math.abs(i) * 0.07, 0.08)]));
const armSdf = (s) => blend(0.08, capsule([0, 0, 0], [s * 0.2, -0.34, 0.12], 0.13, 0.095), capsule([s * 0.2, -0.34, 0.12], [s * 0.1, -0.66, 0.34], 0.095, 0.08),
  ellipsoid(s * 0.1, -0.7, 0.38, 0.1, 0.07, 0.11), ...[-1, 0, 1].map((i) => ball(s * 0.1 + i * 0.1, -0.73, 0.5 - Math.abs(i) * 0.04, 0.06)));

function mesh(sdf, box, cell, material, paint) {
  const { positions, normals, index } = surfaceNets(sdf, box, cell), g = new THREE.BufferGeometry(), colors = new Float32Array(positions.length), c = new THREE.Color();
  for (let i = 0; i < positions.length; i += 3) { c.copy(PINK); paint?.(c, positions[i], positions[i + 1], positions[i + 2], normals[i + 2]); c.toArray(colors, i); }
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3)); g.setAttribute('normal', new THREE.BufferAttribute(normals, 3)); g.setAttribute('color', new THREE.BufferAttribute(colors, 3)); g.setIndex(index);
  const m = new THREE.Mesh(g, material); m.castShadow = m.receiveShadow = true; return m;
}
const spots = (list) => (c, x, y, z) => { for (const [a, b, d, r] of list) c.lerp(DEEP, 0.75 * (1 - smooth(r * 0.75, r, Math.hypot(x - a, y - b, z - d)))); };

/** Kafanın ön yüzünün derinliği: ağız ve yanaklar bu yüzeye yapışır. */
const RX = 0.72, Y0 = -0.16, Y1 = 0.62, GX = 60, GY = 40;
const depth = new Float32Array((GX + 1) * (GY + 1));
for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) {
  const x = -RX + (2 * RX * i) / GX, y = Y0 + ((Y1 - Y0) * j) / GY; let z = 1.1;
  for (let k = 0; k < 40 && z > 0; k++) { const d = HEAD_SDF(x, y, z); if (d < 0.001) break; z -= d * 0.9; }
  depth[j * (GX + 1) + i] = Math.max(0, z);
}
function faceZ(x, y) {
  const fx = Math.min(GX - 0.001, Math.max(0, ((x + RX) / (2 * RX)) * GX)), fy = Math.min(GY - 0.001, Math.max(0, ((y - Y0) / (Y1 - Y0)) * GY)), i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, d = (a, b) => depth[(j + b) * (GX + 1) + i + a];
  return (d(0, 0) * (1 - u) + d(1, 0) * u) * (1 - v) + (d(0, 1) * (1 - u) + d(1, 1) * u) * v;
}

/** Yüze yapışan, her karede yeniden şekillenen şerit. */
class Patch {
  constructor(cols, rows, material) {
    Object.assign(this, { cols, rows }); const g = new THREE.BufferGeometry(), index = [];
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + cols + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((cols + 1) * (rows + 1) * 3), 3)); g.setIndex(index);
    this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false;
  }
  shape(top, bottom, lift) {
    const p = this.mesh.geometry.attributes.position;
    for (let j = 0; j <= this.rows; j++) for (let i = 0; i <= this.cols; i++) {
      const s = -1 + (2 * i) / this.cols, [x, y1] = top(s), [x2, y2] = bottom(s), v = j / this.rows, X = x + (x2 - x) * v, Y = y1 + (y2 - y1) * v;
      p.setXYZ(j * (this.cols + 1) + i, X, Y, faceZ(X, Y) + lift);
    }
    p.needsUpdate = true;
  }
}

export function createFrog() {
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28, sheen: 0.4, sheenColor: new THREE.Color('#ffb0d0') });
  const plain = new THREE.MeshPhysicalMaterial({ color: PINK, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
  root.add(body); body.add(head); head.position.set(0, 1.06, 0.04);

  const torso = mesh(BODY_SDF, [[-1, -0.1, -0.7], [1, 1.4, 0.8]], 0.04, skin, (c, x, y, z, nz) => {
    spots([[0.72, 0.52, 0.12, 0.13], [-0.75, 0.42, 0.2, 0.1], [-0.68, 0.6, -0.08, 0.12]])(c, x, y, z);
    c.lerp(CREAM, smooth(0.15, 0.55, nz) * (1 - smooth(0.3, 0.42, Math.hypot(x, (y - 0.55) * 0.75))));
  });
  torso.name = 'gobek'; body.add(torso);
  const skull = mesh(HEAD_SDF, [[-0.95, -0.25, -0.65], [0.95, 1.05, 0.85]], 0.036, skin, (c, x, y, z, nz) => {
    spots([[0.03, 0.72, 0.2, 0.13], [-0.13, 0.62, 0.42, 0.075], [0.17, 0.62, 0.4, 0.09], [0.7, 0.42, 0.22, 0.1], [-0.72, 0.38, 0.2, 0.12]])(c, x, y, z);
    c.lerp(CREAM, smooth(0.1, -0.02, y - 0.05 * Math.cos(x * 3)) * smooth(-0.2, 0.3, nz));
  });
  skull.name = 'kafa'; head.add(skull);

  const feet = both((s) => { const m = mesh(FOOT_SDF, [[-0.36, -0.04, -0.2], [0.36, 0.2, 0.64]], 0.026, skin); const g = new THREE.Group(); g.position.set(s * 0.62, 0, 0.3); g.rotation.y = s * 0.42; m.name = 'ayak'; g.add(m); root.add(g); return g; });
  const arms = both((s) => { const m = mesh(armSdf(s), [[-0.42, -0.86, -0.18], [0.42, 0.18, 0.62]], 0.03, skin); const g = new THREE.Group(); g.position.set(s * 0.47, 0.9, 0.16); m.name = 'kol'; g.add(m); body.add(g); return g; });

  const white = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.12, clearcoat: 1 }), iris = new THREE.MeshPhysicalMaterial({ color: '#7a1f6b', roughness: 0.2, clearcoat: 1 }), black = new THREE.MeshPhysicalMaterial({ color: '#12060f', roughness: 0.08, clearcoat: 1 }), glint = new THREE.MeshBasicMaterial({ color: '#fff' });
  const sphere = new THREE.SphereGeometry(1, 40, 28), dot = (r, mat, x, y, z) => { const m = new THREE.Mesh(sphere, mat); m.scale.setScalar(r); m.position.set(x, y, z); return m; };
  const eyes = both((s) => {
    const g = new THREE.Group(); g.position.set(s * EYE[0], EYE[1], EYE[2]);
    const ballMesh = dot(0.228, white, 0, 0, 0); ballMesh.name = 'goz'; const look = new THREE.Group(); look.add(dot(0.155, iris, 0, 0, 0.098), dot(0.122, black, 0, 0, 0.142)); g.add(ballMesh, look);
    g.add(dot(0.036, glint, 0.05, 0.08, 0.246), dot(0.017, glint, -0.05, -0.045, 0.258));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.272, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), plain.clone()); lid.material.side = THREE.DoubleSide; g.add(lid);
    head.add(g); return { look, lid };
  });

  const flat = (color, extra) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, ...extra });
  const inside = new Patch(28, 8, flat('#5c0a30')), tongue = new Patch(20, 4, flat('#ff5b7f')), lip = new Patch(28, 1, flat('#a81a5c')); head.add(inside.mesh, tongue.mesh, lip.mesh);
  const cheeks = both((s) => { const p = new Patch(12, 12, flat('#ff2f7d', { transparent: true, opacity: 0.3, depthWrite: false })); const cx = s * 0.55, cy = 0.2; p.shape((a) => [cx + a * 0.105, cy + 0.085 * Math.sqrt(1 - a * a)], (a) => [cx + a * 0.105, cy - 0.085 * Math.sqrt(1 - a * a)], 0.006); head.add(p.mesh); return p.mesh; });
  for (const s of [-1, 1]) head.add(dot(0.018, flat('#a81a5c'), s * 0.07, 0.36, faceZ(s * 0.07, 0.36)));

  const sac = new THREE.Mesh(sphere, new THREE.MeshPhysicalMaterial({ color: CREAM, roughness: 0.25, clearcoat: 1 })); sac.position.set(0, -0.06, 0.36); head.add(sac);
  const shoot = new THREE.Group(), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1, 14).rotateX(Math.PI / 2).translate(0, 0, 0.5), new THREE.MeshPhysicalMaterial({ color: '#ff5b7f', roughness: 0.3, clearcoat: 1 })), tip = dot(0.085, rope.material, 0, 0, 1); shoot.add(rope, tip); shoot.visible = false;

  const gold = new THREE.MeshPhysicalMaterial({ color: '#ffc22e', metalness: 0.75, roughness: 0.25, clearcoat: 1 }), crown = new THREE.Group();
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.1, 32, 1, true), gold); band.material.side = THREE.DoubleSide; crown.add(band);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, c = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.17, 4), gold); c.position.set(Math.cos(a) * 0.19, 0.11, Math.sin(a) * 0.19); c.rotation.y = -a; crown.add(c, dot(0.028, i % 2 ? gold : new THREE.MeshPhysicalMaterial({ color: '#25c7b5', roughness: 0.1 }), Math.cos(a) * 0.195, 0.21, Math.sin(a) * 0.195)); }
  crown.position.set(0, 0.82, 0.06); crown.rotation.set(0.05, 0, -0.1); crown.visible = false; head.add(crown);

  const mouthWorld = new THREE.Vector3();
  return {
    root, crown, shoot, hit: [torso, skull, ...feet.map((f) => f.children[0]), ...arms.map((a) => a.children[0]), ...root.getObjectsByProperty('name', 'goz')],
    mouth() { return head.localToWorld(mouthWorld.set(0, 0.12, 0.66)); },
    apply(p, look) {
      root.position.set(p.x, p.y, p.z); root.rotation.set(p.rx, p.ry, p.rz);
      const sy = Math.max(0.5, 1 + p.squash), sx = 1 / Math.sqrt(sy); body.scale.set(sx, sy, sx); head.rotation.set(p.hx, p.hy + look.x * 0.22, p.hz); 
      eyes.forEach(({ look: l, lid }, i) => { l.rotation.set(-look.y * 0.45, look.x * 0.5, 0); lid.rotation.x = -1.2 + Math.min(1.03, Math.max(0, i ? p.lidR : p.lidL)) * 2.7; });
      arms.forEach((a, i) => { const s = i ? 1 : -1, up = i ? p.armR : p.armL, out = i ? p.outR : p.outL; a.rotation.set(-2.15 * up, 0, s * (0.75 * out + 0.12 * up)); });
      feet.forEach((f, i) => { f.rotation.x = -(i ? p.footR : p.footL) * 0.9; });
      const w = Math.max(0.05, p.width), open = Math.max(0, p.open), base = 0.17 + 0.03 * open, y = (s) => base + p.smile * 0.12 * s * s - 0.035 * p.smile, drop = (s) => Math.sqrt(Math.max(0, 1 - s * s)) * open * 0.36;
      const top = (s) => [s * w, y(s)], low = (s) => [s * w, y(s) - drop(s)];
      inside.mesh.visible = tongue.mesh.visible = open > 0.03; inside.shape(top, low, 0.006);
      tongue.shape((s) => [s * w * 0.62, y(s * 0.62) - drop(s * 0.62) * (0.58 + 0.3 * s * s)], (s) => [s * w * 0.62, y(s * 0.62) - drop(s * 0.62) * 0.97], 0.012);
      const thick = (s) => 0.016 * Math.sqrt(Math.max(0, 1 - s ** 6)); lip.shape((s) => [s * (w + 0.012), y(s) + thick(s)], (s) => [s * (w + 0.012), y(s) - thick(s)], 0.014);
      cheeks.forEach((c) => { c.material.opacity = 0.75 * Math.min(1, Math.max(0, p.blush)); });
      sac.scale.set(0.42, 0.34, 0.36).multiplyScalar(0.35 + 0.75 * Math.max(0, p.sac)); sac.visible = p.sac > 0.02;
    },
  };
}
