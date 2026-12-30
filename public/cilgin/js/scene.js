// Gölet sahnesi: ışık, su, nilüfer yaprakları, sinek ve parçacıklar.
import * as THREE from '../vendor/three.module.min.js';
import { createFrog } from './frog.js';

const mat = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...extra });
const shadow = (m) => { m.castShadow = m.receiveShadow = true; return m; };

function environment(renderer) {
  const s = new THREE.Scene(), g = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 c=mix(vec3(.55,.40,.46),vec3(.75,.93,.92),smoothstep(-.3,.5,p.y));c+=vec3(3.)*smoothstep(.93,.97,dot(p,normalize(vec3(-.5,.7,.6))));c+=vec3(1.1,.7,.85)*smoothstep(.9,.96,dot(p,normalize(vec3(.8,.3,.4))));gl_FragColor=vec4(c,1.);}' }));
  s.add(g); const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.02).texture; pm.dispose(); return t;
}
function pad(r, color) {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, 0.2, Math.PI * 2 - 0.2, false); s.lineTo(0, 0);
  const m = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.05, bevelThickness: 0.03, bevelSegments: 4, curveSegments: 64 }), mat(color, { roughness: 0.45 }))); m.rotation.x = -Math.PI / 2; return m;
}
function lotus(scale) {
  const g = new THREE.Group(), geo = new THREE.SphereGeometry(1, 16, 12), outer = mat('#ffd9ea'), inner = mat('#fff3f8');
  [[9, 0.95, 0.3], [8, 0.6, 0.24], [6, 0.28, 0.18]].forEach(([n, tilt, r], k) => { for (let i = 0; i < n; i++) { const h = new THREE.Group(), p = shadow(new THREE.Mesh(geo, k ? inner : outer)); p.scale.set(0.12, 0.3, 0.035); p.position.y = 0.26; h.rotation.set(0, (i / n) * 6.283 + k * 0.4, 0); const q = new THREE.Group(); q.position.z = r * 0.35; q.rotation.x = tilt; q.add(p); h.add(q); g.add(h); } });
  const c = new THREE.Mesh(geo, mat('#ffc22e')); c.scale.setScalar(0.09); c.position.y = 0.1; g.add(c); g.scale.setScalar(scale); return g;
}
function shape2d(kind) {
  const s = new THREE.Shape();
  if (kind === 'kalp') { s.moveTo(0, -0.9); s.bezierCurveTo(-1.5, 0.1, -0.9, 1.1, 0, 0.45); s.bezierCurveTo(0.9, 1.1, 1.5, 0.1, 0, -0.9); } else for (let i = 0; i <= 10; i++) { const a = (i / 10) * 6.283 + Math.PI / 2, r = i % 2 ? 0.45 : 1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  return new THREE.ExtrudeGeometry(s, { depth: 0.2, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 3 }).center();
}

export class Pond {
  constructor(canvas) {
    const r = (this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }));
    r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.canvas = canvas; this.maxDpr = 2; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#a9e4dc'); this.scene.fog = new THREE.Fog('#a9e4dc', 9, 22); this.scene.environment = environment(r); this.scene.environmentIntensity = 0.55;
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60); this.ray = new THREE.Raycaster();
    const sun = new THREE.DirectionalLight('#fff4e4', 2.5); sun.position.set(-3, 6, 4.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 3.4, bottom: -2 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
    this.scene.add(sun, new THREE.HemisphereLight('#f2fffc', '#e08fb0', 1.15));
    this.#pond(); this.frog = createFrog(); this.frog.root.position.y = 0; const holder = new THREE.Group(); holder.add(this.frog.root); this.scene.add(holder, this.frog.shoot);
    this.#fly(); this.bits = []; this.geos = { kalp: shape2d('kalp'), yildiz: shape2d('yildiz') };
    this.mats = { kalp: mat('#ff2f6d', { roughness: 0.25 }), yildiz: mat('#ffcf33', { roughness: 0.25 }) };
    this.stars = new THREE.Group(); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(this.geos.yildiz, this.mats.yildiz); m.scale.setScalar(0.085); this.stars.add(m); } this.stars.visible = false; this.scene.add(this.stars);
    this.look = { x: 0, y: 0 }; this.tongue = null;
  }
  #pond() {
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform float t;void main(){float d=length(w.xz-vec2(0.,.1));float ring=smoothstep(.55,1.,sin(d*7.-t*1.6))*smoothstep(4.5,1.8,d)*.22;
      float a=sin(w.x*2.1+sin(w.z*1.7+t*.6)*1.4+t*.4)*sin(w.z*3.3-t*.5+sin(w.x*1.3)*1.2);float sp=smoothstep(.82,.98,a)*.30;
      vec3 c=mix(vec3(.05,.45,.45),vec3(.12,.60,.57),smoothstep(-6.,3.,w.z));c+=ring+sp;c=mix(c,vec3(.663,.894,.863),smoothstep(-3.,-13.,w.z));gl_FragColor=vec4(c,1.);}` }));
    this.water.rotation.x = -Math.PI / 2; this.water.position.set(0, -0.12, -4); this.scene.add(this.water);
    const main = pad(1.72, '#4fb35a'); main.rotation.z = 2.4; main.position.y = -0.075; this.scene.add(main); this.pads = [main];
    for (const [x, z, r, rot, c] of [[-2.7, -1.6, 0.85, 0.4, '#3fa455'], [2.8, -2.4, 1.05, 2, '#59b85f'], [-4.6, -4.4, 1.2, 3, '#46a857'], [1.2, -5.6, 0.9, 1, '#46a857'], [2.35, 1.35, 0.5, 4, '#59b85f'], [-2.1, 1.75, 0.4, 5, '#3fa455']]) { const p = pad(r, c); p.position.set(x, -0.1, z); p.rotation.z = rot; this.scene.add(p); this.pads.push(p); }
    for (const [x, z, s] of [[-2.55, -1.5, 1.35], [3.1, -2.6, 1.6], [2.35, 1.3, 0.75], [-4.7, -4.6, 1.7]]) { const l = lotus(s); l.position.set(x, 0, z); this.scene.add(l); }
    this.reeds = new THREE.Group(); const stem = mat('#3c8f4f'), brown = mat('#7a4a2b');
    for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, h = 2.4 + ((i * 37) % 10) / 5, g = new THREE.Group(), s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.035, h, 6).translate(0, h / 2, 0), stem); g.add(s); if (i % 3 === 0) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 4, 10), brown); b.position.y = h - 0.15; g.add(b); } g.position.set(side * (2.6 + ((i * 53) % 24) / 8), -0.12, -5.2 - ((i * 29) % 17) / 6); g.rotation.z = -side * 0.05 * ((i % 5) - 1); this.reeds.add(g); }
    this.scene.add(this.reeds);
  }
  #fly() {
    const g = (this.fly = new THREE.Group()), s = new THREE.SphereGeometry(1, 16, 12), dark = mat('#2b2a4a', { roughness: 0.3 }), b = new THREE.Mesh(s, dark); b.scale.set(0.06, 0.06, 0.085); g.add(b);
    for (const k of [-1, 1]) { const e = new THREE.Mesh(s, mat('#ff4d4d', { roughness: 0.2 })); e.scale.setScalar(0.032); e.position.set(k * 0.035, 0.025, 0.07); g.add(e); }
    this.wings = [-1, 1].map((k) => { const h = new THREE.Group(), w = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.65 })); w.scale.set(0.095, 0.008, 0.05); w.position.x = k * 0.09; h.add(w); h.position.y = 0.05; g.add(h); return h; });
    g.scale.setScalar(1.35); g.visible = false; this.scene.add(g);
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, this.maxDpr), key = `${w}x${h}x${dpr}`; if (key === this.size || !h) return;
    this.size = key; this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); const a = w / h, t = Math.tan((15 * Math.PI) / 180);
    const dist = Math.max((h < 860 ? 2.02 : 1.8) / t, 1.22 / t / a); this.camera.aspect = a; this.camera.position.set(0, 1.55 + dist * 0.12, dist); this.camera.lookAt(0, a > 0.8 ? 1.16 : 1.02, 0); this.camera.updateProjectionMatrix();
  }
  /** Ekran noktasındaki parçanın adını döner: kafa, gobek, ayak, kol, goz, sinek. */
  pick(x, y) {
    const r = this.canvas.getBoundingClientRect(), v = new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    if (this.fly.visible) { const f = this.fly.position.clone().project(this.camera); if (Math.hypot((f.x - v.x) * r.width, (f.y - v.y) * r.height) / 2 < 46) return { name: 'sinek' }; }
    this.ray.setFromCamera(v, this.camera); const hit = this.ray.intersectObjects(this.frog.hit, false)[0]; return hit ? { name: hit.object.name, point: hit.point } : null;
  }
  burst(kind, n, from) {
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(this.geos[kind], this.mats[kind]); m.position.copy(from).add(new THREE.Vector3((Math.random() - 0.5) * 0.7, Math.random() * 0.3, 0.25)); const size = 0.05 + Math.random() * 0.07; m.scale.setScalar(0.001); this.scene.add(m); this.bits.push({ m, size, t: -i * 0.05, life: 1.6 + Math.random() * 0.6, vx: (Math.random() - 0.5) * 0.9, vy: 0.8 + Math.random() * 0.7, w: Math.random() * 6 }); }
  }
  headTop() { return new THREE.Vector3(0, 1.95, 0.3).add(this.frog.root.position); }
  strike(done) { this.tongue = { t: 0, target: this.fly.position.clone(), done, hit: false }; }

  update(dt, clock, pose, { flyOn, stars }) {
    this.water.material.uniforms.t.value = clock; this.reeds.children.forEach((g, i) => { g.rotation.x = 0.025 * Math.sin(clock * 0.8 + i); });
    let lx = this.look.x, ly = this.look.y;
    this.fly.visible = flyOn;
    if (flyOn) {
      if (!this.tongue) this.fly.position.set(Math.sin(clock * 1.3) * 0.85, 1.75 + Math.sin(clock * 2.3) * 0.45, 1.15 + Math.cos(clock * 1.1) * 0.25);
      this.fly.rotation.y = Math.cos(clock * 1.3) * 1.1; this.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * (0.3 + 0.7 * Math.sin(clock * 90)); }); lx = this.fly.position.x * 0.9; ly = (this.fly.position.y - 1.6) * 0.9;
    }
    this.eye ??= { x: 0, y: 0 }; const k = 1 - Math.exp(-dt * 9); this.eye.x += (lx - this.eye.x) * k; this.eye.y += (ly - this.eye.y) * k;
    this.frog.apply(pose, this.eye);
    const s = this.tongue, { shoot } = this.frog; shoot.visible = Boolean(s);
    if (s) {
      s.t += dt; const out = Math.min(1, s.t / 0.11), back = Math.max(0, (s.t - 0.17) / 0.14), len = Math.max(0.01, out * (1 - back)), m = this.frog.mouth(), d = s.target.clone().sub(m);
      shoot.position.copy(m); shoot.lookAt(s.target); const L = d.length() * len; shoot.children[0].scale.z = L; shoot.children[1].position.z = L; if (s.t > 0.11) this.fly.position.copy(m).addScaledVector(d, len);
      if (back >= 1) { this.tongue = null; s.done(); }
    }
    this.stars.visible = stars; if (stars) { this.stars.position.copy(this.headTop()).add({ x: 0, y: 0.18, z: -0.25 }); this.stars.children.forEach((m, i) => { const a = clock * 4 + (i / 5) * 6.283; m.position.set(Math.cos(a) * 0.6, Math.sin(a * 2) * 0.05, Math.sin(a) * 0.35); m.rotation.y = a; }); }
    this.bits = this.bits.filter((b) => { b.t += dt; if (b.t < 0) return true; const u = b.t / b.life; b.m.position.x += (b.vx * (1 - u) + Math.sin(b.t * 5 + b.w) * 0.25) * dt; b.m.position.y += b.vy * (1 - u * 0.6) * dt; b.m.rotation.y = Math.sin(b.t * 3 + b.w) * 0.7; b.m.scale.setScalar(b.size * Math.min(1, u * 8) * Math.min(1, (1 - u) * 4) + 1e-4); if (u < 1) return true; this.scene.remove(b.m); return false; });
    this.resize(); this.renderer.render(this.scene, this.camera);
  }
}
