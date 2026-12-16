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
  ['teaBarrel', '茶桶'],
  ['ambientShelf', '常温货架'],
  ['coldTopping', '冷藏小料'],
  ['coldLiquid', '冷藏液体'],
  ['fillZone', '定容'],
];
const BIN_H = 58;
const BIN_GAP = 8;

const products = [...new Map(config.variants.map((item) => [item.levelId, item])).values()].map((item) => ({
  id: item.levelId,
  name: item.productName,
  tip: item.levelId === 'G01' ? '摇雪克 · 点一下计满' : '冰沙机 · 1 档打碎',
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
  shakeUntil: 0,
  pouring: false,
  pourUntil: 0,
  splashUntil: 0,
  layerPopUntil: 0,
  layerPopCount: 0,
  fx: [],
  binPos: {},
  vessels: { serve: null, mix: null },
};

let gesture = null;
let rendering = false;
let renderQueued = false;
let inertiaRaf = null;
let animRaf = null;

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

function warmAssets() {
  preload('assets/bg/home-store');
  preload('assets/bg/counter');
  preload('assets/vessels/serve');
  preload('assets/vessels/shaker');
  preload('assets/vessels/blender');
  products.forEach((product) => preload(product.image));
  cups.forEach((cup) => preload(`assets/materials/${cup.id}`));
  shelf.slice(0, 24).forEach((mat) => preload(`assets/materials/${mat.id}`));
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

function paintBackground(src) {
  const img = readyImage(src);
  if (img) {
    const scale = Math.max(view.width / img.width, view.height / img.height);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (view.width - dw) / 2, (view.height - dh) / 2, dw, dh);
    ctx.fillStyle = 'rgba(255, 244, 230, 0.72)';
    ctx.fillRect(0, 0, view.width, view.height);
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

function paintButton(x, y, w, h, label, fill, color, onTap, scroll = false) {
  if (w <= 0 || h <= 0) return;
  ctx.fillStyle = fill;
  roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.font = '600 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(clipText(label, w - 12), x + w / 2, y + h / 2 + 5);
  ctx.textAlign = 'left';
  if (onTap) hit(x, y, w, h, onTap, scroll);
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
    || state.blending
    || state.pouring
    || state.fx.length > 0
  );
}

function pruneFx(now = Date.now()) {
  state.fx = state.fx.filter((item) => now - item.t0 < item.dur);
}

function ensureAnimLoop() {
  if (animRaf != null) return;
  const tick = () => {
    animRaf = null;
    pruneFx();
    if (state.pouring && Date.now() >= state.pourUntil) state.pouring = false;
    if (!needsAnim()) {
      render();
      return;
    }
    render();
    animRaf = requestFrame(tick);
  };
  animRaf = requestFrame(tick);
}

function kickShake(ms = 560) {
  state.shakeUntil = Date.now() + ms;
  state.splashUntil = Date.now() + 420;
  ensureAnimLoop();
}

function kickSplash(ms = 420) {
  state.splashUntil = Date.now() + ms;
  ensureAnimLoop();
}

function bumpLayerPop(count) {
  state.layerPopCount = count;
  state.layerPopUntil = Date.now() + 420;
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
      dur: 420,
    });
  }
  ensureAnimLoop();
}

function spawnFly(matId, toMixer) {
  const from = state.binPos[matId];
  const target = toMixer ? state.vessels.mix : state.vessels.serve;
  if (!from || !target?.body) {
    spawnSparks(
      target?.body ? target.body.x + target.body.w / 2 : view.width * 0.25,
      target?.body ? target.body.y + target.body.h * 0.55 : view.height * 0.4,
      MAT_COLORS[matId] || '#e2a35a',
    );
    return;
  }
  const now = Date.now();
  state.fx.push({
    type: 'fly',
    matId,
    x0: from.x + from.w / 2,
    y0: from.y + from.h / 2,
    x1: target.body.x + target.body.w / 2,
    y1: target.body.y + target.body.h * (toMixer ? 0.55 : 0.35),
    color: MAT_COLORS[matId] || CUP_COLORS[matId] || '#e2a35a',
    t0: now,
    dur: 420,
  });
  ensureAnimLoop();
}

