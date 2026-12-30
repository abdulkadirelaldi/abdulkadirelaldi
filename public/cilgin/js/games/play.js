// Üç küçük oyunun ekranı. start(kök, ses) → { promise: ödül | null, close() }
import { FOODS } from '../state.js';
import { shuffle, matches, isValid, swapped, near, board, collapse, hint, scramble, slide, solved, movable, REWARD } from './logic.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
const img = (f) => { const i = el('img'); i.src = `gorsel/${f}.webp`; i.alt = ''; i.draggable = false; return i; };
export const GAMES = { ucle: { ad: 'Meyve Üçle', tarif: 'Üç aynısını yan yana getir' }, esbul: { ad: 'Eş Bul', tarif: 'Kartların eşini hatırla' }, kaydir: { ad: 'Resim Bulmaca', tarif: 'Parçaları yerine kaydır' } };

export function play(id, root, sound) {
  let alive = true, finish; const promise = new Promise((ok) => { finish = ok; });
  root.replaceChildren(); const head = el('div', 'oyun-ust'), name = el('h2', '', GAMES[id].ad), info = el('span', 'sayac'), x = el('button', 'yuvarlak', ''); x.setAttribute('aria-label', 'Oyundan çık'); x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'; head.append(name, info, x); const area = el('div', `alan ${id}`); root.append(head, area); root.hidden = false;
  const end = (v) => { if (!alive) return; alive = false; root.hidden = true; root.replaceChildren(); finish(v); }; x.onclick = () => end(null);
  const win = async (coins, line) => { sound().sevin(); const p = el('div', 'sonuc'); p.append(el('b', '', line), el('span', 'odul', `+${coins}`)); const b = el('button', 'ana', 'Topla'); b.onclick = () => end(coins); p.append(b); area.append(p); b.focus({ preventScroll: true }); };
  ({ esbul, ucle, kaydir })[id]({ area, info, win, sound, alive: () => alive }); return { promise, close: () => end(null) };
}

function esbul({ area, info, win, sound, alive }) {
  const kinds = shuffle(Object.keys(FOODS)), cards = shuffle([...kinds, ...kinds]); let open = [], left = kinds.length, moves = 0, lock = false; const show = () => { info.textContent = `${moves} hamle`; }; show();
  cards.forEach((f, i) => { const b = el('button', 'kart'), inner = el('span', 'ic'), on = el('span', 'on'), back = el('span', 'arka'); on.append(img(f)); inner.append(back, on); b.append(inner); b.setAttribute('aria-label', `Kapalı kart ${i + 1}`);
    b.onclick = async () => { if (lock || b.classList.contains('acik')) return; sound().tik(); b.classList.add('acik'); b.setAttribute('aria-label', FOODS[f].ad); open.push({ b, f, i }); if (open.length < 2) return; moves++; show(); const [a, c] = open; open = []; lock = true;
      if (a.f === c.f) { await wait(380); sound().para(); a.b.classList.add('tamam'); c.b.classList.add('tamam'); if (--left === 0 && alive()) { await wait(450); if (alive()) win(REWARD.esbul(moves), `${moves} hamlede bitti`); } } else { await wait(780); for (const q of [a, c]) { q.b.classList.remove('acik'); q.b.setAttribute('aria-label', `Kapalı kart ${q.i + 1}`); } } lock = false; }; area.append(b); });
}

