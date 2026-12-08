/**
 * Encodes an AudioBuffer into a clean 16-bit stereo PCM WAV Blob.
 */
function encodeWav(buffer) {
  const numChannels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const arrayBuf = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuf);

  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const chData = [];
  for (let c = 0; c < numChannels; c++) chData.push(buffer.getChannelData(c));

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, chData[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuf], { type: 'audio/wav' });
}

/**
 * Offline renders a crisp 2-bar (32-step) pure-sine WAV loop directly in the browser.
 */
export async function exportOfflineWav(state, scheduler) {
  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!OfflineCtx) throw new Error('OfflineAudioContext is not supported.');

  const sampleRate = 44100;
  const stepDur = 60 / Math.max(50, state.bpm) / 4;
  const totalSec = stepDur * 32 + 0.6;
  const offline = new OfflineCtx(2, Math.ceil(totalSec * sampleRate), sampleRate);

  const limiter = offline.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.ratio.value = 10;
  limiter.connect(offline.destination);

  const master = offline.createGain();
  master.gain.value = 0.8;
  master.connect(limiter);

  for (let bar = 0; bar < 2; bar++) {
    for (let s = 0; s < 16; s++) {
      const when = (bar * 16 + s) * stepDur + 0.02;
      scheduler.scheduleStep(state, s, when, offline, master, false);
    }
  }

  const rendered = await offline.startRendering();
  const blob = encodeWav(rendered);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sinator-${state.bpm}bpm-${Date.now().toString(36)}.wav`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return blob.size;
}

const MIME_CANDIDATES = [
  'video/webm;codecs=vp9,opus',
  'video/webm;codecs=vp8,opus',
  'video/webm;codecs=vp8',
  'video/webm'
];

export class ScopeRecorder {
  constructor() {
    this.recorder = null;
    this.chunks = [];
    this.isRecording = false;
    this.startedAt = 0;
    this.timerId = null;
  }

  start(canvas, audioStream, { onTick, onFinish, onError }) {
    if (this.isRecording) return;
    if (typeof MediaRecorder === 'undefined' || typeof canvas.captureStream !== 'function') {
      if (onError) onError('MediaRecorder is unavailable in this browser.');
      return;
    }

    try {
      const vStream = canvas.captureStream(30);
      const tracks = [...vStream.getVideoTracks()];
      if (audioStream) tracks.push(...audioStream.getAudioTracks());
      const combined = new MediaStream(tracks);

      let mimeType = '';
      for (const cand of MIME_CANDIDATES) {
        if (MediaRecorder.isTypeSupported(cand)) {
          mimeType = cand;
          break;
        }
      }

      this.chunks = [];
      this.recorder = new MediaRecorder(combined, mimeType ? { mimeType, videoBitsPerSecond: 3000000 } : {});
      this.recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) this.chunks.push(ev.data);
      };
      this.recorder.onstop = () => {
        clearInterval(this.timerId);
        this.isRecording = false;
        const blob = new Blob(this.chunks, { type: mimeType || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `sinator-xray-${Date.now().toString(36)}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        if (onFinish) onFinish(blob.size);
      };

      this.recorder.start(250);
      this.isRecording = true;
      this.startedAt = performance.now();
      this.timerId = setInterval(() => {
        const sec = Math.floor((performance.now() - this.startedAt) / 1000);
        if (onTick) onTick(sec);
      }, 250);
    } catch (err) {
      this.isRecording = false;
      if (onError) onError(err && err.message ? err.message : 'Recording failed.');
    }
  }

  stop() {
    if (this.recorder && this.isRecording) this.recorder.stop();
  }
}
