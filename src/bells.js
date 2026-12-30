// Sound. Each bell is a sum of partials, tuned the way founders tune: hum, prime, tierce, quint and nominal.
const MAJOR = [0, 2, 4, 5, 7, 9, 11, 12];
// Ratio to the prime, loudness, and seconds until it has almost gone.
export const PARTIALS = [[0.5, 0.42, 5.5], [1, 0.4, 3.6], [1.2, 0.5, 2.8], [1.5, 0.12, 1.6], [2, 0.8, 1.9], [2.51, 0.1, 0.9], [3.01, 0.42, 1], [4.17, 0.24, 0.55], [5.43, 0.12, 0.35], [6.8, 0.07, 0.22]];

// Bell 1 is the highest. The tenor is the key note.
export const pitch = (bell, bells) => (bells > 6 ? 330 : 392) * 2 ** (MAJOR[bells - bell] / 12);

export function render(freq, rate, seconds = 4) {
  const out = new Float32Array(Math.floor(rate * seconds)), size = (330 / freq) ** 0.5;
  PARTIALS.forEach(([ratio, loud, fade], i) => {
    const k = Math.log(1000) / (fade * size);
    // A real bell is not perfectly round, so each partial is two close tones that beat.
    for (const split of [-0.2, 0.2]) {
      const w = 2 * Math.PI * (freq * ratio + split * (1 + i * 0.3)) / rate;
      for (let s = 0; s < out.length; s++) out[s] += loud / 2 * Math.exp(-k * s / rate) * Math.sin(w * s);
    }
  });
  let seed = 7, peak = 0;
  for (let s = 0; s < out.length; s++) {
    const t = s / rate;
    if (t < 0.03) { seed = (seed * 16807) % 2147483647; out[s] += (seed / 1073741823 - 1) * 0.5 * Math.exp(-t * 260); }
    out[s] *= Math.min(1, t / 0.0015) * Math.min(1, (seconds - t) / 0.2);
    peak = Math.max(peak, Math.abs(out[s]));
  }
  return out.map((x) => x / peak);
}

export class Tower {
  constructor() {
    const ctx = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    // You stand one floor below the bells, so the floor takes some of the high sound.
    this.out = ctx.createBiquadFilter(); this.out.type = 'lowpass'; this.out.frequency.value = 4200; this.out.Q.value = 0.3;
    this.volume = ctx.createGain(); this.volume.gain.value = 0.3;
    const wet = ctx.createGain(), room = ctx.createConvolver(), squash = ctx.createDynamicsCompressor();
    wet.gain.value = 0.35;
    const echo = ctx.createBuffer(2, ctx.sampleRate * 1.4, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / ctx.sampleRate * 5); }
    room.buffer = echo;
    this.out.connect(this.volume); this.out.connect(room); room.connect(wet); wet.connect(this.volume);
    this.volume.connect(squash); squash.connect(ctx.destination);
    this.cache = new Map(); this.live = new Set();
  }
  hang(bells) {
    this.bells = Array.from({ length: bells }, (_, i) => {
      const f = pitch(i + 1, bells);
      if (!this.cache.has(f)) { const data = render(f, this.ctx.sampleRate), b = this.ctx.createBuffer(1, data.length, this.ctx.sampleRate); b.copyToChannel(data, 0); this.cache.set(f, b); }
      return this.cache.get(f);
    });
  }
  ring(bell, when, { pan = 0, loud = 1 } = {}) {
    const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), p = this.ctx.createStereoPanner();
    s.buffer = this.bells[bell - 1]; g.gain.value = loud; p.pan.value = pan;
    s.connect(g).connect(p).connect(this.out); s.start(s.planned = Math.max(when, this.ctx.currentTime));
    this.live.add(s); s.onended = () => this.live.delete(s);
  }
  // Drop every bell that is planned but has not sounded yet. Bells that sound now fade by themselves.
  hush() { for (const s of this.live) if (s.planned > this.ctx.currentTime) s.stop(); }
  // How far the sound card is behind the audio clock, in seconds.
  lag() { const l = this.ctx.outputLatency || this.ctx.baseLatency || 0; return l > 0 && l < 0.5 ? l : 0; }
}
