const STORAGE_KEY = 'sinator_state_v1';

export function cloneStateData(state) {
  return JSON.parse(JSON.stringify({
    bpm: state.bpm,
    scale: state.scale,
    echo: state.echo,
    tracks: state.tracks
  }));
}

export function saveLocal(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cloneStateData(state)));
  } catch {
    // Ignore private-mode quota issues
  }
}

export function loadLocal() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  return JSON.parse(raw);
}

