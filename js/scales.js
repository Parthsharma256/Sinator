export const SCALES = {
  d_minor_pent: {
    name: 'D Minor Pentatonic',
    notes: [
      { name: 'D3', freq: 146.83 },
      { name: 'F3', freq: 174.61 },
      { name: 'G3', freq: 196.00 },
      { name: 'A3', freq: 220.00 },
      { name: 'C4', freq: 261.63 },
      { name: 'D4', freq: 293.66 },
      { name: 'F4', freq: 349.23 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 },
      { name: 'C5', freq: 523.25 }
    ]
  },
  c_dorian: {
    name: 'C Dorian',
    notes: [
      { name: 'C3', freq: 130.81 },
      { name: 'D3', freq: 146.83 },
      { name: 'Eb3', freq: 155.56 },
      { name: 'F3', freq: 174.61 },
      { name: 'G3', freq: 196.00 },
      { name: 'A3', freq: 220.00 },
      { name: 'Bb3', freq: 233.08 },
      { name: 'C4', freq: 261.63 },
      { name: 'D4', freq: 293.66 },
      { name: 'Eb4', freq: 311.13 }
    ]
  },
  f_lydian: {
    name: 'F Lydian',
    notes: [
      { name: 'F3', freq: 174.61 },
      { name: 'G3', freq: 196.00 },
      { name: 'A3', freq: 220.00 },
      { name: 'B3', freq: 246.94 },
      { name: 'C4', freq: 261.63 },
      { name: 'D4', freq: 293.66 },
      { name: 'E4', freq: 329.63 },
      { name: 'F4', freq: 349.23 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 }
    ]
  },
  a_hirajoshi: {
    name: 'A Hirajoshi',
    notes: [
      { name: 'A3', freq: 220.00 },
      { name: 'B3', freq: 246.94 },
      { name: 'C4', freq: 261.63 },
      { name: 'E4', freq: 329.63 },
      { name: 'F4', freq: 349.23 },
      { name: 'A4', freq: 440.00 },
      { name: 'B4', freq: 493.88 },
      { name: 'C5', freq: 523.25 },
      { name: 'E5', freq: 659.25 },
      { name: 'F5', freq: 698.46 }
    ]
  },
  g_major_pent: {
    name: 'G Major Pentatonic',
    notes: [
      { name: 'G3', freq: 196.00 },
      { name: 'A3', freq: 220.00 },
      { name: 'B3', freq: 246.94 },
      { name: 'D4', freq: 293.66 },
      { name: 'E4', freq: 329.63 },
      { name: 'G4', freq: 392.00 },
      { name: 'A4', freq: 440.00 },
      { name: 'B4', freq: 493.88 },
      { name: 'D5', freq: 587.33 },
      { name: 'E5', freq: 659.25 }
    ]
  }
};

export function getScaleNote(scaleKey, degreeIndex, octaveShift = 0) {
  const sc = SCALES[scaleKey] || SCALES.d_minor_pent;
  const idx = ((degreeIndex % sc.notes.length) + sc.notes.length) % sc.notes.length;
  const base = sc.notes[idx];
  return {
    name: base.name,
    freq: base.freq * Math.pow(2, octaveShift)
  };
}

/**
 * Returns a 3-note triad within the active scale for the Chords track.
 */
export function getChordFreqs(scaleKey, degreeIndex) {
  const sc = SCALES[scaleKey] || SCALES.d_minor_pent;
  const len = sc.notes.length;
  const i0 = Math.max(0, Math.min(len - 1, degreeIndex));
  const i1 = Math.min(len - 1, i0 + 2);
  const i2 = Math.min(len - 1, i0 + 4);
  return [sc.notes[i0].freq, sc.notes[i1].freq, sc.notes[i2].freq];
}
