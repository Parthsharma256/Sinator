export const RATIO_SERIES = {
  harmonic: [1, 2, 3, 4, 5, 6, 7, 8],
  organ: [0.5, 1, 1.5, 2, 3, 4, 6, 8],
  bell: [1, 2.0, 2.76, 4.07, 5.4, 6.76, 8.1, 9.4],
  marimba: [1, 4, 9.2, 10, 12, 14, 16, 18],
  shimmer: [1, 1.005, 2, 2.008, 3, 4, 5, 6]
};

export const TRACK_DEFS = [
  { id: 'kick', name: 'Kick', color: '#111317', octaveShift: -1 },
  { id: 'bass', name: 'Bass', color: '#0D7A6F', octaveShift: -1 },
  { id: 'chords', name: 'Chords', color: '#2558A8', octaveShift: 0 },
  { id: 'lead', name: 'Lead', color: '#C46A14', octaveShift: 1 }
];

export const PATCHES = {
  kick_808: {
    name: '808 Sine Kick',
    ratioMode: 'harmonic',
    ratios: [1, 2, 3, 4, 5, 6, 7, 8],
    amps: [1.0, 0.22, 0.08, 0.03, 0, 0, 0, 0],
    decays: [0.42, 0.05, 0.03, 0.02, 0.04, 0.04, 0.04, 0.04],
    attackMs: 3,
    pitchDropHz: 118,
    dropTimeMs: 65,
    vibrato: 0
  },
  sub_bass: {
    name: 'Warm Sub Bass',
    ratioMode: 'harmonic',
    ratios: [1, 2, 3, 4, 5, 6, 7, 8],
    amps: [1.0, 0.38, 0.14, 0.06, 0.02, 0, 0, 0],
    decays: [0.44, 0.30, 0.16, 0.10, 0.08, 0.06, 0.06, 0.06],
    attackMs: 8,
    pitchDropHz: 0,
    dropTimeMs: 50,
    vibrato: 0
  },
  rhodes: {
    name: 'Rhodes E-Piano',
    ratioMode: 'harmonic',
    ratios: [1, 2, 3, 4, 5, 6, 7, 8],
    amps: [1.0, 0.42, 0.22, 0.09, 0.05, 0.03, 0.16, 0.04],
    decays: [0.95, 0.58, 0.34, 0.22, 0.14, 0.10, 0.08, 0.06],
    attackMs: 6,
    pitchDropHz: 0,
    dropTimeMs: 50,
    vibrato: 4
  },
  organ: {
    name: 'Drawbar Organ',
    ratioMode: 'organ',
    ratios: [0.5, 1, 1.5, 2, 3, 4, 6, 8],
    amps: [0.72, 1.0, 0.55, 0.46, 0.30, 0.24, 0.14, 0.08],
    decays: [0.55, 0.55, 0.50, 0.48, 0.42, 0.38, 0.32, 0.26],
    attackMs: 14,
    pitchDropHz: 0,
    dropTimeMs: 50,
    vibrato: 5
  }
};

export function clonePatch(patchKey) {
  const src = PATCHES[patchKey] || PATCHES.rhodes;
  return {
    patchKey,
    ratioMode: src.ratioMode,
    ratios: [...src.ratios],
    amps: [...src.amps],
    decays: [...src.decays],
    attackMs: src.attackMs,
    pitchDropHz: src.pitchDropHz,
    dropTimeMs: src.dropTimeMs,
    vibrato: src.vibrato
  };
}

