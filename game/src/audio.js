// Salt & Cinder — tiny WebAudio synth: card snaps, lane clashes, win and loss stings.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, start, length, type = 'sine', gain = 0.08) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const t = ctx.currentTime + start;
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.02);
  } catch { /* audio is decoration; never break the duel for it */ }
}

export function playSound(name) {
  if (name === 'select') tone(660, 0, 0.08, 'triangle', 0.04);
  if (name === 'play') { tone(220, 0, 0.12, 'triangle', 0.09); tone(440, 0.05, 0.14, 'sine', 0.07); }
  if (name === 'foe') { tone(196, 0, 0.14, 'triangle', 0.08); tone(294, 0.06, 0.12, 'sine', 0.06); }
  if (name === 'clash') { tone(98, 0, 0.3, 'sawtooth', 0.05); tone(147, 0.08, 0.3, 'triangle', 0.08); }
  if (name === 'win') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.35, 'triangle', 0.09));
  if (name === 'loss') [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.4, 'sine', 0.09));
}
