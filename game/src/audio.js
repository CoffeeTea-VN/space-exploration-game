// Tiny synthesized sound effects (WebAudio, no audio files). Silent until the
// player first interacts, as browsers require.

let ctx = null;
let muted = false;
let thrustNodes = null;

export function setMuted(value) {
  muted = value;
  if (muted) stopThrust();
}

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    ctx = new AudioContext();
  } catch {
    ctx = null;
  }
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain || 0.08, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

export function playScan() {
  tone(620, 0.12, 'sine', 0.07);
  setTimeout(() => tone(930, 0.16, 'sine', 0.07), 110);
}

export function playSurvey() {
  tone(523, 0.14, 'triangle', 0.09);
  setTimeout(() => tone(659, 0.14, 'triangle', 0.09), 130);
  setTimeout(() => tone(784, 0.24, 'triangle', 0.09), 260);
}

export function playCollect() {
  tone(880, 0.08, 'square', 0.04, 1320);
}

export function playAlarm() {
  tone(220, 0.3, 'sawtooth', 0.06, 160);
}

export function playDock() {
  tone(392, 0.16, 'triangle', 0.08);
  setTimeout(() => tone(523, 0.22, 'triangle', 0.08), 150);
}

export function startThrust() {
  if (!ctx || muted || thrustNodes) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(55, ctx.currentTime);
  amp.gain.setValueAtTime(0.035, ctx.currentTime);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  thrustNodes = { osc, amp };
}

export function stopThrust() {
  if (!thrustNodes) return;
  try {
    thrustNodes.amp.gain.setValueAtTime(0.0001, ctx.currentTime);
    thrustNodes.osc.stop(ctx.currentTime + 0.08);
  } catch {
    // Audio context already gone; nothing to stop.
  }
  thrustNodes = null;
}
