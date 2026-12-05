/**
 * Strictly pure-sine additive synthesizer.
 * Every OscillatorNode created anywhere in this engine uses type = 'sine'.
 */
export class SineSynth {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.limiter = null;
    this.delayL = null;
    this.delayR = null;
    this.delayWet = null;
    this.recordDest = null;
    this.echoEnabled = true;
    this.bpm = 112;
    this.activeVoices = [];
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();

      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -8;
      this.limiter.knee.value = 10;
      this.limiter.ratio.value = 10;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.12;

      this.master = this.ctx.createGain();
      this.master.gain.value = 0.78;

      this.delayL = this.ctx.createDelay(2.0);
      this.delayR = this.ctx.createDelay(2.0);
      const fb = this.ctx.createGain();
      fb.gain.value = 0.30;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 3200;

      this.delayWet = this.ctx.createGain();
      this.delayWet.gain.value = this.echoEnabled ? 0.24 : 0;

      this.master.connect(this.limiter);
      this.master.connect(this.delayL);
      this.delayL.connect(lp);
      lp.connect(this.delayR);
      this.delayR.connect(fb);
      fb.connect(this.delayL);
      this.delayL.connect(this.delayWet);
      this.delayR.connect(this.delayWet);
      this.delayWet.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);

      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.limiter.connect(this.recordDest);
      }
      this.setBpm(this.bpm);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  isUnlocked() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  setBpm(bpm) {
    this.bpm = bpm;
    if (!this.ctx || !this.delayL) return;
    const beatSec = 60 / Math.max(50, bpm);
    const now = this.ctx.currentTime;
    this.delayL.delayTime.setTargetAtTime(beatSec * 0.75, now, 0.04);
    this.delayR.delayTime.setTargetAtTime(beatSec * 0.5, now, 0.04);
  }

  setEcho(enabled) {
    this.echoEnabled = enabled;
    if (this.delayWet && this.ctx) {
      this.delayWet.gain.setTargetAtTime(enabled ? 0.24 : 0, this.ctx.currentTime, 0.03);
    }
  }

  getRecordStream() {
    this.ensureContext();
    return this.recordDest ? this.recordDest.stream : null;
  }

  /**
   * Triggers a pure-sine additive voice on either live AudioContext or OfflineAudioContext.
   */
  triggerVoice(trackId, freq, patch, volume, when, targetCtx = null, targetDest = null, trackForScope = true) {
    const ctx = targetCtx || this.ensureContext();
    const dest = targetDest || this.master;
    if (!ctx || !dest) return;

    const startTime = Math.max(when, ctx.currentTime);
    const attackSec = Math.max(0.002, (patch.attackMs || 6) / 1000);
    const dropHz = patch.pitchDropHz || 0;
    const dropSec = Math.max(0.015, (patch.dropTimeMs || 65) / 1000);
    const vibPct = (patch.vibrato || 0) / 1000;

    // Normalize partial gains so stacking 8 partials never clips
    let ampSum = 0;
    for (let i = 0; i < 8; i++) ampSum += Math.max(0, patch.amps[i] || 0);
    if (ampSum < 0.001) return;
    const norm = (0.34 * volume) / Math.max(1.0, Math.sqrt(ampSum));

    const voiceBus = ctx.createGain();
    voiceBus.gain.value = 1;
    voiceBus.connect(dest);

    let lfo = null;
    let lfoGain = null;
    if (vibPct > 0.0005) {
      lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(5.2, startTime);
      lfoGain = ctx.createGain();
      lfoGain.gain.setValueAtTime(freq * vibPct, startTime);
      lfo.connect(lfoGain);
    }

    let maxDur = 0.05;
    let spawned = 0;
    for (let i = 0; i < 8; i++) {
      const amp = patch.amps[i] || 0;
      if (amp < 0.01) continue;
      const ratio = patch.ratios[i] || i + 1;
      const decay = Math.max(0.025, patch.decays[i] || 0.35);
      const baseFreq = freq * ratio;
      if (baseFreq > 15500) continue;

      const osc = ctx.createOscillator();
      osc.type = 'sine';

      if (i === 0 && dropHz > 0) {
        osc.frequency.setValueAtTime(baseFreq + dropHz, startTime);
        osc.frequency.exponentialRampToValueAtTime(Math.max(28, baseFreq), startTime + dropSec);
      } else {
        osc.frequency.setValueAtTime(baseFreq, startTime);
      }

      if (lfoGain) lfoGain.connect(osc.frequency);

      const env = ctx.createGain();
      const peak = amp * norm;
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(peak, startTime + attackSec);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + attackSec + decay);

      osc.connect(env);
      env.connect(voiceBus);

      const stopAt = startTime + attackSec + decay + 0.03;
      osc.start(startTime);
      osc.stop(stopAt);
      if (attackSec + decay > maxDur) maxDur = attackSec + decay;
      spawned++;
    }

    if (lfo) {
      lfo.start(startTime);
      lfo.stop(startTime + maxDur + 0.04);
    }

    if (trackForScope && spawned > 0) {
      this.activeVoices.push({
        trackId,
        freq,
        ratios: [...patch.ratios],
        amps: [...patch.amps],
        decays: [...patch.decays],
        attackSec,
        volume,
        startTime,
        endTime: startTime + maxDur + 0.04,
        partialsCount: spawned
      });
      if (this.activeVoices.length > 24) this.activeVoices.shift();
    }
  }

  pruneVoices() {
    if (!this.ctx) return [];
    const now = this.ctx.currentTime;
    this.activeVoices = this.activeVoices.filter((v) => v.endTime > now);
    return this.activeVoices;
  }
}
