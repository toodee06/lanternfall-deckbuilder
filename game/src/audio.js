// Sound for LANTERNFALL, synthesized live with WebAudio oscillators: card
// snaps, flame whooshes, bell tolls and a slow dripping-water ambience.
// Nothing is loaded from disk or network. M toggles mute; the context only
// starts after the first user gesture, as browsers require.

let ctx = null;
let master = null;
let muted = false;
let ambienceTimer = null;

export function isMuted() { return muted; }

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  ctx = new AudioCtor();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.18, gain = 0.2, slideTo = null, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst({ dur = 0.16, gain = 0.14, freq = 900, delay = 0 } = {}) {
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ac.createBufferSource();
  source.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.8;
  const amp = ac.createGain();
  amp.gain.value = gain;
  source.connect(filter).connect(amp).connect(master);
  source.start(t0);
}

/** Drips and a low water hum, very quiet, under everything. */
function startAmbience() {
  if (ambienceTimer || !ctx) return;
  const drip = () => {
    if (!muted) tone(700 + Math.random() * 500, { dur: 0.22, gain: 0.035, slideTo: 300 });
    ambienceTimer = setTimeout(drip, 1800 + Math.random() * 3200);
  };
  ambienceTimer = setTimeout(drip, 900);
  const hum = ctx.createOscillator();
  const humGain = ctx.createGain();
  hum.type = 'sine';
  hum.frequency.value = 58;
  humGain.gain.value = 0.018;
  hum.connect(humGain).connect(master);
  hum.start();
}

export const sfx = {
  click() { tone(660, { type: 'triangle', dur: 0.07, gain: 0.12 }); },
  cardPlay() { noiseBurst({ dur: 0.12, freq: 1600, gain: 0.1 }); tone(520, { type: 'triangle', dur: 0.1, gain: 0.1, slideTo: 760 }); },
  attack() { noiseBurst({ dur: 0.2, freq: 500, gain: 0.2 }); tone(160, { type: 'sawtooth', dur: 0.16, gain: 0.12, slideTo: 70 }); },
  block() { tone(240, { type: 'triangle', dur: 0.14, gain: 0.16 }); tone(360, { type: 'triangle', dur: 0.12, gain: 0.1, delay: 0.03 }); },
  hurt() { tone(220, { type: 'square', dur: 0.16, gain: 0.1, slideTo: 110 }); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, { type: 'sine', dur: 0.28, gain: 0.12, delay: i * 0.09 })); },
  coin() { tone(1320, { type: 'square', dur: 0.08, gain: 0.06 }); tone(1760, { type: 'square', dur: 0.14, gain: 0.06, delay: 0.07 }); },
  bell() { tone(392, { dur: 1.1, gain: 0.16 }); tone(587, { dur: 0.9, gain: 0.07 }); tone(784, { dur: 0.7, gain: 0.05 }); },
  death() { tone(330, { type: 'triangle', dur: 0.5, gain: 0.14, slideTo: 82 }); noiseBurst({ dur: 0.4, freq: 300, gain: 0.12 }); },
  victory() { [392, 523, 659, 784].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.5, gain: 0.14, delay: i * 0.14 })); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.6, gain: 0.13, delay: i * 0.2 })); },
  turn() { tone(440, { type: 'triangle', dur: 0.09, gain: 0.09 }); },
  potion() { tone(500, { dur: 0.25, gain: 0.12, slideTo: 900 }); },
};