function ucle({ area, info, win, sound, alive }) {
  const W = 6, H = 7, KINDS = ['cilek', 'muz', 'karpuz', 'elma', 'kurabiye']; let g = board(W, H, KINDS.length), moves = 18, score = 0, sel = null, lock = false, drag = null; const cells = [], show = () => { info.textContent = `${moves} hamle · ${score} puan`; }; show();
  const paint = (i) => { const c = cells[i]; c.firstChild.src = `gorsel/${KINDS[g[i]]}.webp`; c.setAttribute('aria-label', `${FOODS[KINDS[g[i]]].ad}, satır ${Math.floor(i / W) + 1}, sütun ${(i % W) + 1}`); };
  const pick = (i) => { if (sel !== null) cells[sel].classList.remove('secili'); sel = i; if (i !== null) cells[i].classList.add('secili'); };
  const step = () => cells[0].getBoundingClientRect().width + parseFloat(getComputedStyle(area).columnGap || 0);
  const glide = (i, dx, dy, ms) => cells[i].firstChild.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.3,.7,.3,1.08)' }).finished.catch(() => {});
  async function swap(a, b) {
    pick(null); if (lock || !near(a, b, W)) return; lock = true; const s = step(), dx = ((b % W) - (a % W)) * s, dy = (Math.floor(b / W) - Math.floor(a / W)) * s, ok = isValid(g, W, a, b);
    g = swapped(g, a, b); paint(a); paint(b); await Promise.all([glide(a, dx, dy, 170), glide(b, -dx, -dy, 170)]); if (!alive()) return;
    if (!ok) { g = swapped(g, a, b); paint(a); paint(b); sound().olmaz(); await Promise.all([glide(a, dx, dy, 170), glide(b, -dx, -dy, 170)]); lock = false; return; }
    moves--; let chain = 1;
    for (let hit = matches(g, W); hit.size; hit = matches(g, W), chain++) { score += hit.size * chain; show(); sound().note(440 * 1.122 ** (chain * 2), 0, 0.06, 0.3); for (const i of hit) cells[i].classList.add('patla'); await wait(190); if (!alive()) return; const { grid, from } = collapse(g, W, hit, KINDS.length); g = grid; for (const i of hit) cells[i].classList.remove('patla'); await Promise.all(g.map((_, i) => { paint(i); const d = from[i] - Math.floor(i / W); return d ? glide(i, 0, d * step(), 170 + 45 * -d) : null; })); if (!alive()) return; }
    show(); if (moves === 0) return void win(REWARD.ucle(score), `${score} puan`); if (!hint(g, W)) { g = board(W, H, KINDS.length); g.forEach((_, i) => paint(i)); } lock = false;
  }
  g.forEach((_, i) => { const b = el('button', 'tas'); b.append(img(KINDS[g[i]])); cells.push(b); paint(i); area.append(b);
    b.onpointerdown = (e) => { drag = { i, x: e.clientX, y: e.clientY, done: false }; b.releasePointerCapture?.(e.pointerId); };
    b.onclick = () => { if (drag?.done) { drag = null; return; } if (lock) return; if (sel === null) { sound().tik(); pick(i); } else if (sel === i) pick(null); else if (near(sel, i, W)) swap(sel, i); else pick(i); }; });
  area.onpointermove = (e) => { if (!drag || drag.done || lock) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, m = Math.max(Math.abs(dx), Math.abs(dy)); if (m < step() * 0.35) return; drag.done = true; const h = Math.abs(dx) > Math.abs(dy), j = drag.i + (h ? Math.sign(dx) : Math.sign(dy) * W); if (j >= 0 && j < g.length && near(drag.i, j, W)) swap(drag.i, j); };
}

function kaydir({ area, info, win, sound, alive }) {
  const N = 3; let p = scramble(N, 60), moves = 0, done = false; const show = () => { info.textContent = `${moves} hamle`; }; show();
  const tiles = Array.from({ length: N * N - 1 }, (_, v) => { const b = el('button', 'parca'); b.style.backgroundPosition = `${((v % N) / (N - 1)) * 100}% ${(Math.floor(v / N) / (N - 1)) * 100}%`; b.append(el('i', '', v + 1)); area.append(b); return b; });
  const place = () => { const free = movable(p, N); tiles.forEach((b, v) => { const i = p.indexOf(v); b.style.transform = `translate(${(i % N) * 100}%,${Math.floor(i / N) * 100}%)`; b.setAttribute('aria-label', `Parça ${v + 1}, yer ${i + 1}`); b.classList.toggle('oynar', free.includes(i)); }); }; place();
  tiles.forEach((b, v) => { b.onclick = async () => { if (done) return; const q = slide(p, N, p.indexOf(v)); if (q === p) { sound().olmaz(); return; } p = q; moves++; sound().tik(); show(); place(); if (solved(p)) { done = true; area.classList.add('bitti'); await wait(650); if (alive()) win(REWARD.kaydir(moves), `${moves} hamlede bitti`); } }; });
}
