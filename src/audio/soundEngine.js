/**
 * Synthesized retro workstation audio engine using the Web Audio API.
 * Produces mechanical keystrokes and interface sounds without external audio files.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(muted) {
    this.muted = muted;
  }

  toggleMute() {
    this.setMuted(!this.muted);
    if (!this.muted) this.clickDown();
    return this.muted;
  }

  playTone(freq, duration, { type = "sine", volume = 0.06, delay = 0, slideTo = null } = {}) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  keyPress() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const pitch = 190 + Math.random() * 75;
    this.playTone(pitch, 0.032, { type: "triangle", volume: 0.035, slideTo: 95 });
    this.playTone(1200 + Math.random() * 400, 0.014, { type: "square", volume: 0.012 });
  }

  clickDown() {
    this.playTone(420, 0.022, { type: "triangle", volume: 0.03, slideTo: 180 });
  }

  clickUp() {
    this.playTone(540, 0.018, { type: "triangle", volume: 0.022, slideTo: 260 });
  }

  windowOpen() {
    this.playTone(520, 0.06, { type: "sine", volume: 0.025, slideTo: 720 });
  }
}

export const soundEngine = new SoundEngine();
