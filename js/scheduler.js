import { TRACK_DEFS } from './patches.js';
import { getScaleNote, getChordFreqs } from './scales.js';

/**
 * Lookahead 16-step Web Audio clock (25ms tick, 100ms lookahead)
 * so rhythm stays rock-steady on mobile browsers.
 */
export class StepScheduler {
  constructor(synth, getState, onStepChange) {
    this.synth = synth;
    this.getState = getState;
    this.onStepChange = onStepChange;
    this.timerId = null;
    this.currentStep = 0;
    this.nextNoteTime = 0;
    this.isRunning = false;
  }

  start() {
    if (this.isRunning) return;
    const ctx = this.synth.ensureContext();
    this.isRunning = true;
    this.currentStep = 0;
    this.nextNoteTime = ctx.currentTime + 0.04;
    this.timerId = setInterval(() => this.tick(), 25);
  }

  stop() {
    this.isRunning = false;
    clearInterval(this.timerId);
    this.timerId = null;
  }

  tick() {
    const ctx = this.synth.ctx;
    if (!ctx || !this.isRunning) return;
    const state = this.getState();
    const stepDur = 60 / Math.max(50, state.bpm) / 4; // 16th note

    while (this.nextNoteTime < ctx.currentTime + 0.11) {
      const stepToPlay = this.currentStep;
      const playTime = this.nextNoteTime;
      this.scheduleStep(state, stepToPlay, playTime);

      const delayMs = Math.max(0, (playTime - ctx.currentTime) * 1000);
      setTimeout(() => {
        if (this.isRunning && this.onStepChange) this.onStepChange(stepToPlay);
      }, delayMs);

      this.nextNoteTime += stepDur;
      this.currentStep = (this.currentStep + 1) % 16;
    }
  }

  scheduleStep(state, stepIdx, when, targetCtx = null, targetDest = null, trackForScope = true) {
    const anySolo = TRACK_DEFS.some((d) => state.tracks[d.id].solo);

    for (const def of TRACK_DEFS) {
      const tr = state.tracks[def.id];
      if (tr.mute) continue;
      if (anySolo && !tr.solo) continue;

      const deg = tr.steps[stepIdx];
      if (deg === undefined || deg < 0) continue;

      if (def.id === 'kick') {
        this.synth.triggerVoice('kick', 52, tr.patch, tr.vol, when, targetCtx, targetDest, trackForScope);
      } else if (def.id === 'chords') {
        const freqs = getChordFreqs(state.scale, deg);
        for (const f of freqs) {
          this.synth.triggerVoice('chords', f, tr.patch, tr.vol * 0.56, when, targetCtx, targetDest, trackForScope);
        }
      } else {
        const note = getScaleNote(state.scale, deg, def.octaveShift);
        this.synth.triggerVoice(def.id, note.freq, tr.patch, tr.vol, when, targetCtx, targetDest, trackForScope);
      }
    }
  }
}
