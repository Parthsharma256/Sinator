import { SCALES, getScaleNote, getChordFreqs } from './scales.js';
import { TRACK_DEFS, PATCHES, RATIO_SERIES, GROOVES, clonePatch, instantiateGroove } from './patches.js';
import { SineSynth } from './synth.js';
import { StepScheduler } from './scheduler.js';
import { FourierScope } from './scope.js';

const playBtn = document.getElementById('playBtn');
const playIcon = document.getElementById('playIcon');
const playLabel = document.getElementById('playLabel');
const brandLed = document.getElementById('brandLed');
const bpmInput = document.getElementById('bpmInput');
const bpmVal = document.getElementById('bpmVal');
const scaleSelect = document.getElementById('scaleSelect');
const grooveSelect = document.getElementById('grooveSelect');
const guideBtn = document.getElementById('guideBtn');
const wavBtn = document.getElementById('wavBtn');
const webmBtn = document.getElementById('webmBtn');
const webmLabel = document.getElementById('webmLabel');
const shareBtn = document.getElementById('shareBtn');

const xrayBtn = document.getElementById('xrayBtn');
const scopeSource = document.getElementById('scopeSource');
const echoBtn = document.getElementById('echoBtn');
const hudSines = document.getElementById('hudSines');
const hudStep = document.getElementById('hudStep');
const hudMode = document.getElementById('hudMode');
const scopeWrap = document.getElementById('scopeWrap');
const scopeCanvas = document.getElementById('scopeCanvas');
const audioHint = document.getElementById('audioHint');

const tabSeqBtn = document.getElementById('tabSeqBtn');
const tabSculptBtn = document.getElementById('tabSculptBtn');
const sequencerView = document.getElementById('sequencerView');
const sculptorView = document.getElementById('sculptorView');
const undoBtn = document.getElementById('undoBtn');
const redoBtn = document.getElementById('redoBtn');

const degreeStrip = document.getElementById('degreeStrip');
const seqGrid = document.getElementById('seqGrid');
const auditionTrackBtn = document.getElementById('auditionTrackBtn');
const randTrackBtn = document.getElementById('randTrackBtn');
const clearTrackBtn = document.getElementById('clearTrackBtn');

const sculptTrackPills = document.getElementById('sculptTrackPills');
const patchSelect = document.getElementById('patchSelect');
const ratioModeSelect = document.getElementById('ratioModeSelect');
const auditionSculptBtn = document.getElementById('auditionSculptBtn');
const partialsRack = document.getElementById('partialsRack');
const attackInput = document.getElementById('attackInput');
const attackVal = document.getElementById('attackVal');
const pitchDropInput = document.getElementById('pitchDropInput');
const pitchDropVal = document.getElementById('pitchDropVal');
const dropTimeInput = document.getElementById('dropTimeInput');
const dropTimeVal = document.getElementById('dropTimeVal');
const vibratoInput = document.getElementById('vibratoInput');
const vibratoVal = document.getElementById('vibratoVal');
const toastEl = document.getElementById('toast');

// Walkthrough modal elements
const guideModal = document.getElementById('guideModal');
const guideAct = document.getElementById('guideAct');
const guideTitle = document.getElementById('guideTitle');
const guideCopy = document.getElementById('guideCopy');
const guideCallout = document.getElementById('guideCallout');
const guideDemoRow = document.getElementById('guideDemoRow');
const guideDots = document.getElementById('guideDots');
const guideCloseBtn = document.getElementById('guideCloseBtn');
const guidePrevBtn = document.getElementById('guidePrevBtn');
const guideNextBtn = document.getElementById('guideNextBtn');

const synth = new SineSynth();
const scope = new FourierScope(scopeCanvas);

function showToast() {}

function loadInitialState() {
  return instantiateGroove(GROOVES[0]);
}

const state = loadInitialState();
const ui = {
  tab: 'sequencer',
  selectedTrack: 'chords',
  paintDegree: 0,
  xray: false,
  scopeSource: 'all',
  playheadStep: -1,
  guideStep: 0
};

const scheduler = new StepScheduler(
  synth,
  () => state,
  (stepIdx) => {
    ui.playheadStep = stepIdx;
    hudStep.textContent = `STEP ${String(stepIdx + 1).padStart(2, '0')}/16`;
    updatePlayheadCells();
  }
);