function beginPour() {
  const engine = state.engine;
  if (!engine || state.pouring || !engine.canPour()) return;
  unlockAudio();
  playFeedback('ok');
  state.pouring = true;
  state.pourUntil = Date.now() + 620;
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
  state.engine = null;
  state.screen = 'home';
  state.scroll = 0;
  state.focusToken = '';
  state.shakeUntil = 0;
}

function clearFxState() {
  state.fx = [];
  state.shakeUntil = 0;
  state.pourUntil = 0;
  state.splashUntil = 0;
  state.layerPopUntil = 0;
  state.layerPopCount = 0;
  state.pouring = false;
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
    ['杯具', cups, true],
    ...ZONES.map(([zone, title]) => [title, shelf.filter((mat) => mat.zone === zone), false]),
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

function serveLines(engine) {
  const rows = [...engine.baseAdded];
  if (engine.poured) rows.push(...engine.mixAdded);
  if (!rows.length) return ['空杯'];
  return rows.map((row) => layerLabel(row, engine));
}

function mixLines(engine) {
  if (engine.poured) return ['已倒出'];
  const rows = engine.mixAdded.map((row) => layerLabel(row, engine));
  if (engine.iceFilled) rows.push(`冰块 ${engine.variant.fillLineCc}cc`);
  if (engine.stirDone && engine.mixAdded.length) rows.push('已搅拌');
  if (engine.shakeCount) rows.push('已摇匀');
  if (engine.blendDone) rows.push('已打碎');
  return rows.length ? rows : ['空杯'];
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
    const railW = Math.round(clamp(width * 0.34, 240, 360));
    return {
      rail: { x: left + 8, y: top + 8, w: railW - 12, h: height - 16 },
      deck: { x: left + railW + 4, y: top + 8, w: width - railW - 12, h: height - 16 },
    };
  }
  const railH = Math.round(height * 0.46);
  return {
    rail: { x: left + 8, y: top + 8, w: width - 16, h: railH - 8 },
    deck: { x: left + 8, y: top + railH + 4, w: width - 16, h: height - railH - 12 },
  };
}

function paintHome() {
  paintBackground('assets/bg/home-store');
  const left = view.left + 20;
  const top = view.top + 16;
  ctx.fillStyle = '#c4782c';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('按配方调制', left, top + 14);
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 32px sans-serif';
  ctx.fillText('调饮大师', left, top + 50);
  ctx.fillStyle = '#5d6f66';
  ctx.font = '400 14px sans-serif';
  ctx.fillText(clipText('选规格后从贴杯做到倒杯', view.width - left - view.right - 24), left, top + 74);

  const contentTop = top + 92;
  const contentH = view.height - view.bottom - contentTop - 16;
  const gap = 12;
  const side = view.width >= 640;
  const cardW = side
    ? (view.width - view.left - view.right - 40 - gap) / products.length
    : view.width - view.left - view.right - 40;
  const cardH = side ? Math.max(160, contentH) : Math.min(190, (contentH - gap) / products.length);
  products.forEach((product, index) => {
    const x = left + (side ? index * (cardW + gap) : 0);
    const y = contentTop + (side ? 0 : index * (cardH + gap));
    ctx.fillStyle = 'rgba(255,252,247,0.94)';
    roundRect(x, y, cardW, cardH, 18);
    ctx.fill();
    picture(product.image, x + 16, y + 16, 72, 72, 14);
    ctx.fillStyle = '#1c2a24';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(clipText(product.name, cardW - 116), x + 100, y + 44);
    ctx.fillStyle = '#5d6f66';
    ctx.font = '400 13px sans-serif';
    ctx.fillText(clipText(product.tip, cardW - 116), x + 100, y + 68);
    const btnGap = 8;
    const btnW = (cardW - 32 - btnGap * (product.sizes.length - 1)) / product.sizes.length;
    const btnY = y + cardH - 58;
    product.sizes.forEach((size, sizeIndex) => {
      const bx = x + 16 + sizeIndex * (btnW + btnGap);
      paintButton(bx, btnY, btnW, 42, `${size.size}  ${size.fillLineCc}cc`, '#1a2e28', '#fff8ee', () => {
        startLevel(product.id, size.size);
      });
    });
  });
}

