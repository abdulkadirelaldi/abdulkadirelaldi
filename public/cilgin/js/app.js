import { Pond } from './scene.js';
import { Sound, audioMode } from './audio.js';
import { Microphone } from './voice.js';
import { ACTIONS, targetPose, springStep } from './actions.js';
import { LINES, pick } from './lines.js';

const $ = (id) => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const s = { action: null, t: 0, clock: 0, pokes: [], kisses: 0, flies: 0, fly: false, flyT: 0, talk: null, muted: false, idle: 0, blink: 2, line: '', bubble: 0 };
let pond, sound = null, mic = null;
const spring = {};

function say(key) { s.line = pick(LINES[key], s.line); $('bubble').textContent = s.line; $('bubble').classList.add('on'); s.bubble = 4.2; }
/** Tarayıcı sesi ancak dokunuşla başlatır. */
function audio() { if (!sound) { sound = new Sound(); sound.muted = s.muted; } sound.resume(); return sound; }

function act(name, line = name) {
  if (s.action === 'dans' && name !== 'dans') sound?.susDans();
  s.action = name; s.t = 0; s.idle = 0; if (line) say(line);
  audio()[name]?.();
}

function touch(name) {
  if (name === 'sinek') return catchFly();
  if (s.talk) return;
  if (name === 'kafa') {
    s.pokes = [...s.pokes.filter((t) => s.clock - t < 3), s.clock];
    if (s.pokes.length >= 4) { s.pokes = []; act('sersem'); } else act('dokun');
  } else if (name === 'gobek') act('gidikla');
  else if (name === 'ayak') act('zipla');
  else if (name === 'kol') act('zipla', 'kol');
  else if (name === 'goz') act('goz');
}

function kiss() {
  if (s.talk) return;
  s.kisses++; const crowned = s.kisses === 3; act('op', null);
  setTimeout(() => { pond.burst('kalp', 14, pond.headTop()); say(crowned ? 'tac' : 'op'); if (crowned) { pond.frog.crown.visible = true; sound.tac(); pond.burst('yildiz', 12, pond.headTop()); } }, 900);
}
function callFly() { if (s.fly) return catchFly(); s.fly = true; s.flyT = 0; s.idle = 0; audio().buzz(true); say('sinek'); }
function catchFly() {
  if (!s.fly || pond.tongue) return;
  audio().dil(); sound.buzz(false);
  pond.strike(() => { s.fly = false; s.flies++; $('count').textContent = s.flies; $('score').hidden = false; act(s.flies % 5 === 0 ? 'gegir' : 'yut'); });
}

async function toggleMic() {
  audio(); mic ??= new Microphone(sound.ctx, repeat, (on) => { $('mic-label').textContent = on ? 'Duyuyorum' : 'Dinliyorum'; });
  if (mic.on) { mic.stop(); audioMode('playback'); } else {
    $('mic').disabled = true;
    try { audioMode('play-and-record'); await mic.start(); sound.resume(); say('dinle'); } catch (e) { console.warn('Mikrofon açılamadı:', e.name); mic.stop(); audioMode('playback'); say('mikrofonYok'); }
    $('mic').disabled = false;
  }
  $('mic').setAttribute('aria-pressed', String(mic.on)); $('mic-label').textContent = mic.on ? 'Dinliyorum' : 'Konuş';
}
async function repeat(data) {
  if (s.action === 'dans') sound.susDans();
  mic.paused = true; s.action = null; s.idle = 0; s.bubble = 0; s.talk = sound.repeat(data); $('mic-label').textContent = 'Konuşuyor';
  await s.talk.done; s.talk = null;
  setTimeout(() => { mic.paused = false; if (mic.on) $('mic-label').textContent = 'Dinliyorum'; }, 250); // kendi sesini duymasın
}

