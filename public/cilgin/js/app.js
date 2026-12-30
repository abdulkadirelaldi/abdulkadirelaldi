import { Stage } from './stage.js';
import { Mover } from './moves.js';
import { Sound } from './audio.js';
import { play, GAMES } from './games/play.js';
import { icon } from './icons.js';
import * as G from './state.js';

const $ = (id) => document.getElementById(id), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const { state: s, first } = G.load(Date.now()); G.advance(s, Date.now());
const ROOMS = { salon: null, mutfak: 'tok', banyo: 'temiz', yatak: 'enerji', oyun: 'keyif' }, THOUGHT = { tok: ['Acıktım', 'mutfak'], temiz: ['Kirlendim', 'banyo'], enerji: ['Uykum var', 'yatak'], keyif: ['Oynayalım mı?', 'oyun'] };
let stage, sound = null, room = 'salon', busy = false, game = null, foam = 0, shower = 0, pet = null, near = 0, scrub = 0, zzz = 0, dressing = false;
const mover = new Mover(reduced), audio = () => { sound ??= new Sound(s.sessiz); sound.resume(); return sound; };
const act = (name, opt) => { if (s.uyku) return; mover.play(name, opt); audio()[{ gidikla: 'dokun', goz: 'dokun', hayir: 'olmaz' }[name] ?? name]?.(); };
const store = () => G.save(s);

function hud() {
  $('para').textContent = s.para; $('seviye').textContent = s.seviye; $('puan').style.setProperty('--d', s.puan / G.levelCost(s.seviye));
  for (const [r, n] of Object.entries(ROOMS)) { const b = $(`git-${r}`); b.setAttribute('aria-current', r === room ? 'page' : 'false'); if (n) { b.style.setProperty('--d', s[n] / 100); b.classList.toggle('acil', s[n] < 32); b.setAttribute('aria-label', `${b.dataset.ad}, yüzde ${Math.round(s[n])}`); } }
  const u = G.urgent(s), b = $('dusunce'); b.hidden = !u || s.uyku || busy || Boolean(game) || THOUGHT[u][1] === room; if (!b.hidden && b.dataset.n !== u) { b.dataset.n = u; b.innerHTML = `${icon(THOUGHT[u][1])}<span>${THOUGHT[u][0]}</span>`; }
}
function reward(coins) { if (!coins) return; audio().sevin(); note(`Seviye ${s.seviye}! +${coins} altın`); setTimeout(() => { if (!mover.busy) mover.play('kalp'); stage.burst('kalp', 8, stage.frog.headTop()); }, 500); }
let noteT; function note(text) { const n = $('not'); n.textContent = text; n.classList.add('on'); clearTimeout(noteT); noteT = setTimeout(() => n.classList.remove('on'), 2400); }

// ---- Odalar
const viewRoom = () => (s.uyku ? 'gece' : room);
async function go(to, silent) {
  if (busy) return; busy = true; if (!silent) audio().tik(); $('perde').classList.add('on'); sound?.su(false); shower = 0; stage.water = false; if (room === 'banyo') foam = 0; closeWear();
  await new Promise((ok) => setTimeout(ok, reduced ? 0 : 190)); const before = room; room = to; if (s.uyku && to !== 'yatak') s.uyku = false;
  try { await stage.setRoom(viewRoom()); } catch { room = before; await stage.setRoom(viewRoom()).catch(() => {}); note('Oda açılamadı. Bağlantını kontrol edip tekrar dene.'); }
  mover.action = null; mover.snap(ctx()); dock(); hud(); store(); $('perde').classList.remove('on'); busy = false; hud();
  if (!s.uyku && room === 'yatak' && s.enerji < 40) mover.play('esne');
}
const button = (id, ic, text) => `<button id="${id}" class="ana">${icon(ic)}${text}</button>`;
function dock() {
  const d = $('dok'); d.className = `dok-${room}`;
  if (room === 'salon') { d.innerHTML = button('op', 'kalp', 'Öp') + button('dans', 'nota', 'Dans') + button('giydir', 'aski', 'Giydir'); $('op').onclick = kiss; $('dans').onclick = () => { if (locked()) return; act('dans'); G.cuddle(s, 6); hud(); }; $('giydir').onclick = openWear; }
  if (room === 'mutfak') { d.innerHTML = '<div id="raf"></div>'; shelf(); }
  if (room === 'banyo') { d.innerHTML = `<button id="sabun" class="ana sabun">${icon('sunger')}Sabunla</button>` + button('dus', 'dus', 'Duş'); soap($('sabun')); $('dus').onclick = rinse; }
  if (room === 'yatak') { d.innerHTML = s.uyku ? button('uyan', 'gunes', 'Uyandır') : button('yat', 'yatak', 'Yatağa yatır'); if (s.uyku) $('uyan').onclick = wake; else $('yat').onclick = sleep; }
  if (room === 'oyun') { d.innerHTML = Object.entries(GAMES).map(([id, g]) => `<button class="oyun-kart" data-id="${id}"><img src="gorsel/oyun-${id}.webp" alt=""><span><b>${g.ad}</b>${g.tarif}</span></button>`).join(''); d.querySelectorAll('button').forEach((b) => { b.onclick = () => openGame(b.dataset.id); }); }
}