function paintDots(engine, x, y, w) {
  const steps = engine.machine.steps;
  const gap = 6;
  const size = Math.min(22, (w - gap * (steps.length - 1)) / steps.length);
  steps.forEach((step, index) => {
    const cx = x + index * (size + gap);
    ctx.fillStyle = index < engine.stepIndex ? '#2f8f62' : index === engine.stepIndex ? '#1a2e28' : '#efe6d8';
    roundRect(cx, y, size, size, 6);
    ctx.fill();
    ctx.fillStyle = index <= engine.stepIndex ? '#fff8ee' : '#8a5a28';
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(index + 1), cx + size / 2, y + size / 2 + 4);
    ctx.textAlign = 'left';
  });
  return y + size;
}

function paintToast(engine, x, y, w) {
  if (!engine.lastMessage || state.dose) return y;
  const error = engine.lastTone === 'error';
  ctx.font = '600 13px sans-serif';
  const line = clipText(engine.lastMessage, w - 16);
  ctx.fillStyle = error ? 'rgba(196,71,58,0.12)' : 'rgba(47,143,98,0.12)';
  roundRect(x, y, w, 28, 8);
  ctx.fill();
  ctx.fillStyle = error ? '#c4473a' : '#2f8f62';
  ctx.fillText(line, x + 8, y + 19);
  return y + 36;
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

function paintFillLayers(x, y, w, h, rows, engine, { showLine = false, wobble = 0 } = {}) {
  const padX = Math.max(8, w * 0.12);
  const padBottom = 6;
  const usable = Math.max(16, h - 18);
  if (!rows.length) {
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    roundRect(x + padX, y + h * 0.62, w - padX * 2, h * 0.28, 6);
    ctx.fill();
    return;
  }
  const layerH = Math.min(20, Math.max(11, usable / Math.max(rows.length, 1)));
  const now = Date.now();
  const pop = now < state.layerPopUntil
    ? clamp(1 - (state.layerPopUntil - now) / 420, 0, 1)
    : 1;
  rows.forEach((row, index) => {
    const fromBottom = index;
    const isNewest = index === rows.length - 1 && now < state.layerPopUntil;
    const grow = isNewest ? (0.35 + 0.65 * pop) : 1;
    const lh = layerH * grow;
    const ly = y + h - padBottom - (fromBottom + 1) * layerH + (layerH - lh)
      + Math.sin(now / 90 + index) * wobble;
    const color = MAT_COLORS[row.materialId] || CUP_COLORS[row.materialId] || '#e2a35a';
    ctx.globalAlpha = isNewest ? 0.55 + 0.45 * pop : 0.92;
    ctx.fillStyle = color;
    roundRect(x + padX, ly, w - padX * 2, Math.max(4, lh - 2), 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    if (lh > 10) {
      ctx.fillStyle = 'rgba(28,42,36,0.72)';
      ctx.font = '600 10px sans-serif';
      ctx.fillText(clipText(layerCaption(engine, row), w - padX * 2 - 8), x + padX + 4, ly + Math.min(lh - 3, 12));
    }
  });
  if (showLine) {
    const lineY = y + h * 0.28;
    ctx.strokeStyle = 'rgba(196,71,58,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x + 4, lineY);
    ctx.lineTo(x + w - 4, lineY);
    ctx.stroke();
    ctx.fillStyle = '#c4473a';
    ctx.font = '600 10px sans-serif';
    ctx.fillText(`${engine.variant.fillLineCc}cc`, x + w - 42, lineY - 4);
  }
}

function paintSplash(x, y, w, h) {
  if (Date.now() >= state.splashUntil) return;
  const t = 1 - (state.splashUntil - Date.now()) / 420;
  for (let i = 0; i < 6; i += 1) {
    const ang = -Math.PI / 2 + (i - 2.5) * 0.28;
    const dist = 8 + t * 18;
    ctx.beginPath();
    ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - t)})`;
    ctx.arc(
      x + w / 2 + Math.cos(ang) * dist,
      y + h * 0.42 + Math.sin(ang) * dist * 0.6,
      2 + (1 - t) * 2,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}

function paintVessel(key, x, y, w, h, label, image, lines, layers = [], tint = 'rgba(188,214,224,0.55)', opts = {}) {
  const shake = key === 'mix' && Date.now() < state.shakeUntil
    ? Math.sin(Date.now() / 35) * 5
    : 0;
  const blendJitter = key === 'mix' && state.blending
    ? Math.sin(Date.now() / 28) * 3
    : 0;
  const pourTilt = key === 'mix' && state.pouring ? -10 : 0;
  const drawX = x + shake + blendJitter;
  ctx.fillStyle = 'rgba(255,252,247,0.96)';
  roundRect(drawX, y, w, h, 12);
  ctx.fill();
  ctx.fillStyle = '#8a5a28';
  ctx.font = '600 12px sans-serif';
  ctx.fillText(clipText(label, w - 16), drawX + 8, y + 15);
  const bodyTop = y + 18;
  const bodyH = Math.max(36, h - 28);
  const imgW = Math.min(w - 14, bodyH);
  const imgX = drawX + (w - imgW) / 2;
  ctx.save();
  if (pourTilt) {
    ctx.translate(imgX + imgW / 2, bodyTop + bodyH / 2);
    ctx.rotate((pourTilt * Math.PI) / 180);
    ctx.translate(-(imgX + imgW / 2), -(bodyTop + bodyH / 2));
  }
  paintCupShape(imgX, bodyTop, imgW, bodyH, tint);
  picture(image, imgX, bodyTop, imgW, bodyH, 8);
  paintFillLayers(imgX, bodyTop, imgW, bodyH, layers, state.engine, {
    showLine: opts.showLine,
    wobble: state.blending || Date.now() < state.shakeUntil ? 1.2 : 0,
  });
  paintSplash(imgX, bodyTop, imgW, bodyH);
  ctx.restore();
  if (state.pouring && key === 'mix') {
    const serve = state.vessels.serve?.body;
    if (serve) {
      const sx = imgX + imgW * 0.72;
      const sy = bodyTop + bodyH * 0.2;
      const ex = serve.x + serve.w * 0.5;
      const ey = serve.y + serve.h * 0.2;
      ctx.strokeStyle = 'rgba(226,163,90,0.75)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo((sx + ex) / 2, Math.min(sy, ey) - 18, ex, ey);
      ctx.stroke();
    }
  }
  state.vessels[key] = {
    x: drawX,
    y,
    w,
    h,
    body: { x: imgX, y: bodyTop, w: imgW, h: bodyH },
  };
  if (lines?.length) {
    ctx.fillStyle = '#5d6f66';
    ctx.font = '400 10px sans-serif';
    ctx.fillText(clipText(lines[lines.length - 1], w - 12), drawX + 6, y + h - 6);
  }
}

function paintAction(engine, x, y, w, h) {
  const expected = engine.currentStep.expected;
  if (expected.type === 'addSequence' && expected.requireStir && engine.sequenceDone && !engine.stirDone) {
    paintButton(x, y, w, h, '搅拌均匀', '#1a2e28', '#fff8ee', () => {
      kickSplash(520);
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
    ctx.font = '500 12px sans-serif';
    ctx.fillText('右侧台面点选物料', x + 4, y + h / 2 + 4);
  }
}

function paintRail(rail, engine) {
  ctx.fillStyle = 'rgba(255,250,243,0.94)';
  roundRect(rail.x, rail.y, rail.w, rail.h, 16);
  ctx.fill();
  const x = rail.x + 12;
  const w = rail.w - 24;
  let y = rail.y + 12;
  paintButton(x, y, 64, 32, '选关', '#1a2e28', '#fff8ee', goHome);
  paintButton(x + w - 88, y, 88, 32, '丢弃重做', '#c4473a', '#fff8ee', discardCup);
  y += 40;

  const thumb = 54;
  picture(
    `assets/products/${engine.variant.levelId.toLowerCase()}`,
    x,
    y,
    thumb,
    thumb,
    12,
    CUP_COLORS[engine.cupId] || '#e2a35a',
  );
  ctx.fillStyle = '#8a5a28';
  ctx.font = '600 11px sans-serif';
  ctx.fillText(clipText(`${engine.variant.levelId} · ${engine.variant.size} · ${engine.variant.fillLineCc}cc`, w - thumb - 10), x + thumb + 10, y + 14);
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 16px sans-serif';
  wrap(engine.variant.productName, w - thumb - 10).slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, x + thumb + 10, y + 36 + index * 18);
  });
  y += thumb + 10;
  y = paintDots(engine, x, y, w) + 8;

  ctx.fillStyle = 'rgba(226,163,90,0.16)';
  roundRect(x, y, w, 54, 10);
  ctx.fill();
  ctx.fillStyle = '#c4782c';
  ctx.font = '600 12px sans-serif';
  ctx.fillText(engine.finished ? '完成' : engine.currentStep.stepName, x + 10, y + 18);
  ctx.fillStyle = '#1c2a24';
  ctx.font = '600 13px sans-serif';
  wrap(guide(engine), w - 20).slice(0, 2).forEach((line, index) => {
    ctx.fillText(line, x + 10, y + 38 + index * 15);
  });
  y += 62;
  y = paintToast(engine, x, y, w);

  const actionH = 44;
  const actionY = rail.y + rail.h - 10 - actionH;
  const vesselH = Math.max(0, actionY - 8 - y);
  if (vesselH >= 64) {
    const gap = 8;
    const vesselW = (w - gap) / 2;
    const serveLayers = [...engine.baseAdded, ...(engine.poured ? engine.mixAdded : [])];
    const mixLayers = engine.poured
      ? []
      : [
          ...engine.mixAdded,
          ...(engine.iceFilled ? [{ materialId: 'M45' }] : []),
        ];
    paintVessel(
      'serve',
      x,
      y,
      vesselW,
      vesselH,
      '出品杯',
      'assets/vessels/serve',
      serveLines(engine),
      serveLayers,
      CUP_COLORS[engine.cupId] || 'rgba(188,214,224,0.55)',
    );
    paintVessel(
      'mix',
      x + vesselW + gap,
      y,
      vesselW,
      vesselH,
      engine.variant.mixContainer,
      mixImage(engine.variant.mixContainer),
      mixLines(engine),
      mixLayers,
      'rgba(210,190,160,0.5)',
      { showLine: true },
    );
  }
  paintAction(engine, x, actionY, w, actionH);
}

function paintBin(x, y, w, h, mat, { current, done, selected, onTap }) {
  ctx.fillStyle = current ? '#1a2e28' : '#fffdf8';
  roundRect(x, y, w, h, 12);
  ctx.fill();
  if (current || selected) {
    ctx.strokeStyle = current ? '#e2a35a' : '#2f8f62';
    ctx.lineWidth = current ? 3 : 2;
    roundRect(x, y, w, h, 12);
    ctx.stroke();
  }
  const thumb = h - 16;
  picture(
    `assets/materials/${mat.id}`,
    x + 8,
    y + 8,
    thumb,
    thumb,
    8,
    MAT_COLORS[mat.id] || CUP_COLORS[mat.id] || '#d7c3a2',
  );
  ctx.fillStyle = current ? '#fff8ee' : '#1c2a24';
  ctx.font = '600 14px sans-serif';
  const nameX = x + h;
  ctx.fillText(clipText(shownName(mat.id, mat.name), w - h - (done ? 40 : 16)), nameX, y + h / 2 + 5);
  if (done) {
    ctx.fillStyle = current ? '#d7f5e4' : '#2f8f62';
    ctx.font = '600 12px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('已加', x + w - 10, y + h / 2 + 4);
    ctx.textAlign = 'left';
  }
  state.binPos[mat.id] = {
    x,
    y: y - state.scroll,
    w,
    h,
  };
  hit(x, y, w, h, onTap, true);
}

function walkDeck(deck, engine, draw) {
  const cols = deck.w >= 280 ? 2 : 1;
  const gap = BIN_GAP;
  const bh = BIN_H;
  const bw = (deck.w - gap * (cols - 1)) / cols;
  let y = deck.y + 8;
  let focus = null;
  const activeId = currentMatId(engine);
  deckGroups().forEach(([title, rows, isCup]) => {
    if (!rows.length) return;
    if (draw) {
      ctx.fillStyle = '#8a5a28';
      ctx.font = '600 13px sans-serif';
      ctx.fillText(title, deck.x + 4, y + 14);
    }
    y += 24;
    rows.forEach((mat, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      const bx = deck.x + col * (bw + gap);
      const by = y + row * (bh + gap);
      if (mat.id === activeId) focus = by;
      if (!draw) return;
      paintBin(bx, by, bw, bh, mat, {
        current: mat.id === activeId,
        done: !isCup && matDone(engine, mat.id),
        selected: isCup && engine.cupId === mat.id,
        onTap: isCup
          ? () => apply(engine.selectCup(mat.id), { matId: mat.id, toMixer: false })
          : () => onMaterial(mat.id),
      });
    });
    y += Math.ceil(rows.length / cols) * (bh + gap) + 8;
  });
  return { focus, contentBottom: y };
}

function paintDeck(deck, engine) {
  state.deck = deck;
  const preview = walkDeck(deck, engine, false);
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

  ctx.save();
  ctx.beginPath();
  ctx.rect(deck.x, deck.y, deck.w, deck.h);
  ctx.clip();
  ctx.translate(0, -state.scroll);
  walkDeck(deck, engine, true);
  ctx.restore();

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
      const px = item.x + item.dx * t;
      const py = item.y + item.dy * t;
      ctx.globalAlpha = 1 - t;
      ctx.beginPath();
      ctx.fillStyle = item.color;
      ctx.arc(px, py, 3 * (1 - t * 0.5), 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    if (item.type === 'fly') {
      const ease = 1 - (1 - t) ** 3;
      const px = item.x0 + (item.x1 - item.x0) * ease;
      const py = item.y0 + (item.y1 - item.y0) * ease - Math.sin(Math.PI * t) * 36;
      const size = 18;
      picture(
        `assets/materials/${item.matId}`,
        px - size / 2,
        py - size / 2,
        size,
        size,
        6,
        item.color,
      );
      if (t > 0.85) {
        ctx.globalAlpha = (1 - t) / 0.15;
        ctx.beginPath();
        ctx.fillStyle = item.color;
        ctx.arc(item.x1, item.y1, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
  });
}

function paintPlay() {
  const engine = state.engine;
  const boxes = layout();
  state.binPos = {};
  paintBackground('assets/bg/counter');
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
    render();
    gesture.lastY = point.y;
    gesture.lastT = now;
    return;
  }
  if (gesture.canScroll && gesture.moved) {
    gesture.scrolling = true;
    gesture.velocity = (-dy / dt) * 16;
    state.scroll = clamp(gesture.scroll0 + (gesture.y - point.y), 0, state.scrollMax);
    render();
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