// Populate dropdowns
for (const [k, sc] of Object.entries(SCALES)) {
  const o = document.createElement('option');
  o.value = k;
  o.textContent = sc.name;
  scaleSelect.appendChild(o);
}
for (const g of GROOVES) {
  const o = document.createElement('option');
  o.value = g.id;
  o.textContent = g.name;
  grooveSelect.appendChild(o);
}
for (const [k, p] of Object.entries(PATCHES)) {
  const o = document.createElement('option');
  o.value = k;
  o.textContent = p.name;
  patchSelect.appendChild(o);
}

function pushHistory() {}
function persist() {}

function syncTransportUI() {
  bpmInput.value = String(state.bpm);
  bpmVal.textContent = String(state.bpm);
  scaleSelect.value = state.scale;
  echoBtn.classList.toggle('active', Boolean(state.echo));
  echoBtn.setAttribute('aria-pressed', String(Boolean(state.echo)));
  playBtn.classList.toggle('playing', scheduler.isRunning);
  playIcon.textContent = scheduler.isRunning ? '❚❚' : '▶';
  playLabel.textContent = scheduler.isRunning ? 'Pause' : 'Play';
  brandLed.classList.toggle('live', scheduler.isRunning);
  synth.setBpm(state.bpm);
  synth.setEcho(Boolean(state.echo));
}

function setXray() {}

function setTab(tabName) {
  ui.tab = tabName;
  const isSeq = tabName === 'sequencer';
  sequencerView.classList.toggle('hidden', !isSeq);
  sculptorView.classList.toggle('hidden', isSeq);
  tabSeqBtn.classList.toggle('active', isSeq);
  tabSeqBtn.setAttribute('aria-selected', String(isSeq));
  tabSculptBtn.classList.toggle('active', !isSeq);
  tabSculptBtn.setAttribute('aria-selected', String(!isSeq));
  if (!isSeq) renderSculptor();
}

function auditionTrack(trackId = ui.selectedTrack) {
  const ctx = synth.ensureContext();
  audioHint.classList.add('hidden');
  const def = TRACK_DEFS.find((d) => d.id === trackId);
  const tr = state.tracks[trackId];
  if (!def || !tr) return;

  if (trackId === 'kick') {
    synth.triggerVoice('kick', 52, tr.patch, tr.vol, ctx.currentTime);
  } else if (trackId === 'chords') {
    const freqs = getChordFreqs(state.scale, ui.paintDegree);
    for (const f of freqs) {
      synth.triggerVoice('chords', f, tr.patch, tr.vol * 0.56, ctx.currentTime);
    }
  } else {
    const note = getScaleNote(state.scale, ui.paintDegree, def.octaveShift);
    synth.triggerVoice(trackId, note.freq, tr.patch, tr.vol, ctx.currentTime);
  }
}

function renderDegreeStrip() {}
function renderSequencerGrid() {}
function updatePlayheadCells() {}

function renderSculptor() {}

function togglePlay() {
  synth.ensureContext();
  audioHint.classList.add('hidden');
  if (scheduler.isRunning) {
    scheduler.stop();
    ui.playheadStep = -1;
    updatePlayheadCells();
  } else {
    scheduler.start();
  }
  syncTransportUI();
}

playBtn.addEventListener('click', togglePlay);

bpmInput.addEventListener('input', () => {
  state.bpm = Number(bpmInput.value);
  bpmVal.textContent = String(state.bpm);
  synth.setBpm(state.bpm);
});
bpmInput.addEventListener('change', persist);

scaleSelect.addEventListener('change', () => {
  pushHistory();
  state.scale = scaleSelect.value;
  persist();
  renderDegreeStrip();
  renderSequencerGrid();
});

grooveSelect.addEventListener('change', () => {
  const g = GROOVES.find((x) => x.id === grooveSelect.value);
  if (!g) return;
  pushHistory();
  Object.assign(state, instantiateGroove(g));
  syncTransportUI();
  renderDegreeStrip();
  renderSequencerGrid();
  renderSculptor();
  persist();
  showToast(`Loaded "${g.name}"`);
});

echoBtn.addEventListener('click', () => {
  state.echo = !state.echo;
  syncTransportUI();
  persist();
});

tabSeqBtn.addEventListener('click', () => setTab('sequencer'));
tabSculptBtn.addEventListener('click', () => setTab('sculptor'));

// Scope ResizeObserver
function resizeScope() {
  const rect = scopeWrap.getBoundingClientRect();
  scope.resize(rect.width, rect.height);
}
window.addEventListener('resize', resizeScope);
resizeScope();

syncTransportUI();
renderDegreeStrip();
renderSequencerGrid();
renderSculptor();

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  scope.draw(dt, synth, state, ui);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
