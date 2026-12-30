// Sahne: önceden çizilmiş oda görüntüsü + canlı kurbağa + odanın öndeki eşyaları.
import * as THREE from '../vendor/three.module.min.js';
import { createFrog } from './frog.js';
import { CAMERA, PLATE, frame } from './view.js';

const LIGHT = {
  salon: { key: ['#fff0da', 2.3, -2.4, 5, 5], rim: ['#ffd9a0', 2.6, -2.5, 3, -4], env: 0.62, sky: ['#fff6ea', '#b98a66'], shade: 0.4, wall: -1.45 },
  mutfak: { key: ['#fff0da', 2.2, -2.2, 5, 5], rim: ['#ffe2b0', 2.6, -2.8, 3, -4], env: 0.62, sky: ['#fff6ea', '#c9a378'], shade: 0 },
  banyo: { key: ['#fff8ee', 2.3, -2, 5, 5], rim: ['#d9fff6', 2.4, -2.8, 3.4, -4], env: 0.72, sky: ['#f4fffc', '#8fb8b2'], shade: 0 },
  yatak: { key: ['#ffe6cc', 2.3, -3.6, 4.4, 4], rim: ['#ffc999', 2.2, -4, 2.6, -2.5], env: 0.6, sky: ['#fff0e6', '#b98f80'], shade: 0.4, wall: -0.16 },
  oyun: { key: ['#ffead6', 2.1, -1.6, 5.4, 5], rim: ['#ff6fb0', 3.4, 0.4, 3.4, -4], env: 0.55, sky: ['#f3e2ff', '#8a5a6a'], shade: 0.42, wall: -1.6 },
  gece: { key: ['#a9b6ff', 1.5, -3.4, 4.6, 3], rim: ['#ffae66', 2.6, 3, 2, -1.6], env: 0.3, sky: ['#8c9ae0', '#5a4a7a'], shade: 0 },
};
const raw = (map, transparent) => new THREE.ShaderMaterial({ uniforms: { map: { value: map }, uvs: { value: new THREE.Vector2(1, 1) }, dim: { value: 1 } }, depthTest: false, depthWrite: false, transparent, toneMapped: false,
  vertexShader: 'varying vec2 u;uniform vec2 uvs;void main(){u=.5+.5*position.xy*uvs;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D map;uniform float dim;void main(){vec4 c=texture2D(map,u);gl_FragColor=vec4(c.rgb*dim,c.a);}' });

