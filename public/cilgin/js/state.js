// Oyunun kuralları: ihtiyaçlar, para, seviye, kayıt. Ekrandan bağımsız, saf fonksiyonlar.
export const NEEDS = ['tok', 'temiz', 'enerji', 'keyif'];
/** Saat başına azalma. Uyanıkken acıkma yaklaşık yedi saatte tamamlanır. */
const DECAY = { tok: 14, temiz: 7, enerji: 9, keyif: 15 };
const SLEEP_PER_MIN = 12, FLOOR = 6, KEY = 'cilgin-ev-1';

export const FOODS = {
  elma: { ad: 'Elma', tok: 12, fiyat: 0 }, cilek: { ad: 'Çilek', tok: 10, fiyat: 4 }, muz: { ad: 'Muz', tok: 15, fiyat: 6 }, karpuz: { ad: 'Karpuz', tok: 18, fiyat: 8 },
  kurabiye: { ad: 'Kurabiye', tok: 14, fiyat: 8 }, pizza: { ad: 'Pizza', tok: 30, fiyat: 14 }, dondurma: { ad: 'Dondurma', tok: 16, fiyat: 10 }, pasta: { ad: 'Pasta', tok: 24, fiyat: 14 },
};
export const WEAR = { fiyonk: { ad: 'Fiyonk', fiyat: 40 }, atki: { ad: 'Atkı', fiyat: 50 }, gozluk: { ad: 'Kalp gözlük', fiyat: 70 }, bere: { ad: 'Kırmızı bere', fiyat: 90 }, tac: { ad: 'Prens tacı', fiyat: null } };
/** Aynı yere takılanlar birbirini çıkarır. */
const SLOT = { fiyonk: 'bas', bere: 'bas', tac: 'bas', gozluk: 'goz', atki: 'boyun' };

const clamp = (v, a = 0, b = 100) => Math.min(b, Math.max(a, v));
export const fresh = (now) => ({ v: 1, t: now, tok: 34, temiz: 62, enerji: 70, keyif: 48, uyku: false, para: 30, puan: 0, seviye: 1, dolap: { cilek: 2, kurabiye: 1, karpuz: 1 }, kiyafet: [], takili: [], opucuk: 0, sessiz: false });

/** Geçen süreyi işler. Oyun kapalıyken de zaman akar ama ihtiyaçlar tabanın altına inmez. */
export function advance(s, now) {
  const min = Math.max(0, (now - s.t) / 60000); s.t = now; if (!min) return s;
  if (s.uyku) { const need = (100 - s.enerji) / SLEEP_PER_MIN, slept = Math.min(min, need); s.enerji = clamp(s.enerji + slept * SLEEP_PER_MIN); decay(s, min, 0.35, ['tok', 'temiz', 'keyif']); } else decay(s, min, 1, NEEDS);
  return s;
}
function decay(s, min, k, list) { for (const n of list) s[n] = Math.max(Math.min(s[n], FLOOR), s[n] - (DECAY[n] / 60) * min * k); }

/** En acil ihtiyaç; hiçbiri acil değilse null. */
export function urgent(s) { const n = NEEDS.reduce((a, b) => (s[b] < s[a] ? b : a)); return s[n] < 32 ? n : null; }

export const levelCost = (level) => 60 + level * 40;
/** Puan ekler; seviye atlandıysa verilen parayı döner. */
export function gain(s, points) { s.puan += points; let coins = 0; while (s.puan >= levelCost(s.seviye)) { s.puan -= levelCost(s.seviye); s.seviye++; coins += 20 + s.seviye * 5; } s.para += coins; return coins; }

export function canFeed(s, f) { return s.tok >= 97 ? 'tok' : FOODS[f].fiyat === 0 || s.dolap[f] > 0 || s.para >= FOODS[f].fiyat ? null : 'para'; }
export function feed(s, f) {
  const no = canFeed(s, f); if (no) return { hata: no };
  if (FOODS[f].fiyat) { if (s.dolap[f] > 0) s.dolap[f]--; else s.para -= FOODS[f].fiyat; }
  s.tok = clamp(s.tok + FOODS[f].tok); s.temiz = clamp(s.temiz - 1.5); s.keyif = clamp(s.keyif + 2); return { odul: gain(s, 8) };
}
export function wash(s) { const before = s.temiz; s.temiz = 100; s.keyif = clamp(s.keyif + 4); return before < 90 ? gain(s, 14) : 0; }
export function finishGame(s, coins) { s.para += coins; s.keyif = clamp(s.keyif + 32); s.enerji = clamp(s.enerji - 5); s.tok = clamp(s.tok - 3); return gain(s, 12 + coins); }
export function cuddle(s, k = 1) { s.keyif = clamp(s.keyif + k); }
/** Üçüncü öpücükte prens tacı kazanılır. */
export function kiss(s) { s.opucuk++; cuddle(s, 5); if (s.opucuk >= 3 && !s.kiyafet.includes('tac')) { s.kiyafet.push('tac'); toggleWear(s, 'tac', true); return true; } return false; }
export function buyWear(s, w) { if (s.kiyafet.includes(w)) return true; const p = WEAR[w].fiyat; if (p === null || s.para < p) return false; s.para -= p; s.kiyafet.push(w); toggleWear(s, w, true); return true; }
export function toggleWear(s, w, on = !s.takili.includes(w)) { s.takili = s.takili.filter((x) => x !== w && !(on && SLOT[x] === SLOT[w])); if (on) s.takili.push(w); }

/** Bozuk ya da eski kayıt oyunu açılmaz hâle getirmesin: her alan türüne göre denetlenir. */
export function parse(text, now) {
  const base = fresh(now); let r; try { r = JSON.parse(text); } catch { return base; } if (!r || typeof r !== 'object' || r.v !== 1) return base;
  const num = (v, d, a, b) => (Number.isFinite(v) ? clamp(v, a, b) : d), list = (v) => (Array.isArray(v) ? [...new Set(v.filter((w) => Object.hasOwn(WEAR, w)))] : []);
  for (const n of NEEDS) base[n] = num(r[n], base[n]); base.t = Math.min(now, num(r.t, now, 0, Infinity)); base.para = Math.floor(num(r.para, base.para, 0, 1e6)); base.puan = num(r.puan, 0, 0, 1e6); base.seviye = Math.floor(num(r.seviye, 1, 1, 999)); base.opucuk = Math.floor(num(r.opucuk, 0, 0, 1e6));
  base.dolap = Object.fromEntries(Object.keys(FOODS).map((f) => [f, Math.floor(num(r.dolap?.[f], 0, 0, 99))])); base.kiyafet = list(r.kiyafet); base.takili = list(r.takili).filter((w) => base.kiyafet.includes(w)); base.uyku = r.uyku === true; base.sessiz = r.sessiz === true; return base;
}
export function load(now) { try { const t = localStorage.getItem(KEY); return t ? { state: parse(t, now), first: false } : { state: fresh(now), first: true }; } catch { return { state: fresh(now), first: true }; } }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* gizli sekmede kayıt kapalı olabilir */ } }
