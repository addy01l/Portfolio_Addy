/**
 * Synthesized retro workstation audio engine using the Web Audio API.
 * Produces mechanical keystrokes, mouse clicks, BIOS beeps, startup chimes,
 * and subtle workstation ambience without relying on external audio files.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.ambientNodes = null;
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
    if (this.ambientNodes && this.ctx) {
      this.ambientNodes.gain.gain.setTargetAtTime(muted ? 0 : 0.014, this.ctx.currentTime, 0.08);
    }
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

  biosBeep() {
    this.playTone(880, 0.11, { type: "square", volume: 0.035 });
  }

  startupChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Warm nostalgic 90s desktop chord arpeggio
    const notes = [261.63, 329.63, 392.0, 523.25, 659.25];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.55, {
        type: "triangle",
        volume: 0.045,
        delay: idx * 0.085,
      });
    });
    this.startAmbience();
  }

  startAmbience() {
    const ctx = this.ensureContext();
    if (!ctx || this.ambientNodes) return;

    // Gentle low computer fan / room warmth using filtered noise
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 210;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.014;

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();

    this.ambientNodes = { noise, filter, gain };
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
