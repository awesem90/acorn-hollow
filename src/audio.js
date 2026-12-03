// Tiny WebAudio synth for soft, kid-friendly sound effects and a music-box tune (no audio files).
G.audio = {
  ctx: null,
  muted: false,
  noiseBuf: null,

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      const len = Math.floor(this.ctx.sampleRate * 0.25);
      this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.startMusic();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, { type = 'sine', vol = 0.12, when = 0, slide = 0, at = null } = {}) {
    const ac = this.ctx;
    if (!ac || this.muted) return;
    const t0 = at !== null ? at : ac.currentTime + when;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.linearRampToValueAtTime(freq + slide, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(ac.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  },

  // Short filtered noise burst (footsteps, fire crackles).
  noise(dur, { vol = 0.03, filter = 'lowpass', freq = 800 } = {}) {
    const ac = this.ctx;
    if (!ac || this.muted) return;
    const src = ac.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = ac.createBiquadFilter();
    f.type = filter;
    f.frequency.value = freq;
    const g = ac.createGain();
    const t0 = ac.currentTime;
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(ac.destination);
    src.start(t0, Math.random() * 0.15, dur + 0.02);
  },

  play(name) {
    if (!this.ctx || this.muted) return;
    const T = (f, d, o) => this.tone(f, d, o);
    switch (name) {
      case 'pickup': T(988, 0.08, { type: 'triangle' }); T(1319, 0.14, { type: 'triangle', when: 0.06 }); break;
      case 'deposit': [523, 659, 784, 1047].forEach((f, i) => T(f, 0.16, { type: 'triangle', when: i * 0.07, vol: 0.1 })); break;
      case 'bake': T(659, 0.2, { type: 'triangle' }); T(880, 0.3, { type: 'triangle', when: 0.12 }); T(1175, 0.35, { when: 0.24, vol: 0.06 }); break;
      case 'eat': T(392, 0.07, { type: 'square', vol: 0.04 }); T(330, 0.07, { type: 'square', vol: 0.04, when: 0.12 }); T(523, 0.2, { type: 'triangle', when: 0.26 }); break;
      case 'sleep': [392, 330, 262].forEach((f, i) => T(f, 0.6, { when: i * 0.45, vol: 0.08 })); break;
      case 'morning': [523, 659, 784, 659, 1047].forEach((f, i) => T(f, 0.25, { type: 'triangle', when: i * 0.13, vol: 0.08 })); break;
      case 'join': T(523, 0.12, { type: 'triangle' }); T(784, 0.2, { type: 'triangle', when: 0.1 }); break;
      case 'blip': T(560 + Math.random() * 80, 0.03, { type: 'square', vol: 0.025 }); break;
      case 'quest': [784, 988, 1175, 1568].forEach((f, i) => T(f, 0.22, { type: 'triangle', when: i * 0.09, vol: 0.09 })); T(2093, 0.5, { when: 0.36, vol: 0.04 }); break;
      case 'nope': T(220, 0.15, { type: 'triangle', slide: -40, vol: 0.08 }); break;
      case 'sit': T(330, 0.12, { type: 'triangle', vol: 0.06 }); T(262, 0.2, { type: 'triangle', vol: 0.05, when: 0.08 }); break;
      case 'land': T(1400 + Math.random() * 300, 0.05, { type: 'triangle', vol: 0.04 }); this.noise(0.04, { vol: 0.03, freq: 1200 }); break;
      case 'step': this.noise(0.035, { vol: 0.018 + Math.random() * 0.008, freq: 500 + Math.random() * 300 }); break;
      case 'crackle': this.noise(0.02 + Math.random() * 0.03, { vol: 0.012 + Math.random() * 0.015, filter: 'highpass', freq: 2000 }); break;
    }
  },

  // ---- Music box: a gentle 8-bar loop (C - Am - F - G), scheduled slightly ahead of time.
  startMusic() {
    if (this.musicTimer || !this.ctx) return;
    const mel = [
      [76, 0, 79, 0, 84, 0, 79, 76], [81, 0, 0, 79, 76, 0, 74, 0], [77, 0, 81, 0, 84, 0, 0, 81], [79, 0, 74, 0, 71, 0, 74, 0],
      [76, 0, 79, 0, 84, 0, 79, 76], [81, 0, 0, 79, 76, 0, 74, 0], [77, 0, 81, 0, 79, 0, 77, 76], [74, 0, 71, 0, 72, 0, 0, 0],
    ];
    const bass = [48, 45, 41, 43, 48, 45, 41, 43];
    const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
    const eighth = 60 / 72 / 2;
    let step = 0, next = this.ctx.currentTime + 0.5;
    this.musicTimer = setInterval(() => {
      const ac = this.ctx;
      while (next < ac.currentTime + 0.6) {
        const bar = Math.floor(step / 8) % 8, s = step % 8;
        const n = mel[bar][s];
        if (n) {
          this.tone(hz(n), 1.1, { type: 'triangle', vol: 0.022, at: next });
          this.tone(hz(n + 12), 0.5, { type: 'sine', vol: 0.006, at: next });
        }
        if (s === 0 || s === 4) this.tone(hz(bass[bar] + (s === 4 ? 7 : 0)), 1.4, { type: 'sine', vol: 0.028, at: next });
        next += eighth;
        step++;
      }
    }, 150);
  },
};
