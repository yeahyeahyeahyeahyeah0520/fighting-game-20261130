// audio.js: every sound is synthesized with WebAudio — no audio files, no network.
// One job only: short bleeps and thuds for swings, hits, blocks, KOs and wins.

export class Sound {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur);
  }

  _noise(dur, vol, low) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(t0);
  }

  swing(heavy) {
    this._noise(heavy ? 0.14 : 0.09, heavy ? 0.25 : 0.15, heavy ? 900 : 1400);
  }

  hit(heavy) {
    this._noise(0.12, 0.5, 700);
    this._tone(heavy ? 110 : 160, 0.12, 'square', 0.25, 60);
  }

  block() {
    this._tone(320, 0.08, 'triangle', 0.2, 220);
  }

  jump() {
    this._tone(280, 0.12, 'sine', 0.12, 520);
  }

  special() {
    this._tone(220, 0.3, 'sawtooth', 0.18, 880);
    this._noise(0.25, 0.2, 2000);
  }

  denied() {
    this._tone(140, 0.1, 'square', 0.15, 110);
  }

  ko() {
    this._tone(90, 0.6, 'sawtooth', 0.4, 40);
    this._noise(0.5, 0.5, 500);
  }

  win() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => {
      setTimeout(() => this._tone(n, 0.22, 'triangle', 0.25), i * 130);
    });
  }

  round() {
    this._tone(440, 0.1, 'triangle', 0.25);
    setTimeout(() => this._tone(660, 0.16, 'triangle', 0.25), 110);
  }
}
