/**
 * 调饮大师 · 微信小游戏。
 * 浏览器里的 H5 仍在仓库根目录。这里用同一套引擎，把贴杯、加料、定容、摇制/打碎、倒杯做完。
 * 用微信开发者工具打开 minigame/，方向与网页操作台一样是横屏。
 */
import config from './config/game-config.js';
import {
  DrinkGameEngine,
  formatAmount,
  formatMeasure,
  isSliderOnTarget,
  snapSliderValue,
} from './js/engine.js';
import { playFeedback, unlockAudio } from './js/audio.js';

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');

const view = {
  width: 375,
  height: 667,
  pixelRatio: 2,
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
};

const PAN_LABEL = { M05: '金桔一半', M62: '1/4柠檬' };
const CUP_COLORS = { M46: '#9fd6e8', M47: '#f2c97d', M48: '#d4a5ff' };
const MAT_COLORS = {
  M02: '#f5f0d8',
  M05: '#ffb347',
  M09: '#b85cff',
  M23: '#5c3310',
  M31: '#e8c36a',
  M32: '#c6e8a0',
  M34: '#a8d4ff',
  M35: '#ffd24a',
  M44: '#6b2d8b',
  M45: '#dff6ff',
  M50: '#6b3a1f',
  M51: '#e6d9c4',
  M52: '#c4a882',
  M53: '#f4efe6',
  M54: '#b8926a',
  M55: '#e8c98a',
  M56: '#6b3a2a',
  M57: '#ffd7a8',
  M58: '#f0e0c8',
  M59: '#3a3a3a',
  M60: '#6b1f1f',
  M61: '#e85a3a',
  M62: '#ffe566',
  M63: '#2a2a2a',
  M64: '#d8cbb2',
  M65: '#d9c4a0',
  M66: '#d9c3a0',
  M67: '#fffaf0',
  M68: '#f0d9a8',
  M69: '#e8c98a',
  M70: '#ffb84d',
  M71: '#ffc85c',
  M72: '#ff5a7a',
  M73: '#d4b48a',
  M74: '#8b0a2a',
  M75: '#c9a06a',
  M76: '#f0e8d8',
  M77: '#5a2030',
  M78: '#f2e6d8',
  M79: '#ffb84d',
  M80: '#e0d4a8',
  M81: '#efe0d0',
  M82: '#f0dcc0',
  M83: '#7cbc40',
  M84: '#f09418',
  M85: '#e8b860',
};
const ZONES = [
  ['teaBarrel', '茶桶', '5ml 步进', 'liquid'],
  ['ambientShelf', '常温货架', '常温货架', 'solid'],
  ['coldTopping', '冷藏小料', '冷藏台面', 'solid'],
  ['coldLiquid', '冷藏液体', '量杯量取', 'liquid'],
  ['fillZone', '定容', '最高700cc', 'ice'],
];
const TOOLS = {
  M02: 'slotted', M05: 'tongs', M09: 'slotted', M23: 'round', M31: 'jigger', M32: 'jigger',
  M34: 'jigger', M35: 'jigger', M44: 'jigger', M45: 'ice', M50: 'jigger', M51: 'round',
  M52: 'slotted', M53: 'slotted', M54: 'slotted', M55: 'jigger', M56: 'jigger', M57: 'jigger',
  M58: 'jigger', M59: 'slotted', M60: 'slotted', M61: 'jigger', M62: 'tongs', M63: 'slotted',
  M64: 'slotted', M65: 'slotted', M66: 'round', M67: 'round', M68: 'round', M69: 'slotted',
  M70: 'slotted', M71: 'jigger', M72: 'jigger', M73: 'jigger', M74: 'jigger', M75: 'round',
  M76: 'round', M77: 'round', M78: 'jigger', M79: 'jigger', M80: 'jigger', M81: 'jigger',
  M82: 'jigger', M83: 'jigger', M84: 'jigger', M85: 'jigger',
};

const products = [...new Map(config.variants.map((item) => [item.levelId, item])).values()].map((item) => ({
  id: item.levelId,
  name: item.productName,
  badge: item.levelId === 'G01' ? '雪克杯' : '冰沙杯',
  tip: item.levelId === 'G01' ? '摇雪克 · 点一下=20下' : '冰沙机 · 1档打碎',
  image: `assets/products/${item.levelId.toLowerCase()}`,
  sizes: config.variants.filter((size) => size.levelId === item.levelId),
}));

const cups = config.materials.filter((mat) => mat.zone === 'cups' && mat.inUse !== false);
const shelf = config.materials.filter((mat) => mat.inUse !== false && mat.zone !== 'cups');
const images = {};

const state = {
  screen: 'home',
  engine: null,
  buttons: [],
  deck: null,
  scroll: 0,
  scrollMax: 0,
  scrollVel: 0,
  dose: null,
  doseError: '',
  sliderValue: null,
  sliderTrack: null,
  focusToken: '',
  blending: false,
  blendProgress: 0,
  blendTimer: null,
  shakeStart: 0,
  shakeUntil: 0,
  pouring: false,
  pourStart: 0,
  pourUntil: 0,
  splashStart: 0,
  splashUntil: 0,
  layerPopUntil: 0,
  layerPopCount: 0,
  stirStart: 0,
  stirUntil: 0,
  rejectStart: 0,
  rejectUntil: 0,
  catchKey: '',
  catchStart: 0,
  catchUntil: 0,
  pressId: '',
  pressStart: 0,
  pressUntil: 0,
  fx: [],
  binPos: {},
  vessels: { serve: null, mix: null },
};

let gesture = null;
let rendering = false;
let renderQueued = false;
let renderScheduled = false;
let inertiaRaf = null;
let animRaf = null;
let animTick = false;
let assetEpoch = 0;
let deckCanvas = null;
let deckCache = null;

function measure() {
  const info = typeof wx.getWindowInfo === 'function' ? wx.getWindowInfo() : wx.getSystemInfoSync();
  view.width = info.windowWidth;
  view.height = info.windowHeight;
  view.pixelRatio = info.pixelRatio || 2;
  const safe = info.safeArea || {};
  view.top = safe.top || 0;
  view.left = safe.left || 0;
  view.right = Math.max(0, info.windowWidth - (safe.right ?? info.windowWidth));
  view.bottom = Math.max(0, info.windowHeight - (safe.bottom ?? info.windowHeight));
  if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
    const menu = wx.getMenuButtonBoundingClientRect();
    if (menu && menu.width > 0 && menu.left > info.windowWidth * 0.5) {
      view.right = Math.max(view.right, info.windowWidth - menu.left + 8);
    }
  }
  deckCache = null;
  canvas.width = Math.max(1, Math.round(view.width * view.pixelRatio));
  canvas.height = Math.max(1, Math.round(view.height * view.pixelRatio));
  ctx.setTransform(view.pixelRatio, 0, 0, view.pixelRatio, 0, 0);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function shownName(id, fallback = '') {
  return PAN_LABEL[id] || fallback || id;
}

