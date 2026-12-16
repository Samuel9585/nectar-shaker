/**
 * 轻量音效，对齐 H5 的 src/audio.js。
 * 微信里用 wx.createWebAudioContext，没有素材文件。
 */

let ac;

function getCtx() {
  if (!ac) {
    if (typeof wx !== 'undefined' && typeof wx.createWebAudioContext === 'function') {
      ac = wx.createWebAudioContext();
    } else if (typeof AudioContext !== 'undefined') {
      ac = new AudioContext();
    } else if (typeof webkitAudioContext !== 'undefined') {
      ac = new webkitAudioContext();
    }
  }
  if (ac && ac.state === 'suspended' && typeof ac.resume === 'function') {
    ac.resume();
  }
  return ac;
}

function beep({ freq = 440, duration = 0.12, type = 'sine', gain = 0.08, slideTo }) {
  const context = getCtx();
  if (!context) return;
  const osc = context.createOscillator();
  const g = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, context.currentTime);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), context.currentTime + duration);
  }
  g.gain.setValueAtTime(gain, context.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  osc.connect(g);
  g.connect(context.destination);
  osc.start();
  osc.stop(context.currentTime + duration);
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
  };
  (map[key] || sfx.soft)();
}

export function unlockAudio() {
  getCtx();
}
