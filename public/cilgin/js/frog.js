// Çılgın: tek parça derili model, kemikler, gözler ve aksesuarlar.
import * as THREE from '../vendor/three.module.min.js';
import { JOINTS, EYE } from './skeleton.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SIDES = [[-1, 'L'], [1, 'R']];
const REST = Object.fromEntries(JOINTS.map(([n, , ...p]) => [n, V(...p)]));

/** Dinlenme pozu. h*: bileğin yeri, w*: elin dönüşü, f*: ayağın yeri. */
export const POSE = {
  x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, dip: 0.05, hipX: 0, hipZ: 0, bend: 0, lean: 0, turn: 0, hx: 0, hy: 0, hz: 0,
  hLx: -0.44, hLy: 0.92, hLz: 0.12, hRx: 0.44, hRy: 0.92, hRz: 0.12, wLx: 0, wLz: 0.25, wRx: 0, wRz: -0.25,
  fLx: -0.24, fLy: 0.12, fLz: 0, fRx: 0.24, fRy: 0.12, fRz: 0, open: 0, lidL: 0.2, lidR: 0.2, low: 0.3, breath: 0, puff: 0,
};

const HASH = 'float hh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}';
function skinMaterial() {
  const m = new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.12, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color('#ff9cc8') });
  m.userData.dirt = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.dirt = m.userData.dirt;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 paint;varying vec4 vPaint;varying vec3 vRest;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaint=paint;vRest=position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vPaint;varying vec3 vRest;uniform float dirt;float gDark;float gIn;float gBelly;${HASH}`)
      .replace('#include <color_fragment>', `float fw=max(fwidth(vPaint.x),.02);gDark=smoothstep(-fw,fw,vPaint.x);gBelly=smoothstep(-.45,.75,vPaint.y);gIn=smoothstep(-.1,.35,vPaint.z);
        float n1=vn(vRest*9.),n2=vn(vRest*70.);
        vec3 pink=mix(vec3(.80,.045,.25),vec3(.93,.10,.36),smoothstep(.2,.8,n1));pink=mix(pink,vec3(.60,.018,.22),smoothstep(1.5,.6,vRest.y)*.35);
        vec3 col=mix(pink,vec3(1.,.44,.40),gBelly);col*=.90+.2*n2;
        col=mix(col,vec3(.040,.004,.016)*(.7+.7*n1),gDark);col=mix(col,vec3(.30,.008,.035),gIn);
        float dd=dirt*smoothstep(.50,.62,vn(vRest*6.+4.));col=mix(col,vec3(.16,.09,.04),dd*.85);
        diffuseColor.rgb=col*mix(.42,1.,vPaint.w);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(.44,.36,gBelly),.2,gDark);roughnessFactor=mix(roughnessFactor,.85,dirt*smoothstep(.50,.62,vn(vRest*6.+4.)));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {vec3 q=vRest*150.;vec3 b=vec3(vn(q),vn(q+31.),vn(q+77.))-.5;normal=normalize(normal+b*mix(.16,.05,gDark));}`)
      .replace('#include <clearcoat_normal_fragment_maps>', '')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 g=vRest*230.;vec3 c=floor(g);float r=hh(c);vec3 dir=normalize(vec3(hh(c+3.),hh(c+7.),hh(c+11.))-.5);float tw=pow(max(0.,dot(normalize(normalize(vViewPosition)+vec3(-.3,.5,.3)),dir)),24.);
        totalEmissiveRadiance+=vec3(1.,.72,.86)*step(.5,r)*smoothstep(.6,.1,length(fract(g)-.5))*tw*2.2*(1.-gDark)*(1.-gBelly*.55)*(1.-gIn);}`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat=mix(.30,1.,gDark)*mix(1.,.12,gIn);material.clearcoatRoughness=mix(.38,.07,gDark);material.sheenColor*=(1.-gDark)*(1.-gIn);');
  };
  return m;
}

function decode(buf) {
  const [n, m] = new Uint32Array(buf, 0, 2); let at = 8; const take = (T, len) => { const a = new T(buf, at, len); at += Math.ceil((len * T.BYTES_PER_ELEMENT) / 4) * 4; return a; };
  const raw = take(Uint16Array, n * 3), pos = new Float32Array(n * 3); for (let i = 0; i < pos.length; i++) pos[i] = (raw[i] / 65535) * 4 - 1.3;
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(take(Int8Array, n * 4), 4, true)); g.setAttribute('paint', new THREE.BufferAttribute(take(Int8Array, n * 4), 4, true));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(take(Uint8Array, n * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(take(Uint16Array, m), 1)); return g;
}

