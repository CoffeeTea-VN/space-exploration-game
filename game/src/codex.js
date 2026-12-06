// The survey codex: a gallery of everything in the Reach — the eight
// worlds and the anomalies between them — and what the Lumen has made of
// each so far. Press C anywhere to open it; it is the ship's memory.

const RESOURCE_LABELS = {
  titanium: 'Titanium',
  helium: 'Helium-3',
  xeno: 'Xenocrystal',
  water: 'Water ice',
  fuel: 'Fuel',
  credits: 'Credits',
  hull: 'Hull repair',
};

export function buildCodexEntries(state) {
  const worlds = state.system.planets.map((p) => ({
    name: p.name,
    kind: p.kind,
    color: p.color,
    color2: p.color2,
    ring: !!p.ring,
    status: p.surveyed ? (p.remaining > 0.5 ? 'Surveyed' : 'Surveyed · mined out') : 'Uncharted',
    found: p.surveyed,
    blurb: p.surveyed ? p.blurb : 'No survey data yet. Fly close and press E to scan this world.',
    yields: p.surveyed
      ? Object.entries(p.yield).filter(([, v]) => v > 0)
        .map(([k, v]) => `${RESOURCE_LABELS[k]} ${v}`).join(' · ')
      : '',
  }));
  const anomalies = state.system.anomalies.map((a) => ({
    name: a.name,
    kind: 'Anomaly',
    color: '#ffd166',
    color2: '#8a5a1d',
    ring: false,
    status: a.found ? 'Investigated' : 'Signal unclaimed',
    found: a.found,
    blurb: a.found ? a.blurb : 'A strange reading between the orbits. Whatever it is, it pays to look.',
    yields: a.found
      ? Object.entries(a.reward).map(([k, v]) => `${RESOURCE_LABELS[k] || k} +${v}`).join(' · ')
      : '',
  }));
  return [...worlds, ...anomalies];
}

export function renderCodexPanel(state) {
  const grid = document.getElementById('codex-grid');
  grid.innerHTML = '';
  for (const entry of buildCodexEntries(state)) {
    const card = document.createElement('div');
    card.className = `codex-card${entry.found ? ' found' : ''}`;
    card.innerHTML = `
      <div class="codex-orb" style="background: radial-gradient(circle at 35% 35%, ${entry.color}, ${entry.color2})"></div>
      <div class="codex-body">
        <div class="codex-name">${entry.name}</div>
        <div class="codex-kind">${entry.kind} · <span class="codex-status">${entry.status}</span></div>
        <p class="codex-blurb">${entry.blurb}</p>
        ${entry.yields ? `<div class="codex-yields">${entry.yields}</div>` : ''}
      </div>`;
    grid.appendChild(card);
  }
  const surveyed = state.surveyedCount;
  const found = state.system.anomalies.filter((a) => a.found).length;
  document.getElementById('codex-progress').textContent =
    `${surveyed} of ${state.system.planets.length} worlds surveyed · ${found} of ${state.system.anomalies.length} anomalies investigated`;
}