export class Stage {
  constructor(canvas) {
    this.canvas = canvas; const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; this.maxDpr = 2;
    const s = (this.scene = new THREE.Scene()); this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40); const quad = new THREE.PlaneGeometry(2, 2), blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; this.blank = blank;
    this.bg = new THREE.Mesh(quad, raw(blank, false)); this.fg = new THREE.Mesh(quad, raw(blank, true)); this.bg.renderOrder = -10; this.fg.renderOrder = 50; for (const q of [this.bg, this.fg]) { q.frustumCulled = false; s.add(q); }
    this.key = new THREE.DirectionalLight(); this.key.castShadow = true; this.key.shadow.mapSize.set(1024, 1024); Object.assign(this.key.shadow.camera, { left: -1.7, right: 1.7, top: 2.2, bottom: -1.7, near: 1, far: 14 }); this.key.shadow.normalBias = 0.025; this.key.shadow.radius = 5; this.key.target.position.y = 1.1; this.rim = new THREE.DirectionalLight(); this.rim.target.position.y = 1.3; s.add(this.key, this.key.target, this.rim, this.rim.target);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 6).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 })); this.floor.receiveShadow = true; this.floor.position.y = 0.032; s.add(this.floor);
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(30,8,4,1)'); g.addColorStop(0.5, 'rgba(30,8,4,.45)'); g.addColorStop(1, 'rgba(30,8,4,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const bt = new THREE.CanvasTexture(c);
    const blob = (w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bt, transparent: true, depthWrite: false, toneMapped: false })); m.position.y = 0.036; m.renderOrder = -5; s.add(m); return m; }; this.blobs = [blob(0.62, 0.72), blob(0.62, 0.72), blob(1.7, 1.15)]; this.pillow = blob(1.5, 0.95); this.pillow.visible = false; this.pillow.rotation.x = 0.75; this.pillow.position.set(0, 1.0, -1.72);
    this.pm = new THREE.PMREMGenerator(r); this.envs = {}; this.tex = {}; this.bits = []; this.eye = { x: 0, y: 0 }; this.look = { x: 0, y: 0 }; const sg = new THREE.SphereGeometry(1, 10, 8); this.dropGeo = new THREE.CapsuleGeometry(0.008, 0.07, 3, 6); this.geo = { kirinti: sg, balon: sg, kalp: heart(), z: null }; this.water = false;
    this.mats = { balon: new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 }), kalp: new THREE.MeshPhysicalMaterial({ color: '#ff2f6d', roughness: 0.2, clearcoat: 1 }), damla: new THREE.MeshBasicMaterial({ color: '#d8fbff', transparent: true, opacity: 0.6 }) };
  }
  async init(url) { this.frog = await createFrog(url); this.scene.add(this.frog.root); }
  #env(name) {
    if (this.envs[name]) return this.envs[name]; const [top, low] = LIGHT[name].sky, s = new THREE.Scene(); s.background = new THREE.Color(low).multiplyScalar(0.55);
    const p = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    p(top, 11, -4.4, 5.2, 3, 1.9, 2.6); p(LIGHT[name].rim[0], 4.5, 5.2, 2.6, 1.2, 0.9, 4); p(top, 1.6, 0, 6, -2, 6, 4); p(LIGHT[name].rim[0], 3, -4, 2, -5, 3, 3); return (this.envs[name] = this.pm.fromScene(s, 0.03).texture);
  }
  async #load(room) { const { plate } = this.view, key = `${room}-${plate}`; this.tex[key] ??= (async () => { const one = async (u) => { const t = await new THREE.TextureLoader().loadAsync(u); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }; const front = ['mutfak', 'banyo', 'gece'].includes(room); const [b, f] = await Promise.all([one(`gorsel/${key}.webp`), front ? one(`gorsel/${key}-on.webp`) : this.blank]); return { b, f }; })(); try { return await this.tex[key]; } catch (e) { delete this.tex[key]; throw e; } }
  preload(rooms) { return rooms.reduce((p, r) => p.then(() => this.#load(r)).catch(() => {}), Promise.resolve()); }
  async setRoom(room) {
    this.resize(); const t = await this.#load(room), L = LIGHT[room]; this.room = room; this.bg.material.uniforms.map.value = t.b; this.fg.material.uniforms.map.value = t.f; this.fg.visible = t.f !== this.blank;
    for (const [l, d] of [[this.key, L.key], [this.rim, L.rim]]) { l.color.set(d[0]); l.intensity = d[1]; l.position.set(d[2], d[3], d[4]); } this.scene.environment = this.#env(room); this.scene.environmentIntensity = L.env; this.floor.visible = L.shade > 0; this.floor.material.opacity = L.shade; this.floor.position.z = 3 + (L.wall ?? 0); this.blobs.forEach((b) => { b.visible = L.shade > 0; }); this.pillow.visible = room === 'gece'; this.pillow.material.opacity = 0.55;
    this.bits.forEach((b) => this.scene.remove(b.m)); this.bits = []; this.water = false; this.size = null; this.resize();
  }
  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, this.maxDpr), key = `${w}x${h}x${dpr}x${this.room}`; if (key === this.size || !h || !w) return; this.size = key;
    this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); const f = frame(w / h), c = CAMERA[this.room === 'gece' ? 'gece' : 'gunduz'], old = this.view?.plate; this.view = f; this.cam.fov = (2 * Math.atan(f.v) * 180) / Math.PI; this.cam.aspect = w / h; this.cam.position.set(...c.at); this.cam.lookAt(...c.to); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    const P = PLATE[f.plate]; for (const q of [this.bg, this.fg]) q.material.uniforms.uvs.value.set(f.h / P.h, f.v / P.v); if (this.room && old && old !== f.plate) this.setRoom(this.room).catch(() => {});
  }
  /** Dünya noktası → ekran pikseli */
  screen(v) { const p = v.clone().project(this.cam), r = this.canvas.getBoundingClientRect(); return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height }; }
  /** Bir metrenin ekrandaki boyu (kurbağanın bulunduğu derinlikte) */
  get unit() { const a = this.screen(new THREE.Vector3(0, 1, 0)), b = this.screen(new THREE.Vector3(0, 2, 0)); return a.y - b.y; }
  /** Dokunulan yer: goz, kafa, govde, ayak */
  pick(x, y) {
    const b = this.frog.bone, u = this.unit, at = (n, dx, dy) => { const v = b[n].getWorldPosition(new THREE.Vector3()); v.x += dx; v.y += dy; const p = this.screen(v); return Math.hypot(p.x - x, p.y - y) / u; };
    for (const s of [-1, 1]) if (at('kafa', s * 0.44, 0.53) < 0.2) return { name: 'goz', side: s }; if (at('kafa', 0, 0.28) < 0.52) return { name: 'kafa' }; if (at('bel', 0, 0) < 0.36 || at('gogus', 0, 0) < 0.3) return { name: 'govde' }; for (const k of ['L', 'R']) if (at('ayak' + k, 0, 0) < 0.36 || at('diz' + k, 0, 0) < 0.2) return { name: 'ayak' }; return null;
  }
  lookAtScreen(x, y) { const e = this.screen(this.frog.headTop()), u = this.unit; this.look.x = Math.max(-1, Math.min(1, (x - e.x) / u)); this.look.y = Math.max(-1, Math.min(1, -(y - e.y - 0.5 * u) / u)); }
  burst(kind, n, from, color) { for (let i = 0; i < n; i++) { const mat = color ? new THREE.MeshStandardMaterial({ color, roughness: 0.7 }) : this.mats[kind], m = new THREE.Mesh(this.geo[kind], mat); m.position.copy(from).add(new THREE.Vector3((Math.random() - 0.5) * 0.35, (Math.random() - 0.5) * 0.15, 0.08)); m.scale.setScalar(1e-3); this.scene.add(m); const crumb = kind === 'kirinti'; this.bits.push({ m, own: Boolean(color), size: crumb ? 0.012 + Math.random() * 0.014 : 0.035 + Math.random() * 0.05, t: -i * (crumb ? 0.03 : 0.07), life: crumb ? 0.7 : 1.7 + Math.random() * 0.6, vx: (Math.random() - 0.5) * (crumb ? 0.9 : 0.6), vy: crumb ? 0.5 : 0.45 + Math.random() * 0.4, g: crumb ? 3.2 : 0, w: Math.random() * 6 }); } }
  update(dt, clock, pose, foam) {
    const k = 1 - Math.exp(-dt * 10); this.eye.x += (this.look.x - this.eye.x) * k; this.eye.y += (this.look.y - this.eye.y) * k; this.frog.apply(pose, this.eye.x, this.eye.y); this.frog.washUp(dt, foam);
    const b = this.frog.bone; if (this.blobs[0].visible) ['L', 'R'].forEach((s, i) => { const v = b['ayak' + s].getWorldPosition(new THREE.Vector3()), o = this.blobs[i]; o.position.x = v.x + (i ? 0.02 : -0.02); o.position.z = v.z + 0.13; o.material.opacity = 0.62 * Math.max(0, 1 - (v.y - 0.12) * 3.2); }); this.blobs[2].position.set(pose.x, 0.034, pose.z + 0.03); this.blobs[2].material.opacity = 0.3 * Math.max(0.2, 1 - pose.y * 1.6);
    if (this.water) for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(this.dropGeo, this.mats.damla); m.position.set((Math.random() - 0.5) * 0.36, 2.98, (Math.random() - 0.5) * 0.3); this.scene.add(m); this.bits.push({ m, rain: true, vx: m.position.x * 0.9, vy: -3.2 - Math.random(), end: Math.abs(m.position.x) < 0.42 ? 2.05 + Math.random() * 0.3 : 0.9, t: 0 }); }
    this.bits = this.bits.filter((q) => { q.t += dt; const p = q.m.position; if (q.rain) { q.vy -= 5 * dt; p.y += q.vy * dt; p.x += q.vx * dt; if (p.y < q.end && !q.hit) { q.hit = true; q.vy = 0.7 * Math.random(); q.vx = (Math.random() - 0.5) * 2.4; } if (p.y > 0.95 && q.t < 1.4) return true; this.scene.remove(q.m); return false; }
      if (q.t < 0) return true; const u = q.t / q.life; q.vy -= q.g * dt; p.x += (q.vx * (1 - u) + (q.g ? 0 : Math.sin(q.t * 3 + q.w) * 0.12)) * dt; p.y += q.vy * dt; q.m.rotation.y = Math.sin(q.t * 2.4 + q.w) * 0.6; q.m.scale.setScalar(q.size * Math.min(1, u * 8) * Math.min(1, (1 - u) * 5) + 1e-4); if (u < 1) return true; this.scene.remove(q.m); if (q.own) q.m.material.dispose(); return false; });
    this.resize(); this.r.render(this.scene, this.cam);
  }
}
function heart() { const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.9, 1.1, 0, 0.45); s.bezierCurveTo(0.9, 1.1, 1.5, 0.1, 0, -0.9); return new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelSize: 0.18, bevelThickness: 0.18, bevelSegments: 5 }).center(); }