// ---- Salon
/** Selam, gıdıklanma gibi kısa hareketler yeni dokunuşla kesilebilir; öpme ve dans kesilmez. */
const locked = () => ['op', 'dans', 'ye'].includes(mover.action);
function kiss() { if (locked()) return; act('op'); const crown = G.kiss(s); setTimeout(() => stage.burst('kalp', 9, stage.frog.headTop()), 1150); if (crown) setTimeout(() => { wear(); audio().sevin(); note('Kurbağa öptün, tacı taktı!'); }, 2300); hud(); store(); }
const wear = () => { for (const [n, g] of Object.entries(stage.frog.wear)) g.visible = s.takili.includes(n); };
function openWear() { audio().tik(); dressing = true; const box = $('gardirop'); box.hidden = false; const draw = () => { $('askilar').innerHTML = Object.entries(G.WEAR).map(([id, w]) => { const own = s.kiyafet.includes(id), on = s.takili.includes(id); return `<button data-id="${id}" aria-pressed="${on}" ${!own && w.fiyat === null ? 'disabled' : ''}><img src="gorsel/giysi-${id}.webp" alt=""><b>${!own && w.fiyat === null ? 'Sürpriz' : w.ad}</b><span>${own ? (on ? 'Çıkar' : 'Giy') : w.fiyat === null ? 'Kilitli' : `<i class="altin"></i>${w.fiyat}`}</span></button>`; }).join('');
  box.querySelectorAll('[data-id]').forEach((b) => { b.onclick = () => { const id = b.dataset.id; if (s.kiyafet.includes(id)) { G.toggleWear(s, id); audio().tik(); } else if (G.buyWear(s, id)) { audio().para(); mover.play('kalp'); } else { audio().olmaz(); note(`${G.WEAR[id].fiyat - s.para} altın daha lazım. Oyun oynayınca kazanırsın.`); return; } wear(); hud(); store(); draw(); }; }); }; draw(); }
function closeWear() { dressing = false; $('gardirop').hidden = true; }

