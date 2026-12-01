// audio.js — the hollow's own small sounds, synthesised on the fly: no files, no samples, nothing
// borrowed. One clear job: turn an action's name into a short WebAudio phrase.

let audio = null;

export function unlockAudio() {
  if (audio || typeof window === 'undefined') return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  audio = new Ctx();
}

function tone(freq, duration, { type = 'sine', gain = 0.12, delay = 0, slide = 0 } = {}) {
  if (!audio) return;
  const now = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const amp = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), now + duration);
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(amp).connect(audio.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function noise(duration, { gain = 0.08, delay = 0, cutoff = 1400 } = {}) {
  if (!audio) return;
  const now = audio.currentTime + delay;
  const buffer = audio.createBuffer(1, Math.floor(audio.sampleRate * duration), audio.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let index = 0; index < data.length; index += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.86 + white * 0.14;
    data[index] = last;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(cutoff, now);
  filter.frequency.exponentialRampToValueAtTime(cutoff * 0.55, now + duration);
  const amp = audio.createGain();
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(gain, now + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  source.connect(filter).connect(amp).connect(audio.destination);
  source.start(now);
}

export function playSound(name) {
  if (!audio) return;
  if (audio.state === 'suspended') audio.resume();
  switch (name) {
    case 'click':
      tone(420, 0.07, { type: 'triangle', gain: 0.05 });
      break;
    case 'plant':
      tone(190, 0.16, { type: 'sine', gain: 0.14, slide: -70 });
      noise(0.16, { gain: 0.05, cutoff: 640 });
      break;
    case 'water':
      noise(0.34, { gain: 0.09, cutoff: 1700 });
      tone(620, 0.18, { type: 'sine', gain: 0.03, slide: -180 });
      break;
    case 'harvest':
      tone(523, 0.16, { type: 'triangle', gain: 0.1 });
      tone(784, 0.2, { type: 'triangle', gain: 0.09, delay: 0.07 });
      tone(1046, 0.26, { type: 'triangle', gain: 0.07, delay: 0.15 });
      break;
    case 'coin':
      tone(988, 0.09, { type: 'square', gain: 0.04 });
      tone(1318, 0.12, { type: 'square', gain: 0.035, delay: 0.06 });
      break;
    case 'night':
      tone(392, 0.5, { type: 'sine', gain: 0.06 });
      tone(294, 0.7, { type: 'sine', gain: 0.05, delay: 0.18 });
      tone(196, 0.9, { type: 'sine', gain: 0.045, delay: 0.4 });
      break;
    case 'sad':
      tone(220, 0.16, { type: 'sine', gain: 0.06, slide: -40 });
      break;
    default:
      break;
  }
}
