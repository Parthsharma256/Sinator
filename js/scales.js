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
  }
};

export function getScaleNote(scaleKey, degreeIndex, octaveShift = 0) {
  const sc = SCALES[scaleKey] || SCALES.d_minor_pent;
  const idx = degreeIndex % sc.notes.length;
  const base = sc.notes[idx];
  return {
    name: base.name,
    freq: base.freq * Math.pow(2, octaveShift)
  };
}
