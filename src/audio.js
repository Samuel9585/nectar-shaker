/** 轻量 Web Audio 音效，免素材文件 */

let ctx;
let bgmTimer = null;
let bgmOn = true;
let bgmStep = 0;
const STEP_MS = 280;
const MELODY = [
  523, 0, 659, 784, 659, 0, 880, 784,
  659, 587, 523, 0, 587, 659, 784, 0,
  698, 0, 880, 784, 698, 659, 587, 523,
  587, 659, 784, 880, 784, 659, 587, 523,
];
const BASS = [131, 110, 87, 98];
const CHORD = [330, 262, 220, 247];

function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function beep({ freq = 440, duration = 0.12, type = 'sine', gain = 0.08, slideTo }) {
  const ac = getCtx();
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + duration);
  }
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + duration);
}

function noiseBurst(duration = 0.16, gain = 0.035) {
  const ac = getCtx();
  const frames = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  const filter = ac.createBiquadFilter();
  const amp = ac.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);
  src.connect(filter);
  filter.connect(amp);
  amp.connect(ac.destination);
  src.start();
}

function playBgmNote() {
  if (!bgmOn) {
    bgmTimer = null;
    return;
  }
  const i = bgmStep % MELODY.length;
  const note = MELODY[i];
  if (note) beep({ freq: note, duration: 0.2, type: 'sine', gain: 0.018 });
  if (i % 4 === 0) {
    const bar = Math.floor(i / 4) % BASS.length;
    beep({ freq: BASS[bar], duration: 0.62, type: 'triangle', gain: 0.012 });
    beep({ freq: CHORD[bar], duration: 0.42, type: 'sine', gain: 0.007 });
  }
  if (i % 2 === 1) beep({ freq: 1568, duration: 0.035, type: 'sine', gain: 0.005 });
  bgmStep += 1;
  bgmTimer = setTimeout(playBgmNote, STEP_MS);
}

export function startBgm() {
  if (!bgmOn || bgmTimer) return;
  getCtx();
  playBgmNote();
}

export function stopBgm() {
  if (bgmTimer) clearTimeout(bgmTimer);
  bgmTimer = null;
}

export function toggleBgm() {
  bgmOn = !bgmOn;
  if (bgmOn) startBgm();
  else stopBgm();
  return bgmOn;
}

export function isBgmOn() {
  return bgmOn;
}

export const sfx = {
  ok() {
    beep({ freq: 660, duration: 0.08, type: 'triangle', gain: 0.07 });
    setTimeout(() => beep({ freq: 880, duration: 0.1, type: 'triangle', gain: 0.06 }), 60);
  },
  click() {
    beep({ freq: 740, duration: 0.05, type: 'triangle', gain: 0.045 });
  },
  error() {
    beep({ freq: 220, duration: 0.18, type: 'square', gain: 0.05, slideTo: 140 });
  },
  soft() {
    beep({ freq: 520, duration: 0.07, type: 'sine', gain: 0.04 });
  },
  slider() {
    beep({ freq: 700, duration: 0.09, type: 'sine', gain: 0.05 });
    setTimeout(() => beep({ freq: 920, duration: 0.1, type: 'sine', gain: 0.04 }), 70);
  },
  shake() {
    beep({ freq: 180, duration: 0.05, type: 'sawtooth', gain: 0.03 });
    setTimeout(() => beep({ freq: 240, duration: 0.04, type: 'sawtooth', gain: 0.025 }), 40);
  },
  blend() {
    beep({ freq: 120, duration: 0.35, type: 'sawtooth', gain: 0.035, slideTo: 90 });
  },
  success() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => beep({ freq: f, duration: 0.14, type: 'triangle', gain: 0.06 }), i * 90);
    });
  },
  reset() {
    beep({ freq: 400, duration: 0.1, type: 'sine', gain: 0.04, slideTo: 200 });
  },
  boxOpen() {
    noiseBurst(0.18, 0.04);
    beep({ freq: 160, duration: 0.2, type: 'triangle', gain: 0.045, slideTo: 280 });
    setTimeout(() => beep({ freq: 640, duration: 0.08, type: 'sine', gain: 0.03 }), 110);
  },
  boxClose() {
    beep({ freq: 280, duration: 0.16, type: 'triangle', gain: 0.04, slideTo: 140 });
    noiseBurst(0.1, 0.025);
  },
};

export function playFeedback(key) {
  const map = {
    ok: sfx.ok,
    click: sfx.click,
    error: sfx.error,
    soft: sfx.soft,
    slider: sfx.slider,
    shake: sfx.shake,
    blend: sfx.blend,
    success: sfx.success,
    reset: sfx.reset,
    boxOpen: sfx.boxOpen,
    boxClose: sfx.boxClose,
  };
  (map[key] || sfx.soft)();
}
