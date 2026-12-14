import { SCALES, getScaleNote, getChordFreqs } from './scales.js';
import { TRACK_DEFS, PATCHES, RATIO_SERIES, GROOVES, clonePatch, instantiateGroove } from './patches.js';
import { SineSynth } from './synth.js';
import { StepScheduler } from './scheduler.js';
import { FourierScope } from './scope.js';
import { exportOfflineWav, ScopeRecorder } from './export.js';
import {
  cloneStateData,
  encodeShareHash,
  decodeShareHash,
  saveLocal,
  loadLocal,
  HistoryStack
} from './storage.js';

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
const history = new HistoryStack(40);
const recorder = new ScopeRecorder();

let toastTimer = null;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

function loadInitialState() {
  const fromHash = decodeShareHash(window.location.hash);
  if (fromHash) return fromHash;
  const fromLocal = loadLocal();
  if (fromLocal) return fromLocal;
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

function pushHistory() {
  history.push(cloneStateData(state));
}

function persist() {
  saveLocal(state);
}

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

function setXray(enabled) {
  ui.xray = enabled;
  scope.setXray(enabled);
  xrayBtn.classList.toggle('active', enabled);
  xrayBtn.setAttribute('aria-pressed', String(enabled));
  hudMode.textContent = enabled ? 'X-RAY: 8 SINES' : 'SUMMED WAVE';
  hudMode.classList.toggle('xray-on', enabled);
}

function prefersReducedMotion() {
  return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

function animateReveal(el, yOffset = 6) {
  if (!el || !window.gsap || prefersReducedMotion()) return;
  window.gsap.fromTo(
    el,
    { opacity: 0, y: yOffset },
    { opacity: 1, y: 0, duration: 0.22, ease: 'power2.out', clearProps: 'opacity,transform' }
  );
}

function initIcons() {
  if (window.lucide && typeof window.lucide.createIcons === 'function') {
    window.lucide.createIcons();
  }
}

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
  animateReveal(isSeq ? sequencerView : sculptorView, 5);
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

// 4-Act "What's Happening?" Walkthrough
const GUIDE_ACTS = [
  {
    act: 'ACT I / IV — THE LITERAL SIN',
    title: 'Everything—LIKE EVERYTHING—is a sine wave.',
    copy: 'Zero drums. Zero mp3s. Zero samples. Zero audio files. Literally NOTHING in this entire app exists except ONE humble math curve: sin(x). If you hear a bassline, a Rhodes piano, or an 808 kick... congrats, you are getting gaslit by trigonometry.',
    callout: 'Wait... then what is actually hitting your speakers right now?? Just pure sine waves stacked on top of each other. Pure math and sine!!',
    demos: [
      { label: 'Fire Pure-Sine 808 Kick', run: () => auditionTrack('kick') },
      { label: 'Pluck Pure-Sine Rhodes', run: () => auditionTrack('chords') }
    ]
  },
  {
    act: 'ACT II / IV — STATS FOR NERDS',
    title: 'How 8 naked waves fool your brain',
    copy: 'In 1822, Joseph Fourier proved that ANY sound in the universe can be built by adding pure sine waves together. Stack a fundamental (1×) with faster overtones (2×, 3×, 7×), let each fade at its own speed, and BOOM! Your brain swears it just heard the school bell ring or your crush say "I like you".... or maybe not....',
    callout: '808 Kick = 1 sine wave nose-diving from 170 Hz to 52 Hz in 65ms. Glass Bell = weird ratios (1×, 2.76×, 5.4×) ringing out. Real world use case? NONE, literally none. +_+',
    demos: [
      { label: 'Open Fourier Sculptor', run: () => { closeGuide(); setTab('sculptor'); } }
    ]
  },
  {
    act: 'ACT III / IV — THE X-RAY EXPOSE',
    title: 'Catch the math red-handed',
    copy: 'Still do not believe it is all sine waves? Hit X-Ray Deconstruct (X) and watch the wave literally rip itself apart into 8 color-coded sine waves dancing live on screen. No hiding behind fake waveforms here.',
    callout: 'PRO MOVE: Turn X-Ray ON, switch VIEW to "Active Track", then drag the 8 harmonic pillars up and down like a mad scientist.',
    demos: [
      {
        label: 'Turn On X-Ray + Start Beat',
        run: () => {
          setXray(true);
          if (!scheduler.isRunning) togglePlay();
          closeGuide();
        }
      }
    ]
  },
  {
    act: 'ACT IV / IV — BUILD, RECORD, FLEX',
    title: 'Zero servers. Zero logins. Just vibes.',
    copy: 'Paint a 4-track beat in Sequencer (1)—every note is locked to a musical scale so you literally cannot hit a bad note. When it slaps, hit Export .wav for a crisp loop, Rec .webm to record the X-Ray waves dancing with your beat, or Share URL to cram your whole song into one Discord link.',
    callout: 'SHORTCUTS: [Space] Play · [X] X-Ray · [1/2] Switch Tabs · [A] Test Sound · [R] Rec .webm',
    demos: [
      {
        label: 'Smash Play & Question Reality',
        run: () => {
          closeGuide();
          if (!scheduler.isRunning) togglePlay();
        }
      }
    ]
  }
];

function renderGuide() {
  const step = GUIDE_ACTS[ui.guideStep];
  guideAct.textContent = step.act;
  guideTitle.textContent = step.title;
  guideCopy.textContent = step.copy;
  guideCallout.textContent = step.callout;

  guideDemoRow.innerHTML = '';
  for (const d of step.demos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-mini';
    b.textContent = d.label;
    b.onclick = d.run;
    guideDemoRow.appendChild(b);
  }

  guideDots.innerHTML = '';
  GUIDE_ACTS.forEach((_, idx) => {
    const dot = document.createElement('span');
    dot.className = 'guide-dot' + (idx === ui.guideStep ? ' active' : '');
    guideDots.appendChild(dot);
  });

  guidePrevBtn.disabled = ui.guideStep === 0;
  guideNextBtn.textContent = ui.guideStep === GUIDE_ACTS.length - 1 ? 'Start Creating' : 'Next Act →';
}

function openGuide(startAct = 0) {
  ui.guideStep = startAct;
  renderGuide();
  guideModal.classList.remove('hidden');
  animateReveal(guideModal.querySelector('.guide-card'), 10);
}

function closeGuide() {
  guideModal.classList.add('hidden');
}

guideBtn.addEventListener('click', () => openGuide(0));
guideCloseBtn.addEventListener('click', closeGuide);
guideModal.addEventListener('click', (e) => {
  if (e.target === guideModal) closeGuide();
});
guidePrevBtn.addEventListener('click', () => {
  if (ui.guideStep > 0) {
    ui.guideStep--;
    renderGuide();
  }
});
guideNextBtn.addEventListener('click', () => {
  if (ui.guideStep < GUIDE_ACTS.length - 1) {
    ui.guideStep++;
    renderGuide();
  } else {
    closeGuide();
  }
});

function renderDegreeStrip() {
  degreeStrip.innerHTML = '';
  const sc = SCALES[state.scale] || SCALES.d_minor_pent;
  sc.notes.slice(0, 8).forEach((note, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'deg-btn' + (ui.paintDegree === idx ? ' active' : '');
    btn.textContent = note.name;
    btn.onclick = () => {
      ui.paintDegree = idx;
      renderDegreeStrip();
      auditionTrack(ui.selectedTrack === 'kick' ? 'lead' : ui.selectedTrack);
    };
    degreeStrip.appendChild(btn);
  });
}

function renderSequencerGrid() {
  seqGrid.innerHTML = '';
  const sc = SCALES[state.scale] || SCALES.d_minor_pent;

  for (const def of TRACK_DEFS) {
    const tr = state.tracks[def.id];
    const row = document.createElement('div');
    row.className = 'track-row' + (ui.selectedTrack === def.id ? ' selected' : '');

    const meta = document.createElement('div');
    meta.className = 'track-meta';

    const badge = document.createElement('button');
    badge.type = 'button';
    badge.className = 'track-badge';
    badge.innerHTML = `<span class="track-dot" style="background:${def.color}"></span><span>${def.name}</span>`;
    badge.onclick = () => {
      ui.selectedTrack = def.id;
      renderSequencerGrid();
      renderSculptor();
    };

    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    muteBtn.className = 'ms-btn' + (tr.mute ? ' mute-on' : '');
    muteBtn.textContent = 'M';
    muteBtn.title = `Mute ${def.name}`;
    muteBtn.onclick = () => {
      pushHistory();
      tr.mute = !tr.mute;
      persist();
      renderSequencerGrid();
    };

    const soloBtn = document.createElement('button');
    soloBtn.type = 'button';
    soloBtn.className = 'ms-btn' + (tr.solo ? ' solo-on' : '');
    soloBtn.textContent = 'S';
    soloBtn.title = `Solo ${def.name}`;
    soloBtn.onclick = () => {
      pushHistory();
      tr.solo = !tr.solo;
      persist();
      renderSequencerGrid();
    };

    const vol = document.createElement('input');
    vol.type = 'range';
    vol.className = 'track-vol';
    vol.min = '0';
    vol.max = '1';
    vol.step = '0.02';
    vol.value = String(tr.vol);
    vol.title = `${def.name} Volume`;
    vol.oninput = () => {
      tr.vol = Number(vol.value);
    };
    vol.onchange = () => persist();

    meta.append(badge, muteBtn, soloBtn, vol);
    row.appendChild(meta);

    for (let s = 0; s < 16; s++) {
      const deg = tr.steps[s];
      const cell = document.createElement('button');
      cell.type = 'button';
      cell.dataset.step = String(s);
      cell.className = 'step-cell'
        + (s % 4 === 0 ? ' beat-start' : '')
        + (deg >= 0 ? ' on' : '')
        + (ui.playheadStep === s ? ' playhead' : '');

      if (deg >= 0) {
        cell.style.background = def.color;
        cell.textContent = def.id === 'kick'
          ? '●'
          : (sc.notes[deg % sc.notes.length]?.name || '●');
      } else {
        cell.textContent = s % 4 === 0 ? String(s / 4 + 1) : '';
      }

      cell.onclick = () => {
        synth.ensureContext();
        audioHint.classList.add('hidden');
        pushHistory();
        ui.selectedTrack = def.id;
        if (def.id === 'kick') {
          tr.steps[s] = tr.steps[s] >= 0 ? -1 : 0;
        } else if (tr.steps[s] === ui.paintDegree) {
          tr.steps[s] = -1;
        } else {
          tr.steps[s] = ui.paintDegree;
        }
        persist();
        renderSequencerGrid();
      };
      row.appendChild(cell);
    }

    seqGrid.appendChild(row);
  }
}

function updatePlayheadCells() {
  const cells = seqGrid.querySelectorAll('.step-cell');
  for (const c of cells) {
    c.classList.toggle('playhead', Number(c.dataset.step) === ui.playheadStep);
  }
}

function renderSculptor() {
  const tr = state.tracks[ui.selectedTrack];
  const patch = tr.patch;

  sculptTrackPills.innerHTML = '';
  for (const def of TRACK_DEFS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn btn-mini' + (ui.selectedTrack === def.id ? ' btn-primary' : '');
    b.innerHTML = `<span class="track-dot" style="background:${ui.selectedTrack === def.id ? '#101012' : def.color}"></span>${def.name}`;
    b.onclick = () => {
      ui.selectedTrack = def.id;
      renderSculptor();
      renderSequencerGrid();
    };
    sculptTrackPills.appendChild(b);
  }

  patchSelect.value = patch.patchKey || 'rhodes';
  ratioModeSelect.value = patch.ratioMode || 'harmonic';

  attackInput.value = String(patch.attackMs);
  attackVal.textContent = `${patch.attackMs} ms`;
  pitchDropInput.value = String(patch.pitchDropHz);
  pitchDropVal.textContent = `${patch.pitchDropHz} Hz`;
  dropTimeInput.value = String(patch.dropTimeMs);
  dropTimeVal.textContent = `${patch.dropTimeMs} ms`;
  vibratoInput.value = String(patch.vibrato);
  vibratoVal.textContent = `${(patch.vibrato / 10).toFixed(1)}%`;

  partialsRack.innerHTML = '';
  for (let i = 0; i < 8; i++) {
    const col = document.createElement('div');
    col.className = 'partial-col';

    const ratioLbl = document.createElement('div');
    ratioLbl.className = 'partial-ratio';
    ratioLbl.textContent = `${Number((patch.ratios[i] || i + 1).toFixed(2))}×`;

    const track = document.createElement('div');
    track.className = 'pillar-track';
    const fill = document.createElement('div');
    fill.className = 'pillar-fill';
    fill.style.height = `${Math.round((patch.amps[i] || 0) * 100)}%`;
    track.appendChild(fill);

    const pct = document.createElement('div');
    pct.className = 'pillar-pct';
    pct.textContent = `${Math.round((patch.amps[i] || 0) * 100)}%`;

    const updateFromPointer = (clientY) => {
      const rect = track.getBoundingClientRect();
      const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
      patch.amps[i] = Math.round(v * 100) / 100;
      fill.style.height = `${Math.round(patch.amps[i] * 100)}%`;
      pct.textContent = `${Math.round(patch.amps[i] * 100)}%`;
    };

    track.addEventListener('pointerdown', (e) => {
      synth.ensureContext();
      audioHint.classList.add('hidden');
      pushHistory();
      track.setPointerCapture(e.pointerId);
      updateFromPointer(e.clientY);
      const onMove = (ev) => updateFromPointer(ev.clientY);
      const onUp = () => {
        track.removeEventListener('pointermove', onMove);
        track.removeEventListener('pointerup', onUp);
        persist();
        if (!scheduler.isRunning) auditionTrack();
      };
      track.addEventListener('pointermove', onMove);
      track.addEventListener('pointerup', onUp);
    });

    const decayWrap = document.createElement('div');
    decayWrap.className = 'decay-wrap';
    const dSlider = document.createElement('input');
    dSlider.type = 'range';
    dSlider.className = 'decay-slider';
    dSlider.min = '0.03';
    dSlider.max = '1.6';
    dSlider.step = '0.01';
    dSlider.value = String(patch.decays[i] || 0.35);
    const dLbl = document.createElement('span');
    dLbl.className = 'decay-lbl';
    dLbl.textContent = `${Number(dSlider.value).toFixed(2)}s`;

    dSlider.oninput = () => {
      patch.decays[i] = Number(dSlider.value);
      dLbl.textContent = `${patch.decays[i].toFixed(2)}s`;
    };
    dSlider.onchange = () => {
      persist();
      if (!scheduler.isRunning) auditionTrack();
    };

    decayWrap.append(dSlider, dLbl);
    col.append(ratioLbl, track, pct, decayWrap);
    partialsRack.appendChild(col);
  }
}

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

xrayBtn.addEventListener('click', () => setXray(!ui.xray));
scopeSource.addEventListener('change', () => {
  ui.scopeSource = scopeSource.value;
});

tabSeqBtn.addEventListener('click', () => setTab('sequencer'));
tabSculptBtn.addEventListener('click', () => setTab('sculptor'));

auditionTrackBtn.addEventListener('click', () => auditionTrack());
auditionSculptBtn.addEventListener('click', () => auditionTrack());

clearTrackBtn.addEventListener('click', () => {
  pushHistory();
  state.tracks[ui.selectedTrack].steps = new Array(16).fill(-1);
  persist();
  renderSequencerGrid();
  showToast(`Cleared ${ui.selectedTrack} steps`);
});

randTrackBtn.addEventListener('click', () => {
  pushHistory();
  const id = ui.selectedTrack;
  const steps = new Array(16).fill(-1);
  if (id === 'kick') {
    for (let i = 0; i < 16; i++) {
      if (i % 4 === 0 || (Math.random() < 0.18 && i % 2 === 0)) steps[i] = 0;
    }
  } else {
    const density = id === 'chords' ? 0.25 : 0.44;
    for (let i = 0; i < 16; i++) {
      if (Math.random() < density) steps[i] = Math.floor(Math.random() * 6);
    }
  }
  state.tracks[id].steps = steps;
  persist();
  renderSequencerGrid();
  showToast(`Shuffled ${id} pattern`);
});

patchSelect.addEventListener('change', () => {
  pushHistory();
  state.tracks[ui.selectedTrack].patch = clonePatch(patchSelect.value);
  persist();
  renderSculptor();
  if (!scheduler.isRunning) auditionTrack();
  showToast(`Applied ${PATCHES[patchSelect.value].name}`);
});

ratioModeSelect.addEventListener('change', () => {
  pushHistory();
  const mode = ratioModeSelect.value;
  const p = state.tracks[ui.selectedTrack].patch;
  p.ratioMode = mode;
  p.ratios = [...(RATIO_SERIES[mode] || RATIO_SERIES.harmonic)];
  persist();
  renderSculptor();
  if (!scheduler.isRunning) auditionTrack();
});

attackInput.addEventListener('input', () => {
  state.tracks[ui.selectedTrack].patch.attackMs = Number(attackInput.value);
  attackVal.textContent = `${attackInput.value} ms`;
});
attackInput.addEventListener('change', persist);

pitchDropInput.addEventListener('input', () => {
  state.tracks[ui.selectedTrack].patch.pitchDropHz = Number(pitchDropInput.value);
  pitchDropVal.textContent = `${pitchDropInput.value} Hz`;
});
pitchDropInput.addEventListener('change', persist);

dropTimeInput.addEventListener('input', () => {
  state.tracks[ui.selectedTrack].patch.dropTimeMs = Number(dropTimeInput.value);
  dropTimeVal.textContent = `${dropTimeInput.value} ms`;
});
dropTimeInput.addEventListener('change', persist);

vibratoInput.addEventListener('input', () => {
  state.tracks[ui.selectedTrack].patch.vibrato = Number(vibratoInput.value);
  vibratoVal.textContent = `${(Number(vibratoInput.value) / 10).toFixed(1)}%`;
});
vibratoInput.addEventListener('change', persist);

undoBtn.addEventListener('click', () => {
  const prev = history.undo(cloneStateData(state));
  if (!prev) return;
  Object.assign(state, prev);
  syncTransportUI();
  renderDegreeStrip();
  renderSequencerGrid();
  renderSculptor();
  persist();
});

redoBtn.addEventListener('click', () => {
  const next = history.redo(cloneStateData(state));
  if (!next) return;
  Object.assign(state, next);
  syncTransportUI();
  renderDegreeStrip();
  renderSequencerGrid();
  renderSculptor();
  persist();
});

wavBtn.addEventListener('click', async () => {
  const wavLabelEl = document.getElementById('wavLabel') || wavBtn;
  wavBtn.disabled = true;
  wavLabelEl.textContent = 'Rendering…';
  try {
    const bytes = await exportOfflineWav(state, scheduler);
    showToast(`Exported 2-bar WAV (${Math.round(bytes / 1024)} KB)`);
  } catch (err) {
    showToast(err && err.message ? err.message : 'WAV export failed');
  } finally {
    wavBtn.disabled = false;
    wavLabelEl.textContent = 'Export .wav';
  }
});

function toggleWebmRecord() {
  synth.ensureContext();
  audioHint.classList.add('hidden');
  if (recorder.isRecording) {
    recorder.stop();
    return;
  }
  if (!scheduler.isRunning) {
    scheduler.start();
    syncTransportUI();
  }
  webmBtn.classList.add('recording');
  webmLabel.textContent = '00:00';
  recorder.start(scopeCanvas, synth.getRecordStream(), {
    onTick: (sec) => {
      const mm = String(Math.floor(sec / 60)).padStart(2, '0');
      const ss = String(sec % 60).padStart(2, '0');
      webmLabel.textContent = `${mm}:${ss}`;
    },
    onFinish: (bytes) => {
      webmBtn.classList.remove('recording');
      webmLabel.textContent = 'Rec .webm';
      showToast(`Saved .webm (${Math.max(1, Math.round(bytes / 1024))} KB)`);
    },
    onError: (msg) => {
      webmBtn.classList.remove('recording');
      webmLabel.textContent = 'Rec .webm';
      showToast(msg);
    }
  });
}

webmBtn.addEventListener('click', toggleWebmRecord);

shareBtn.addEventListener('click', async () => {
  const hash = encodeShareHash(state);
  try {
    window.history.replaceState(null, '', hash);
  } catch {
    // Ignore iframe history restrictions
  }
  const url = window.location.href.split('#')[0] + hash;
  try {
    await navigator.clipboard.writeText(url);
    showToast('Share URL copied to clipboard');
  } catch {
    showToast('URL hash updated in address bar');
  }
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !guideModal.classList.contains('hidden')) {
    closeGuide();
    return;
  }
  if (e.target && ['INPUT', 'SELECT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    togglePlay();
  } else if (e.key === '?') {
    if (guideModal.classList.contains('hidden')) openGuide(0);
    else closeGuide();
  } else if (e.key === 'x' || e.key === 'X') {
    setXray(!ui.xray);
  } else if (e.key === '1') {
    setTab('sequencer');
  } else if (e.key === '2') {
    setTab('sculptor');
  } else if (e.key === 'a' || e.key === 'A') {
    auditionTrack();
  } else if (e.key === 'r' || e.key === 'R') {
    toggleWebmRecord();
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
    e.preventDefault();
    if (e.shiftKey) redoBtn.click();
    else undoBtn.click();
  } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
    e.preventDefault();
    redoBtn.click();
  }
});

// Scope ResizeObserver
function resizeScope() {
  const rect = scopeWrap.getBoundingClientRect();
  scope.resize(rect.width, rect.height);
}
new ResizeObserver(resizeScope).observe(scopeWrap);
resizeScope();

syncTransportUI();
renderDegreeStrip();
renderSequencerGrid();
renderSculptor();

let lastTs = performance.now();
function loop(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  const activeCount = scope.draw(dt, synth, state, ui);
  hudSines.textContent = `SINES ${String(activeCount).padStart(2, '0')}`;
  requestAnimationFrame(loop);
}
initIcons();
window.addEventListener('load', initIcons, { once: true });
requestAnimationFrame(loop);
