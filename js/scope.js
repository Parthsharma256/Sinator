const PARTIAL_COLORS = [
  '#0D7A6F',
  '#2558A8',
  '#C46A14',
  '#111317',
  '#0F766E',
  '#3B6EC2',
  '#D97706',
  '#525B66'
];

/**
 * Analytic 60fps Oscilloscope + X-Ray Deconstruct renderer.
 * Computes exact partial sine curves directly from active synth voices
 * (or previews the selected track's patch gently when paused).
 */
export class FourierScope {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.xrayTarget = 0;
    this.xrayMix = 0;
    this.phase = 0;
    this.w = 800;
    this.h = 172;
  }

  resize(width, height) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = Math.max(1, width);
    this.h = Math.max(1, height);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  setXray(enabled) {
    this.xrayTarget = enabled ? 1 : 0;
  }

  draw(dt, synth, state, ui) {
    const ctx = this.ctx;
    const w = this.w;
    const h = this.h;

    this.xrayMix += (this.xrayTarget - this.xrayMix) * Math.min(1, dt * 11);
    this.phase += dt * 5.2;

    // Clean lab oscilloscope surface & graticule
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(17, 19, 23, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5);
    ctx.lineTo(w, h * 0.5);
    ctx.stroke();

    const voices = synth.pruneVoices();
    const now = synth.ctx ? synth.ctx.currentTime : 0;

    // Filter voices by scopeSource ('all' or 'selected')
    const filtered = ui.scopeSource === 'selected'
      ? voices.filter((v) => v.trackId === ui.selectedTrack)
      : voices;

    // Compute live instantaneous partial energies (8 lanes)
    const partialEnergy = new Float32Array(8);
    const partialRatios = new Float32Array(8);
    const activeTrackPatch = state.tracks[ui.selectedTrack].patch;
    for (let i = 0; i < 8; i++) partialRatios[i] = activeTrackPatch.ratios[i] || i + 1;

    let totalOscs = 0;
    if (filtered.length > 0) {
      const latest = filtered[filtered.length - 1];
      for (let i = 0; i < 8; i++) partialRatios[i] = latest.ratios[i] || i + 1;

      for (const v of filtered) {
        if (now < v.startTime) continue;
        totalOscs += v.partialsCount;
        const elapsed = now - v.startTime;
        for (let i = 0; i < 8; i++) {
          const a = v.amps[i] || 0;
          if (a < 0.01) continue;
          const att = elapsed < v.attackSec ? elapsed / Math.max(0.002, v.attackSec) : 1;
          const dec = elapsed > v.attackSec
            ? Math.exp(-3.6 * ((elapsed - v.attackSec) / Math.max(0.025, v.decays[i] || 0.35)))
            : 1;
          partialEnergy[i] += a * v.volume * att * dec;
        }
      }
    } else {
      // Idle preview of the selected track's Fourier shape at low gentle amplitude
      for (let i = 0; i < 8; i++) {
        partialEnergy[i] = (activeTrackPatch.amps[i] || 0) * 0.32;
      }
    }

    // Normalize energies gently so scope stays crisp inside bounds
    let maxSum = 0;
    for (let i = 0; i < 8; i++) maxSum += partialEnergy[i];
    const scaleNorm = maxSum > 1.35 ? 1.35 / maxSum : 1;

    const leftPad = this.xrayMix > 0.06 ? 56 : 14;
    const rightPad = 14;
    const plotW = Math.max(40, w - leftPad - rightPad);
    const samples = 180;
    const cycles = 2.0;

    // 1. Draw individual pure sine waves (fading & separating smoothly with xrayMix)
    if (this.xrayMix > 0.02) {
      const laneH = (h - 20) / 8;
      for (let p = 0; p < 8; p++) {
        const energy = partialEnergy[p] * scaleNorm;
        const targetY = 10 + laneH * (p + 0.5);
        const yCenter = h * 0.5 + (targetY - h * 0.5) * this.xrayMix;
        const laneAmp = (laneH * 0.42) * Math.min(1, energy * 1.45);
        const ratio = partialRatios[p];

        if (this.xrayMix > 0.25) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, (this.xrayMix - 0.25) / 0.5);
          ctx.fillStyle = energy > 0.04 ? PARTIAL_COLORS[p] : '#8B95A1';
          ctx.font = '600 10px "IBM Plex Mono", monospace';
          ctx.textBaseline = 'middle';
          ctx.fillText(`${Number(ratio.toFixed(1))}×`, 10, targetY);
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = Math.max(0.12, this.xrayMix * (energy > 0.02 ? 0.95 : 0.22));
        ctx.strokeStyle = PARTIAL_COLORS[p];
        ctx.lineWidth = energy > 0.06 ? 1.8 : 1.0;
        ctx.beginPath();
        for (let s = 0; s <= samples; s++) {
          const t = s / samples;
          const x = leftPad + t * plotW;
          const y = yCenter - Math.sin(t * Math.PI * 2 * cycles * ratio + this.phase * Math.min(3.5, ratio)) * laneAmp;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();
      }
    }

    // 2. Draw summed composite waveform (prominent when X-Ray OFF, ghosted reference when X-Ray ON)
    const sumAlpha = 1 - this.xrayMix * 0.82;
    if (sumAlpha > 0.05) {
      const sumAmp = (h * 0.38) * scaleNorm;
      ctx.save();
      ctx.globalAlpha = sumAlpha;
      ctx.strokeStyle = '#111317';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      for (let s = 0; s <= samples; s++) {
        const t = s / samples;
        const x = leftPad + t * plotW;
        let yVal = 0;
        for (let p = 0; p < 8; p++) {
          const e = partialEnergy[p];
          if (e < 0.005) continue;
          const r = partialRatios[p];
          yVal += Math.sin(t * Math.PI * 2 * cycles * r + this.phase * Math.min(3.5, r)) * e;
        }
        const y = h * 0.5 - yVal * sumAmp;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
    }

    return totalOscs;
  }
}
