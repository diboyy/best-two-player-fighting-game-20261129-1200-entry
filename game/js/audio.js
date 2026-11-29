// Sound: every effect is synthesised with WebAudio — no audio files,
// no network. A short noise burst is a punch, a filtered sweep is a
// whoosh, two detuned square blips are a KO bell. Created lazily on the
// first user gesture so browsers allow it; M mutes.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.ctx.destination);
    o.start(t);
    o.stop(t + dur);
  }

  _noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f).connect(g).connect(this.ctx.destination);
    src.start(t);
  }

  play(name) {
    this.ensure();
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'hit': this._noise(0.09, 0.5, 1800); this._tone(160, 0.08, 'square', 0.25, 60); break;
      case 'heavy': this._noise(0.16, 0.6, 900); this._tone(110, 0.16, 'square', 0.35, 45); break;
      case 'block': this._tone(620, 0.07, 'triangle', 0.3, 420); this._noise(0.05, 0.25, 3200); break;
      case 'whoosh': this._noise(0.12, 0.22, 2400); break;
      case 'special': this._tone(220, 0.28, 'sawtooth', 0.3, 880); this._noise(0.2, 0.2, 3000); break;
      case 'jump': this._tone(280, 0.12, 'sine', 0.18, 560); break;
      case 'ko': this._tone(196, 0.7, 'square', 0.3, 98); this._tone(392, 0.7, 'triangle', 0.25, 196); this._noise(0.5, 0.4, 700); break;
      case 'round': this._tone(523, 0.16, 'triangle', 0.3); this._tone(784, 0.3, 'triangle', 0.3); break;
      case 'select': this._tone(660, 0.08, 'triangle', 0.25); this._tone(880, 0.1, 'triangle', 0.25); break;
      default: break;
    }
  }
}
