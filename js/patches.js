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
  },
  glass_bell: {
    name: 'Glass Bell',
    ratioMode: 'bell',
    ratios: [1, 2.0, 2.76, 4.07, 5.4, 6.76, 8.1, 9.4],
    amps: [0.85, 0.36, 0.52, 0.24, 0.34, 0.14, 0.09, 0.04],
    decays: [1.25, 0.92, 0.80, 0.55, 0.42, 0.28, 0.18, 0.12],
    attackMs: 4,
    pitchDropHz: 0,
    dropTimeMs: 50,
    vibrato: 0
  },
  marimba: {
    name: 'Wood Marimba',
    ratioMode: 'marimba',
    ratios: [1, 4, 9.2, 10, 12, 14, 16, 18],
    amps: [1.0, 0.28, 0.10, 0.04, 0, 0, 0, 0],
    decays: [0.36, 0.08, 0.03, 0.02, 0.03, 0.03, 0.03, 0.03],
    attackMs: 3,
    pitchDropHz: 0,
    dropTimeMs: 45,
    vibrato: 0
  },
  flute: {
    name: 'Hollow Flute',
    ratioMode: 'harmonic',
    ratios: [1, 2, 3, 4, 5, 6, 7, 8],
    amps: [1.0, 0.08, 0.30, 0.04, 0.12, 0.02, 0.04, 0],
    decays: [0.62, 0.40, 0.48, 0.28, 0.32, 0.20, 0.16, 0.12],
    attackMs: 52,
    pitchDropHz: 0,
    dropTimeMs: 50,
    vibrato: 9
  },
  shimmer_pad: {
    name: 'Shimmer Pad',
    ratioMode: 'shimmer',
    ratios: [1, 1.005, 2, 2.008, 3, 4, 5, 6],
    amps: [0.90, 0.85, 0.42, 0.38, 0.24, 0.16, 0.08, 0.04],
    decays: [1.45, 1.42, 1.15, 1.10, 0.88, 0.66, 0.45, 0.30],
    attackMs: 135,
    pitchDropHz: 0,
    dropTimeMs: 50,
    vibrato: 6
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

// -1 means step OFF; >= 0 means scale degree index
export const GROOVES = [
  {
    id: 'midnight-808',
    name: 'Midnight 808',
    bpm: 112,
    scale: 'd_minor_pent',
    echo: true,
    tracks: {
      kick: { patch: 'kick_808', vol: 0.92, mute: false, solo: false, steps: [0, -1, -1, -1, 0, -1, -1, -1, 0, -1, 0, -1, 0, -1, -1, -1] },
      bass: { patch: 'sub_bass', vol: 0.78, mute: false, solo: false, steps: [0, -1, -1, 0, -1, -1, 2, -1, 3, -1, -1, 2, -1, -1, 1, -1] },
      chords: { patch: 'rhodes', vol: 0.62, mute: false, solo: false, steps: [0, -1, -1, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, -1, 1, -1] },
      lead: { patch: 'glass_bell', vol: 0.56, mute: false, solo: false, steps: [-1, -1, 4, -1, -1, 5, -1, 4, -1, -1, 6, -1, 5, -1, 3, -1] }
    }
  },
  {
    id: 'glass-study',
    name: 'Glass Bell Study',
    bpm: 104,
    scale: 'f_lydian',
    echo: true,
    tracks: {
      kick: { patch: 'kick_808', vol: 0.85, mute: false, solo: false, steps: [0, -1, -1, -1, -1, -1, 0, -1, 0, -1, -1, -1, -1, -1, -1, -1] },
      bass: { patch: 'sub_bass', vol: 0.74, mute: false, solo: false, steps: [0, -1, -1, -1, 4, -1, -1, -1, 3, -1, -1, -1, 2, -1, -1, -1] },
      chords: { patch: 'shimmer_pad', vol: 0.58, mute: false, solo: false, steps: [0, -1, -1, -1, -1, -1, -1, -1, 3, -1, -1, -1, -1, -1, -1, -1] },
      lead: { patch: 'marimba', vol: 0.66, mute: false, solo: false, steps: [0, -1, 2, 4, -1, 5, -1, 4, 3, -1, 5, 6, -1, 4, 2, -1] }
    }
  },
  {
    id: 'drawbar-pulse',
    name: 'Drawbar Pulse',
    bpm: 122,
    scale: 'c_dorian',
    echo: true,
    tracks: {
      kick: { patch: 'kick_808', vol: 0.90, mute: false, solo: false, steps: [0, -1, -1, -1, 0, -1, -1, -1, 0, -1, -1, -1, 0, -1, 0, -1] },
      bass: { patch: 'sub_bass', vol: 0.80, mute: false, solo: false, steps: [0, -1, 0, -1, -1, 2, -1, 3, 4, -1, 3, -1, -1, 2, -1, 1] },
      chords: { patch: 'organ', vol: 0.54, mute: false, solo: false, steps: [-1, -1, 0, -1, -1, -1, 2, -1, -1, -1, 3, -1, -1, 1, -1, -1] },
      lead: { patch: 'flute', vol: 0.62, mute: false, solo: false, steps: [4, -1, -1, 5, -1, -1, 6, -1, 4, -1, 3, -1, -1, 5, -1, -1] }
    }
  },
  {
    id: 'hirajoshi-drift',
    name: 'Hirajoshi Drift',
    bpm: 94,
    scale: 'a_hirajoshi',
    echo: true,
    tracks: {
      kick: { patch: 'kick_808', vol: 0.82, mute: false, solo: false, steps: [0, -1, -1, -1, -1, -1, -1, -1, 0, -1, -1, 0, -1, -1, -1, -1] },
      bass: { patch: 'sub_bass', vol: 0.72, mute: false, solo: false, steps: [0, -1, -1, -1, -1, 2, -1, -1, 3, -1, -1, -1, 1, -1, -1, -1] },
      chords: { patch: 'rhodes', vol: 0.58, mute: false, solo: false, steps: [0, -1, -1, -1, 2, -1, -1, -1, -1, -1, 3, -1, -1, -1, -1, -1] },
      lead: { patch: 'glass_bell', vol: 0.60, mute: false, solo: false, steps: [-1, 3, -1, 4, -1, -1, 5, -1, -1, 4, -1, 3, -1, 2, -1, 0] }
    }
  }
];

export function instantiateGroove(groove) {
  const tracks = {};
  for (const def of TRACK_DEFS) {
    const t = groove.tracks[def.id];
    tracks[def.id] = {
      id: def.id,
      vol: t.vol,
      mute: Boolean(t.mute),
      solo: Boolean(t.solo),
      steps: [...t.steps],
      patch: clonePatch(t.patch)
    };
  }
  return {
    bpm: groove.bpm,
    scale: groove.scale,
    echo: groove.echo,
    tracks
  };
}