function bindTouch() {
  let down = null; const c = $('stage');
  const lookAt = (e) => { const r = c.getBoundingClientRect(); pond.look = { x: ((e.clientX - r.left) / r.width) * 2 - 1, y: 0.55 - ((e.clientY - r.top) / r.height) * 2 + 0.2 }; s.lookT = 2.5; };
  c.addEventListener('pointerdown', (e) => { audio(); c.setPointerCapture(e.pointerId); lookAt(e); const h = pond.pick(e.clientX, e.clientY); down = { x: e.clientX, y: e.clientY, path: 0, name: h?.name, next: 60 }; });
  c.addEventListener('pointermove', (e) => {
    lookAt(e); if (!down) return;
    down.path += Math.hypot(e.clientX - down.x, e.clientY - down.y); down.x = e.clientX; down.y = e.clientY;
    if (down.path > down.next && !s.talk && ['kafa', 'goz'].includes(pond.pick(e.clientX, e.clientY)?.name)) { down.next = down.path + 260; if (s.action !== 'sev' || s.t > 1) { act('sev'); pond.burst('kalp', 4, pond.headTop()); } }
  });
  c.addEventListener('pointerup', () => { if (down?.name && down.path < 14) touch(down.name); down = null; });
  c.addEventListener('pointercancel', () => { down = null; });
}

function frame(dt) {
  s.clock += dt; s.t += dt; s.idle += dt; s.blink -= dt; s.lookT = (s.lookT ?? 0) - dt;
  if (s.action && s.t >= ACTIONS[s.action].time) s.action = null;
  if (s.lookT < 0) pond.look = { x: 0.35 * Math.sin(s.clock * 0.5), y: 0.12 * Math.sin(s.clock * 0.8) };
  if (s.fly) { s.flyT += dt; if (s.flyT > 9) catchFly(); }
  if (s.idle > 14 && !s.action && !s.talk && !s.fly && !mic?.on && sound) act('virakla');
  if ((s.bubble -= dt) < 0) $('bubble').classList.remove('on');
  const p = targetPose(s.action, s.t, reduced ? 0 : s.clock);
  if (s.talk) { const l = s.talk.level(); p.open = l * 0.95; p.hx -= l * 0.12; p.squash += l * 0.05; p.width = 0.4; p.armL = 0.35 + 0.2 * Math.sin(s.clock * 6); p.armR = 0.35 - 0.2 * Math.sin(s.clock * 6); } else if (mic?.on && !s.action) { p.armR = 0.98; p.outR = 0.55; p.hz = -0.16; p.open = 0.05; }
  if (s.fly && !s.action) { p.open = pond.tongue ? 0.5 : 0.12; p.width = pond.tongue ? 0.25 : 0.46; }
  if (s.blink < 0.13) { p.lidL = p.lidR = 1; if (s.blink < 0) s.blink = 1.8 + Math.random() * 3; }
  springStep(spring, p, dt); const pose = Object.fromEntries(Object.entries(spring).map(([k, v]) => [k, v.v]));
  pond.update(dt, s.clock, pose, { flyOn: s.fly, stars: s.action === 'sersem' });
}

try {
  pond = new Pond($('stage')); bindTouch();
  $('mic').addEventListener('click', toggleMic); $('fly').addEventListener('click', callFly); $('kiss').addEventListener('click', kiss);
  $('dance').addEventListener('click', () => { if (s.talk) return; if (s.action === 'dans') { s.action = null; sound.susDans(); } else act('dans'); });
  $('mute').addEventListener('click', () => { s.muted = !s.muted; if (sound) sound.muted = s.muted; $('mute').textContent = s.muted ? 'Sesi aç' : 'Sesi kapat'; });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (mic?.on) toggleMic(); sound?.ctx.suspend(); } else sound?.resume(); });
  let last = performance.now(), slow = 0;
  pond.renderer.setAnimationLoop((now) => {
    const raw = now - last; last = now; frame(Math.min(0.05, raw / 1000));
    slow = raw > 26 && raw < 200 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && pond.maxDpr > 1) { pond.maxDpr -= 0.5; slow = 0; }
  });
  $('loading').remove(); setTimeout(() => { if (!s.line) say('selam'); }, 600);
} catch (e) { console.error(e); $('loading').textContent = 'Çılgın bu tarayıcıda açılamadı. Güncel Chrome ya da Safari ile dene.'; }
