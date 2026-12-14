const PARTIAL_COLORS = [
  '#E85D4A',
  '#E8824A',
  '#E5B84B',
  '#9ED15A',
  '#45C49E',
  '#4AAAD8',
  '#6B85E8',
  '#A87AE8'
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
    this.h = 196;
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
    ctx.fillStyle = '#0A0A0C';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
    ctx.lineWidth = 1;
    for (let x = 64; x < w; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = 32; y < h; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    const midY = Math.round(h * 0.5) + 0.5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(w, midY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    for (let x = 16; x < w; x += 16) {
      const tickH = x % 64 === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.moveTo(x + 0.5, midY - tickH);
      ctx.lineTo(x + 0.5, midY + tickH);
      ctx.stroke();
    }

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
        partialEnergy[i] = (activeTrackPatch.amps[i] || 0) * 0.34;
      }
    }

    // Normalize energies gently so scope stays crisp inside bounds
    let maxSum = 0;
    for (let i = 0; i < 8; i++) maxSum += partialEnergy[i];
    const scaleNorm = maxSum > 1.35 ? 1.35 / maxSum : 1;

    const leftPad = this.xrayMix > 0.06 ? 56 : 16;
    const rightPad = 16;
    const plotW = Math.max(40, w - leftPad - rightPad);
    const samples = 180;
    const cycles = 2.0;

    // 1. Draw individual pure sine waves (fading & separating smoothly with xrayMix)
    if (this.xrayMix > 0.02) {
      const laneH = (h - 20) / 8;
      ctx.font = '500 10.5px "IBM Plex Mono", monospace';
      ctx.textBaseline = 'middle';

      for (let i = 0; i < 8; i++) {
        const laneY = 10 + laneH * (i + 0.5);
        const yCenter = h * 0.5 + (laneY - h * 0.5) * this.xrayMix;
        const ampPx = Math.min(laneH * 0.44, partialEnergy[i] * scaleNorm * (laneH * 0.62));
        const ratio = partialRatios[i];
        const color = PARTIAL_COLORS[i % PARTIAL_COLORS.length];

        if (this.xrayMix > 0.25) {
          ctx.fillStyle = color;
          ctx.globalAlpha = Math.min(0.95, this.xrayMix * (partialEnergy[i] > 0.015 ? 0.95 : 0.38));
          ctx.fillText(`${Number(ratio.toFixed(2))}×`, 12, yCenter);
        }

        ctx.beginPath();
        for (let s = 0; s <= samples; s++) {
          const u = s / samples;
          const x = leftPad + u * plotW;
          const y = yCenter - Math.sin(u * Math.PI * 2 * cycles * ratio + this.phase * Math.min(3, ratio * 0.55)) * ampPx;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = color;
        ctx.lineWidth = partialEnergy[i] > 0.03 ? 1.75 : 1.0;
        ctx.globalAlpha = this.xrayMix * (partialEnergy[i] > 0.02 ? 0.92 : 0.2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }

    // 2. Draw summed composite waveform (prominent when X-Ray OFF, ghosted reference when X-Ray ON)
    const sumAlpha = 1 - this.xrayMix * 0.8;
    const sumAmp = h * 0.36;
    ctx.beginPath();
    for (let s = 0; s <= samples; s++) {
      const u = s / samples;
      let ySum = 0;
      for (let i = 0; i < 8; i++) {
        const e = partialEnergy[i] * scaleNorm;
        if (e < 0.002) continue;
        const ratio = partialRatios[i];
        ySum += Math.sin(u * Math.PI * 2 * cycles * ratio + this.phase * Math.min(3, ratio * 0.55)) * e;
      }
      const x = leftPad + u * plotW;
      const y = h * 0.5 - ySum * sumAmp;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = this.xrayMix > 0.45 ? 'rgba(244, 241, 234, 0.22)' : '#F4F1EA';
    ctx.lineWidth = this.xrayMix > 0.45 ? 1.25 : 2.1;
    ctx.globalAlpha = sumAlpha;
    ctx.stroke();
    ctx.globalAlpha = 1;

    return totalOscs;
  }
}
