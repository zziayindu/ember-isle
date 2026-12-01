// Ember Isle — tiny synthesised sounds (WebAudio, no assets). Every effect is a
// short oscillator blip, so the game ships no sound files at all.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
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

  blip(freq, dur, type, vol, slideTo) {
    if (this.muted || !this.ctx) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      gain.gain.setValueAtTime(vol || 0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  chop() { this.blip(180, 0.09, 'triangle', 0.14, 90); }
  pickup() { this.blip(660, 0.08, 'sine', 0.1, 990); }
  build() { this.blip(220, 0.16, 'square', 0.07, 440); }
  bite() { this.blip(140, 0.18, 'sawtooth', 0.14, 60); }
  eat() { this.blip(520, 0.1, 'sine', 0.1, 700); }
  cook() { this.blip(880, 0.12, 'sine', 0.08, 1320); }
  wolf() { this.blip(98, 0.5, 'sawtooth', 0.05, 70); }
  over() { this.blip(220, 0.8, 'triangle', 0.12, 55); }
  dawn() { this.blip(392, 0.25, 'sine', 0.08, 587); }
}