/** Göz: kutbu öne bakan küre, renk kutuptan uzaklığa göre. */
function eyeTexture() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 512; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 512);
  for (const [s, k] of [[0, '#020304'], [0.062, '#020304'], [0.07, '#22343a'], [0.1, '#50696c'], [0.127, '#1b2a30'], [0.137, '#0c1518'], [0.146, '#62cbb8'], [0.21, '#aef5e4'], [0.31, '#74e0cb'], [0.46, '#35a897'], [1, '#1a6b62']]) g.addColorStop(s, k);
  x.fillStyle = g; x.fillRect(0, 0, 4, 512); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const phys = (color, extra) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1, ...extra });

export async function createFrog(url) {
  const geo = decode(await (await fetch(url)).arrayBuffer()), root = new THREE.Group(), bone = {}, list = [];
  for (const [n, up, ...p] of JOINTS) { const b = new THREE.Bone(); b.name = n; bone[n] = b; list.push(b); const q = up < 0 ? [0, 0, 0] : JOINTS[up].slice(2); b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); (up < 0 ? root : list[up]).add(b); }
  const skin = skinMaterial(), mesh = new THREE.SkinnedMesh(geo, skin); mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = true; root.updateMatrixWorld(true); root.add(mesh); mesh.bind(new THREE.Skeleton(list));

  const kafa = new THREE.Group(); kafa.position.copy(REST.kafa).negate(); bone.kafa.add(kafa); // kafa içindeki parçalar dünya ölçüsüyle yazılır
  const dark = phys('#2a0716', { roughness: 0.22 }), ballGeo = new THREE.SphereGeometry(1, 48, 32), eyeMat = new THREE.MeshPhysicalMaterial({ map: eyeTexture(), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }), white = new THREE.MeshBasicMaterial({ color: '#fff' });
  const eyeGeo = ballGeo.clone().rotateX(Math.PI / 2);
  const eyes = SIDES.map(([s]) => {
    const g = new THREE.Group(); g.position.set(s * EYE[0], EYE[1], EYE[2] + 0.028); g.rotation.set(-0.02, s * 0.16, 0); g.scale.set(1.04, 0.97, 0.98); kafa.add(g);
    const eye = new THREE.Mesh(eyeGeo, eyeMat); eye.scale.setScalar(0.226); g.add(eye);
    const glint = new THREE.Mesh(ballGeo, white); glint.scale.setScalar(0.021); g.add(glint);
    const cap = (r, a) => new THREE.SphereGeometry(r, 48, 20, 0, Math.PI * 2, 0, a);
    const upper = new THREE.Group(), um = new THREE.Mesh(cap(0.244, Math.PI * 0.5), dark); um.material.side = THREE.DoubleSide; upper.add(um);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 12, 64).rotateX(Math.PI / 2), dark); upper.add(rim);
    // Dış köşedeki iki kirpik
    for (const [k, len, a] of [[0, 0.17, 0.62], [1, 0.13, 0.86]]) {
      const p = V(Math.sin(a) * 0.236 * s + s * 0.01, 0.004, Math.cos(a) * 0.236), d = V(s * (0.9 + k * 0.2), 0.36 - k * 0.38, 0.32).normalize(), up = V(0, 1, 0);
      const curve = new THREE.QuadraticBezierCurve3(p, p.clone().addScaledVector(d, len * 0.6), p.clone().addScaledVector(d, len).addScaledVector(up, 0.045)), t = new THREE.TubeGeometry(curve, 12, 0.019, 10), v = t.attributes.position;
      for (let i = 0; i <= 12; i++) { const c = curve.getPoint(i / 12), w = Math.sqrt(1 - (i / 12) ** 2) + 0.02; for (let j = 0; j <= 10; j++) { const q = i * 11 + j; v.setXYZ(q, c.x + (v.getX(q) - c.x) * w, c.y + (v.getY(q) - c.y) * w, c.z + (v.getZ(q) - c.z) * w); } }
      t.computeVertexNormals(); upper.add(new THREE.Mesh(t, dark));
    }
    const lower = new THREE.Group(); lower.add(new THREE.Mesh(cap(0.241, Math.PI * 0.5), dark)); const lr = new THREE.Mesh(new THREE.TorusGeometry(0.238, 0.011, 12, 64).rotateX(Math.PI / 2), dark); lower.add(lr);
    g.add(upper, lower); return { g, eye, glint, upper, lower, s };
  });

  const cene = new THREE.Group(); cene.position.copy(REST.cene).negate(); bone.cene.add(cene);
  const tongueMat = phys('#e0445f', { roughness: 0.38 }), tongue = new THREE.Mesh(ballGeo, tongueMat); tongue.scale.set(0.25, 0.045, 0.2); tongue.position.set(0, 1.79, 0.26); tongue.rotation.x = 0.1; cene.add(tongue);
  const shoot = new THREE.Group(), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1, 14).rotateX(Math.PI / 2).translate(0, 0, 0.5), tongueMat), tip = new THREE.Mesh(ballGeo, tongueMat); tip.scale.setScalar(0.07); tip.position.z = 1; shoot.add(rope, tip); shoot.visible = false;

  // Aksesuarlar
  const wear = {}, put = (name, g, parent = kafa) => { g.traverse((o) => { o.castShadow = true; }); g.visible = false; parent.add(g); wear[name] = g; return g; };
  {
    const gold = phys('#e8a92c', { metalness: 0.65, roughness: 0.22 }), ruby = phys('#c2124f', { roughness: 0.05 }), g = put('tac', new THREE.Group());
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.155, 0.07, 48, 1, true), gold); gold.side = THREE.DoubleSide; g.add(band);
    for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283, c = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.15, 12), gold); c.position.set(Math.sin(a) * 0.165, 0.09, Math.cos(a) * 0.165); g.add(c); const b = new THREE.Mesh(ballGeo, i % 2 ? gold : ruby); b.scale.setScalar(0.022); b.position.set(Math.sin(a) * 0.168, 0.17, Math.cos(a) * 0.168); g.add(b); }
    g.position.set(0, 2.32, 0.05); g.rotation.set(-0.08, 0, -0.08); g.scale.setScalar(1.12);
  }
  {
    const pinkM = phys('#ff4f96', { roughness: 0.4, clearcoat: 0.4 }), g = put('fiyonk', new THREE.Group());
    for (const s of [-1, 1]) { const a = new THREE.Mesh(ballGeo, pinkM); a.scale.set(0.13, 0.085, 0.045); a.position.set(s * 0.12, 0.02, 0); a.rotation.z = s * 0.35; g.add(a); const t = new THREE.Mesh(ballGeo, pinkM); t.scale.set(0.09, 0.035, 0.02); t.position.set(s * 0.07, -0.07, 0.01); t.rotation.z = s * -0.9; g.add(t); }
    const k = new THREE.Mesh(ballGeo, pinkM); k.scale.setScalar(0.048); g.add(k); g.position.set(0.07, 2.24, 0.2); g.rotation.set(-0.35, 0.1, -0.12); g.scale.setScalar(1.05);
  }
  {
    const frame = phys('#f4d7e1', { roughness: 0.15 }), glass = new THREE.MeshPhysicalMaterial({ color: '#ff4f8f', roughness: 0.05, transparent: true, opacity: 0.28, clearcoat: 1, envMapIntensity: 2 }), g = put('gozluk', new THREE.Group());
    for (const s of [-1, 1]) { const h = new THREE.Shape(); h.moveTo(0, -0.95); h.bezierCurveTo(-1.6, 0.05, -0.95, 1.1, 0, 0.5); h.bezierCurveTo(0.95, 1.1, 1.6, 0.05, 0, -0.95); const pts = h.getPoints(40).map((p) => V(p.x * 0.27, p.y * 0.27, 0)); const r = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.slice(0, -1), true), 90, 0.02, 10, true), frame), l = new THREE.Mesh(new THREE.ShapeGeometry(h, 24), glass); l.scale.setScalar(0.27); const o = new THREE.Group(); o.add(r, l); o.position.set(s * 0.44, 2.2, 0.49); o.rotation.y = s * 0.14; g.add(o); }
    const br = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.3, 4, 10).rotateZ(Math.PI / 2), frame); br.position.set(0, 2.24, 0.51); g.add(br);
  }
  {
    const red = phys('#c81e3a', { roughness: 0.75, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#ff8a9a') }), fur = phys('#fff6f2', { roughness: 0.95, clearcoat: 0, sheen: 1 }), g = put('bere', new THREE.Group());
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.27, 40, 24, 0, 6.2832, 0, Math.PI / 2), red); c.scale.y = 0.95; g.add(c); const b = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.052, 16, 60).rotateX(Math.PI / 2), fur); g.add(b); const p = new THREE.Mesh(ballGeo, fur); p.scale.setScalar(0.085); p.position.y = 0.3; g.add(p); g.position.set(0, 2.2, 0.0); g.rotation.set(-0.12, 0, 0.06);
  }
  {
    const wool = phys('#22a596', { roughness: 0.9, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color('#b4fff0') }), g = put('atki', new THREE.Group(), bone.boyun); g.position.copy(REST.boyun).negate();
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.06, 18, 48).rotateX(Math.PI / 2 + 0.1), wool); r.position.set(0, 1.56, 0.015); g.add(r); const t = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.26, 6, 16), wool); t.scale.z = 0.5; t.position.set(0.08, 1.38, 0.18); t.rotation.set(-0.12, 0, 0.12); g.add(t);
  }

  // Köpük: banyoda gövdeye ve kafaya yapışan baloncuklar
  const foamMat = phys('#ffffff', { roughness: 0.35, clearcoat: 0.6 }), foam = [], spots = [['kafa', 0.1, 2.27, 0.1, 0.12], ['kafa', -0.12, 2.26, 0.12, 0.1], ['kafa', 0, 2.36, 0.05, 0.11], ['kafa', 0.3, 2.42, 0.02, 0.1], ['kafa', -0.36, 2.46, 0.04, 0.09], ['gogus', 0.12, 1.42, 0.1, 0.09], ['gogus', -0.1, 1.34, 0.13, 0.08], ['bel', 0.08, 1.14, 0.18, 0.09], ['bel', -0.12, 1.06, 0.16, 0.1], ['omuzL', -0.28, 1.36, 0.05, 0.07], ['omuzR', 0.3, 1.36, 0.05, 0.07], ['kafa', 0.52, 1.98, 0.2, 0.06], ['kafa', -0.5, 1.98, 0.22, 0.06]];
  for (const [b, x, y, z, r] of spots) { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(ballGeo, foamMat), a = i * 2.4, q = i ? r * 0.75 : 0; m.scale.setScalar(r * (i ? 0.45 + ((i * 7) % 5) * 0.07 : 0.7)); m.position.set(Math.cos(a) * q, Math.sin(a) * q * 0.7, Math.sin(a * 1.7) * q * 0.6); g.add(m); } g.position.set(x, y, z).sub(REST[b]); g.scale.setScalar(0); bone[b].add(g); foam.push({ g, v: 0 }); }

  root.traverse((o) => { if (o.isMesh && o !== mesh) { o.castShadow = true; o.frustumCulled = false; } });

  // ---- İki kemikli ters kinematik
  const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qp = new THREE.Quaternion(), tmp = V(), a1 = V(), a2 = V();
  function limb(up, mid, end, target, pole) {
    const A = bone[up], B = bone[mid], r1 = REST[mid].clone().sub(REST[up]), r2 = REST[end].clone().sub(REST[mid]), l1 = r1.length(), l2 = r2.length();
    A.parent.updateWorldMatrix(true, false); root.updateWorldMatrix(true, false);
    const inv = root.matrixWorld.clone().invert(), s = A.getWorldPosition(V()).applyMatrix4(inv); qp.setFromRotationMatrix(inv.multiply(A.parent.matrixWorld)); // kökün uzayında çözülür
    const d = tmp.copy(target).sub(s), len = Math.min(l1 + l2 - 0.002, Math.max(Math.abs(l1 - l2) + 0.02, d.length())); d.normalize();
    const cos = (l1 * l1 + len * len - l2 * l2) / (2 * l1 * len), side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    a1.copy(d).multiplyScalar(cos).addScaledVector(side, Math.sqrt(Math.max(0, 1 - cos * cos))).normalize(); const knee = s.clone().addScaledVector(a1, l1), hand = s.clone().addScaledVector(d, len); a2.copy(hand).sub(knee).normalize();
    q1.setFromUnitVectors(r1.normalize(), a1); A.quaternion.copy(qp).invert().multiply(q1); q2.setFromUnitVectors(r2.normalize(), a2); B.quaternion.copy(q1).invert().multiply(q2); return q2;
  }

  const look = { x: 0, y: 0 }, e = new THREE.Euler();
  return {
    root, bone, wear, shoot, mesh, foam, skin,
    mouth: (v = V()) => cene.localToWorld(v.set(0, 1.84, 0.5)), headTop: (v = V()) => kafa.localToWorld(v.set(0, 2.5, 0.1)), chest: (v = V()) => bone.gogus.localToWorld(v.set(0, 0, 0.2)),
    apply(p, lx, ly) {
      look.x = lx; look.y = ly;
      root.position.set(p.x, p.y, p.z); root.rotation.set(p.rx, p.ry, p.rz);
      bone.kalca.position.set(REST.kalca.x + p.hipX, REST.kalca.y - p.dip, REST.kalca.z); bone.kalca.rotation.set(0, p.turn * 0.4, p.hipZ);
      bone.bel.rotation.set(p.bend * 0.5, p.turn * 0.3, p.lean * 0.5 - p.hipZ * 0.6); bone.gogus.rotation.set(p.bend * 0.5, p.turn * 0.3, p.lean * 0.5 - p.hipZ * 0.4);
      const br = 1 + p.breath * 0.02; bone.bel.scale.set(br + p.puff * 0.12, 1, br + p.puff * 0.2); bone.gogus.scale.set(1 / (1 + p.puff * 0.12), 1, 1 / (1 + p.puff * 0.2));
      bone.boyun.rotation.set(p.hx * 0.4 - p.bend * 0.4, (p.hy + lx * 0.18) * 0.4, p.hz * 0.4); bone.kafa.rotation.set(p.hx * 0.6 - p.bend * 0.4 - ly * 0.1, (p.hy + lx * 0.18) * 0.6, p.hz * 0.6);
      bone.cene.rotation.x = Math.max(-0.02, p.open) * 0.62; tongue.position.y = 1.775 + 0.045 * Math.min(1, p.open * 3);
      for (const [s, k] of SIDES) {
        const hq = limb('omuz' + k, 'dirsek' + k, 'bilek' + k, V(p[`h${k}x`] + p.x * 0, p[`h${k}y`], p[`h${k}z`]), V(s * 0.75, -0.45, -0.6));
        bone['bilek' + k].quaternion.setFromEuler(e.set(p[`w${k}x`], 0, p[`w${k}z`])); void hq;
        const fq = limb('uyluk' + k, 'diz' + k, 'ayak' + k, V(p[`f${k}x`], p[`f${k}y`], p[`f${k}z`]), V(s * 0.42, 0.05, 1)).clone();
        bone['ayak' + k].quaternion.copy(fq.invert()).multiply(q1.setFromEuler(e.set(Math.max(0, p[`f${k}y`] - 0.12) * 1.6, s * 0.3, 0))); // ayak yere paralel kalır
      }
      for (const { eye, glint, upper, lower, s } of eyes) {
        const lid = s < 0 ? p.lidL : p.lidR, ry = lx * 0.42 - s * 0.1, rx = -ly * 0.34; eye.rotation.set(rx, ry, 0);
        glint.position.set(Math.sin(ry) * 0.226 - 0.012, -Math.sin(rx) * 0.226 + 0.042, 0.228).setLength(0.227); glint.visible = lid < 0.72;
        upper.rotation.set(-0.86 + lid * 1.42, 0, s * -0.16 * (1 - lid)); lower.rotation.set(Math.PI + 0.82 - (lid > 0.8 ? 0.1 : 0) - p.low * 0.45, 0, s * 0.05);
      }
    },
    washUp(dt, n) { foam.forEach((f, i) => { const t = i < n * foam.length ? 1 : 0; f.v += (t - f.v) * Math.min(1, dt * 7); f.g.scale.setScalar(Math.max(1e-4, f.v)); }); },
  };
}
