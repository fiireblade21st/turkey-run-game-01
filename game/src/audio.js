// audio.js — every sound in TURKEY RUN is synthesised with WebAudio.
// No audio files, no network: short oscillator envelopes for the gobble,
// the corn cluck, the oven thud, the caught trombone and the escape fanfare,
// plus a quiet plucked autumn bassline that loops while the turkey runs.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Called from the first real gesture (start click / key press).
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.ctx = new AudioContext();
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
    return this.muted;
  }

  tone(freq, seconds, type, volume, when = 0, slideTo = null) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + seconds);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, volume, when = 0, lowpass = 1200) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    source.start(t0);
  }

  // The turkey's own voice: three quick descending gobbles.
  gobble() {
    this.tone(520, 0.09, 'square', 0.10, 0, 380);
    this.tone(480, 0.09, 'square', 0.10, 0.09, 340);
    this.tone(430, 0.12, 'square', 0.10, 0.18, 300);
  }

  jump() {
    this.tone(300, 0.16, 'sine', 0.12, 0, 620);
    this.noise(0.08, 0.05, 0, 2400);
  }

  land() {
    this.noise(0.07, 0.08, 0, 500);
  }

  cluck() {
    this.tone(880, 0.07, 'triangle', 0.12, 0, 990);
    this.tone(1174, 0.1, 'triangle', 0.12, 0.07, 1320);
  }

  featherChime() {
    this.tone(1318, 0.12, 'sine', 0.10);
    this.tone(1760, 0.18, 'sine', 0.08, 0.09);
  }

  thud() {
    this.tone(140, 0.22, 'sawtooth', 0.16, 0, 55);
    this.noise(0.18, 0.14, 0, 700);
  }

  knifeWhizz() {
    this.noise(0.22, 0.07, 0, 3200);
    this.tone(900, 0.2, 'sine', 0.04, 0, 420);
  }

  spotted() {
    this.tone(220, 0.12, 'square', 0.10, 0, 220);
    this.tone(220, 0.12, 'square', 0.10, 0.16, 220);
  }

  hideRustle() {
    this.noise(0.3, 0.08, 0, 1600);
  }

  click() {
    this.tone(660, 0.06, 'triangle', 0.10);
  }

  // A sad little slide down when the farmer wins.
  caughtTune() {
    const notes = [392, 370, 349, 311];
    notes.forEach((freq, i) => this.tone(freq, 0.34, 'sawtooth', 0.09, i * 0.3, freq * 0.94));
  }

  // A bright run up when the turkey reaches the forest gate.
  escapeFanfare() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => this.tone(freq, 0.22, 'triangle', 0.12, i * 0.11));
    this.tone(1568, 0.5, 'sine', 0.10, 0.58);
  }

  // Plucked bassline + sparse melody, one bar per tick.
  startMusic() {
    if (!this.ctx || this.muted || this.musicTimer !== null) return;
    const bass = [110, 110, 131, 98, 110, 147, 131, 98];
    const melody = [440, 0, 523, 0, 587, 0, 523, 440];
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted) return;
      const step = this.musicStep % 8;
      this.tone(bass[step], 0.32, 'triangle', 0.07);
      const m = melody[step];
      if (m) this.tone(m, 0.2, 'sine', 0.045);
      this.musicStep++;
    }, 300);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}
