// Sesler bilerek az ve yumuşaktır: kısa, alçak, süzgeçten geçmiş tonlar. Kayıtlı ses dosyası yoktur.
export class Sound {
  constructor(muted) {
    this.ctx = new (window.AudioContext ?? window.webkitAudioContext)(); const c = this.ctx; this.out = c.createGain(); this.out.gain.value = muted ? 0 : 1; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; const lim = c.createDynamicsCompressor(); this.out.connect(lp).connect(lim).connect(c.destination);
    const n = c.sampleRate; this.noise = c.createBuffer(1, n, n); const d = this.noise.getChannelData(0); let b = 0; for (let i = 0; i < n; i++) { b = 0.94 * b + 0.06 * (Math.random() * 2 - 1); d[i] = b * 4; }
  }
  resume() { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); }
  set muted(v) { this.out.gain.setTargetAtTime(v ? 0 : 1, this.ctx.currentTime, 0.03); }
  /** Marimba benzeri yumuşak vuruş */
  note(hz, at = 0, gain = 0.09, dur = 0.35, slide = 1) { const c = this.ctx, t = c.currentTime + 0.01 + at; for (const [m, k, l] of [[1, 1, 1], [4, 0.14, 0.3]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(hz * m, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(hz * m * slide, t + dur * 0.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain * k, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur * l); o.connect(g).connect(this.out); o.start(t); o.stop(t + dur * l + 0.02); } }
  puff(at = 0, gain = 0.1, dur = 0.09, hz = 900) { const c = this.ctx, t = c.currentTime + 0.01 + at, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 0.8; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f).connect(g).connect(this.out); s.start(t, Math.random() * 0.6, dur + 0.02); }
  tik() { this.note(620, 0, 0.045, 0.1); }
  dokun() { this.note(392, 0, 0.08, 0.22, 1.25); }
  zipla() { this.note(330, 0.2, 0.08, 0.3, 1.5); this.puff(0.82, 0.12, 0.1, 300); }
  op() { this.puff(0.72, 0.1, 0.05, 1800); [523, 659, 784].forEach((f, i) => this.note(f, 1.1 + i * 0.09, 0.06, 0.5)); }
  ye() { for (let i = 0; i < 4; i++) this.puff(0.1 + i * 0.26, 0.11, 0.08, 1100 - i * 90); this.note(294, 1.3, 0.05, 0.2, 0.8); }
  para() { this.note(880, 0, 0.05, 0.25); this.note(1175, 0.08, 0.05, 0.4); }
  sevin() { [523, 659, 784, 1047].forEach((f, i) => this.note(f, i * 0.09, 0.06, 0.5)); }
  olmaz() { this.note(262, 0, 0.06, 0.18); this.note(233, 0.14, 0.06, 0.25); }
  kopuk() { this.note(500 + Math.random() * 300, 0, 0.022, 0.09, 1.4); }
  uyku() { [523, 440, 392, 330].forEach((f, i) => this.note(f, i * 0.32, 0.045, 0.9)); }
  dans() { const m = [392, 0, 494, 587, 0, 494, 440, 0], b = 0.3; for (let i = 0; i < 26; i++) { if (m[i % 8]) this.note(m[i % 8] * (i % 16 > 7 ? 0.891 : 1), i * b, 0.045, 0.3); if (i % 2 === 0) this.note(i % 16 > 7 ? 87 : 98, i * b, 0.09, 0.3); } }
  su(on) { const c = this.ctx; if (on === Boolean(this.water)) return; if (!on) { const w = this.water; this.water = null; w.g.gain.setTargetAtTime(0, c.currentTime, 0.15); w.s.stop(c.currentTime + 0.9); return; } const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(); s.buffer = this.noise; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.4; g.gain.value = 0; g.gain.setTargetAtTime(0.09, c.currentTime, 0.25); s.connect(f).connect(g).connect(this.out); s.start(); this.water = { s, g }; }
}