function roundRect(x, y, w, h, r) {
  const radius = Math.min(r, Math.max(0, w / 2), Math.max(0, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hit(x, y, w, h, onTap, scroll = false) {
  state.buttons.push({ x, y, w, h, onTap, scroll });
}

function hits(button, x, y) {
  const blocked = state.dose || state.engine?.finished;
  if (blocked && button.scroll) return false;
  if (button.scroll && state.deck) {
    const deck = state.deck;
    if (x < deck.x || x > deck.x + deck.w || y < deck.y || y > deck.y + deck.h) return false;
  }
  const by = button.scroll ? y + state.scroll : y;
  return x >= button.x && x <= button.x + button.w && by >= button.y && by <= button.y + button.h;
}

function assetKey(src) {
  return String(src || '')
    .replace(/^\.\//, '')
    .replace(/^\//, '')
    .replace(/\.(webp|jpg|jpeg|png)$/i, '');
}

function assetCandidates(key) {
  const clean = assetKey(key);
  return [
    `/${clean}.jpg`,
    `/${clean}.webp`,
    `${clean}.jpg`,
    `${clean}.webp`,
    `./${clean}.jpg`,
    `./${clean}.webp`,
  ];
}

function readyImage(src) {
  if (!src) return null;
  const key = assetKey(src);
  let record = images[key];
  if (!record) {
    record = { img: null, ready: false, failed: false, index: 0 };
    images[key] = record;
    const tryNext = () => {
      const list = assetCandidates(key);
      if (record.index >= list.length) {
        record.failed = true;
        return;
      }
      const img = wx.createImage();
      record.img = img;
      const path = list[record.index++];
      img.onload = () => {
        record.ready = true;
        assetEpoch += 1;
        deckCache = null;
        render();
      };
      img.onerror = tryNext;
      img.src = path;
    };
    tryNext();
  }
  return record.ready ? record.img : null;
}

function preload(src) {
  readyImage(src);
}

function picture(src, x, y, w, h, radius, fallback) {
  if (w <= 0 || h <= 0) return;
  const img = readyImage(src);
  if (img) {
    ctx.save();
    roundRect(x, y, w, h, radius);
    ctx.clip();
    ctx.drawImage(img, x, y, w, h);
    ctx.restore();
    return;
  }
  if (!fallback) return;
  ctx.fillStyle = fallback;
  roundRect(x, y, w, h, radius);
  ctx.fill();
}

function pictureCover(src, x, y, w, h, radius, fallback) {
  if (w <= 1 || h <= 1) return false;
  const img = readyImage(src);
  ctx.save();
  ctx.beginPath();
  if (radius) roundRect(x, y, w, h, radius);
  else {
    ctx.rect(x, y, w, h);
    ctx.closePath();
  }
  ctx.clip();
  if (!img) {
    if (fallback) {
      ctx.fillStyle = fallback;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    return false;
  }
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
  return true;
}

function pictureContain(src, x, y, w, h, radius, fallback, align = 'center') {
  if (w <= 1 || h <= 1) return false;
  const img = readyImage(src);
  ctx.save();
  if (radius) {
    roundRect(x, y, w, h, radius);
    ctx.clip();
  }
  if (!img) {
    if (fallback) {
      ctx.fillStyle = fallback;
      ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
    return false;
  }
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = align === 'bottom' ? y + h - dh : y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
  return true;
}

function warmAssets() {
  preload('assets/bg/home-store');
  preload('assets/bg/counter');
  preload('assets/vessels/serve');
  preload('assets/vessels/shaker');
  preload('assets/vessels/blender');
  products.forEach((product) => preload(product.image));
  cups.forEach((cup) => preload(`assets/materials/${cup.id}`));
  shelf.slice(0, 24).forEach((mat) => preload(`assets/materials/${mat.id}`));
  ['slotted', 'tongs', 'round', 'jigger', 'ice'].forEach((id) => preload(`assets/tools/${id}`));
}

function clipText(text, max) {
  const value = String(text || '');
  if (max <= 0 || ctx.measureText(value).width <= max) return value;
  let end = value.length;
  while (end > 1 && ctx.measureText(`${value.slice(0, end)}…`).width > max) end -= 1;
  return `${value.slice(0, end)}…`;
}

function wrap(text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of String(text || '')) {
    const next = line + ch;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines.length ? lines : [''];
}

function paintPhoto(src) {
  const img = readyImage(src);
  if (img) {
    const scale = Math.max(view.width / img.width, view.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (view.width - dw) / 2, (view.height - dh) / 2, dw, dh);
    return;
  }
  const sky = ctx.createLinearGradient(0, 0, view.width, view.height);
  sky.addColorStop(0, '#fff6ea');
  sky.addColorStop(0.55, '#f6dfb8');
  sky.addColorStop(1, '#e8c48a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, view.width, view.height);
}

function stopInertia() {
  state.scrollVel = 0;
  if (inertiaRaf != null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(inertiaRaf);
  }
  inertiaRaf = null;
}

function tickInertia() {
  inertiaRaf = null;
  if (Math.abs(state.scrollVel) < 0.2) {
    state.scrollVel = 0;
    return;
  }
  state.scroll = clamp(state.scroll + state.scrollVel, 0, state.scrollMax);
  state.scrollVel *= 0.9;
  if (state.scroll <= 0 || state.scroll >= state.scrollMax) state.scrollVel = 0;
  render();
  if (Math.abs(state.scrollVel) >= 0.2) inertiaRaf = requestFrame(tickInertia);
}

function startInertia(velocity) {
  stopInertia();
  state.scrollVel = clamp(velocity, -48, 48);
  if (Math.abs(state.scrollVel) < 0.8) {
    state.scrollVel = 0;
    return;
  }
  inertiaRaf = requestFrame(tickInertia);
}

function paintButton(x, y, w, h, label, fill, color, onTap, scroll = false, fontSize = 15) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = fill;
  roundRect(x, y, w, h, Math.min(12, h / 2));
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = `600 ${fontSize}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(clipText(label, w - 12), x + w / 2, y + h / 2 + fontSize * 0.35);
  ctx.textAlign = 'left';
  if (onTap) hit(x, y, w, h, onTap, scroll);
}

function smoothstep(t) {
  const k = clamp(t, 0, 1);
  return k * k * (3 - 2 * k);
}

function sampleMotion(keys, t) {
  const u = clamp(t, 0, 1);
  let index = 0;
  while (index < keys.length - 2 && u > keys[index + 1].t) index += 1;
  const from = keys[index];
  const to = keys[index + 1];
  const span = to.t - from.t || 1;
  const mix = smoothstep((u - from.t) / span);
  const pick = (key, fallback) => {
    const start = from[key] ?? fallback;
    const end = to[key] ?? start;
    return start + (end - start) * mix;
  };
  return { rot: pick('rot', 0), x: pick('x', 0), y: pick('y', 0), s: pick('s', 1) };
}

function flyEase(t) {
  const u = clamp(t, 0, 1);
  return 1 - (1 - u) ** 3;
}

const SHAKE_KEYS = [
  { t: 0, rot: 0, x: 0, y: 0 },
  { t: 0.1, rot: -14, x: -8, y: 0 },
  { t: 0.2, rot: 12, x: 7, y: 0 },
  { t: 0.3, rot: -12, x: 0, y: -3 },
  { t: 0.4, rot: 11, x: 5, y: 0 },
  { t: 0.55, rot: -9, x: -4, y: 0 },
  { t: 0.7, rot: 8, x: 3, y: 0 },
  { t: 0.85, rot: -5, x: 0, y: 0 },
  { t: 1, rot: 0, x: 0, y: 0 },
];
const POUR_KEYS = [
  { t: 0, rot: 0, x: 0, y: 0 },
  { t: 0.35, rot: -28, x: -8, y: 6 },
  { t: 0.7, rot: -34, x: -10, y: 8 },
  { t: 1, rot: 0, x: 0, y: 0 },
];
const BLEND_KEYS = [
  { t: 0, rot: 0, y: 0, s: 1 },
  { t: 0.25, rot: -2, y: 2, s: 1 },
  { t: 0.5, rot: 2, y: -2, s: 0.99 },
  { t: 0.75, rot: -1, y: 2, s: 1 },
  { t: 1, rot: 0, y: 0, s: 1 },
];
const STIR_KEYS = [
  { t: 0, rot: 0 },
  { t: 0.25, rot: -6 },
  { t: 0.75, rot: 6 },
  { t: 1, rot: 0 },
];
const REJECT_KEYS = [
  { t: 0, x: 0 },
  { t: 0.25, x: -6 },
  { t: 0.75, x: 6 },
  { t: 1, x: 0 },
];
const RECEIVE_KEYS = [
  { t: 0, y: 0, s: 1 },
  { t: 0.4, y: 4, s: 1.02 },
  { t: 0.7, y: -2, s: 1 },
  { t: 1, y: 0, s: 1 },
];
const CATCH_KEYS = [
  { t: 0, s: 1 },
  { t: 0.4, s: 1.05 },
  { t: 1, s: 1 },
];
const SCOOP_KEYS = [
  { t: 0, s: 1 },
  { t: 0.4, s: 0.94 },
  { t: 0.7, s: 1.03 },
  { t: 1, s: 1 },
];

function withCupMotion(box, motion, draw) {
  if (!motion) {
    draw();
    return;
  }
  const ox = box.x + box.w * (motion.originX ?? 0.5);
  const oy = box.y + box.h * (motion.originY ?? 0.55);
  ctx.save();
  ctx.translate(ox + motion.x, oy + motion.y);
  ctx.rotate((motion.rot * Math.PI) / 180);
  ctx.scale(motion.s, motion.s);
  ctx.translate(-ox, -oy);
  draw();
  ctx.restore();
}

function requestFrame(fn) {
  if (typeof requestAnimationFrame === 'function') return requestAnimationFrame(fn);
  return setTimeout(fn, 16);
}

function needsAnim() {
  const now = Date.now();
  return (
    now < state.shakeUntil
    || now < state.pourUntil
    || now < state.splashUntil
    || now < state.layerPopUntil
    || now < state.stirUntil
    || now < state.rejectUntil
    || now < state.catchUntil
    || now < state.pressUntil
    || state.blending
    || state.pouring
    || state.fx.length > 0
  );
}

function landFly(item) {
  if (!item || item.caught) return;
  item.caught = true;
  state.catchKey = item.vesselKey || '';
  state.catchStart = Date.now();
  state.catchUntil = state.catchStart + 380;
}

function pruneFx(now = Date.now()) {
  const keep = [];
  state.fx.forEach((item) => {
    if (now - item.t0 < item.dur) {
      keep.push(item);
      return;
    }
    if (item.type === 'fly') landFly(item);
  });
  state.fx = keep;
}

function ensureAnimLoop() {
  if (animRaf != null || animTick) return;
  const tick = () => {
    animRaf = null;
    pruneFx();
    if (state.pouring && Date.now() >= state.pourUntil) state.pouring = false;
    animTick = true;
    render();
    animTick = false;
    if (!needsAnim()) return;
    animRaf = requestFrame(tick);
  };
  animRaf = requestFrame(tick);
}

function kickSplash(ms = 450) {
  state.splashStart = Date.now();
  state.splashUntil = state.splashStart + ms;
  ensureAnimLoop();
}

function kickShake(ms = 560) {
  state.shakeStart = Date.now();
  state.shakeUntil = state.shakeStart + ms;
  kickSplash(450);
}

function kickStir() {
  state.stirStart = Date.now();
  state.stirUntil = state.stirStart + 520;
  kickSplash(420);
}

function kickReject() {
  state.rejectStart = Date.now();
  state.rejectUntil = state.rejectStart + 350;
  ensureAnimLoop();
}

function bumpLayerPop(count) {
  state.layerPopCount = count;
  state.layerPopUntil = Date.now() + 380;
  ensureAnimLoop();
}

function leaveBlend() {
  if (state.blendTimer) {
    clearInterval(state.blendTimer);
    state.blendTimer = null;
  }
  state.blending = false;
  state.blendProgress = 0;
}

function beginBlend() {
  const engine = state.engine;
  if (!engine || state.blending || engine.blendDone) return;
  if (engine.currentStep.expected.type !== 'blend') return;
  leaveBlend();
  unlockAudio();
  playFeedback('blend');
  state.blending = true;
  state.blendProgress = 0;
  kickSplash();
  ensureAnimLoop();
  state.blendTimer = setInterval(() => {
    const current = state.engine;
    if (!current || current.currentStep.expected.type !== 'blend') {
      leaveBlend();
      render();
      return;
    }
    state.blendProgress += 8;
    if (state.blendProgress % 24 === 0) kickSplash(280);
    if (state.blendProgress >= 100) {
      leaveBlend();
      apply(current.startBlend());
    } else {
      ensureAnimLoop();
    }
  }, 60);
}

function spawnSparks(x, y, color) {
  const now = Date.now();
  for (let i = 0; i < 8; i += 1) {
    const ang = (Math.PI * 2 * i) / 8;
    const dist = 18 + Math.random() * 22;
    state.fx.push({
      type: 'spark',
      x,
      y,
      dx: Math.cos(ang) * dist,
      dy: Math.sin(ang) * dist,
      color,
      t0: now,
      dur: 520,
    });
  }
  ensureAnimLoop();
}

function spawnFly(matId, toMixer) {
  const from = state.binPos[matId];
  const vesselKey = toMixer ? 'mix' : 'serve';
  const target = state.vessels[vesselKey];
  state.pressId = matId;
  state.pressStart = Date.now();
  state.pressUntil = state.pressStart + 450;
  if (!from || !target?.body) {
    spawnSparks(
      target?.body ? target.body.x + target.body.w / 2 : view.width * 0.25,
      target?.body ? target.body.y + target.body.h * 0.62 : view.height * 0.4,
      MAT_COLORS[matId] || '#e2a35a',
    );
    return;
  }
  const now = Date.now();
  state.fx.push({
    type: 'fly',
    matId,
    tool: TOOLS[matId] || 'slotted',
    vesselKey,
    x0: from.x + from.w / 2,
    y0: from.y + from.h / 2,
    x1: target.body.x + target.body.w / 2,
    y1: target.body.y + target.body.h * (toMixer ? 0.62 : 0.42),
    color: MAT_COLORS[matId] || CUP_COLORS[matId] || '#e2a35a',
    t0: now,
    dur: 560,
    caught: false,
  });
  ensureAnimLoop();
}

function beginPour() {
  const engine = state.engine;
  if (!engine || state.pouring || !engine.canPour()) return;
  unlockAudio();
  playFeedback('ok');
  state.pouring = true;
  state.pourStart = Date.now();
  state.pourUntil = state.pourStart + 620;
  kickSplash(620);
  ensureAnimLoop();
  setTimeout(() => {
    state.pouring = false;
    apply(engine.pour());
  }, 620);
}

function closeDose() {
  state.dose = null;
  state.doseError = '';
  state.sliderValue = null;
}

function goHome() {
  leaveBlend();
  stopInertia();
  closeDose();
  clearFxState();
  state.engine = null;
  state.screen = 'home';
  state.scroll = 0;
  state.focusToken = '';
}

function clearFxState() {
  state.fx = [];
  state.shakeStart = 0;
  state.shakeUntil = 0;
  state.pourStart = 0;
  state.pourUntil = 0;
  state.splashStart = 0;
  state.splashUntil = 0;
  state.layerPopUntil = 0;
  state.layerPopCount = 0;
  state.pouring = false;
  state.stirStart = 0;
  state.stirUntil = 0;
  state.rejectStart = 0;
  state.rejectUntil = 0;
  state.catchKey = '';
  state.catchStart = 0;
  state.catchUntil = 0;
  state.pressId = '';
  state.pressStart = 0;
  state.pressUntil = 0;
}

function startLevel(levelId, size) {
  leaveBlend();
  stopInertia();
  clearFxState();
  closeDose();
  state.engine = new DrinkGameEngine(config, levelId, size);
  state.screen = 'play';
  state.scroll = 0;
  state.focusToken = '';
  cups.forEach((cup) => preload(`assets/materials/${cup.id}`));
  shelf.forEach((mat) => preload(`assets/materials/${mat.id}`));
}

function discardCup() {
  if (!state.engine) return;
  leaveBlend();
  stopInertia();
  clearFxState();
  apply(state.engine.discard());
  closeDose();
  state.scroll = 0;
  state.focusToken = '';
}

function apply(result, opts = {}) {
  unlockAudio();
  playFeedback(result?.feedbackKey || (result?.ok ? 'ok' : 'error'));
  if (!result?.ok) {
    if (state.dose && result?.message) state.doseError = result.message;
    kickReject();
    return result;
  }
  closeDose();
  if (opts.matId) {
    const toMixer = opts.toMixer !== false;
    spawnFly(opts.matId, toMixer);
    const engine = state.engine;
    const count = toMixer
      ? engine.mixAdded.length + (engine.iceFilled ? 1 : 0)
      : engine.baseAdded.length + (engine.poured ? engine.mixAdded.length : 0);
    bumpLayerPop(count);
    kickSplash(360);
  }
  if (result.feedbackKey === 'shake') kickShake();
  if (result.feedbackKey === 'blend') kickSplash(480);
  if (result.feedbackKey === 'success') {
    spawnSparks(view.width * 0.5, view.height * 0.35, '#e2a35a');
    ensureAnimLoop();
  }
  if (result.feedbackKey === 'reset') {
    state.fx = [];
    state.layerPopUntil = 0;
  }
  return result;
}

function openDose(dose) {
  state.dose = dose;
  state.doseError = '';
  if (dose.kind === 'ice') state.sliderValue = iceItem(state.engine.currentStep.expected).min;
  else if (dose.kind === 'slider') state.sliderValue = state.engine.currentItem?.min ?? 0;
}

function onMaterial(id) {
  const engine = state.engine;
  const step = engine.currentStep;
  const item = engine.currentItem;
  const toMixer = step.expected.target !== '出品杯';
  if (step.expected.type === 'fillIce') {
    if (id !== step.expected.materialId) {
      apply({
        ok: false,
        advanced: false,
        message: '请点选冰块进行定容',
        tone: 'error',
        feedbackKey: 'error',
      });
      closeDose();
      return;
    }
    unlockAudio();
    playFeedback('click');
    openDose({ kind: 'ice', matId: id });
    return;
  }
  if (step.expected.type !== 'addSequence') {
    apply({
      ok: false,
      advanced: false,
      message: '当前步骤请按配方卡操作',
      tone: 'error',
      feedbackKey: 'error',
    });
    closeDose();
    return;
  }
  if (item?.interaction === 'click') {
    const mat = config.materials.find((entry) => entry.id === id);
    if (!mat || mat.interaction !== 'click') {
      apply(engine.clickAdd(id, step.expected.target), { matId: id, toMixer });
      return;
    }
    unlockAudio();
    playFeedback('click');
    openDose({ kind: 'portion', matId: id, clicks: 1 });
    return;
  }
  if (item?.interaction === 'slider') {
    if (id !== item.materialId) {
      apply(engine.clickAdd(id, step.expected.target), { matId: id, toMixer });
      return;
    }
    unlockAudio();
    playFeedback('click');
    openDose({ kind: 'slider', matId: id });
    return;
  }
  apply(engine.clickAdd(id, step.expected.target), { matId: id, toMixer });
}

function matDone(engine, id) {
  return (
    engine.baseAdded.some((item) => item.materialId === id) ||
    engine.mixAdded.some((item) => item.materialId === id) ||
    (id === 'M45' && engine.iceFilled)
  );
}

function currentMatId(engine) {
  const expected = engine.currentStep?.expected;
  if (!expected) return null;
  if (expected.type === 'fillIce') return expected.materialId;
  if (expected.type === 'addSequence') return engine.currentItem?.materialId || null;
  return null;
}

function deckGroups() {
  return [
    { title: '杯具', tip: '取杯贴标', kind: 'cup', rows: cups, isCup: true },
    ...ZONES.map(([zone, title, tip, kind]) => ({
      title,
      tip,
      kind,
      rows: shelf.filter((mat) => mat.zone === zone),
      isCup: false,
    })),
  ];
}

function guide(engine) {
  const step = engine.currentStep;
  const expected = step.expected;
  if (engine.finished) return '制作正确';
  if (expected.type === 'selectCup') return '请在台面选取正确杯子并贴杯';
  if (expected.type === 'addSequence') {
    if (expected.requireStir && engine.sequenceDone && !engine.stirDone) return '物料已齐，请搅拌均匀';
    if (!engine.currentItem) return '本步物料已完成';
    return `点选高亮物料，在弹窗里定用量（${engine.itemIndex}/${expected.items.length}）`;
  }
  if (expected.type === 'fillIce') return `点选冰块，加到 ${expected.fillLineCc}cc 液位线`;
  if (expected.type === 'shake') return `点一下雪克杯 = 摇满 ${expected.count} 下`;
  if (expected.type === 'blend') return '启动冰沙机 1 档打碎';
  return '将雪克或冰沙倒入出品杯';
}

function iceItem(expected) {
  return {
    materialId: expected.materialId,
    step: expected.step ?? 5,
    min: expected.min ?? 5,
    max: expected.max ?? 700,
    target: expected.amountTarget ?? expected.fillLineCc,
    unitLabel: 'cc',
    toleranceSteps: 0,
  };
}

function portionSpec(matId) {
  const mat = config.materials.find((entry) => entry.id === matId);
  const item = state.engine.currentItem;
  const recipe = item && item.materialId === matId && item.interaction === 'click' ? item : null;
  return {
    increment: recipe?.clickIncrement ?? mat?.step ?? 0.5,
    unit: recipe?.unit || mat?.unit || '',
    maxClicks: 8,
    name: shownName(matId, mat?.name || matId),
    tool: mat?.tool || '工具',
  };
}

function activeSliderItem() {
  if (!state.dose || !state.engine) return null;
  if (state.dose.kind === 'ice') return iceItem(state.engine.currentStep.expected);
  if (state.dose.kind === 'slider') return state.engine.currentItem;
  return null;
}

function layerLabel(row, engine) {
  const name = shownName(row.materialId, engine.materialMap[row.materialId]?.name);
  if (row.interaction === 'slider') return `${name} ${row.amount}${row.unit || ''}`;
  return name;
}

function mixImage(container) {
  return container === '冰沙杯' ? 'assets/vessels/blender' : 'assets/vessels/shaker';
}

function layout() {
  const top = view.top;
  const left = view.left;
  const width = view.width - left - view.right;
  const height = view.height - top - view.bottom;
  if (view.width > view.height + 80) {
    const railW = Math.round(clamp(width * 0.4, 280, 430));
    return {
      rail: { x: left + 8, y: top + 8, w: railW - 12, h: height - 16 },
      deck: { x: left + railW + 4, y: top + 8, w: width - railW - 12, h: height - 16 },
    };
  }
  const railH = Math.round(height * 0.52);
  return {
    rail: { x: left + 8, y: top + 8, w: width - 16, h: railH - 8 },
    deck: { x: left + 8, y: top + railH + 4, w: width - 16, h: height - railH - 12 },
  };
}

function paintWideChoice(x, y, w, h, title, sub, onTap) {
  const fill = ctx.createLinearGradient(x, y, x, y + h);
  fill.addColorStop(0, '#6b4a2e');
  fill.addColorStop(1, '#4a3220');
  ctx.fillStyle = fill;
  roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,170,0.22)';
  ctx.lineWidth = 1;
  roundRect(x, y, w, h, 8);
  ctx.stroke();
  const mid = y + h / 2 + 1;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fff8ee';
  ctx.font = '700 14px sans-serif';
  const titleW = ctx.measureText(title).width;
  ctx.fillText(title, x + 10, mid);
  ctx.font = '400 11px sans-serif';
  ctx.fillStyle = '#f2e2c8';
  ctx.textAlign = 'right';
  ctx.fillText(clipText(sub, Math.max(24, w - titleW - 28)), x + w - 10, mid);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  hit(x, y, w, h, onTap);
}

function paintLevelCard(x, y, w, h, product) {
  const mediaW = Math.min(92, Math.max(76, Math.round(w * 0.28)));
  ctx.fillStyle = 'rgba(10,12,10,0.28)';
  roundRect(x + 1, y + 5, w, h, 14);
  ctx.fill();
  ctx.save();
  roundRect(x, y, w, h, 14);
  ctx.clip();
  const card = ctx.createLinearGradient(x, y, x, y + h);
  card.addColorStop(0, '#fffdf8');
  card.addColorStop(1, '#f3eadc');
  ctx.fillStyle = card;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, mediaW, h);
  ctx.clip();
  ctx.fillStyle = '#17120e';
  ctx.fillRect(x, y, mediaW, h);
  pictureCover(product.image, x, y, mediaW, h, 0);
  ctx.restore();
  const badge = product.badge;
  ctx.font = '700 10px sans-serif';
  const badgeW = Math.min(mediaW - 12, ctx.measureText(badge).width + 12);
  ctx.fillStyle = '#ffe9a8';
  roundRect(x + 6, y + 6, badgeW, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#1c2a24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipText(badge, badgeW - 8), x + 6 + badgeW / 2, y + 14);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const bx = x + mediaW + 12;
  const bw = Math.max(36, w - mediaW - 22);
  const btnH = h >= 150 ? 34 : 30;
  const btnGap = 6;
  const btnTop = y + h - 10 - btnH * product.sizes.length - btnGap * (product.sizes.length - 1);
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 16px sans-serif';
  ctx.fillText(clipText(product.name, bw), bx, Math.min(y + 28, btnTop - 22));
  if (btnTop - y >= 52) {
    ctx.fillStyle = '#6d6458';
    ctx.font = '400 12px sans-serif';
    ctx.fillText(clipText(`${product.id} · ${product.tip}`, bw), bx, Math.min(y + 48, btnTop - 8));
  }
  product.sizes.forEach((size, index) => {
    paintWideChoice(
      bx,
      btnTop + index * (btnH + btnGap),
      bw,
      btnH,
      size.size,
      `${size.fillLineCc}cc · ${size.action?.label || ''}`,
      () => startLevel(product.id, size.size),
    );
  });
  ctx.restore();
}

function paintHome() {
  paintPhoto('assets/bg/home-store');
  const veil = ctx.createLinearGradient(0, 0, 0, view.height);
  veil.addColorStop(0, 'rgba(18,14,10,0.58)');
  veil.addColorStop(0.45, 'rgba(18,14,10,0.4)');
  veil.addColorStop(1, 'rgba(18,14,10,0.72)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, view.width, view.height);

  const left = view.left + 16;
  const rightPad = view.right + 16;
  const top = view.top + 12;
  const bottom = view.bottom + 10;
  const landscape = view.width > view.height + 40;
  if (landscape) {
    const brandW = view.width >= 780 ? 128 : 0;
    if (brandW) {
      const brandY = view.height * 0.38;
      ctx.fillStyle = '#f0d6a8';
      ctx.font = '600 11px sans-serif';
      ctx.fillText('门店实训', left, brandY);
      ctx.fillStyle = '#f7f1e6';
      ctx.font = '700 28px sans-serif';
      ctx.fillText('调饮大师', left, brandY + 32);
      ctx.fillStyle = 'rgba(255,248,236,0.86)';
      ctx.font = '400 12px sans-serif';
      wrap('按配方做一杯', brandW).forEach((line, index) => {
        ctx.fillText(line, left, brandY + 54 + index * 16);
      });
    } else {
      ctx.fillStyle = '#f7f1e6';
      ctx.font = '700 22px sans-serif';
      ctx.fillText('调饮大师', left, top + 20);
      ctx.fillStyle = 'rgba(255,248,236,0.8)';
      ctx.font = '400 12px sans-serif';
      ctx.fillText('按配方做一杯', left + 108, top + 20);
    }
    const gridX = left + brandW + (brandW ? 10 : 0);
    const gridW = view.width - rightPad - gridX;
    const gridTop = brandW ? top : top + 32;
    const gridH = view.height - bottom - gridTop - 18;
    const cardH = clamp(gridH - 4, 136, 168);
    const gridY = gridTop + Math.max(0, (gridH - cardH) / 2);
    const gap = 10;
    const cardW = (gridW - gap) / products.length;
    products.forEach((product, index) => {
      paintLevelCard(gridX + index * (cardW + gap), gridY, cardW, cardH, product);
    });
    ctx.fillStyle = 'rgba(247,241,230,0.62)';
    ctx.font = '400 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('点规格进入操作台', gridX + gridW / 2, Math.min(view.height - bottom, gridY + cardH + 16));
    ctx.textAlign = 'left';
    return;
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f0d6a8';
  ctx.font = '600 12px sans-serif';
  ctx.fillText('门店实训', view.width / 2, top + 16);
  ctx.fillStyle = '#f7f1e6';
  ctx.font = '700 30px sans-serif';
  ctx.fillText('调饮大师', view.width / 2, top + 50);
  ctx.fillStyle = 'rgba(255,248,236,0.86)';
  ctx.font = '400 13px sans-serif';
  ctx.fillText('按配方做一杯', view.width / 2, top + 74);
  ctx.textAlign = 'left';
  const cardW = view.width - left - rightPad;
  const cardH = 156;
  products.forEach((product, index) => {
    paintLevelCard(left, top + 90 + index * (cardH + 10), cardW, cardH, product);
  });
}

function paintDots(engine, x, y, w) {
  const steps = engine.machine.steps;
  const gap = 6;
  const size = Math.min(18, (w - gap * (steps.length - 1)) / steps.length);
  steps.forEach((step, index) => {
    const cx = x + index * (size + gap);
    ctx.fillStyle = index < engine.stepIndex ? '#2f8f62' : index === engine.stepIndex ? '#1a2e28' : '#efe6d8';
    roundRect(cx, y, size, size, 6);
    ctx.fill();
    ctx.fillStyle = index <= engine.stepIndex ? '#fff8ee' : '#8a5a28';
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(index + 1), cx + size / 2, y + size / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  });
  return y + size;
}

function paintCupShape(x, y, w, h, tint) {
  const top = y + 4;
  const bottom = y + h - 4;
  const topInset = w * 0.08;
  const bottomInset = w * 0.18;
  ctx.beginPath();
  ctx.moveTo(x + topInset, top);
  ctx.lineTo(x + w - topInset, top);
  ctx.lineTo(x + w - bottomInset, bottom);
  ctx.lineTo(x + bottomInset, bottom);
  ctx.closePath();
  ctx.fillStyle = tint;
  ctx.fill();
  ctx.strokeStyle = 'rgba(28,42,36,0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function layerCaption(engine, row) {
  if (row.materialId === 'M45') return `冰块 ${engine.variant.fillLineCc}cc`;
  return layerLabel(row, engine);
}

function vesselMotion(key) {
  const now = Date.now();
  if (key === 'mix' && state.pouring && state.pourStart) {
    return {
      ...sampleMotion(POUR_KEYS, (now - state.pourStart) / 620),
      originX: 0.32,
      originY: 0.22,
    };
  }
  if (key === 'mix' && state.shakeStart && now < state.shakeUntil) {
    const span = state.shakeUntil - state.shakeStart || 560;
    return sampleMotion(SHAKE_KEYS, (now - state.shakeStart) / span);
  }
  if (key === 'mix' && state.blending) return sampleMotion(BLEND_KEYS, (now % 280) / 280);
  if (key === 'mix' && state.stirStart && now < state.stirUntil) {
    return sampleMotion(STIR_KEYS, (now - state.stirStart) / 520);
  }
  const rejectKey = state.engine?.currentStep?.expected?.type === 'selectCup' ? 'serve' : 'mix';
  if (key === rejectKey && state.rejectStart && now < state.rejectUntil) {
    return sampleMotion(REJECT_KEYS, (now - state.rejectStart) / 350);
  }
  if (key === 'serve' && state.pouring && state.pourStart) {
    return sampleMotion(RECEIVE_KEYS, (now - state.pourStart) / 620);
  }
  if (state.catchKey === key && state.catchStart && now < state.catchUntil) {
    return sampleMotion(CATCH_KEYS, (now - state.catchStart) / 380);
  }
  return null;
}

function paintFillLayers(x, y, w, h, rows, engine, { showLine = false, wobble = 0 } = {}) {
  if (w < 8 || h < 8) return;
  const now = Date.now();
  if (rows.length) {
    const count = rows.length;
    let layerH = count >= 6 ? 12 : count >= 4 ? 16 : 20;
    if (count * layerH > h - 2) layerH = (h - 2) / count;
    const pop = now < state.layerPopUntil ? clamp(1 - (state.layerPopUntil - now) / 380, 0, 1) : 1;
    const popEase = 1 - (1 - pop) ** 3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    rows.forEach((row, index) => {
      const newest = index === rows.length - 1 && now < state.layerPopUntil;
      const slide = newest ? (1 - popEase) * -12 : 0;
      const ly = y + h - (index + 1) * layerH + slide + Math.sin(now / 160 + index) * wobble;
      const lh = Math.max(5, layerH - 1);
      const ice = row.materialId === 'M45';
      ctx.globalAlpha = newest ? 0.2 + 0.75 * popEase : 0.9;
      ctx.fillStyle = ice ? '#dff6ff' : MAT_COLORS[row.materialId] || CUP_COLORS[row.materialId] || '#e2a35a';
      roundRect(x + 1, ly, Math.max(4, w - 2), lh, 4);
      ctx.fill();
      if (lh >= 11) {
        ctx.fillStyle = ice ? '#2a5b6c' : 'rgba(28,24,15,0.84)';
        ctx.font = '600 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(clipText(layerCaption(engine, row), w - 4), x + w / 2, ly + Math.min(lh - 2, 11));
        ctx.textAlign = 'left';
      }
      ctx.globalAlpha = 1;
    });
    ctx.restore();
  }
  if (!showLine) return;
  const lineY = y + h * 0.16;
  ctx.save();
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(61,126,166,0.92)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x - 2, lineY);
  ctx.lineTo(x + w + 2, lineY);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const label = `${engine.variant.fillLineCc}cc`;
  ctx.font = '600 9px sans-serif';
  const labelW = ctx.measureText(label).width + 6;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  roundRect(x + w - labelW + 2, lineY - 12, labelW, 11, 3);
  ctx.fill();
  ctx.fillStyle = '#3d7ea6';
  ctx.fillText(label, x + w - labelW + 5, lineY - 3);
}

function paintSplash(x, y, w, h) {
  const now = Date.now();
  if (!state.splashStart || now >= state.splashUntil) return;
  const span = Math.max(1, state.splashUntil - state.splashStart);
  const t = clamp((now - state.splashStart) / span, 0, 1);
  const ease = 1 - (1 - t) ** 2;
  const drops = [
    [0, 0, 'rgba(142,200,216,0.75)'],
    [12, -8, 'rgba(226,163,90,0.7)'],
    [-10, -6, 'rgba(255,255,255,0.8)'],
    [8, 10, 'rgba(47,143,98,0.55)'],
  ];
  const cx = x + w / 2;
  const cy = y + h * 0.46;
  drops.forEach(([dx, dy, color]) => {
    ctx.globalAlpha = 0.9 * (1 - ease);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(cx + dx * (0.35 + ease * 1.7), cy + dy * (0.35 + ease * 1.7), 3.2 * (1 - ease * 0.35), 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.globalAlpha = 1;
}

function paintPourStream(box) {
  const t = clamp((Date.now() - state.pourStart) / 620, 0, 1);
  let alpha = 0;
  let len = 0;
  if (t < 0.25) {
    const k = t / 0.25;
    alpha = k;
    len = 46 * k;
  } else if (t < 0.8) {
    const k = (t - 0.25) / 0.55;
    alpha = 1 - 0.15 * k;
    len = 46 + 16 * k;
  } else {
    const k = (t - 0.8) / 0.2;
    alpha = 0.85 * (1 - k);
    len = 62 * (1 - k);
  }
  if (len < 1 || alpha <= 0) return;
  const sx = box.x + box.w * 0.3;
  const sy = box.y + box.h * 0.64;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(176, 214, 198, 0.92)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(sx - 12, sy + len * 0.45, sx - 18, sy + len);
  ctx.stroke();
  ctx.restore();
}

function paintVessel(key, x, y, w, h, label, image, layers = [], tint = 'rgba(188,214,224,0.55)', opts = {}) {
  ctx.fillStyle = 'rgba(255,252,246,0.9)';
  roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,0.24)';
  ctx.lineWidth = 1;
  roundRect(x, y, w, h, 10);
  ctx.stroke();
  ctx.fillStyle = '#5a4632';
  ctx.font = '700 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clipText(label, w - 8), x + w / 2, y + 15);
  ctx.textAlign = 'left';

  const well = {
    x: x + 4,
    y: y + 20,
    w: Math.max(12, w - 8),
    h: Math.max(24, h - 26),
  };
  ctx.fillStyle = '#f4f0e8';
  roundRect(well.x, well.y, well.w, well.h, 10);
  ctx.fill();
  withCupMotion(well, vesselMotion(key), () => {
    const drawn = pictureContain(image, well.x, well.y, well.w, well.h, 10, null, 'bottom');
    if (!drawn) paintCupShape(well.x + 6, well.y + 6, well.w - 12, well.h - 10, tint);
    const stage = {
      x: well.x + well.w * 0.3,
      y: well.y + well.h * 0.36,
      w: well.w * 0.4,
      h: well.h * 0.5,
    };
    paintFillLayers(stage.x, stage.y, stage.w, stage.h, layers, state.engine, {
      showLine: !!opts.showLine,
      wobble: key === 'mix' && state.blending ? 0.8 : 0,
    });
    paintSplash(well.x, well.y, well.w, well.h);
    if (key === 'mix' && state.pouring) paintPourStream(well);
  });
  state.vessels[key] = { x, y, w, h, body: well };
}

function paintAction(engine, x, y, w, h) {
  const expected = engine.currentStep.expected;
  if (expected.type === 'addSequence' && expected.requireStir && engine.sequenceDone && !engine.stirDone) {
    paintButton(x, y, w, h, '搅拌均匀', '#1a2e28', '#fff8ee', () => {
      kickStir();
      apply(engine.stir());
    });
    return;
  }
  if (expected.type === 'shake') {
    paintButton(x, y, w, h, `摇一下 · 记满${engine.variant.action.count}下`, '#1a2e28', '#fff8ee', () => {
      apply(engine.shakeOnce());
    });
    return;
  }
  if (expected.type === 'blend') {
    paintButton(
      x,
      y,
      w,
      h,
      state.blending ? '打碎中' : '启动打碎（1档）',
      '#1a2e28',
      '#fff8ee',
      state.blending ? null : beginBlend,
    );
    if (state.blending) {
      ctx.fillStyle = '#e2a35a';
      roundRect(x + 8, y + h - 8, (w - 16) * clamp(state.blendProgress / 100, 0, 1), 4, 2);
      ctx.fill();
    }
    return;
  }
  if (expected.type === 'pour') {
    const ready = engine.canPour() && !state.pouring;
    paintButton(
      x,
      y,
      w,
      h,
      state.pouring ? '倒杯中…' : '倒入出品杯',
      ready || state.pouring ? '#1a2e28' : 'rgba(28,42,36,0.35)',
      '#fff8ee',
      ready ? beginPour : null,
    );
    return;
  }
  if (expected.type === 'selectCup' || expected.type === 'addSequence' || expected.type === 'fillIce') {
    ctx.fillStyle = '#8a5a28';
    ctx.font = '600 12px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(clipText('右侧台面点选物料', w - 8), x + 4, y + h / 2);
    ctx.textBaseline = 'alphabetic';
  }
}

function actionIsButton(engine) {
  const expected = engine.currentStep.expected;
  if (expected.type === 'addSequence' && expected.requireStir && engine.sequenceDone && !engine.stirDone) return true;
  return expected.type === 'shake' || expected.type === 'blend' || expected.type === 'pour';
}

function noteCopy(engine, w) {
  const hasMessage = !state.dose && engine.lastMessage;
  const error = hasMessage && engine.lastTone === 'error';
  const message = hasMessage ? engine.lastMessage : guide(engine);
  ctx.font = '600 12px sans-serif';
  const lines = wrap(message, Math.max(20, w - 16)).slice(0, 2);
  return { lines, error, noteH: lines.length > 1 ? 40 : 28 };
}

function railFrame(rail, engine) {
  const x = rail.x + 10;
  const w = rail.w - 20;
  const gap = 8;
  const actionH = actionIsButton(engine) ? 40 : 24;
  const actionY = rail.y + rail.h - 10 - actionH;
  let cursor = rail.y + 10;
  const headerY = cursor;
  cursor += 28 + gap;
  const nameY = cursor;
  const nameH = rail.h < 250 ? 0 : 18;
  cursor += nameH;
  const metaY = cursor;
  cursor += 16 + gap;
  const dotsY = cursor;
  cursor += 20 + gap;
  const note = noteCopy(engine, w);
  const noteY = cursor;
  cursor += note.noteH + gap;
  const vesselY = cursor;
  const vesselH = Math.max(40, actionY - gap - vesselY);
  return {
    x,
    w,
    headerY,
    nameY,
    nameH,
    metaY,
    dotsY,
    noteY,
    noteH: note.noteH,
    noteLines: note.lines,
    noteError: note.error,
    vesselY,
    vesselH,
    actionY,
    actionH,
  };
}

function paintNote(x, y, w, h, lines, error) {
  ctx.fillStyle = error ? 'rgba(196,71,58,0.12)' : '#fff4c8';
  roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = error ? 'rgba(196,71,58,0.35)' : 'rgba(200,160,60,0.45)';
  ctx.lineWidth = 1;
  roundRect(x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = error ? '#c4473a' : '#6a4e12';
  ctx.font = '600 12px sans-serif';
  ctx.textBaseline = 'middle';
  const lineH = 16;
  const block = lines.length * lineH;
  const firstMid = y + (h - block) / 2 + lineH / 2;
  lines.forEach((line, index) => ctx.fillText(line, x + 8, firstMid + index * lineH));
  ctx.textBaseline = 'alphabetic';
}

function paintRail(rail, engine) {
  ctx.fillStyle = 'rgba(255,250,243,0.92)';
  roundRect(rail.x, rail.y, rail.w, rail.h, 14);
  ctx.fill();
  const frame = railFrame(rail, engine);
  const { x, w } = frame;
  paintButton(x, frame.headerY, 52, 26, '选关', '#1a2e28', '#fff8ee', goHome, false, 12);
  paintButton(x + w - 76, frame.headerY, 76, 26, '丢弃重做', '#c4473a', '#fff8ee', discardCup, false, 12);
  if (frame.nameH) {
    ctx.fillStyle = '#1c2a24';
    ctx.font = '700 15px sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(clipText(engine.variant.productName, w), x, frame.nameY + frame.nameH / 2);
    ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = '#8a5a28';
  ctx.font = '600 11px sans-serif';
  ctx.textBaseline = 'middle';
  const meta = frame.nameH
    ? `${engine.variant.size} · ${engine.variant.fillLineCc}cc · ${engine.finished ? '完成' : engine.currentStep.stepName}`
    : `${engine.variant.productName} · ${engine.variant.size}`;
  ctx.fillText(clipText(meta, w), x, frame.metaY + 8);
  ctx.textBaseline = 'alphabetic';
  paintDots(engine, x, frame.dotsY, w);
  paintNote(x, frame.noteY, w, frame.noteH, frame.noteLines, frame.noteError);

  const gap = 8;
  const vesselW = (w - gap) / 2;
  const serveLayers = [...engine.baseAdded, ...(engine.poured ? engine.mixAdded : [])];
  const mixLayers = engine.poured
    ? []
    : [...engine.mixAdded, ...(engine.iceFilled ? [{ materialId: 'M45' }] : [])];
  paintVessel(
    'serve',
    x,
    frame.vesselY,
    vesselW,
    frame.vesselH,
    '出品杯',
    'assets/vessels/serve',
    serveLayers,
    CUP_COLORS[engine.cupId] || 'rgba(188,214,224,0.55)',
  );
  paintVessel(
    'mix',
    x + vesselW + gap,
    frame.vesselY,
    vesselW,
    frame.vesselH,
    engine.variant.mixContainer,
    mixImage(engine.variant.mixContainer),
    mixLayers,
    'rgba(210,190,160,0.5)',
    { showLine: true },
  );
  paintAction(engine, x, frame.actionY, w, frame.actionH);
}

function panGrid(innerW, count, kind) {
  const gap = 5;
  const target = innerW >= 420 ? 62 : 54;
  let cols = Math.max(1, Math.floor((innerW + gap) / (target + gap)));
  cols = Math.min(cols, Math.max(1, count));
  if (kind === 'cup') cols = Math.min(3, count);
  const maxW = kind === 'cup' ? 68 : 74;
  const panW = Math.min(maxW, (innerW - gap * (cols - 1)) / cols);
  const aspect = kind === 'cup' ? 1.12 : kind === 'ice' ? 1.2 : kind === 'liquid' ? 1.32 : 1.45;
  const shellH = panW / aspect;
  return { cols, gap, panW, shellH, cellH: shellH + 16 };
}

function paintBin(x, y, w, shellH, mat, opts) {
  const { kind, current, done, selected, onTap, paint = true, hits = false, frozen = false } = opts;
  if (paint) paintBinFace(x, y, w, shellH, mat, { kind, current, done, selected, frozen });
  if (!hits) return;
  state.binPos[mat.id] = { x, y: y - state.scroll, w, h: shellH };
  hit(x, y, w, shellH + 16, onTap, true);
}

function paintBinFace(x, y, w, shellH, mat, { kind, current, done, selected, frozen }) {
  const now = Date.now();
  const pressed = !frozen && state.pressId === mat.id && now < state.pressUntil && state.pressStart;
  const scale = pressed ? sampleMotion(SCOOP_KEYS, (now - state.pressStart) / 450).s : 1;
  const color = MAT_COLORS[mat.id] || CUP_COLORS[mat.id] || '#c5d0d8';
  ctx.save();
  if (done) ctx.globalAlpha = 0.52;
  ctx.save();
  ctx.translate(x + w / 2, y + shellH / 2);
  ctx.scale(scale, scale);
  ctx.translate(-(x + w / 2), -(y + shellH / 2));
  const metal = ctx.createLinearGradient(x, y, x + w, y + shellH);
  metal.addColorStop(0, '#ffffff');
  metal.addColorStop(0.38, '#d5dee6');
  metal.addColorStop(0.78, '#a7b3be');
  metal.addColorStop(1, '#7d8a96');
  ctx.fillStyle = metal;
  roundRect(x, y, w, shellH, 5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(96,112,126,0.8)';
  ctx.lineWidth = 1;
  roundRect(x, y, w, shellH, 5);
  ctx.stroke();
  const wx = x + w * 0.07;
  const wy = y + shellH * 0.1;
  const ww = w * 0.86;
  const wh = shellH * 0.76;
  ctx.save();
  roundRect(wx, wy, ww, wh, 3);
  ctx.clip();
  if (kind === 'ice') {
    const ice = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    ice.addColorStop(0, '#f7fdff');
    ice.addColorStop(1, '#8ec8d8');
    ctx.fillStyle = ice;
  } else if (kind === 'liquid') {
    const liquid = ctx.createLinearGradient(wx, wy, wx, wy + wh);
    liquid.addColorStop(0, '#ffffff');
    liquid.addColorStop(1, color);
    ctx.fillStyle = liquid;
  } else {
    ctx.fillStyle = color;
  }
  ctx.fillRect(wx, wy, ww, wh);
  pictureCover(`assets/materials/${mat.id}`, wx, wy, ww, wh, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.16)';
  ctx.fillRect(wx, wy, ww, 3);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.62)';
  roundRect(x + 1.5, y + 1.5, w - 3, shellH - 3, 4);
  ctx.stroke();
  if (current || selected) {
    ctx.strokeStyle = '#14c8b4';
    ctx.lineWidth = 2;
    roundRect(x - 1.5, y - 1.5, w + 3, shellH + 3, 6);
    ctx.stroke();
  }
  ctx.restore();
  const label = shownName(mat.id, mat.name);
  const ly = y + shellH + 2;
  ctx.fillStyle = '#fff';
  roundRect(x, ly, w, 13, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 1;
  roundRect(x, ly, w, 13, 2);
  ctx.stroke();
  ctx.fillStyle = '#1a1a1a';
  ctx.font = '600 9px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clipText(done ? `${label} ✓` : label, w - 2), x + w / 2, ly + 10);
  ctx.textAlign = 'left';
  ctx.restore();
}

function walkDeck(deck, engine, { paint = false, hits = false, frozen = false } = {}) {
  const pad = 8;
  const innerX = deck.x + pad;
  const innerW = Math.max(40, deck.w - pad * 2);
  let y = deck.y + 6;
  let focus = null;
  const activeId = currentMatId(engine);
  deckGroups().forEach((group) => {
    const rows = group.rows;
    if (!rows.length) return;
    const grid = panGrid(innerW - 10, rows.length, group.kind);
    const rowCount = Math.ceil(rows.length / grid.cols);
    const trayH = 8 + rowCount * grid.cellH + Math.max(0, rowCount - 1) * grid.gap;
    const headH = 16;
    if (paint) {
      ctx.fillStyle = '#5a4a38';
      ctx.font = '700 11px sans-serif';
      ctx.fillText(group.title, innerX, y + 11);
      ctx.fillStyle = '#8a7355';
      ctx.font = '400 10px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(group.tip, innerX + innerW, y + 11);
      ctx.textAlign = 'left';
      const trayY = y + headH;
      const tray = ctx.createLinearGradient(0, trayY, 0, trayY + trayH);
      tray.addColorStop(0, '#f7f1e8');
      tray.addColorStop(1, '#e7ddd0');
      ctx.fillStyle = tray;
      roundRect(innerX, trayY, innerW, trayH, 8);
      ctx.fill();
      ctx.strokeStyle = 'rgba(170,145,110,0.32)';
      ctx.lineWidth = 1;
      roundRect(innerX, trayY, innerW, trayH, 8);
      ctx.stroke();
    }
    const originY = y + headH + 4;
    rows.forEach((mat, index) => {
      const col = index % grid.cols;
      const row = Math.floor(index / grid.cols);
      const bx = innerX + 5 + col * (grid.panW + grid.gap);
      const by = originY + row * (grid.cellH + grid.gap);
      if (mat.id === activeId) focus = by;
      if (!paint && !hits) return;
      paintBin(bx, by, grid.panW, grid.shellH, mat, {
        kind: group.kind,
        current: mat.id === activeId,
        done: !group.isCup && matDone(engine, mat.id),
        selected: group.isCup && engine.cupId === mat.id,
        paint,
        hits,
        frozen,
        onTap: group.isCup
          ? () => apply(engine.selectCup(mat.id), { matId: mat.id, toMixer: false })
          : () => onMaterial(mat.id),
      });
    });
    y += headH + trayH + 8;
  });
  return { focus, contentBottom: y };
}

function deckSignature(deck, engine) {
  const added = [
    ...engine.baseAdded.map((item) => item.materialId),
    ...engine.mixAdded.map((item) => item.materialId),
    engine.iceFilled ? 'ice' : '',
    engine.cupId || '',
  ].join(',');
  return [
    deck.x,
    deck.y,
    deck.w,
    engine.stepIndex,
    engine.itemIndex,
    engine.finished ? 1 : 0,
    added,
    assetEpoch,
  ].join(':');
}

function ensureDeckCache(deck, engine, contentH) {
  const dpr = Math.min(view.pixelRatio || 2, 2);
  const cssH = Math.max(1, Math.ceil(contentH));
  const key = `${deckSignature(deck, engine)}:${cssH}:${dpr}`;
  if (deckCache && deckCache.key === key && deckCanvas) return true;
  try {
    if (!deckCanvas) deckCanvas = wx.createCanvas();
    deckCanvas.width = Math.max(1, Math.ceil(deck.w * dpr));
    deckCanvas.height = Math.max(1, Math.ceil(cssH * dpr));
    const layerCtx = deckCanvas.getContext('2d');
    const previous = ctx;
    ctx = layerCtx;
    try {
      layerCtx.setTransform(dpr, 0, 0, dpr, -deck.x * dpr, -deck.y * dpr);
      layerCtx.clearRect(deck.x, deck.y, deck.w, cssH);
      walkDeck(deck, engine, { paint: true, frozen: true });
    } finally {
      ctx = previous;
    }
    deckCache = { key, dpr, cssH };
    return true;
  } catch (error) {
    deckCache = null;
    return false;
  }
}

function paintDeck(deck, engine) {
  state.deck = deck;
  ctx.fillStyle = 'rgba(232, 220, 204, 0.38)';
  roundRect(deck.x, deck.y, deck.w, deck.h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(160,130,90,0.35)';
  ctx.lineWidth = 1;
  roundRect(deck.x, deck.y, deck.w, deck.h, 12);
  ctx.stroke();
  const preview = walkDeck(deck, engine);
  state.scrollMax = Math.max(0, preview.contentBottom + 12 - (deck.y + deck.h));
  const token = `${engine.stepIndex}:${engine.itemIndex}:${engine.stirDone}:${engine.iceFilled}:${engine.finished}`;
  if (token !== state.focusToken) {
    state.focusToken = token;
    const type = engine.currentStep.expected.type;
    if ((type === 'addSequence' || type === 'fillIce') && preview.focus != null) {
      state.scroll = clamp(preview.focus - deck.y - 8, 0, state.scrollMax);
    } else {
      state.scroll = 0;
    }
  }
  if (state.scroll > state.scrollMax) state.scroll = state.scrollMax;

  const contentH = Math.max(deck.h, preview.contentBottom - deck.y + 16);
  const cached = ensureDeckCache(deck, engine, contentH);
  ctx.save();
  ctx.beginPath();
  ctx.rect(deck.x, deck.y, deck.w, deck.h);
  ctx.clip();
  if (cached) {
    const dpr = deckCache.dpr;
    const visible = Math.min(deck.h, deckCache.cssH - state.scroll);
    if (visible > 0) {
      ctx.drawImage(
        deckCanvas,
        0,
        state.scroll * dpr,
        deck.w * dpr,
        visible * dpr,
        deck.x,
        deck.y,
        deck.w,
        visible,
      );
    }
  } else {
    ctx.translate(0, -state.scroll);
    walkDeck(deck, engine, { paint: true, hits: false });
  }
  ctx.restore();
  walkDeck(deck, engine, { hits: true });

  if (state.scrollMax > 12 && state.scroll < 8) {
    ctx.fillStyle = 'rgba(28,42,36,0.62)';
    ctx.font = '400 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('上滑查看更多物料', deck.x + deck.w / 2, deck.y + deck.h - 8);
    ctx.textAlign = 'left';
  }
}

function paintDoseError(x, y, w) {
  if (!state.doseError) return;
  ctx.fillStyle = '#c4473a';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(clipText(state.doseError, w), x, y);
}

function paintPortionDose(dose, cardX, cardY, cardW, cardH) {
  const spec = portionSpec(dose.matId);
  dose.clicks = clamp(dose.clicks || 1, 1, spec.maxClicks);
  picture(
    `assets/materials/${dose.matId}`,
    cardX + 16,
    cardY + 16,
    64,
    64,
    12,
    MAT_COLORS[dose.matId] || '#d7c3a2',
  );
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 20px sans-serif';
  ctx.fillText(clipText(spec.name, cardW - 110), cardX + 92, cardY + 42);
  ctx.fillStyle = '#5d6f66';
  ctx.font = '400 13px sans-serif';
  ctx.fillText(
    clipText(`${spec.tool} · 每次 ${formatMeasure(spec.increment, spec.unit)}`, cardW - 110),
    cardX + 92,
    cardY + 66,
  );
  const mid = cardY + 100;
  paintButton(cardX + 24, mid, 48, 44, '−', '#efe6d8', '#1c2a24', () => {
    dose.clicks = Math.max(1, dose.clicks - 1);
    state.doseError = '';
  });
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatMeasure(dose.clicks * spec.increment, spec.unit), cardX + cardW / 2, mid + 30);
  ctx.textAlign = 'left';
  paintButton(cardX + cardW - 72, mid, 48, 44, '＋', '#efe6d8', '#1c2a24', () => {
    dose.clicks = Math.min(spec.maxClicks, dose.clicks + 1);
    state.doseError = '';
  });
  paintDoseError(cardX + 24, cardY + cardH - 78, cardW - 48);
  const btnW = (cardW - 56) / 2;
  paintButton(cardX + 24, cardY + cardH - 56, btnW, 40, '取消', '#efe6d8', '#1c2a24', closeDose);
  paintButton(cardX + 32 + btnW, cardY + cardH - 56, btnW, 40, '确认加入', '#1a2e28', '#fff8ee', () => {
    const target = state.engine.currentStep.expected.target;
    apply(state.engine.confirmPortion(dose.matId, dose.clicks), {
      matId: dose.matId,
      toMixer: target !== '出品杯',
    });
  });
}

function paintSliderDose(dose, cardX, cardY, cardW, cardH) {
  const item = activeSliderItem();
  const engine = state.engine;
  const name = dose.kind === 'ice'
    ? '冰块'
    : shownName(item.materialId, engine.materialMap[item.materialId]?.name);
  const value = snapSliderValue(item, state.sliderValue ?? item.min);
  state.sliderValue = value;
  const onTarget = isSliderOnTarget(item, value);
  picture(
    `assets/materials/${dose.kind === 'ice' ? 'M45' : item.materialId}`,
    cardX + 16,
    cardY + 16,
    56,
    56,
    12,
    MAT_COLORS[dose.kind === 'ice' ? 'M45' : item.materialId] || '#d7c3a2',
  );
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 20px sans-serif';
  ctx.fillText(clipText(name, cardW - 100), cardX + 84, cardY + 38);
  ctx.fillStyle = '#5d6f66';
  ctx.font = '400 13px sans-serif';
  const subtitle = dose.kind === 'ice'
    ? `液位 ${engine.currentStep.expected.fillLineCc}cc · 最高 ${item.max}cc`
    : `调至 ${formatAmount(item.target, item)}`;
  ctx.fillText(clipText(subtitle, cardW - 100), cardX + 84, cardY + 60);
  const buttonY = cardY + cardH - 48;
  const stepY = buttonY - 70;
  const trackY = stepY - 28;
  ctx.fillStyle = onTarget ? '#2f8f62' : '#c4782c';
  ctx.font = '700 24px sans-serif';
  ctx.fillText(formatAmount(value, item), cardX + 24, trackY - 16);
  if (onTarget) {
    ctx.font = '600 13px sans-serif';
    ctx.fillText(dose.kind === 'ice' ? '已到液位线，请确认' : '已对准，请确认加入', cardX + 148, trackY - 18);
  }

  const trackX = cardX + 24;
  const trackW = cardW - 48;
  ctx.fillStyle = '#efe6d8';
  roundRect(trackX, trackY, trackW, 8, 4);
  ctx.fill();
  const ratio = (value - item.min) / ((item.max - item.min) || 1);
  ctx.fillStyle = onTarget ? '#2f8f62' : '#e2a35a';
  roundRect(trackX, trackY, Math.max(8, trackW * clamp(ratio, 0, 1)), 8, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#1a2e28';
  ctx.arc(trackX + trackW * clamp(ratio, 0, 1), trackY + 4, 11, 0, Math.PI * 2);
  ctx.fill();
  state.sliderTrack = { x: trackX, y: trackY - 14, w: trackW, h: 32 };

  paintButton(cardX + 24, stepY, 44, 40, '−', '#efe6d8', '#1c2a24', () => {
    state.sliderValue = snapSliderValue(item, value - item.step);
    state.doseError = '';
  });
  paintButton(cardX + cardW - 68, stepY, 44, 40, '＋', '#efe6d8', '#1c2a24', () => {
    state.sliderValue = snapSliderValue(item, value + item.step);
    state.doseError = '';
  });
  paintDoseError(cardX + 78, buttonY - 14, cardW - 156);
  const btnW = (cardW - 56) / 2;
  const confirm = dose.kind === 'ice' ? '确认加冰' : '确认加入';
  paintButton(cardX + 24, buttonY, btnW, 40, '取消', '#efe6d8', '#1c2a24', closeDose);
  paintButton(cardX + 32 + btnW, buttonY, btnW, 40, confirm, '#1a2e28', '#fff8ee', () => {
    const result = dose.kind === 'ice'
      ? engine.confirmFillSlider(item.materialId, state.sliderValue)
      : engine.confirmSlider(item.materialId, state.sliderValue, { auto: false });
    const target = engine.currentStep.expected.target;
    apply(result, {
      matId: item.materialId,
      toMixer: dose.kind === 'ice' ? true : target !== '出品杯',
    });
  });
}

function paintDose() {
  state.sliderTrack = null;
  const dose = state.dose;
  const engine = state.engine;
  if (!dose || !engine || engine.finished) return;
  if (dose.kind !== 'portion') {
    const item = activeSliderItem();
    if (!item || item.interaction === 'click') {
      state.dose = null;
      return;
    }
  }
  ctx.fillStyle = 'rgba(20, 16, 12, 0.45)';
  ctx.fillRect(0, 0, view.width, view.height);
  hit(0, 0, view.width, view.height, closeDose);
  const cardW = Math.min(460, view.width - 36);
  const cardH = Math.min(dose.kind === 'portion' ? 236 : 300, view.height - view.top - view.bottom - 16);
  const cardX = (view.width - cardW) / 2;
  const cardY = view.top + (view.height - view.top - view.bottom - cardH) / 2;
  ctx.fillStyle = '#fffaf3';
  roundRect(cardX, cardY, cardW, cardH, 18);
  ctx.fill();
  hit(cardX, cardY, cardW, cardH, () => {});
  if (dose.kind === 'portion') paintPortionDose(dose, cardX, cardY, cardW, cardH);
  else paintSliderDose(dose, cardX, cardY, cardW, cardH);
}

function paintFinish() {
  const engine = state.engine;
  if (!engine?.finished) return;
  ctx.fillStyle = 'rgba(20, 16, 12, 0.45)';
  ctx.fillRect(0, 0, view.width, view.height);
  hit(0, 0, view.width, view.height, () => {});
  const cardW = Math.min(360, view.width - 48);
  const cardH = Math.min(300, view.height - view.top - view.bottom - 16);
  const x = (view.width - cardW) / 2;
  const y = view.top + (view.height - view.top - view.bottom - cardH) / 2;
  ctx.fillStyle = '#fffaf3';
  roundRect(x, y, cardW, cardH, 18);
  ctx.fill();
  hit(x, y, cardW, cardH, () => {});
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 24px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('制作正确', x + cardW / 2, y + 40);
  ctx.textAlign = 'left';
  picture(
    `assets/products/${engine.variant.levelId.toLowerCase()}`,
    x + (cardW - 96) / 2,
    y + 56,
    96,
    96,
    16,
    '#e2a35a',
  );
  ctx.fillStyle = '#5d6f66';
  ctx.font = '400 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${engine.variant.productName} · ${engine.variant.size}`, x + cardW / 2, y + 176);
  ctx.textAlign = 'left';
  paintButton(x + 24, y + cardH - 100, cardW - 48, 40, '再做一杯', '#1a2e28', '#fff8ee', () => {
    leaveBlend();
    engine.reset();
    closeDose();
    state.scroll = 0;
    state.focusToken = '';
    state.shakeUntil = 0;
  });
  paintButton(x + 24, y + cardH - 52, cardW - 48, 40, '返回选关', '#efe6d8', '#1c2a24', goHome);
}

function paintFx() {
  const now = Date.now();
  pruneFx(now);
  state.fx.forEach((item) => {
    const t = clamp((now - item.t0) / item.dur, 0, 1);
    if (item.type === 'spark') {
      const ease = smoothstep(t);
      const px = item.x + item.dx * ease;
      const py = item.y + item.dy * ease;
      ctx.globalAlpha = 1 - ease;
      ctx.beginPath();
      ctx.fillStyle = item.color;
      ctx.arc(px, py, 3.2 * (1 - ease * 0.45), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (item.type === 'fly') {
      const ease = flyEase(t);
      if (t > 0.92) landFly(item);
      const px = item.x0 + (item.x1 - item.x0) * ease;
      const py = item.y0 + (item.y1 - item.y0) * ease - Math.sin(Math.PI * ease) * 36;
      const scale = 1 - ease * 0.16;
      const alpha = t < 0.08 ? t / 0.08 : 1;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate((-18 * ease * Math.PI) / 180);
      ctx.scale(scale, scale);
      ctx.globalAlpha = Math.max(0.2, alpha);
      ctx.fillStyle = 'rgba(20,16,12,0.18)';
      ctx.beginPath();
      ctx.ellipse(0, 24, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      picture(`assets/tools/${item.tool}`, -20, -22, 40, 40, 8);
      picture(`assets/materials/${item.matId}`, -2, -4, 26, 26, 8, item.color);
      ctx.restore();
    }
  });
}

function paintPlay() {
  const engine = state.engine;
  const boxes = layout();
  state.binPos = {};
  paintPhoto('assets/bg/counter');
  ctx.fillStyle = 'rgba(243, 232, 214, 0.28)';
  ctx.fillRect(0, 0, view.width, view.height);
  paintRail(boxes.rail, engine);
  paintDeck(boxes.deck, engine);
  paintFx();
  paintDose();
  paintFinish();
}

function render() {
  if (rendering) {
    renderQueued = true;
    return;
  }
  rendering = true;
  state.buttons = [];
  state.deck = null;
  ctx.clearRect(0, 0, view.width, view.height);
  if (state.screen === 'play' && state.engine) paintPlay();
  else paintHome();
  rendering = false;
  if (needsAnim()) ensureAnimLoop();
  if (renderQueued) {
    renderQueued = false;
    render();
  }
}

function scheduleRender() {
  if (rendering) {
    renderQueued = true;
    return;
  }
  if (renderScheduled) return;
  renderScheduled = true;
  requestFrame(() => {
    renderScheduled = false;
    render();
  });
}

function setSliderFromX(x) {
  const item = activeSliderItem();
  const track = state.sliderTrack;
  if (!item || !track) return;
  const ratio = clamp((x - track.x) / track.w, 0, 1);
  state.sliderValue = snapSliderValue(item, item.min + ratio * (item.max - item.min));
  state.doseError = '';
}

function pointOf(touch) {
  return {
    x: touch.clientX ?? touch.x,
    y: touch.clientY ?? touch.y,
  };
}

wx.onTouchStart((event) => {
  unlockAudio();
  const point = pointOf(event.touches[0]);
  const now = Date.now();
  stopInertia();
  const deck = state.deck;
  const inDeck = deck
    && point.x >= deck.x
    && point.x <= deck.x + deck.w
    && point.y >= deck.y
    && point.y <= deck.y + deck.h;
  gesture = {
    x: point.x,
    y: point.y,
    lastY: point.y,
    lastT: now,
    scroll0: state.scroll,
    moved: false,
    scrolling: false,
    canScroll: inDeck && state.screen === 'play' && !state.dose && !state.engine?.finished,
    slider: false,
    velocity: 0,
  };
  const track = state.sliderTrack;
  if (track && state.dose) {
    const onTrack = point.x >= track.x - 12
      && point.x <= track.x + track.w + 12
      && point.y >= track.y
      && point.y <= track.y + track.h;
    if (onTrack) {
      gesture.slider = true;
      setSliderFromX(point.x);
      render();
    }
  }
});

wx.onTouchMove((event) => {
  if (!gesture) return;
  const point = pointOf(event.touches[0]);
  const now = Date.now();
  const dy = point.y - gesture.lastY;
  const dt = Math.max(1, now - gesture.lastT);
  if (Math.abs(point.x - gesture.x) + Math.abs(point.y - gesture.y) > 4) gesture.moved = true;
  if (gesture.slider) {
    setSliderFromX(point.x);
    scheduleRender();
    gesture.lastY = point.y;
    gesture.lastT = now;
    return;
  }
  if (gesture.canScroll && gesture.moved) {
    gesture.scrolling = true;
    gesture.velocity = (-dy / dt) * 16;
    state.scroll = clamp(gesture.scroll0 + (gesture.y - point.y), 0, state.scrollMax);
    scheduleRender();
  }
  gesture.lastY = point.y;
  gesture.lastT = now;
});

function endGesture() {
  if (!gesture) return;
  const current = gesture;
  gesture = null;
  if (current.scrolling) {
    startInertia(current.velocity);
    render();
    return;
  }
  if (!current.moved && !current.slider) {
    const button = [...state.buttons].reverse().find((item) => hits(item, current.x, current.y));
    if (button?.onTap) button.onTap();
  }
  render();
}

wx.onTouchEnd(endGesture);
wx.onTouchCancel(() => {
  gesture = null;
  stopInertia();
  render();
});

if (typeof wx.onWindowResize === 'function') {
  wx.onWindowResize(() => {
    measure();
    render();
  });
}

measure();
warmAssets();
render();
