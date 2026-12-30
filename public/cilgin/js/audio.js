// Bütün efektler ve dans müziği tarayıcıda üretilir; hazır ses dosyası yoktur.
import { normalizeVoice, envelope } from './voice.js';
const PITCH = 1.55;

/** iPhone'da sessiz anahtarı açıkken de ses çıksın; mikrofon açıkken kayıt kipine geçilir. */
export function audioMode(type) { try { if (navigator.audioSession) navigator.audioSession.type = type; } catch { /* eski tarayıcı */ } }

export class Sound {
  constructor() {
    const C = window.AudioContext ?? window.webkitAudioContext;
    audioMode('playback');
    this.ctx = new C(); this.out = this.ctx.createGain(); const lim = this.ctx.createDynamicsCompressor();
    this.out.connect(lim); lim.connect(this.ctx.destination);
    const n = this.ctx.sampleRate; this.noise = this.ctx.createBuffer(1, n, n); const d = this.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  resume() { return this.ctx.resume(); }
  set muted(v) { this.out.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.03); }

  /** freq: [[t, Hz], ...] · form: bant geçiren süzgeç merkezleri (ünlü rengi) */
  tone({ type = 'sine', freq, at = 0, dur, gain = 0.3, form, am, out = this.out }) {
    const c = this.ctx, t = c.currentTime + 0.01 + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq[0][1], t); for (const [s, f] of freq.slice(1)) o.frequency.exponentialRampToValueAtTime(f, t + s);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + Math.min(0.02, dur * 0.2)); g.gain.setValueAtTime(gain, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (am) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = am; lg.gain.value = gain * 0.8; l.connect(lg).connect(g.gain); l.start(t); l.stop(t + dur * 0.85); }
    if (form) for (const [f, q, k] of form) { const b = c.createBiquadFilter(), bg = c.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = k; o.connect(b).connect(bg).connect(g); } else o.connect(g);
    g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  hiss({ at = 0, dur, gain = 0.2, freq = 3000, q = 1, type = 'bandpass', out = this.out }) {
    const c = this.ctx, t = c.currentTime + 0.01 + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, dur + 0.02);
  }
  voice(freq, dur, at = 0, gain = 0.55, vowel = [[900, 4, 1], [1700, 6, 0.6], [3000, 6, 0.25]]) { this.tone({ type: 'sawtooth', freq, dur, at, gain, form: vowel }); }

  dokun() { this.voice([[0, 420], [0.09, 760], [0.3, 380]], 0.32); }
  sersem() { for (let i = 0; i < 6; i++) this.tone({ freq: [[0, 1100 + (i % 3) * 260], [0.2, 900 + (i % 3) * 260]], dur: 0.35, at: i * 0.38, gain: 0.08 }); this.voice([[0, 330], [0.5, 270], [1, 340], [1.6, 190]], 1.7, 0.1, 0.4); }
  gidikla() { for (let i = 0; i < 9; i++) this.voice([[0, 620 + (i % 2) * 90 - i * 12], [0.1, 480 - i * 8]], 0.12, i * 0.16, 0.5); }
  zipla() { this.tone({ freq: [[0, 180], [0.28, 720]], dur: 0.32, at: 0.12, gain: 0.25 }); this.voice([[0, 520], [0.12, 880], [0.35, 600]], 0.38, 0.18, 0.4); this.tone({ freq: [[0, 130], [0.12, 60]], dur: 0.16, at: 0.68, gain: 0.5 }); }
  goz() { this.voice([[0, 700], [0.07, 900], [0.28, 420]], 0.3, 0, 0.5, [[600, 4, 1], [2200, 6, 0.8]]); }
  sev() { for (let i = 0; i < 3; i++) this.voice([[0, 300], [0.18, 360], [0.4, 290]], 0.42, i * 0.45, 0.28, [[500, 4, 1], [900, 5, 0.5]]); }
  op() { this.hiss({ at: 0.85, dur: 0.07, gain: 0.5, freq: 2600, q: 2 }); this.tone({ freq: [[0, 700], [0.09, 1900]], dur: 0.11, at: 0.84, gain: 0.3 }); this.voice([[0, 460], [0.25, 720], [0.6, 520]], 0.62, 1.15, 0.4); }
  virakla() { for (const at of [0.08, 0.72]) this.tone({ type: 'sawtooth', freq: [[0, 105], [0.2, 135], [0.45, 88]], dur: 0.5, at, gain: 0.55, am: 31, form: [[420, 3, 1], [1050, 5, 0.9], [2300, 6, 0.3]] }); }
  dil() { this.tone({ freq: [[0, 320], [0.1, 1300]], dur: 0.13, gain: 0.25 }); this.hiss({ at: 0.09, dur: 0.05, gain: 0.35, freq: 1800 }); }
  yut() { for (let i = 0; i < 3; i++) this.hiss({ at: 0.45 + i * 0.16, dur: 0.06, gain: 0.25, freq: 1200, q: 3 }); this.tone({ freq: [[0, 340], [0.08, 130], [0.2, 420]], dur: 0.24, at: 1.0, gain: 0.35 }); }
  gegir() { this.tone({ type: 'sawtooth', freq: [[0, 95], [0.3, 130], [0.85, 62]], dur: 0.95, at: 0.25, gain: 0.6, am: 23, form: [[380, 2, 1], [820, 4, 0.8]] }); }
  tac() { [784, 988, 1175, 1568].forEach((f, i) => this.tone({ type: 'triangle', freq: [[0, f]], dur: 0.7, at: i * 0.1, gain: 0.18 })); }

  buzz(on) {
    if (on === Boolean(this.fly)) return;
    if (!on) { const f = this.fly; this.fly = null; f.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04); f.o.stop(this.ctx.currentTime + 0.3); return; }
    const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 210; g.gain.value = 0.022; o.connect(g).connect(this.out); o.start(); this.fly = { o, g };
  }
  dans() {
    this.susDans(); const bus = this.ctx.createGain(); bus.connect(this.out); this.bus = bus; const b = 60 / 124, out = bus;
    const bass = [38, 38, 45, 38, 43, 43, 42, 45, 38, 38, 45, 38, 40, 40, 45, 45], lead = [74, 0, 78, 81, 0, 78, 74, 0, 79, 0, 83, 79, 78, 76, 74, 69], hz = (m) => 440 * 2 ** ((m - 69) / 12);
    for (let i = 0; i < 20; i++) {
      this.tone({ freq: [[0, 150], [0.12, 45]], dur: 0.2, at: i * b, gain: 0.5, out }); this.hiss({ at: (i + 0.5) * b, dur: 0.05, gain: 0.12, freq: 8000, type: 'highpass', out });
      if (i % 2) this.hiss({ at: i * b, dur: 0.13, gain: 0.25, freq: 1900, q: 0.8, out });
      this.tone({ type: 'triangle', freq: [[0, hz(bass[i % 16])]], dur: b * 0.8, at: i * b, gain: 0.32, out });
      for (const h of [0, 1]) { const m = lead[(i * 2 + h) % 16]; if (m) this.tone({ type: 'square', freq: [[0, hz(m)]], dur: 0.17, at: (i + h / 2) * b, gain: 0.07, out }); }
    }
  }
  susDans() { if (this.bus) { const b = this.bus; b.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05); setTimeout(() => b.disconnect(), 400); this.bus = null; } }

  /** Yakalanan sesi incelterek çalar; ağız için { level(), done } döner. */
  repeat(data) {
    const v = normalizeVoice(data), rate = this.ctx.sampleRate, buf = this.ctx.createBuffer(1, v.length, rate); buf.copyToChannel(v, 0);
    const src = this.ctx.createBufferSource(), env = envelope(v, rate), t0 = this.ctx.currentTime + 0.05; src.buffer = buf; src.playbackRate.value = PITCH; src.connect(this.out); src.start(t0);
    return { level: () => env[Math.floor((this.ctx.currentTime - t0) * PITCH * 50)] ?? 0, done: new Promise((ok) => { src.onended = ok; setTimeout(ok, (buf.duration / PITCH) * 1000 + 1500); }) };
  }
}