// ---- Mutfak: yiyecek sürüklenir ya da dokunulur
function shelf() {
  const r = $('raf'), x = r.scrollLeft; r.innerHTML = Object.entries(G.FOODS).map(([id, f]) => { const n = s.dolap[id] ?? 0; return `<button data-id="${id}" aria-label="${f.ad}"><img src="gorsel/${id}.webp" alt="" draggable="false"><span>${f.fiyat === 0 ? f.ad : n ? `${n} tane` : `<i class="altin"></i>${f.fiyat}`}</span></button>`; }).join(''); r.scrollLeft = x;
  r.querySelectorAll('button').forEach((b) => { b.onpointerdown = (e) => grab(e, b.dataset.id, b.firstChild); b.onclick = (e) => { if (e.detail === 0) serve(b.dataset.id, b.firstChild.getBoundingClientRect()); }; });
}
let eating = false;
function refuse(why) { act('hayir'); note(why === 'tok' ? 'Karnı tok.' : 'Altının yetmiyor. Elma her zaman bedava.'); }
function grab(e, id, im) {
  if (eating || e.button > 0) return; const x0 = e.clientX, y0 = e.clientY, touch = e.pointerType === 'touch'; let ghost = null, gone = false; const size = Math.max(84, stage.unit * 0.42);
  const lift = () => { const why = G.canFeed(s, id); if (why) { stop(); refuse(why); return false; } ghost = im.cloneNode(); ghost.className = 'elde'; ghost.style.width = `${size}px`; document.body.append(ghost); im.style.opacity = 0.25; audio().tik(); return true; };
  const move = (m) => { if (gone) return; const dx = m.clientX - x0, dy = m.clientY - y0; if (!ghost) { if (touch && Math.abs(dx) > 12 && Math.abs(dx) > -dy * 1.2) { stop(); return; } if (Math.hypot(dx, dy) < 9) return; if (!lift()) return; } m.preventDefault(); const y = m.clientY - (touch ? 34 : 0); ghost.style.translate = `${m.clientX - size / 2}px ${y - size / 2}px`; const p = stage.screen(stage.frog.mouth()), d = Math.hypot(p.x - m.clientX, p.y - y) / stage.unit; near = Math.max(0, Math.min(1, 1.6 - d * 1.3)); stage.lookAtScreen(m.clientX, y); ghost.dataset.d = d; };
  const up = (m) => { if (gone) return; const g = ghost; stop(true); if (!g) { if (m.type === 'pointerup' && Math.hypot(m.clientX - x0, m.clientY - y0) < 10) serve(id, im.getBoundingClientRect()); return; } im.style.opacity = ''; if (Number(g.dataset.d) < 0.62) bite(g, id); else { near = 0; g.animate({ opacity: 0, scale: 0.5 }, 180).onfinish = () => g.remove(); } };
  const stop = () => { gone = true; removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); if (ghost === null) near = 0; }, cancel = () => { if (gone) return; stop(); near = 0; ghost?.remove(); im.style.opacity = ''; };
  addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', cancel);
}
async function serve(id, r) { if (eating) return; const why = G.canFeed(s, id); if (why) return refuse(why); const size = Math.max(84, stage.unit * 0.42), g = new Image(); g.src = `gorsel/${id}.webp`; g.className = 'elde'; g.style.width = `${size}px`; document.body.append(g); eating = true; const p = stage.screen(stage.frog.mouth()), a = `${r.left + r.width / 2 - size / 2}px ${r.top}px`, b = `${p.x - size / 2}px ${p.y - size / 2}px`; g.style.translate = b; near = 1; stage.lookAtScreen(p.x, p.y + 40); audio().tik(); await g.animate([{ translate: a, scale: 0.6 }, { translate: b, scale: 1 }], { duration: 460, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished.catch(() => {}); eating = false; bite(g, id); }
const CRUMB = { elma: '#f3e9c0', cilek: '#e2354a', muz: '#fff0b0', karpuz: '#ee4056', kurabiye: '#b97a3c', pizza: '#e0a04a', dondurma: '#ffb3cd', pasta: '#f0c98a' };
async function bite(g, id) {
  eating = true; const p = stage.screen(stage.frog.mouth()), w = g.getBoundingClientRect().width; g.style.translate = `${p.x - w / 2}px ${p.y - w / 2}px`; const r = G.feed(s, id); if (r.hata) { g.remove(); eating = false; near = 0; return refuse(r.hata); }
  act('ye'); near = 0; for (let i = 0; i < 3; i++) { stage.burst('kirinti', 5, stage.frog.mouth(), CRUMB[id]); g.animate([{ scale: 1 - i * 0.28 }, { scale: 0.72 - i * 0.28 }], { duration: 130, fill: 'forwards' }); await new Promise((ok) => setTimeout(ok, 270)); } g.remove(); stage.look.x = stage.look.y = 0; eating = false; if (room === 'mutfak') shelf(); hud(); store(); reward(r.odul);
}

// ---- Banyo
function soap(b) {
  b.onpointerdown = (e) => { e.preventDefault(); if (shower > 0) return; const g = document.createElement('div'); g.className = 'elde sunger'; g.innerHTML = icon('sunger'); document.body.append(g); audio().tik(); let lx = e.clientX, ly = e.clientY; const put = (m) => { g.style.translate = `${m.clientX - 42}px ${m.clientY - 60}px`; }; put(e);
    const move = (m) => { m.preventDefault(); put(m); if (!stage.pick(m.clientX, m.clientY - 20)) return; const d = Math.hypot(m.clientX - lx, m.clientY - ly) / stage.unit; lx = m.clientX; ly = m.clientY; const old = foam; foam = Math.min(1, foam + Math.min(d, 0.3) * 0.13); scrub = 0.35; if (Math.floor(old * 14) !== Math.floor(foam * 14)) { audio().kopuk(); stage.burst('balon', 1, stage.frog.chest()); } if (old < 1 && foam === 1) note('Tam köpüklendi. Şimdi duş!'); };
    const up = () => { g.remove(); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); }; addEventListener('pointermove', move, { passive: false }); addEventListener('pointerup', up); addEventListener('pointercancel', up); };
  b.onclick = (e) => { if (e.detail !== 0) return; foam = Math.min(1, foam + 0.34); scrub = 1; audio().kopuk(); }; // klavye
}
function rinse() { if (shower > 0) return; if (foam < 0.35 && s.temiz < 90) { note('Önce süngeri üstünde gezdir.'); audio().olmaz(); return; } shower = 3.2; stage.water = true; audio().su(true); }
function rinsed() { stage.water = false; sound?.su(false); foam = 0; act('silkelen'); const c = G.wash(s); stage.burst('kalp', 5, stage.frog.headTop()); setTimeout(() => reward(c), 900); stage.frog.skin.userData.dirt.value = 0; hud(); store(); }

// ---- Yatak odası
function sleep() { if (busy || (mover.action === 'esne' && mover.opt.done)) return; if (s.enerji > 95) { act('hayir'); note('Uykusu yok, enerjisi dolu.'); return; } mover.play('esne', { done: () => { if (room !== 'yatak' || busy) return; s.uyku = true; audio().uyku(); go('yatak', true); } }); }
async function wake() { if (busy) return; s.uyku = false; await go('yatak'); act('selam'); }

// ---- Oyun odası
async function openGame(id) { if (busy || game) return; if (s.enerji < 8) { act('esne'); note('Çok uykusu var. Önce uyusun.'); return; } audio().tik(); game = play(id, $('oyun-ekrani'), audio); hud(); const coins = await game.promise; game = null; if (coins !== null) { const c = G.finishGame(s, coins); mover.play('zipla'); audio().para(); note(`+${coins} altın`); if (c) setTimeout(() => reward(c), 1400); store(); } hud(); }

// ---- Kurbağaya dokunma
function touches(c) {
  c.onpointerdown = (e) => { audio(); if (busy || s.uyku || dressing) { if (dressing) closeWear(); return; } const h = stage.pick(e.clientX, e.clientY); stage.lookAtScreen(e.clientX, e.clientY); pet = { h, x: e.clientX, y: e.clientY, way: 0, dx: 0, on: false }; c.setPointerCapture(e.pointerId); };
  c.onpointermove = (e) => { if (busy || s.uyku) return; if (pet || e.pointerType === 'mouse') stage.lookAtScreen(e.clientX, e.clientY); if (!pet) return; const d = Math.hypot(e.clientX - pet.x, e.clientY - pet.y) / stage.unit; if (d > 0.02 && stage.pick(e.clientX, e.clientY)) { pet.way += d; const p = stage.screen(stage.frog.headTop()); pet.dx = Math.max(-1, Math.min(1, (e.clientX - p.x) / (stage.unit * 0.6))); if (pet.way > 0.25) { if (!pet.on) audio().dokun(); pet.on = true; } if (pet.on && Math.random() < d * 1.2) { stage.burst('kalp', 1, stage.frog.headTop()); G.cuddle(s, 0.6); } } pet.x = e.clientX; pet.y = e.clientY; };
  const up = () => { const p = pet; pet = null; setTimeout(() => { if (!pet) stage.look.x = stage.look.y = 0; }, 900); if (!p?.h || p.on || locked() || mover.action === 'esne' || (mover.busy && mover.t < 0.35) || eating) { if (p?.on) { hud(); store(); } return; } if (p.h.name === 'goz') act('goz', { side: p.h.side }); else if (p.h.name === 'ayak' && room !== 'banyo' && room !== 'mutfak') act('zipla'); else if (p.h.name === 'kafa') act('selam'); else act('gidikla'); G.cuddle(s, 1); hud(); };
  c.onpointerup = up; c.onpointercancel = () => { pet = null; };
}

const ctx = () => ({ room, sleep: s.uyku, tired: s.enerji < 30, sad: s.tok < 25 || s.keyif < 20 || s.temiz < 15, pet: pet?.on ? { x: pet.dx } : null, near, scrub: scrub > 0 || shower > 0.2 });
let last = 0, clock = 0, tick = 0, slow = 0, shown = 0;
function loop(now) {
  const real = (now - last) / 1000; last = now; const dt = Math.min(0.05, real); clock += dt; scrub = Math.max(0, scrub - dt);
  if (shower > 0) { const w = Math.min(0.3, real); shower -= w; if (shower < 2) foam = Math.max(0, foam - w * 0.75); if (shower <= 0) rinsed(); }
  if (s.uyku && (zzz -= dt) < 0) { zzz = 2.4; $('zz').animate([{ opacity: 0, translate: '0 0', scale: 0.6 }, { opacity: 1, offset: 0.3 }, { opacity: 0, translate: '46px -90px', scale: 1.3 }], { duration: 2200, easing: 'ease-out' }); const p = stage.screen(stage.frog.headTop()); $('zz').style.left = `${p.x + 60}px`; $('zz').style.top = `${p.y - 30}px`; }
  tick += dt; if (tick > 1) { tick = 0; const was = s.enerji; G.advance(s, Date.now()); if (s.uyku && was < 100 && s.enerji >= 100) note('Uykusunu aldı. Uyandırabilirsin.'); stage.frog.skin.userData.dirt.value = Math.max(0, 1 - s.temiz / 45); hud(); }
  if (!game) { const p = mover.step(dt, ctx()); stage.update(dt, clock, p, foam); if (!$('dusunce').hidden) { const h = stage.screen(stage.frog.headTop()); $('dusunce').style.opacity = locked() ? 0 : 1; $('dusunce').style.translate = `calc(${h.x}px - 50%) calc(${Math.max(h.y, 170)}px - 100% - 14px)`; } }
  // Yavaş telefonda çözünürlük düşürülür
  if (real < 0.25 && !game) { shown++; slow += real > 1 / 38 ? 1 : 0; if (shown >= 90) { if (slow > 50 && stage.maxDpr > 1) { stage.maxDpr = Math.max(1, stage.maxDpr - 0.35); stage.size = null; } shown = slow = 0; } }
  requestAnimationFrame(loop);
}

async function start() {
  for (const r of Object.keys(ROOMS)) $(`git-${r}`).onclick = () => { if (r !== room) go(r); };
  $('ses').onclick = () => { s.sessiz = !s.sessiz; audio().muted = s.sessiz; mute(); store(); }; const mute = () => { $('ses').innerHTML = icon(s.sessiz ? 'sessiz' : 'ses'); $('ses').setAttribute('aria-label', s.sessiz ? 'Sesi aç' : 'Sesi kapat'); }; mute(); $('gardirop-kapat').onclick = () => { audio().tik(); closeWear(); };
  stage = new Stage($('sahne'));
  // Telefon arka planda ekran belleğini geri alabilir; kayıtla birlikte yeniden açılır.
  $('sahne').addEventListener('webglcontextlost', () => { store(); setTimeout(() => location.reload(), document.hidden ? 0 : 400); });
  stage.resize(); if (s.uyku) room = 'yatak'; await Promise.all([stage.init('model/cilgin.bin'), stage.setRoom(viewRoom())]); wear(); stage.frog.skin.userData.dirt.value = Math.max(0, 1 - s.temiz / 45); touches($('sahne')); $('dusunce').onclick = () => go(THOUGHT[$('dusunce').dataset.n][1]);
  mover.snap(ctx()); dock(); hud(); $('yukleniyor').remove(); document.body.classList.add('hazir'); requestAnimationFrame((t) => { last = t; loop(t); }); if (!s.uyku) mover.play('selam'); if (first) store();
  stage.preload(['mutfak', 'banyo', 'yatak', 'oyun', 'gece']);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { G.advance(s, Date.now()); store(); sound?.ctx.suspend(); } else sound?.resume(); }); addEventListener('pagehide', () => { G.advance(s, Date.now()); store(); });
}
start().catch((e) => { console.error(e); $('yukleniyor').textContent = 'Çılgın gelemedi. Sayfayı yenile.'; });
