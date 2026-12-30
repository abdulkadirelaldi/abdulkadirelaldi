// Mikrofon: konuşmayı yakalar, susunca parçayı geri verir. Ses hiçbir yere gönderilmez ve saklanmaz.
export class VoiceGate {
  #pre = []; #parts = []; #speaking = false; #quiet = 0; #length = 0; #floor = 0.006;
  constructor(rate, { silence = 0.65, max = 8, min = 0.22, preroll = 0.25 } = {}) { Object.assign(this, { rate, silence, max, min, preroll }); }
  get speaking() { return this.#speaking; }

  /** Bir ses bloğu alır; konuşma bittiyse tüm parçayı Float32Array olarak, değilse null döner. */
  feed(block) {
    let sum = 0; for (const x of block) sum += x * x;
    const rms = Math.sqrt(sum / block.length), sec = block.length / this.rate, loud = rms > Math.max(0.014, this.#floor * 3);
    if (!this.#speaking) {
      if (!loud) this.#floor += (Math.min(rms, 0.03) - this.#floor) * 0.05;
      this.#pre.push(block);
      while (this.#pre.length * sec > this.preroll) this.#pre.shift();
      if (loud) { this.#speaking = true; this.#parts = this.#pre; this.#pre = []; this.#quiet = 0; this.#length = 0; }
      return null;
    }
    this.#parts.push(block); this.#length += sec; this.#quiet = loud ? 0 : this.#quiet + sec;
    if (this.#quiet < this.silence && this.#length < this.max) return null;
    const parts = this.#parts, voiced = this.#length - this.#quiet; this.reset();
    if (voiced < this.min) return null; // tıkırtı, kapı sesi vb.
    const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0;
    for (const p of parts) { out.set(p, at); at += p.length; }
    return out;
  }
  reset() { this.#speaking = false; this.#parts = []; this.#pre = []; this.#quiet = 0; this.#length = 0; }
}

/** Sesi duyulur düzeye getirir (en fazla 8 kat). */
export function normalizeVoice(data, peak = 0.9) {
  let max = 0; for (const x of data) max = Math.max(max, Math.abs(x));
  const k = Math.min(8, peak / Math.max(max, 1e-4));
  return data.map((x) => x * k);
}
/** Ağız hareketi için saniyede 50 örneklik ses zarfı. */
export function envelope(data, rate) {
  const n = Math.floor(rate / 50), out = [];
  for (let i = 0; i < data.length; i += n) { let s = 0; const end = Math.min(data.length, i + n); for (let j = i; j < end; j++) s += data[j] ** 2; out.push(Math.min(1, Math.sqrt(s / (end - i)) * 4)); }
  return out;
}

export class Microphone {
  #stream = null; #nodes = []; paused = false;
  constructor(ctx, onVoice, onSpeaking) { Object.assign(this, { ctx, onVoice, onSpeaking }); }
  get on() { return Boolean(this.#stream); }
  async start() {
    if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('Mikrofon desteklenmiyor', 'NotFoundError');
    this.#stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
    const gate = new VoiceGate(this.ctx.sampleRate), src = this.ctx.createMediaStreamSource(this.#stream);
    // ScriptProcessor eski ama her tarayıcıda ve ayrı betik yükletmeyen gömülü sayfalarda da çalışıyor.
    // Büyük blok (≈85 ms), ekran kartı zorlanan telefonlarda ses atlanmasını önler.
    const tap = this.ctx.createScriptProcessor(4096, 1, 1); let was = false;
    tap.onaudioprocess = (e) => {
      if (this.paused) { gate.reset(); was = false; return; }
      const voice = gate.feed(new Float32Array(e.inputBuffer.getChannelData(0)));
      if (gate.speaking !== was) { was = gate.speaking; this.onSpeaking(was); }
      if (voice) this.onVoice(voice);
    };
    src.connect(tap); tap.connect(this.ctx.destination); this.#nodes = [src, tap];
  }
  stop() { this.#nodes.forEach((n) => n.disconnect()); this.#nodes = []; this.#stream?.getTracks().forEach((t) => t.stop()); this.#stream = null; }
}
