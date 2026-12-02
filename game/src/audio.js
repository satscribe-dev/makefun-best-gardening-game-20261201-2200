// Tiny WebAudio synth SFX — no audio files, no network. All sounds are
// short oscillator/noise envelopes. Mute with M.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }
  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  noise(dur, vol = 0.08, freq = 1200) {
    if (this.muted || !this.ctx) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }
  plant() { this.tone(420, 0.09, 'triangle', 0.1, 180); }
  till() { this.noise(0.12, 0.1, 700); }
  water() { this.noise(0.25, 0.09, 1800); this.tone(600, 0.15, 'sine', 0.05, -200); }
  harvest() { this.tone(660, 0.08, 'triangle', 0.1); setTimeout(() => this.tone(880, 0.1, 'triangle', 0.1), 70); }
  coin() { this.tone(990, 0.07, 'sine', 0.09); setTimeout(() => this.tone(1320, 0.12, 'sine', 0.09), 60); }
  error() { this.tone(140, 0.15, 'square', 0.06); }
  weed() { this.noise(0.1, 0.08, 500); }
  dayEnd() { this.tone(523, 0.12, 'triangle', 0.1); setTimeout(() => this.tone(659, 0.12, 'triangle', 0.1), 110); setTimeout(() => this.tone(784, 0.2, 'triangle', 0.1), 220); }
  click() { this.tone(700, 0.04, 'square', 0.04); }
}
