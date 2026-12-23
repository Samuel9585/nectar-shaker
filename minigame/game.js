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
import { isBgmOn, playFeedback, startBgm, toggleBgm, unlockAudio } from './js/audio.js';

const canvas = wx.createCanvas();
let ctx = canvas.getContext('2d');

const view = {
  width: 375,
  height: 667,
  pixelRatio: 2,
  top: 0,
  left: 0,
  right: 0,
  safeRight: 0,
  menuBottom: 0,
  bottom: 0,
};

const PAN_LABEL = { M05: '金桔一半', M62: '1/4柠檬' };
const CUP_COLORS = { M46: '#9fd6e8', M47: '#f2c97d', M48: '#d4a5ff', M88: '#f0d2a0', M89: '#f4efe4', M90: '#efe6d4' };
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
  M86: '#6b2d8b',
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
// 布局对齐门店操作台：墙面一排设备、台面小料、台下冰箱。点分区进二级页，单一物料的设备直接弹用量。
const STATIONS = {
  tea: { title: '茶桶', tip: '热水器 · 净水 · 茉莉 · 红茶浓奶 · 5ml 步进', zones: ['teaBarrel'], kind: 'liquid' },
  hotWater: { title: '热水器', direct: 'M57', group: 'tea' },
  water: { title: '净水', direct: 'M34', group: 'tea' },
  jasmine: { title: '茉莉', direct: 'M32', group: 'tea' },
  blackTea: { title: '红茶浓奶', direct: 'M50', group: 'tea' },
  fructose: { title: '果糖机', direct: 'M31' },
  microwave: { title: '微波炉', decor: '微波炉用于甜品复热，冰饮不使用' },
  steamer: { title: '蒸汽机', machine: 'heat' },
  blender: { title: '冰沙机', machine: 'blend' },
  ambient: { title: '常温小料台', tip: '圆勺 · 漏勺 · 标准勺', zones: ['ambientShelf'], kind: 'solid' },
  cups: { title: '包材', tip: '取杯贴标', zones: ['cups'], kind: 'cup' },
  cold: { title: '冷藏小料台', tip: '漏勺 · 标准勺 · 夹子', zones: ['coldTopping'], kind: 'solid' },
  ice: { title: '冰块', direct: 'M45' },
  fridge: { title: '冷藏冰箱', tip: '果汁 · 牛奶 · 量杯量取', zones: ['coldLiquid'], kind: 'pack' },
};
const STATION_OF_ZONE = {
  teaBarrel: 'tea',
  fructose: 'fructose',
  ambientShelf: 'ambient',
  coldTopping: 'cold',
  coldLiquid: 'fridge',
  fillZone: 'ice',
  cups: 'cups',
};
const STATION_OF_DIRECT = Object.fromEntries(
  Object.entries(STATIONS).filter(([, station]) => station.direct).map(([key, station]) => [station.direct, key]),
);
// 实景操作台：热区坐标按 station-real 的 1024×576 基准标注（图片本身是 2560×1440，等比缩放）。
// 换同构图的高清图时等比生效；换构图要重新标 spots 和 focus。
const SCENE = {
  src: 'assets/bg/station-real',
  w: 1024,
  h: 576,
  focus: { x: 0, y: 30, w: 1024, h: 530 },
  spots: [
    { key: 'hotWater', x: 72, y: 80, w: 104, h: 100 },
    { key: 'water', x: 176, y: 58, w: 66, h: 100 },
    { key: 'jasmine', x: 243, y: 58, w: 64, h: 100 },
    { key: 'blackTea', x: 309, y: 58, w: 66, h: 100 },
    { key: 'fructose', x: 293, y: 208, w: 64, h: 92 },
    { key: 'microwave', x: 386, y: 258, w: 118, h: 70 },
    { key: 'steamer', x: 511, y: 202, w: 50, h: 127 },
    { key: 'blender', x: 572, y: 207, w: 57, h: 122 },
    { key: 'ambient', x: 709, y: 176, w: 286, h: 144 },
    { key: 'cold', x: 742, y: 318, w: 250, h: 22 },
    { key: 'ice', x: 200, y: 322, w: 140, h: 20, inside: true },
    { key: 'fridge', x: 655, y: 356, w: 365, h: 156, inside: true },
  ],
};
// 冰箱里按原包装手绘：外购品用袋装/瓶装/盒装，门店自调的装在果汁壶里。
const PACKS = {
  M35: { shape: 'pouch', color: '#f2b705', ink: '#4a3000', mark: '百香果' },
  M44: { shape: 'pouch', color: '#5b2a86', ink: '#ffffff', mark: '夏黑' },
  M78: { shape: 'bottle', color: '#1f6fbf', ink: '#ffffff', mark: '悦鲜活' },
  M79: { shape: 'jug', color: '#f39a1e' },
  M80: { shape: 'jug', color: '#efe3c2' },
  M81: { shape: 'carton', color: '#2f80c8', ink: '#ffffff', mark: '牛乳' },
  M82: { shape: 'carton', color: '#4fb0e3', ink: '#ffffff', mark: '椰浆' },
  M83: { shape: 'pouch', color: '#8cc63f', ink: '#22400a', mark: '青提' },
  M84: { shape: 'jug', color: '#f7a823' },
  M85: { shape: 'jug', color: '#f3c27a' },
};
// 实拍原包装放到 assets/packs/<id>.jpg 后把 id 加进来，就会替换手绘包装；没图的仍用上面的手绘造型兜底。
const PACK_PHOTOS = new Set(Object.keys(PACKS));
const TOOLS = {
  M02: 'slotted', M05: 'tongs', M09: 'slotted', M23: 'round', M31: 'jigger', M32: 'jigger',
  M34: 'jigger', M35: 'jigger', M44: 'jigger', M45: 'ice', M50: 'jigger', M51: 'round',
  M86: 'slotted',
  M52: 'slotted', M53: 'slotted', M54: 'slotted', M55: 'jigger', M56: 'jigger', M57: 'jigger',
  M58: 'jigger', M59: 'slotted', M60: 'slotted', M61: 'jigger', M62: 'tongs', M63: 'slotted',
  M64: 'slotted', M65: 'slotted', M66: 'round', M67: 'round', M68: 'round', M69: 'slotted',
  M70: 'slotted', M71: 'jigger', M72: 'jigger', M73: 'jigger', M74: 'jigger', M75: 'round',
  M76: 'round', M77: 'round', M78: 'jigger', M79: 'jigger', M80: 'jigger', M81: 'jigger',
  M82: 'jigger', M83: 'jigger', M84: 'jigger', M85: 'jigger',
};

function productBadge(sizes) {
  if (sizes.some((size) => size.action?.type === 'blend')) return '冰沙机';
  if (sizes.some((size) => size.action?.type === 'heat')) return '冰/热';
  return '雪克杯';
}

function productTip(sizes) {
  if (sizes.some((size) => size.action?.type === 'blend')) return '雪克杯调制 · 冰沙机1档';
  if (sizes.some((size) => size.action?.strain)) return '摇雪克 · 捞泡后倒杯';
  if (sizes.some((size) => size.action?.type === 'heat')) return '冰饮摇雪克 · 热饮蒸汽机';
  return '摇雪克 · 点一下=20下';
}

const products = [...new Map(config.variants.map((item) => [item.levelId, item])).values()].map((item) => {
  const sizes = config.variants.filter((size) => size.levelId === item.levelId);
  return {
    id: item.levelId,
    name: item.productName,
    badge: productBadge(sizes),
    tip: productTip(sizes),
    image: `assets/products/${item.levelId.toLowerCase()}`,
    sizes,
  };
});

const cups = config.materials.filter((mat) => mat.zone === 'cups' && mat.inUse !== false);
const shelf = config.materials.filter((mat) => mat.inUse !== false && mat.zone !== 'cups');
const MAT_BY_ID = Object.fromEntries(config.materials.map((mat) => [mat.id, mat]));
const images = {};

const state = {
  screen: 'home',
  engine: null,
  station: null,
  buttons: [],
  deck: null,
  scroll: 0,
  homeScroll: 0,
  homeScrollMax: 0,
  scrollMax: 0,
  scrollVel: 0,
  dose: null,
  doseError: '',
  sliderValue: null,
  sliderTrack: null,
  focusToken: '',
  blending: false,
  heating: null,
  steamerRect: null,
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
  layerPopKey: '',
  splashKey: '',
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
  stationMotion: null,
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
  view.safeRight = Math.max(0, info.windowWidth - (safe.right ?? info.windowWidth));
  view.right = view.safeRight;
  view.menuBottom = 0;
  view.bottom = Math.max(0, info.windowHeight - (safe.bottom ?? info.windowHeight));
  if (typeof wx.getMenuButtonBoundingClientRect === 'function') {
    const menu = wx.getMenuButtonBoundingClientRect();
    if (menu && menu.width > 0 && menu.left > info.windowWidth * 0.5) {
      view.right = Math.max(view.right, info.windowWidth - menu.left + 8);
      view.menuBottom = menu.bottom || ((menu.top || 0) + (menu.height || 0));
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

let homeClip = null;

function hit(x, y, w, h, onTap, scroll = false) {
  if (homeClip) {
    const cy = y + h / 2;
    if (cy < homeClip.top || cy > homeClip.bottom) return;
  }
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
  preload(SCENE.src);
  preload('assets/vessels/serve');
  preload('assets/vessels/shaker');
  preload('assets/vessels/measure');
  preload('assets/vessels/blender');
  products.forEach((product) => preload(product.image));
  cups.forEach((cup) => preload(`assets/materials/${cup.id}`));
  shelf.slice(0, 24).forEach((mat) => preload(`assets/materials/${mat.id}`));
  ['slotted', 'tongs', 'round', 'jigger', 'ice'].forEach((id) => preload(`assets/tools/${id}`));
  PACK_PHOTOS.forEach((id) => preload(`assets/packs/${id}`));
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
  if (state.screen === 'home') {
    state.homeScroll = clamp(state.homeScroll + state.scrollVel, 0, state.homeScrollMax);
    if (state.homeScroll <= 0 || state.homeScroll >= state.homeScrollMax) state.scrollVel = 0;
  } else {
    state.scroll = clamp(state.scroll + state.scrollVel, 0, state.scrollMax);
    if (state.scroll <= 0 || state.scroll >= state.scrollMax) state.scrollVel = 0;
  }
  state.scrollVel *= 0.9;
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

// 取料动画：工具在原料处舀/量 → 移到杯口上方 → 倾斜倒料 → 收回。
// lip 是勺口/杯嘴在工具局部坐标里的位置（工具以勺心/杯心为原点），pour 是倒料时的倾斜角（弧度，负 = 逆时针）。
const TOOL_STYLE = {
  slotted: { shape: 'spoon', rx: 13, ry: 11, handle: 44, holes: true, lip: [-13, 0], pour: -1.0, grains: 7, grain: 2.6 },
  round: { shape: 'spoon', rx: 12, ry: 12, handle: 40, holes: false, lip: [-12, 0], pour: -1.0, grains: 6, grain: 3.1 },
  ice: { shape: 'spoon', rx: 16, ry: 13, handle: 34, holes: false, lip: [-16, 0], pour: -1.1, grains: 5, grain: 3, cube: true },
  jigger: { shape: 'cup', w: 28, h: 34, lip: [-14, -17], pour: -1.35, grains: 0 },
  tongs: { shape: 'tongs', lip: [-16, 0], pour: -0.14, grains: 1, grain: 4.6 },
};
const FLY_DUR = 1150;
const POUR_AT = 0.62;
const POUR_END = 0.88;

function rotatePoint(x, y, angle) {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [x * c - y * s, x * s + y * c];
}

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
    || heatingActive()
    || state.pouring
    || state.fx.length > 0
    || Boolean(state.stationMotion)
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
    settleStationMotion();
    animTick = true;
    render();
    animTick = false;
    if (!needsAnim()) return;
    animRaf = requestFrame(tick);
  };
  animRaf = requestFrame(tick);
}

// vesselKey：只在这只杯子上溅水花（'serve' 出品杯 / 'mix' 雪克杯·量杯·冰沙杯）
function kickSplash(ms = 450, vesselKey = 'mix') {
  state.splashStart = Date.now();
  state.splashUntil = state.splashStart + ms;
  state.splashKey = vesselKey;
  ensureAnimLoop();
}

function kickShake(ms = 560) {
  state.shakeStart = Date.now();
  state.shakeUntil = state.shakeStart + ms;
  kickSplash(450, 'mix');
}

function kickStir() {
  state.stirStart = Date.now();
  state.stirUntil = state.stirStart + 520;
  kickSplash(420, state.engine?.currentStep?.expected?.target === '出品杯' ? 'serve' : 'mix');
}

function kickReject() {
  state.rejectStart = Date.now();
  state.rejectUntil = state.rejectStart + 350;
  ensureAnimLoop();
}

function bumpLayerPop(count, delay = 0, vesselKey = 'mix') {
  state.layerPopCount = count;
  state.layerPopKey = vesselKey;
  // delay：勺子/量杯倒料的那一刻才让新料层长出来
  state.layerPopUntil = Date.now() + delay + 380;
  ensureAnimLoop();
}

const HEAT_DUR = 2400;
const HEAT_FROM = 25;

function heatingActive() {
  return Boolean(state.heating) && Date.now() < state.heating.start + HEAT_DUR;
}

// 蒸汽机加热：蒸汽棒插进量杯，冒蒸汽、起泡，温度从室温一路升到目标值。
function kickHeat(tempC) {
  state.heating = { start: Date.now(), to: Number(tempC) || 65 };
  ensureAnimLoop();
  setTimeout(() => {
    if (state.heating && Date.now() >= state.heating.start + HEAT_DUR - 30) {
      state.heating = null;
      render();
    }
  }, HEAT_DUR + 60);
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
    return 0;
  }
  const now = Date.now();
  const tool = TOOLS[matId] || 'slotted';
  const style = TOOL_STYLE[tool] || TOOL_STYLE.slotted;
  const body = target.body;
  const scale = clamp(body.w / 100, 0.85, 1.3);
  const angle = style.pour;
  const lip = rotatePoint(style.lip[0] * scale, style.lip[1] * scale, angle);
  const cx = body.x + body.w * (target.measure ? 0.46 : 0.5);
  // 杯口位置：出品杯矮、口在中上部；雪克杯口在顶部瓶颈；量杯居中偏上
  const mouth = toMixer ? (target.measure ? 0.2 : 0.1) : 0.3;
  const lipY = body.y + body.h * mouth;
  state.fx.push({
    type: 'fly',
    matId,
    tool,
    style,
    vesselKey,
    scale,
    angle,
    x0: from.x + from.w / 2,
    y0: from.y + from.h / 2,
    // 悬停点：倾倒角度下，勺口/杯嘴正好在杯子正上方
    hx: cx - lip[0],
    hy: lipY - lip[1],
    x1: cx,
    y1: body.y + body.h * (mouth + 0.22),
    halfW: body.w * 0.12,
    color: MAT_COLORS[matId] || CUP_COLORS[matId] || PACKS[matId]?.color || '#e2a35a',
    t0: now,
    dur: FLY_DUR,
    caught: false,
    splashed: false,
  });
  ensureAnimLoop();
  return FLY_DUR * POUR_AT;
}

// 取杯：杯子从包材架上落到左侧出品杯位，再"啪"地贴上标签（不是用勺子加料）。
function spawnCupDrop(cupId) {
  const from = state.binPos[cupId];
  const target = state.vessels.serve;
  state.pressId = cupId;
  state.pressStart = Date.now();
  state.pressUntil = state.pressStart + 450;
  if (!from || !target?.body) {
    spawnSparks(view.width * 0.2, view.height * 0.5, '#14c8b4');
    return;
  }
  const body = target.body;
  state.fx.push({
    type: 'cup',
    cupId,
    x0: from.x + from.w / 2,
    y0: from.y + from.h / 2,
    x1: body.x + body.w / 2,
    y1: body.y + body.h * 0.6,
    size0: Math.max(28, Math.min(from.w, from.h)),
    size1: Math.min(body.w * 0.62, body.h * 0.5),
    t0: Date.now(),
    dur: 640,
  });
  setTimeout(() => spawnSparks(body.x + body.w / 2, body.y + body.h * 0.62, '#14c8b4'), 560);
  ensureAnimLoop();
}

function beginPour() {
  const engine = state.engine;
  if (!engine || state.pouring || heatingActive() || !engine.canPour()) return;
  unlockAudio();
  playFeedback('ok');
  state.pouring = true;
  state.pourStart = Date.now();
  state.pourUntil = state.pourStart + 620;
  kickSplash(620, 'serve');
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
  state.station = null;
  state.stationMotion = null;
  state.scroll = 0;
  state.homeScroll = 0;
  state.focusToken = '';
}

function settleStationMotion() {
  const motion = state.stationMotion;
  if (!motion) return;
  if (Date.now() < motion.start + motion.dur) return;
  if (motion.mode === 'out') {
    state.station = null;
    state.scroll = 0;
    state.focusToken = '';
  }
  state.stationMotion = null;
}

function stationEase() {
  const motion = state.stationMotion;
  if (!motion) return 1;
  const t = clamp((Date.now() - motion.start) / motion.dur, 0, 1);
  const eased = 1 - (1 - t) * (1 - t);
  return motion.mode === 'out' ? 1 - eased : eased;
}

function closeStation(immediate = false) {
  stopInertia();
  if (!state.station) {
    state.stationMotion = null;
    state.scroll = 0;
    state.focusToken = '';
    return;
  }
  if (immediate) {
    state.station = null;
    state.stationMotion = null;
    state.scroll = 0;
    state.focusToken = '';
    return;
  }
  if (state.stationMotion?.mode === 'out') return;
  unlockAudio();
  playFeedback('boxClose');
  state.stationMotion = { mode: 'out', start: Date.now(), dur: 220 };
  ensureAnimLoop();
}

function say(message, tone = 'info') {
  if (!state.engine) return;
  state.engine.lastMessage = message;
  state.engine.lastTone = tone;
}

function stationOfMat(id) {
  return STATION_OF_ZONE[MAT_BY_ID[id]?.zone] || null;
}

function stationRows(key) {
  const zones = STATIONS[key]?.zones || [];
  return config.materials.filter((mat) => mat.inUse !== false && zones.includes(mat.zone));
}

function activeStation(engine) {
  if (!engine || engine.finished) return null;
  const type = engine.currentStep.expected.type;
  if (type === 'selectCup') return 'cups';
  if (type === 'blend') return 'blender';
  if (type === 'heat') return 'steamer';
  const id = currentMatId(engine);
  return id ? STATION_OF_DIRECT[id] || stationOfMat(id) : null;
}

function sameStation(a, b) {
  return a === b || STATIONS[a]?.group === b;
}

function openStation(key) {
  const station = STATIONS[key];
  const engine = state.engine;
  if (!station || !engine || engine.finished) return;
  unlockAudio();
  if (station.decor) {
    playFeedback('soft');
    say(station.decor);
    return;
  }
  if (station.machine === 'heat') {
    if (engine.currentStep.expected.type === 'heat') {
      playFeedback('click');
      openDose({ kind: 'heat' });
      return;
    }
    apply({
      ok: false,
      advanced: false,
      message: engine.variant.action.type === 'heat' ? '先加热水定容，再用蒸汽机' : '本款不用蒸汽机，请按配方卡操作',
      tone: 'error',
      feedbackKey: 'error',
    });
    return;
  }
  if (station.machine === 'blend') {
    if (engine.currentStep.expected.type === 'blend') {
      beginBlend();
      return;
    }
    apply({
      ok: false,
      advanced: false,
      message: engine.variant.action.type === 'blend' ? '先在雪克杯调好并加冰定容，再用冰沙机' : '本款不用冰沙机，请按配方卡操作',
      tone: 'error',
      feedbackKey: 'error',
    });
    return;
  }
  if (station.direct) {
    onMaterial(station.direct);
    return;
  }
  playFeedback('boxOpen');
  stopInertia();
  state.station = key;
  state.scroll = 0;
  state.focusToken = '';
  state.stationMotion = { mode: 'in', start: Date.now(), dur: 280 };
  ensureAnimLoop();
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
  state.heating = null;
}

function startLevel(levelId, size) {
  leaveBlend();
  stopInertia();
  clearFxState();
  closeDose();
  state.engine = new DrinkGameEngine(config, levelId, size);
  state.screen = 'play';
  state.station = null;
  state.stationMotion = null;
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
  closeStation();
}

function apply(result, opts = {}) {
  unlockAudio();
  playFeedback(result?.feedbackKey || (result?.ok ? 'ok' : 'error'));
  if (!result?.ok) {
    if (result?.message) say(result.message, 'error');
    if (state.dose && result?.message) state.doseError = result.message;
    kickReject();
    return result;
  }
  closeDose();
  if (state.station && !sameStation(activeStation(state.engine), state.station)) closeStation();
  if (opts.cupId) spawnCupDrop(opts.cupId);
  if (opts.matId) {
    const toMixer = opts.toMixer !== false;
    const delay = spawnFly(opts.matId, toMixer);
    const engine = state.engine;
    const count = toMixer
      ? engine.mixAdded.length + (engine.iceFilled ? 1 : 0)
      : engine.baseAdded.length + (engine.poured ? engine.mixAdded.length : 0);
    const vesselKey = toMixer ? 'mix' : 'serve';
    bumpLayerPop(count, delay, vesselKey);
    // 有勺子/量杯动画时，水花等倒下去那一刻再起（paintFx 里触发）
    if (!delay) kickSplash(360, vesselKey);
  }
  if (result.feedbackKey === 'shake') kickShake();
  if (result.feedbackKey === 'blend') kickSplash(480, 'mix');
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
  else if (dose.kind === 'heat') state.sliderValue = heatItem(state.engine.currentStep.expected).min;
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
        message: `请点选${engine.materialMap[step.expected.materialId]?.name || '冰块'}进行定容`,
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

function guide(engine) {
  const step = engine.currentStep;
  const expected = step.expected;
  if (engine.finished) return '制作正确';
  if (expected.type === 'selectCup') return '点左侧「出品杯」，取正确杯子并贴杯';
  if (expected.type === 'addSequence') {
    if (expected.requireStir && engine.sequenceDone && !engine.stirDone) return '物料已齐，请搅拌均匀';
    if (!engine.currentItem) return '本步物料已完成';
    return `去操作台高亮分区取料，弹窗里定用量（${engine.itemIndex}/${expected.items.length}）`;
  }
  if (expected.type === 'fillIce') {
    const fillName = engine.materialMap[expected.materialId]?.name || '冰块';
    return `点「${fillName}」，加到 ${expected.fillLineCc}cc 液位线`;
  }
  if (expected.type === 'shake') return `点一下雪克杯 = 摇满 ${expected.count} 下`;
  if (expected.type === 'strain') return '摇完后捞泡，再倒入出品杯';
  if (expected.type === 'blend') return '雪克杯倒入冰沙杯，冰沙机 1 档打碎';
  if (expected.type === 'heat') return `点操作台上的蒸汽机，设定加热至 ${expected.tempC || 65}°`;
  if (engine.variant.blendContainer) return '将冰沙倒入出品杯';
  return `将${engine.variant.mixContainer}倒入出品杯`;
}

function heatItem(expected) {
  return {
    materialId: 'heat',
    step: expected.step ?? 1,
    min: expected.min ?? 40,
    max: expected.max ?? 90,
    target: expected.tempC ?? 65,
    unitLabel: '°',
    toleranceSteps: 0,
  };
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
  if (state.dose.kind === 'heat') return heatItem(state.engine.currentStep.expected);
  if (state.dose.kind === 'slider') return state.engine.currentItem;
  return null;
}

function layerLabel(row, engine) {
  const name = shownName(row.materialId, engine.materialMap[row.materialId]?.name);
  if (row.interaction === 'slider') return `${name} ${row.amount}${row.unit || ''}`;
  return name;
}

function mixImage(container) {
  if (container === '冰沙杯') return 'assets/vessels/blender';
  if (container === '量杯') return 'assets/vessels/measure';
  return 'assets/vessels/shaker';
}

function serveImage(engine) {
  return engine.cupId ? `assets/materials/${engine.cupId}` : 'assets/vessels/serve';
}

function mixVesselName(engine) {
  const variant = engine.variant;
  if (!variant.blendContainer) return variant.mixContainer;
  const inBlender = engine.blendDone || state.blending || engine.currentStep.expected.type === 'pour';
  return inBlender ? variant.blendContainer : variant.mixContainer;
}

function layout() {
  const top = view.top;
  const left = view.left;
  const width = view.width - left - view.right;
  const height = view.height - top - view.bottom;
  if (view.width > view.height + 80) {
    // 横屏：左侧订单栏收窄，操作台与订单栏等高并一直铺到屏幕右边。
    // 右上角没有热区，被胶囊盖住也没关系，所以右边不再为胶囊和安全区留白。
    const fullW = view.width - left - 4;
    const railW = Math.round(clamp(fullW * 0.3, 250, 330));
    return {
      rail: { x: left + 8, y: top + 8, w: railW - 12, h: height - 16 },
      deck: { x: left + railW + 4, y: top + 8, w: fullW - railW - 4, h: height - 16 },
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
  const subMax = w - titleW - 28;
  const showSub = Boolean(sub) && subMax >= 36;
  ctx.fillText(showSub ? title : clipText(title, w - 16), x + 10, mid);
  if (showSub) {
    ctx.font = '400 11px sans-serif';
    ctx.fillStyle = '#f2e2c8';
    ctx.textAlign = 'right';
    ctx.fillText(clipText(sub, subMax), x + w - 10, mid);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  hit(x, y, w, h, onTap);
}

function wrapCardName(text, maxWidth) {
  const value = String(text || '');
  if (ctx.measureText(value).width <= maxWidth) return [value];
  const marks = ['Plus', '·', ' '];
  for (const mark of marks) {
    const at = value.indexOf(mark);
    if (at <= 0) continue;
    const head = value.slice(0, at + mark.length);
    const tail = value.slice(at + mark.length);
    if (tail && ctx.measureText(head).width <= maxWidth && ctx.measureText(tail).width <= maxWidth) {
      return [head, tail];
    }
  }
  const tokens = value.match(/[A-Za-z0-9]+|./g) || [];
  const lines = [];
  let line = '';
  tokens.forEach((token) => {
    const next = line + token;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = token;
    } else {
      line = next;
    }
  });
  if (line) lines.push(line);
  if (lines.some((item) => ctx.measureText(item).width > maxWidth)) return wrap(value, maxWidth);
  if (lines.length > 1 && lines[lines.length - 1].length === 1 && lines[lines.length - 2].length > 2) {
    const prev = lines[lines.length - 2];
    lines[lines.length - 2] = prev.slice(0, -1);
    lines[lines.length - 1] = prev.slice(-1) + lines[lines.length - 1];
  }
  return lines.length ? lines : [''];
}

function paintSizeChoice(x, y, w, h, title, sub, onTap) {
  const fill = ctx.createLinearGradient(x, y, x, y + h);
  fill.addColorStop(0, '#6a4a31');
  fill.addColorStop(1, '#3d291c');
  ctx.fillStyle = fill;
  roundRect(x, y, w, h, 7);
  ctx.fill();
  const showSub = Boolean(sub) && h >= 32 && w >= 58;
  let fontSize = showSub ? 12 : Math.min(13, Math.max(11, Math.floor(h * 0.48)));
  ctx.font = `700 ${fontSize}px sans-serif`;
  while (fontSize > 10 && ctx.measureText(title).width > w - 8) {
    fontSize -= 1;
    ctx.font = `700 ${fontSize}px sans-serif`;
  }
  ctx.fillStyle = '#fff8ee';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipText(title, Math.max(8, w - 6)), x + w / 2, showSub ? y + h * 0.36 : y + h / 2 + 1);
  if (showSub) {
    ctx.fillStyle = '#f0dcc0';
    ctx.font = '500 9px sans-serif';
    ctx.fillText(clipText(sub, w - 8), x + w / 2, y + h * 0.7);
  }
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  hit(x, y, w, h, onTap);
}

function paintLevelCard(x, y, w, h, product) {
  const mediaW = Math.min(72, Math.max(52, Math.round(w * 0.3)));
  ctx.fillStyle = 'rgba(8, 6, 4, 0.22)';
  roundRect(x, y + 3, w, h, 12);
  ctx.fill();
  ctx.save();
  roundRect(x, y, w, h, 12);
  ctx.clip();
  const card = ctx.createLinearGradient(x, y, x, y + h);
  card.addColorStop(0, '#fffdf9');
  card.addColorStop(1, '#f4ecdf');
  ctx.fillStyle = card;
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, mediaW, h);
  ctx.clip();
  ctx.fillStyle = '#120e0b';
  ctx.fillRect(x, y, mediaW, h);
  pictureCover(product.image, x, y, mediaW, h, 0);
  ctx.restore();
  const badge = product.badge;
  ctx.font = '700 8px sans-serif';
  const badgeW = Math.min(mediaW - 8, ctx.measureText(badge).width + 8);
  ctx.fillStyle = 'rgba(255, 231, 163, 0.94)';
  roundRect(x + 4, y + 4, badgeW, 13, 7);
  ctx.fill();
  ctx.fillStyle = '#1c2a24';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipText(badge, badgeW - 4), x + 4 + badgeW / 2, y + 10.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const bx = x + mediaW + 8;
  const bw = Math.max(36, w - mediaW - 16);
  const cols = product.sizes.length > 2 ? 2 : 1;
  const rows = Math.ceil(product.sizes.length / cols);
  const btnGap = 4;
  const btnH = rows > 1 ? 26 : 28;
  const btnBlock = btnH * rows + btnGap * (rows - 1);
  const btnTop = y + h - 7 - btnBlock;
  let fontSize = bw >= 96 ? 13 : 12;
  ctx.font = `700 ${fontSize}px sans-serif`;
  let lines = wrapCardName(product.name, bw);
  if (lines.length > 2 || lines.some((line) => ctx.measureText(line).width > bw)) {
    fontSize = 11;
    ctx.font = `700 ${fontSize}px sans-serif`;
    lines = wrapCardName(product.name, bw);
  }
  if (lines.length > 2) lines = [lines[0], clipText(lines.slice(1).join(''), bw)];
  const lineH = fontSize + 2;
  const nameTop = y + 9 + fontSize;
  ctx.fillStyle = '#241c16';
  ctx.font = `700 ${fontSize}px sans-serif`;
  lines.forEach((line, index) => {
    ctx.fillText(line, bx, nameTop + index * lineH);
  });
  const tipY = nameTop + (lines.length - 1) * lineH + 13;
  if (tipY + 2 < btnTop - 3 && bw >= 78) {
    ctx.fillStyle = '#8d7d6c';
    ctx.font = '400 9px sans-serif';
    if (ctx.measureText(product.tip).width <= bw) ctx.fillText(product.tip, bx, tipY);
  }
  const cellW = (bw - btnGap * (cols - 1)) / cols;
  product.sizes.forEach((size, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    paintSizeChoice(
      bx + col * (cellW + btnGap),
      btnTop + row * (btnH + btnGap),
      cellW,
      btnH,
      size.size,
      `${size.fillLineCc}cc`,
      () => startLevel(product.id, size.size),
    );
  });
  ctx.restore();
  ctx.strokeStyle = 'rgba(255, 248, 236, 0.5)';
  ctx.lineWidth = 1;
  roundRect(x + 0.5, y + 0.5, w - 1, h - 1, 12);
  ctx.stroke();
}

function paintMusicButton(x, y) {
  const on = isBgmOn();
  paintButton(x, y, 56, 22, on ? '音乐开' : '音乐关', on ? 'rgba(255,248,236,0.92)' : 'rgba(40,32,26,0.72)', on ? '#1c2a24' : '#f7f1e6', () => {
    unlockAudio();
    toggleBgm();
    playFeedback('click');
    render();
  }, false, 11);
}

function paintHomeGrid(gridX, gridTop, gridW, gridBottom, cols, cardH, gap) {
  const rows = Math.ceil(products.length / cols);
  const cardW = (gridW - gap * (cols - 1)) / cols;
  const contentH = rows * cardH + (rows - 1) * gap;
  const avail = Math.max(40, gridBottom - gridTop);
  state.homeScrollMax = Math.max(0, contentH - avail);
  state.homeScroll = clamp(state.homeScroll, 0, state.homeScrollMax);
  homeClip = { top: gridTop, bottom: gridBottom };
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, gridTop, view.width, avail);
  ctx.clip();
  products.forEach((product, index) => {
    const col = index % cols;
    const row = Math.floor(index / cols);
    const y = gridTop + row * (cardH + gap) - state.homeScroll;
    if (y + cardH < gridTop - 4 || y > gridBottom + 4) return;
    paintLevelCard(gridX + col * (cardW + gap), y, cardW, cardH, product);
  });
  ctx.restore();
  homeClip = null;
  if (state.homeScrollMax > 8) {
    const trackH = Math.max(36, avail - 16);
    const thumbH = Math.max(28, trackH * (avail / contentH));
    const thumbY = gridTop + 8 + (trackH - thumbH) * (state.homeScroll / state.homeScrollMax);
    ctx.fillStyle = 'rgba(255,248,236,0.18)';
    roundRect(gridX + gridW + 4, gridTop + 8, 3, trackH, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,236,206,0.72)';
    roundRect(gridX + gridW + 4, thumbY, 3, thumbH, 2);
    ctx.fill();
  }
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
  const rightEdge = view.width - (view.safeRight || 0) - 14;
  const top = view.top + 12;
  const bottom = view.bottom + 8;
  const landscape = view.width > view.height + 40;
  if (landscape) {
    const brandW = view.width >= 760 ? 120 : view.width >= 640 ? 108 : 96;
    ctx.fillStyle = '#f0d6a8';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('门店实训', left, top + 12);
    ctx.fillStyle = '#fff8ee';
    ctx.font = '700 22px sans-serif';
    ctx.fillText('调饮大师', left, top + 38);
    ctx.fillStyle = 'rgba(255,248,236,0.8)';
    ctx.font = '400 12px sans-serif';
    wrap('按配方做一杯', brandW - 10).forEach((line, index) => {
      ctx.fillText(line, left, top + 58 + index * 16);
    });
    paintMusicButton(left, top + 72);
    const gridX = left + brandW;
    const gridW = Math.max(180, rightEdge - gridX);
    const gap = 8;
    const cols = (gridW - gap * 2) / 3 >= 168 ? 3 : 2;
    const rows = Math.ceil(products.length / cols);
    const cardW = Math.min(196, (gridW - gap * (cols - 1)) / cols);
    const usedW = cardW * cols + gap * (cols - 1);
    const gridTop = Math.max(top, (view.menuBottom || 0) + 8);
    const gridBottom = view.height - bottom;
    const avail = Math.max(40, gridBottom - gridTop);
    const fitRows = Math.min(rows, 2);
    const cardH = clamp(Math.floor((avail - gap * (fitRows - 1)) / fitRows), 112, 124);
    const contentH = rows * cardH + (rows - 1) * gap;
    const gridY = contentH <= avail ? gridTop + (avail - contentH) / 2 : gridTop;
    paintHomeGrid(gridX, gridY, usedW, contentH <= avail ? gridY + contentH : gridBottom, cols, cardH, gap);
    return;
  }

  ctx.fillStyle = '#f0d6a8';
  ctx.font = '600 11px sans-serif';
  ctx.fillText('门店实训', left, top + 12);
  ctx.fillStyle = '#fff8ee';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('调饮大师', left, top + 38);
  ctx.fillStyle = 'rgba(255,248,236,0.82)';
  ctx.font = '400 12px sans-serif';
  ctx.fillText('按配方做一杯', left, top + 58);
  paintMusicButton(left, top + 70);
  const gridW = rightEdge - left;
  paintHomeGrid(left, top + 104, gridW, view.height - bottom, 2, 118, 8);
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
  if (row.materialId === 'M45' || row.materialId === 'M57') {
    const fillName = row.materialId === 'M57' ? '热水' : '冰块';
    return `${fillName} ${engine.variant.fillLineCc}cc`;
  }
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
  if (key === 'mix' && heatingActive()) {
    // 蒸汽打进去时杯子轻轻震
    return { x: Math.sin(now / 38) * 0.9, y: Math.sin(now / 53) * 0.4, rot: 0, s: 1 };
  }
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

function pendingPours(vesselKey) {
  const now = Date.now();
  let count = 0;
  state.fx.forEach((item) => {
    if (item.type === 'fly' && item.vesselKey === vesselKey && now < item.t0 + item.dur * POUR_AT) count += 1;
  });
  return count;
}

function paintFillLayers(x, y, w, h, rows, engine, { showLine = false, wobble = 0, noPop = false } = {}) {
  if (w < 8 || h < 8) return;
  const now = Date.now();
  if (rows.length) {
    const count = rows.length;
    let layerH = count >= 6 ? 12 : count >= 4 ? 16 : 20;
    if (count * layerH > h - 2) layerH = (h - 2) / count;
    const popping = !noPop && now < state.layerPopUntil;
    const pop = popping ? clamp(1 - (state.layerPopUntil - now) / 380, 0, 1) : 1;
    const popEase = 1 - (1 - pop) ** 3;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    rows.forEach((row, index) => {
      const newest = index === rows.length - 1 && popping;
      const fullH = Math.max(5, layerH - 1);
      // 新料从杯底往上"涨"起来，而不是整块弹出
      const lh = newest ? Math.max(2, fullH * (0.12 + 0.88 * popEase)) : fullH;
      const ly = y + h - (index + 1) * layerH + (fullH - lh) + Math.sin(now / 160 + index) * wobble;
      const ice = row.materialId === 'M45' || row.materialId === 'M57';
      ctx.globalAlpha = newest ? 0.45 + 0.5 * popEase : 0.9;
      const fallbackColor = ice ? '#dff6ff' : MAT_COLORS[row.materialId] || CUP_COLORS[row.materialId] || '#e2a35a';
      const layerW = Math.max(4, w - 2);
      const hasPhoto = pictureCover(`assets/materials/${row.materialId}`, x + 1, ly, layerW, lh, 4, fallbackColor);
      if (hasPhoto) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        roundRect(x + 1, ly, layerW, lh, 4);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 0.8;
        roundRect(x + 1, ly, layerW, lh, 4);
        ctx.stroke();
      }
      if (lh >= 11) {
        const caption = clipText(layerCaption(engine, row), w - 4);
        const textY = ly + Math.min(lh - 2, 11);
        ctx.font = '700 9px sans-serif';
        ctx.textAlign = 'center';
        if (hasPhoto) {
          ctx.lineJoin = 'round';
          ctx.lineWidth = 3;
          ctx.strokeStyle = 'rgba(255,255,255,0.92)';
          ctx.strokeText(caption, x + w / 2, textY);
        }
        ctx.fillStyle = ice && !hasPhoto ? '#2a5b6c' : 'rgba(28,24,15,0.9)';
        ctx.fillText(caption, x + w / 2, textY);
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

function paintSplash(x, y, w, h, vesselKey) {
  const now = Date.now();
  if (!state.splashStart || now >= state.splashUntil) return;
  if (state.splashKey && state.splashKey !== vesselKey) return;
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
    const measure = String(image).endsWith('/measure');
    const stage = measure
      ? {
          x: well.x + well.w * 0.28,
          y: well.y + well.h * 0.3,
          w: well.w * 0.36,
          h: well.h * 0.54,
        }
      : {
          x: well.x + well.w * 0.3,
          y: well.y + well.h * 0.36,
          w: well.w * 0.4,
          h: well.h * 0.5,
        };
    // 勺子/量杯还没倒下去的料，先不画出来
    const pending = pendingPours(key);
    paintFillLayers(stage.x, stage.y, stage.w, stage.h, pending ? layers.slice(0, Math.max(0, layers.length - pending)) : layers, state.engine, {
      showLine: !!opts.showLine,
      wobble: key === 'mix' && state.blending ? 0.8 : 0,
      noPop: pending > 0 || (state.layerPopKey && state.layerPopKey !== key),
    });
    paintSplash(well.x, well.y, well.w, well.h, key);
    if (key === 'mix' && state.pouring) paintPourStream(well);
  });
  state.vessels[key] = { x, y, w, h, body: well, measure: String(image).endsWith('/measure') };
  if (opts.glow) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,200,180,0.9)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#14c8b4';
    ctx.lineWidth = 2.5;
    roundRect(x + 1, y + 1, w - 2, h - 2, 10);
    ctx.stroke();
    ctx.restore();
  }
  if (opts.badge) {
    ctx.font = '700 12px sans-serif';
    const badgeW = ctx.measureText(opts.badge).width + 16;
    const bx = x + (w - badgeW) / 2;
    const by = y + h - 30;
    ctx.fillStyle = '#14c8b4';
    roundRect(bx, by, badgeW, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(opts.badge, bx + badgeW / 2, by + 11.5);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  if (opts.onTap) hit(x, y, w, h, opts.onTap);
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
  if (expected.type === 'strain') {
    paintButton(x, y, w, h, '捞泡', '#1a2e28', '#fff8ee', () => {
      apply(engine.strain());
    });
    return;
  }
  if (expected.type === 'heat') {
    paintButton(x, y, w, h, '使用蒸汽机', '#1a2e28', '#fff8ee', () => {
      openDose({ kind: 'heat' });
    });
    return;
  }
  if (expected.type === 'blend') {
    paintButton(
      x,
      y,
      w,
      h,
      state.blending ? '冰沙机打碎中' : '倒入冰沙杯 · 1档打碎',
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
    const heating = heatingActive();
    const ready = engine.canPour() && !state.pouring && !heating;
    paintButton(
      x,
      y,
      w,
      h,
      heating ? `加热中 ${heatTemp()}°` : state.pouring ? '倒杯中…' : '倒入出品杯',
      ready || state.pouring ? '#1a2e28' : 'rgba(28,42,36,0.35)',
      '#fff8ee',
      ready ? beginPour : null,
    );
    return;
  }
  if (expected.type === 'selectCup') {
    paintButton(x, y, w, h, '取杯贴标', '#1a2e28', '#fff8ee', () => openStation('cups'));
    return;
  }
  if (expected.type === 'addSequence' || expected.type === 'fillIce') {
    ctx.fillStyle = '#8a5a28';
    ctx.font = '600 12px sans-serif';
    ctx.textBaseline = 'middle';
    const side = view.width > view.height + 40 ? '右侧' : '下方';
    ctx.fillText(clipText(`${side}操作台点分区取料`, w - 8), x + 4, y + h / 2);
    ctx.textBaseline = 'alphabetic';
  }
}

function actionIsButton(engine) {
  const expected = engine.currentStep.expected;
  if (expected.type === 'addSequence' && expected.requireStir && engine.sequenceDone && !engine.stirDone) return true;
  return expected.type === 'selectCup' || expected.type === 'shake' || expected.type === 'strain' || expected.type === 'blend' || expected.type === 'heat' || expected.type === 'pour';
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
  if (w >= 210) {
    paintButton(x + 58, frame.headerY, 48, 26, isBgmOn() ? '音乐' : '静音', '#efe6d8', '#1c2a24', () => {
      unlockAudio();
      toggleBgm();
      playFeedback('click');
      render();
    }, false, 12);
  }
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
  const pickCup = !engine.finished && engine.currentStep.expected.type === 'selectCup';
  const serveLayers = [...engine.baseAdded, ...(engine.poured ? engine.mixAdded : [])];
  const mixLayers = engine.poured
    ? []
    : [...engine.mixAdded, ...(engine.iceFilled ? [{ materialId: engine.variant.fillMaterialId || 'M45' }] : [])];
  paintVessel(
    'serve',
    x,
    frame.vesselY,
    vesselW,
    frame.vesselH,
    '出品杯',
    serveImage(engine),
    serveLayers,
    CUP_COLORS[engine.cupId] || 'rgba(188,214,224,0.55)',
    // 取杯贴标发生在订单旁、进吧台之前：第一步直接点左侧出品杯取杯
    pickCup ? { glow: true, badge: '点此取杯贴标', onTap: () => openStation('cups') } : {},
  );
  const mixName = mixVesselName(engine);
  paintVessel(
    'mix',
    x + vesselW + gap,
    frame.vesselY,
    vesselW,
    frame.vesselH,
    mixName,
    mixImage(mixName),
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
  const maxW = count <= 4 ? 96 : kind === 'cup' ? 68 : kind === 'pack' ? 66 : 74;
  const panW = Math.min(maxW, (innerW - gap * (cols - 1)) / cols);
  const aspect = kind === 'pack' ? 0.82 : kind === 'cup' ? 1.12 : kind === 'ice' ? 1.2 : kind === 'liquid' ? 1.32 : 1.45;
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
  if (kind === 'pack') {
    paintPack(mat.id, x + 3, y + 2, w - 6, shellH - 4);
    if (current) {
      ctx.strokeStyle = '#14c8b4';
      ctx.lineWidth = 2;
      roundRect(x - 1.5, y - 1.5, w + 3, shellH + 3, 6);
      ctx.stroke();
    }
    ctx.restore();
    paintBinLabel(x, y, w, shellH, mat, done);
    ctx.restore();
    return;
  }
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
  paintBinLabel(x, y, w, shellH, mat, done);
  ctx.restore();
}

function paintBinLabel(x, y, w, shellH, mat, done) {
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
}

function walkStation(body, engine, key, { paint = false, hits = false, frozen = false } = {}) {
  const station = STATIONS[key];
  const rows = stationRows(key);
  const pad = 8;
  const innerX = body.x + pad;
  const innerW = Math.max(40, body.w - pad * 2);
  const y = body.y + 2;
  const grid = panGrid(innerW - 10, rows.length, station.kind);
  const rowCount = Math.max(1, Math.ceil(rows.length / grid.cols));
  const trayH = 10 + rowCount * grid.cellH + Math.max(0, rowCount - 1) * grid.gap;
  const gridW = grid.cols * grid.panW + (grid.cols - 1) * grid.gap;
  const originX = innerX + Math.max(5, (innerW - gridW) / 2);
  const originY = y + 6;
  const isCup = station.kind === 'cup';
  const activeId = currentMatId(engine);
  let focus = null;
  if (paint) paintTray(innerX, y, innerW, trayH, station.kind, grid, rowCount, originY);
  rows.forEach((mat, index) => {
    const col = index % grid.cols;
    const row = Math.floor(index / grid.cols);
    const bx = originX + col * (grid.panW + grid.gap);
    const by = originY + row * (grid.cellH + grid.gap);
    if (mat.id === activeId) focus = by;
    if (!paint && !hits) return;
    paintBin(bx, by, grid.panW, grid.shellH, mat, {
      kind: station.kind,
      current: mat.id === activeId,
      done: !isCup && matDone(engine, mat.id),
      selected: isCup && engine.cupId === mat.id,
      paint,
      hits,
      frozen,
      onTap: isCup
        ? () => apply(engine.selectCup(mat.id), { cupId: mat.id })
        : () => onMaterial(mat.id),
    });
  });
  return { focus, contentBottom: y + trayH + 8 };
}

function paintTray(x, y, w, h, kind, grid, rowCount, originY) {
  if (kind !== 'pack') {
    const tray = ctx.createLinearGradient(0, y, 0, y + h);
    tray.addColorStop(0, '#f7f1e8');
    tray.addColorStop(1, '#e7ddd0');
    ctx.fillStyle = tray;
    roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,145,110,0.32)';
    ctx.lineWidth = 1;
    roundRect(x, y, w, h, 8);
    ctx.stroke();
    return;
  }
  const inside = ctx.createLinearGradient(0, y, 0, y + h);
  inside.addColorStop(0, '#f4fbff');
  inside.addColorStop(1, '#d6e6ef');
  ctx.fillStyle = inside;
  roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#9fb3c0';
  ctx.lineWidth = 3;
  roundRect(x, y, w, h, 8);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(x + 10, y + 4, w - 20, 3);
  for (let row = 0; row < rowCount; row += 1) {
    const shelfY = originY + row * (grid.cellH + grid.gap) + grid.shellH - 1;
    ctx.fillStyle = 'rgba(150,180,198,0.55)';
    ctx.fillRect(x + 5, shelfY, w - 10, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(x + 5, shelfY, w - 10, 1);
  }
}

function paintPack(id, x, y, w, h) {
  const pack = PACKS[id];
  if (!pack || w <= 4 || h <= 4) return;
  if (PACK_PHOTOS.has(id) && pictureContain(`assets/packs/${id}`, x, y, w, h, 4, null, 'bottom')) return;
  ctx.save();
  if (pack.shape === 'carton') paintCarton(pack, x, y, w, h);
  else if (pack.shape === 'bottle') paintBottle(pack, x, y, w, h);
  else if (pack.shape === 'pouch') paintPouch(pack, x, y, w, h);
  else paintJug(pack, x, y, w, h);
  ctx.restore();
}

function packMark(pack, cx, cy, maxW, size) {
  if (!pack.mark || maxW < 10) return;
  ctx.fillStyle = pack.ink || '#ffffff';
  ctx.font = `700 ${Math.max(7, Math.round(size))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(clipText(pack.mark, maxW), cx, cy);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function paintCarton(pack, x, y, w, h) {
  const bw = Math.min(w * 0.7, h * 0.52);
  const bh = h * 0.96;
  const bx = x + (w - bw) / 2;
  const by = y + h - bh;
  const roof = bh * 0.18;
  ctx.fillStyle = '#f4f4f0';
  ctx.fillRect(bx + bw * 0.14, by, bw * 0.72, roof * 0.3);
  ctx.beginPath();
  ctx.moveTo(bx, by + roof);
  ctx.lineTo(bx + bw * 0.14, by + roof * 0.3);
  ctx.lineTo(bx + bw * 0.86, by + roof * 0.3);
  ctx.lineTo(bx + bw, by + roof);
  ctx.closePath();
  ctx.fillStyle = '#e8ecef';
  ctx.fill();
  ctx.fillStyle = pack.color;
  ctx.fillRect(bx, by + roof, bw, bh - roof);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(bx + bw * 0.1, by + roof + (bh - roof) * 0.5, bw * 0.8, (bh - roof) * 0.36);
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(bx + bw * 0.8, by + roof, bw * 0.2, bh - roof);
  packMark(pack, bx + bw * 0.45, by + roof + (bh - roof) * 0.27, bw * 0.8, bw * 0.24);
  ctx.fillStyle = pack.color;
  ctx.font = `600 ${Math.max(6, Math.round(bw * 0.16))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('1L', bx + bw * 0.45, by + roof + (bh - roof) * 0.76);
  ctx.textAlign = 'left';
}

function paintBottle(pack, x, y, w, h) {
  const bw = Math.min(w * 0.62, h * 0.42);
  const bx = x + (w - bw) / 2;
  const capH = h * 0.1;
  const neckH = h * 0.12;
  const bodyY = y + capH + neckH;
  const bodyH = h - capH - neckH;
  ctx.fillStyle = pack.color;
  roundRect(bx + bw * 0.3, y, bw * 0.4, capH, 2);
  ctx.fill();
  ctx.fillStyle = '#f7fbff';
  ctx.beginPath();
  ctx.moveTo(bx + bw * 0.32, y + capH);
  ctx.lineTo(bx + bw * 0.68, y + capH);
  ctx.quadraticCurveTo(bx + bw, bodyY - neckH * 0.1, bx + bw, bodyY + neckH * 0.4);
  ctx.lineTo(bx + bw, y + h - 4);
  ctx.quadraticCurveTo(bx + bw, y + h, bx + bw - 4, y + h);
  ctx.lineTo(bx + 4, y + h);
  ctx.quadraticCurveTo(bx, y + h, bx, y + h - 4);
  ctx.lineTo(bx, bodyY + neckH * 0.4);
  ctx.quadraticCurveTo(bx, bodyY - neckH * 0.1, bx + bw * 0.32, y + capH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(80,110,140,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = pack.color;
  ctx.fillRect(bx, bodyY + bodyH * 0.28, bw, bodyH * 0.42);
  packMark(pack, bx + bw / 2, bodyY + bodyH * 0.49, bw - 2, bw * 0.26);
}

function paintPouch(pack, x, y, w, h) {
  const bw = Math.min(w * 0.86, h * 0.72);
  const bx = x + (w - bw) / 2;
  const bh = h * 0.94;
  const by = y + h - bh;
  ctx.beginPath();
  ctx.moveTo(bx + 2, by);
  ctx.lineTo(bx + bw - 2, by);
  ctx.quadraticCurveTo(bx + bw + 2, by + bh * 0.5, bx + bw - 3, by + bh);
  ctx.lineTo(bx + 3, by + bh);
  ctx.quadraticCurveTo(bx - 2, by + bh * 0.5, bx + 2, by);
  ctx.closePath();
  const skin = ctx.createLinearGradient(bx, by, bx + bw, by);
  skin.addColorStop(0, pack.color);
  skin.addColorStop(0.55, '#ffffff');
  skin.addColorStop(1, pack.color);
  ctx.fillStyle = pack.color;
  ctx.fill();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = skin;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillRect(bx + 2, by, bw - 4, bh * 0.1);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(bx + 2, by + bh * 0.1, bw - 4, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  roundRect(bx + bw * 0.16, by + bh * 0.56, bw * 0.68, bh * 0.22, 3);
  ctx.fill();
  packMark(pack, bx + bw / 2, by + bh * 0.36, bw - 4, bw * 0.24);
  ctx.fillStyle = '#5d6f66';
  ctx.font = `600 ${Math.max(6, Math.round(bw * 0.14))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('冷冻', bx + bw / 2, by + bh * 0.71);
  ctx.textAlign = 'left';
}

function paintJug(pack, x, y, w, h) {
  const bw = Math.min(w * 0.62, h * 0.5);
  const bx = x + (w - bw) / 2 - bw * 0.08;
  const lidH = h * 0.1;
  const by = y + lidH;
  const bh = h - lidH;
  ctx.fillStyle = '#e9edf0';
  roundRect(bx - 1, y, bw + 2, lidH, 2);
  ctx.fill();
  ctx.fillStyle = '#c7ced4';
  ctx.fillRect(bx - 3, y + lidH * 0.35, bw * 0.24, lidH * 0.4);
  ctx.strokeStyle = 'rgba(120,140,155,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + bw, by + bh * 0.18);
  ctx.quadraticCurveTo(bx + bw + bw * 0.34, by + bh * 0.2, bx + bw + bw * 0.3, by + bh * 0.48);
  ctx.quadraticCurveTo(bx + bw + bw * 0.26, by + bh * 0.66, bx + bw, by + bh * 0.66);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  roundRect(bx, by, bw, bh, 3);
  ctx.fill();
  ctx.fillStyle = pack.color;
  roundRect(bx + 1.5, by + bh * 0.24, bw - 3, bh * 0.74, 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(bx + bw * 0.12, by + bh * 0.28, bw * 0.12, bh * 0.62);
  ctx.strokeStyle = 'rgba(120,140,155,0.7)';
  ctx.lineWidth = 1;
  roundRect(bx, by, bw, bh, 3);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(bx + bw * 0.22, by + bh * 0.42, bw * 0.56, bh * 0.24);
  ctx.fillStyle = 'rgba(60,70,80,0.55)';
  ctx.fillRect(bx + bw * 0.28, by + bh * 0.48, bw * 0.44, 1);
  ctx.fillRect(bx + bw * 0.28, by + bh * 0.55, bw * 0.32, 1);
  ctx.fillRect(bx + bw * 0.28, by + bh * 0.61, bw * 0.38, 1);
}

function deckSignature(deck, engine, key) {
  const added = [
    ...engine.baseAdded.map((item) => item.materialId),
    ...engine.mixAdded.map((item) => item.materialId),
    engine.iceFilled ? 'ice' : '',
    engine.cupId || '',
  ].join(',');
  return [
    key,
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

function ensureDeckCache(deck, engine, contentH, key) {
  const dpr = Math.min(view.pixelRatio || 2, 2);
  const cssH = Math.max(1, Math.ceil(contentH));
  const cacheKey = `${deckSignature(deck, engine, key)}:${cssH}:${dpr}`;
  if (deckCache && deckCache.key === cacheKey && deckCanvas) return true;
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
      walkStation(deck, engine, key, { paint: true, frozen: true });
    } finally {
      ctx = previous;
    }
    deckCache = { key: cacheKey, dpr, cssH };
    return true;
  } catch (error) {
    deckCache = null;
    return false;
  }
}

function rowSlots(x, w, gap, weights) {
  const total = weights.reduce((sum, [, weight]) => sum + weight, 0);
  const free = w - gap * (weights.length - 1);
  let cursor = x;
  return weights.map(([key, weight]) => {
    const slotW = (free * weight) / total;
    const slot = { key, x: cursor, w: slotW };
    cursor += slotW + gap;
    return slot;
  });
}

function overviewLayout(deck) {
  const pad = 8;
  const gap = 6;
  const x = deck.x + pad;
  const y = deck.y + pad;
  const w = deck.w - pad * 2;
  const h = deck.h - pad * 2;
  const wallH = Math.round(h * 0.4);
  const counterH = Math.round(h * 0.22);
  const baseH = h - wallH - counterH - gap * 2;
  const top = w >= 400
    ? [['tea', 3], ['fructose', 1.35], ['microwave', 1.5], ['steamer', 1], ['blender', 1.2], ['ambient', 2.5]]
    : [['tea', 3], ['fructose', 1.5], ['blender', 1.4], ['ambient', 2.6]];
  const spots = [
    ...rowSlots(x, w, gap, top).map((slot) => ({ ...slot, y, h: wallH })),
    ...rowSlots(x, w, gap, [['cold', 1]]).map((slot) => ({ ...slot, y: y + wallH + gap, h: counterH })),
    ...rowSlots(x, w, gap, [['ice', 1.5], ['fridge', 4.5]]).map((slot) => ({
      ...slot,
      y: y + wallH + counterH + gap * 2,
      h: baseH,
    })),
  ];
  return { spots, y, wallH, counterH, gap };
}

function paintScenery(deck, frame) {
  const counterTop = frame.y + frame.wallH + frame.gap / 2;
  const baseTop = counterTop + frame.counterH + frame.gap;
  ctx.save();
  roundRect(deck.x + 1, deck.y + 1, deck.w - 2, deck.h - 2, 11);
  ctx.clip();
  const wall = ctx.createLinearGradient(0, deck.y, 0, counterTop);
  wall.addColorStop(0, '#f6f3ec');
  wall.addColorStop(1, '#e6e0d4');
  ctx.fillStyle = wall;
  ctx.fillRect(deck.x, deck.y, deck.w, counterTop - deck.y);
  ctx.strokeStyle = 'rgba(150,140,120,0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = deck.x + 14; gx < deck.x + deck.w; gx += 14) {
    ctx.moveTo(gx, deck.y);
    ctx.lineTo(gx, counterTop);
  }
  for (let gy = deck.y + 14; gy < counterTop; gy += 14) {
    ctx.moveTo(deck.x, gy);
    ctx.lineTo(deck.x + deck.w, gy);
  }
  ctx.stroke();
  const counter = ctx.createLinearGradient(0, counterTop, 0, baseTop);
  counter.addColorStop(0, '#e3e7ea');
  counter.addColorStop(1, '#bcc4ca');
  ctx.fillStyle = counter;
  ctx.fillRect(deck.x, counterTop, deck.w, baseTop - counterTop);
  ctx.fillStyle = '#9aa4ac';
  ctx.fillRect(deck.x, counterTop, deck.w, 2);
  const base = ctx.createLinearGradient(0, baseTop, 0, deck.y + deck.h);
  base.addColorStop(0, '#d2d8dd');
  base.addColorStop(1, '#a8b0b7');
  ctx.fillStyle = base;
  ctx.fillRect(deck.x, baseTop, deck.w, deck.y + deck.h - baseTop);
  ctx.fillStyle = '#8d979f';
  ctx.fillRect(deck.x, baseTop, deck.w, 2);
  ctx.restore();
}

function paintOverview(deck, engine) {
  const active = activeStation(engine);
  const img = readyImage(SCENE.src);
  if (!img) {
    const frame = overviewLayout(deck);
    paintScenery(deck, frame);
    frame.spots.forEach((spot) => paintSpot(spot, sameStation(active, spot.key)));
    return;
  }
  // 只保留 focus 框住的区域（设备到台脚），按宽高比缩放后在操作区里居中
  const fit = Math.min(deck.w / SCENE.focus.w, deck.h / SCENE.focus.h);
  const boxW = SCENE.focus.w * fit;
  const boxH = SCENE.focus.h * fit;
  const box = {
    x: deck.x + (deck.w - boxW) / 2,
    y: deck.y + (deck.h - boxH) / 2,
    w: boxW,
    h: boxH,
  };
  const frame = sceneFrame(box, img);
  ctx.save();
  roundRect(box.x, box.y, box.w, box.h, 12);
  ctx.clip();
  ctx.fillStyle = '#7d8185';
  ctx.fillRect(box.x, box.y, box.w, box.h);
  const k = img.width / SCENE.w;
  ctx.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(
    img,
    frame.sx * k,
    frame.sy * k,
    frame.cw * k,
    frame.ch * k,
    frame.dx,
    frame.dy,
    frame.cw * frame.s,
    frame.ch * frame.s,
  );
  const spots = SCENE.spots.map((spot) => ({
    ...spot,
    r: {
      x: frame.dx + (spot.x - frame.sx) * frame.s,
      y: frame.dy + (spot.y - frame.sy) * frame.s,
      w: spot.w * frame.s,
      h: spot.h * frame.s,
    },
  }));
  spots.forEach(({ key, r }) => {
    const station = STATIONS[key];
    if (station.direct) state.binPos[station.direct] = r;
    // 热区至少 40pt 见方，小设备也好点；相邻设备靠得近，横向外扩收着点
    const padX = Math.max(3, (40 - r.w) / 2);
    const padY = Math.max(3, (40 - r.h) / 2);
    hit(r.x - Math.min(padX, 5), r.y - padY, r.w + Math.min(padX, 5) * 2, r.h + padY * 2, () => openStation(key));
  });
  state.steamerRect = spots.find((spot) => spot.key === 'steamer')?.r || null;
  const focus = spots.find((spot) => spot.key === active);
  if (focus) paintSceneGlow(focus.r);
  paintSceneLabels(spots, active, box, frame.s);
  ctx.restore();
}

function sceneFrame(deck, img) {
  const f = SCENE.focus;
  const aspect = deck.w / deck.h;
  let cw = f.w;
  let ch = f.h;
  if (cw / ch > aspect) ch = cw / aspect;
  else cw = ch * aspect;
  cw = Math.min(cw, SCENE.w);
  ch = Math.min(ch, SCENE.h);
  const sx = clamp(f.x + f.w / 2 - cw / 2, 0, SCENE.w - cw);
  // 多出的高度上下均分：上面只露一点瓷砖墙，下面只露一点台脚，不再带出灯箱和大片地板
  const sy = clamp(f.y + f.h / 2 - ch / 2, 0, SCENE.h - ch);
  const s = Math.min(deck.w / cw, deck.h / ch);
  return {
    sx,
    sy,
    cw,
    ch,
    s,
    dx: deck.x + (deck.w - cw * s) / 2,
    dy: deck.y + (deck.h - ch * s) / 2,
  };
}

function paintSceneGlow(r) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,200,180,0.2)';
  roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 6);
  ctx.fill();
  ctx.shadowColor = 'rgba(20,200,180,0.9)';
  ctx.shadowBlur = 10;
  ctx.strokeStyle = '#14c8b4';
  ctx.lineWidth = 2.5;
  roundRect(r.x - 3, r.y - 3, r.w + 6, r.h + 6, 6);
  ctx.stroke();
  ctx.restore();
}

function paintSceneLabels(spots, active, deck, scale) {
  const size = clamp(Math.round(18 * scale), 10, 13);
  const labelH = size + 7;
  ctx.font = `700 ${size}px sans-serif`;
  const order = [...spots].sort((a, b) => (b.key === active) - (a.key === active));
  const placed = [];
  order.forEach((spot) => {
    const { r } = spot;
    const text = STATIONS[spot.key].title;
    const w = ctx.measureText(text).width + 8;
    const maxX = deck.x + deck.w - w - 3;
    let x = clamp(r.x + r.w / 2 - w / 2, deck.x + 3, maxX);
    let y = spot.inside ? r.y + r.h / 2 - labelH / 2 : r.y - labelH - 4;
    const step = spot.inside ? labelH + 2 : -(labelH + 2);
    const blocker = () => placed.find((p) => x < p.x + p.w + 1 && x + w + 1 > p.x && y < p.y + p.h && y + labelH > p.y);
    const hit0 = blocker();
    if (hit0) {
      const nudged = hit0.x + hit0.w + 2;
      const baseX = x;
      x = nudged;
      if (nudged > Math.min(maxX, r.x + r.w - w * 0.4) || blocker()) x = baseX;
    }
    for (let tries = 0; tries < 4 && blocker(); tries += 1) y += step;
    y = clamp(y, deck.y + 3, deck.y + deck.h - labelH - 3);
    placed.push({ x, y, w, h: labelH, spot, text });
  });
  placed.sort((a, b) => (a.spot.key === active) - (b.spot.key === active));
  placed.forEach(({ x, y, w, h, spot, text }) => {
    const station = STATIONS[spot.key];
    const on = spot.key === active;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 1;
    ctx.fillStyle = on ? '#14c8b4' : station.decor ? 'rgba(78,88,82,0.82)' : '#2bb75c';
    roundRect(x, y, w, h, 5);
    ctx.fill();
    if (on && !spot.inside) {
      const cx = clamp(spot.r.x + spot.r.w / 2, x + 6, x + w - 6);
      ctx.beginPath();
      ctx.moveTo(cx - 5, y + h - 1);
      ctx.lineTo(cx + 5, y + h - 1);
      ctx.lineTo(cx, y + h + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 5, y + h / 2 + 0.5);
    ctx.textBaseline = 'alphabetic';
    hit(x, y, w, h, () => openStation(spot.key));
  });
}

function paintSpot(spot, active) {
  const station = STATIONS[spot.key];
  const { x, y, w, h } = spot;
  ctx.fillStyle = station.decor ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.3)';
  roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(120,110,90,0.2)';
  ctx.lineWidth = 1;
  roundRect(x, y, w, h, 8);
  ctx.stroke();
  const labelH = 15;
  const art = { x: x + 4, y: y + labelH + 5, w: w - 8, h: h - labelH - 8 };
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  if (art.w > 6 && art.h > 6) SPOT_ART[spot.key](art);
  ctx.restore();
  ctx.font = `700 ${w < 60 ? 9 : 10}px sans-serif`;
  const text = clipText(station.title, w - 12);
  const labelW = ctx.measureText(text).width + 8;
  ctx.fillStyle = station.decor ? 'rgba(78,88,82,0.55)' : '#26a65b';
  roundRect(x + 3, y + 3, labelW, labelH, 7);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 7, y + 3 + labelH / 2 + 0.5);
  ctx.textBaseline = 'alphabetic';
  if (active) {
    ctx.save();
    ctx.shadowColor = 'rgba(20,200,180,0.7)';
    ctx.shadowBlur = 8;
    ctx.strokeStyle = '#14c8b4';
    ctx.lineWidth = 2.5;
    roundRect(x + 1, y + 1, w - 2, h - 2, 8);
    ctx.stroke();
    ctx.restore();
    ctx.font = '700 9px sans-serif';
    const tag = '这里';
    const tagW = ctx.measureText(tag).width + 10;
    if (w >= labelW + tagW + 14) {
      ctx.fillStyle = '#14c8b4';
      roundRect(x + w - tagW - 4, y + 4, tagW, 13, 6);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, x + w - tagW + 1, y + 11);
      ctx.textBaseline = 'alphabetic';
    }
  }
  if (station.direct) state.binPos[station.direct] = { x: art.x, y: art.y, w: art.w, h: art.h };
  hit(x, y, w, h, () => openStation(spot.key));
}

function fitBox(r, aspect) {
  let bw = r.w;
  let bh = bw / aspect;
  if (bh > r.h) {
    bh = r.h;
    bw = bh * aspect;
  }
  return { x: r.x + (r.w - bw) / 2, y: r.y + r.h - bh, w: bw, h: bh };
}

function steelFill(x, y, w, h) {
  const steel = ctx.createLinearGradient(x, y, x + w, y + h);
  steel.addColorStop(0, '#f4f6f8');
  steel.addColorStop(0.5, '#cfd6dc');
  steel.addColorStop(1, '#9ea8b0');
  return steel;
}

function paintBarrel(x, y, w, h, tag) {
  ctx.fillStyle = '#f7f7f5';
  roundRect(x, y, w, h, Math.min(6, w * 0.2));
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,90,90,0.35)';
  ctx.lineWidth = 1;
  roundRect(x, y, w, h, Math.min(6, w * 0.2));
  ctx.stroke();
  ctx.fillStyle = '#2b2b2b';
  ctx.fillRect(x, y + h * 0.8, w, h * 0.2);
  ctx.fillStyle = '#3a3a3a';
  ctx.fillRect(x + w * 0.38, y + h * 0.5, w * 0.24, h * 0.18);
  ctx.fillStyle = '#d0d0cc';
  ctx.fillRect(x, y + h * 0.08, w, 2);
  if (tag && w >= 20) {
    ctx.fillStyle = '#5a4a38';
    ctx.font = `600 ${Math.max(7, Math.min(9, Math.round(w * 0.3)))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(clipText(tag, w - 2), x + w / 2, y + h * 0.36);
    ctx.textAlign = 'left';
  }
}

const SPOT_ART = {
  tea(r) {
    const gap = 3;
    const unit = (r.w - gap * 3) / 4;
    const bh = Math.min(r.h - 4, unit * 1.45);
    const by = r.y + r.h - bh - 3;
    ctx.fillStyle = '#9aa3aa';
    ctx.fillRect(r.x - 4, r.y + r.h - 3, r.w + 8, 3);
    ctx.fillStyle = '#f3f3f0';
    roundRect(r.x, by, unit, bh, 3);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,90,90,0.35)';
    ctx.lineWidth = 1;
    roundRect(r.x, by, unit, bh, 3);
    ctx.stroke();
    ctx.fillStyle = '#3d4650';
    ctx.fillRect(r.x + unit * 0.12, by + bh * 0.62, unit * 0.76, bh * 0.22);
    ctx.fillStyle = '#d23a30';
    ctx.fillRect(r.x + unit * 0.38, by + bh * 0.22, unit * 0.24, bh * 0.2);
    ['净水', '茉莉', '红茶'].forEach((tag, index) => {
      paintBarrel(r.x + (index + 1) * (unit + gap), by, unit, bh, tag);
    });
  },
  fructose(r) {
    const box = fitBox(r, 0.82);
    ctx.fillStyle = '#eef1f4';
    roundRect(box.x, box.y, box.w, box.h, 4);
    ctx.fill();
    ctx.strokeStyle = 'rgba(70,80,90,0.45)';
    ctx.lineWidth = 1;
    roundRect(box.x, box.y, box.w, box.h, 4);
    ctx.stroke();
    ctx.fillStyle = '#1d2a4a';
    roundRect(box.x + box.w * 0.1, box.y + box.h * 0.1, box.w * 0.8, box.h * 0.3, 3);
    ctx.fill();
    ctx.fillStyle = '#ff4d3a';
    ctx.font = `700 ${Math.max(8, Math.round(box.h * 0.2))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0.25', box.x + box.w / 2, box.y + box.h * 0.25);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#6b7680';
    ctx.fillRect(box.x + box.w * 0.44, box.y + box.h * 0.72, box.w * 0.12, box.h * 0.16);
  },
  microwave(r) {
    const box = fitBox(r, 1.45);
    ctx.fillStyle = '#4a5058';
    roundRect(box.x, box.y, box.w, box.h, 4);
    ctx.fill();
    ctx.fillStyle = '#20262c';
    roundRect(box.x + box.w * 0.07, box.y + box.h * 0.14, box.w * 0.6, box.h * 0.72, 3);
    ctx.fill();
    ctx.fillStyle = '#c8ced4';
    ctx.fillRect(box.x + box.w * 0.74, box.y + box.h * 0.18, box.w * 0.18, box.h * 0.12);
    ctx.beginPath();
    ctx.arc(box.x + box.w * 0.83, box.y + box.h * 0.6, Math.min(box.w, box.h) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  },
  steamer(r) {
    const box = fitBox(r, 0.55);
    ctx.fillStyle = '#2e3236';
    roundRect(box.x, box.y, box.w, box.h, 3);
    ctx.fill();
    ctx.fillStyle = steelFill(box.x, box.y, box.w, box.h * 0.2);
    ctx.fillRect(box.x, box.y, box.w, box.h * 0.16);
    ctx.strokeStyle = '#cfd6dc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(box.x + box.w * 0.3, box.y + box.h * 0.3);
    ctx.lineTo(box.x + box.w * 0.3, box.y + box.h * 0.66);
    ctx.stroke();
  },
  blender(r) {
    const box = fitBox(r, 0.62);
    const baseH = box.h * 0.3;
    ctx.fillStyle = '#26292d';
    roundRect(box.x, box.y + box.h - baseH, box.w, baseH, 3);
    ctx.fill();
    ctx.fillStyle = '#7ec8ff';
    ctx.fillRect(box.x + box.w * 0.4, box.y + box.h - baseH * 0.55, box.w * 0.2, baseH * 0.2);
    ctx.beginPath();
    ctx.moveTo(box.x + box.w * 0.08, box.y + box.h * 0.08);
    ctx.lineTo(box.x + box.w * 0.92, box.y + box.h * 0.08);
    ctx.lineTo(box.x + box.w * 0.8, box.y + box.h - baseH);
    ctx.lineTo(box.x + box.w * 0.2, box.y + box.h - baseH);
    ctx.closePath();
    ctx.fillStyle = 'rgba(80,150,230,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,90,160,0.7)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#26292d';
    ctx.fillRect(box.x + box.w * 0.06, box.y, box.w * 0.88, box.h * 0.08);
  },
  ambient(r) {
    ctx.fillStyle = '#a4adb4';
    ctx.fillRect(r.x + 2, r.y, 3, r.h);
    ctx.fillRect(r.x + r.w - 5, r.y, 3, r.h);
    const colors = ['#5c3310', '#e6d9c4', '#c4a882', '#f4efe6', '#e8c98a', '#6b3a2a', '#d9c4a0', '#b8926a'];
    const count = clamp(Math.floor((r.w - 10) / 22), 2, 4);
    const gap = 3;
    const pw = (r.w - 14 - gap * (count - 1)) / count;
    const shelfH = r.h / 2;
    const ph = Math.min(shelfH - 6, pw * 0.85);
    for (let shelfRow = 0; shelfRow < 2; shelfRow += 1) {
      const shelfY = r.y + shelfH * (shelfRow + 1) - 2;
      ctx.fillStyle = '#a4adb4';
      ctx.fillRect(r.x, shelfY, r.w, 3);
      for (let i = 0; i < count; i += 1) {
        const px = r.x + 7 + i * (pw + gap);
        const py = shelfY - ph;
        ctx.fillStyle = steelFill(px, py, pw, ph);
        roundRect(px, py, pw, ph, 2);
        ctx.fill();
        ctx.fillStyle = colors[(shelfRow * count + i) % colors.length];
        ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
      }
    }
  },
  cups(r) {
    const cw = Math.min(r.w / 3.2, r.h * 0.75);
    const ch = Math.min(r.h, cw * 1.3);
    const startX = r.x + (r.w - cw * 2.6) / 2;
    for (let i = 0; i < 3; i += 1) {
      const cx = startX + i * cw * 0.8;
      const cy = r.y + r.h - ch;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + cw, cy);
      ctx.lineTo(cx + cw * 0.82, cy + ch);
      ctx.lineTo(cx + cw * 0.18, cy + ch);
      ctx.closePath();
      ctx.fillStyle = 'rgba(225,238,246,0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(90,120,140,0.6)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  },
  cold(r) {
    const colors = ['#f5f0d8', '#ffb347', '#b85cff', '#3a3a3a', '#6b1f1f', '#e85a3a', '#ffe566', '#d8cbb2', '#ffb84d', '#ff5a7a', '#8b0a2a', '#c9a06a'];
    const rows = r.h >= 44 ? 2 : 1;
    const gap = 3;
    const ph = (r.h - gap * (rows - 1)) / rows;
    const pw = Math.max(14, ph * 1.3);
    const cols = Math.max(1, Math.floor((r.w + gap) / (pw + gap)));
    const realW = (r.w - gap * (cols - 1)) / cols;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const px = r.x + col * (realW + gap);
        const py = r.y + row * (ph + gap);
        ctx.fillStyle = steelFill(px, py, realW, ph);
        roundRect(px, py, realW, ph, 2);
        ctx.fill();
        ctx.fillStyle = colors[(row * cols + col) % colors.length];
        ctx.fillRect(px + 2, py + 2, realW - 4, ph - 4);
      }
    }
  },
  ice(r) {
    ctx.fillStyle = steelFill(r.x, r.y, r.w, r.h);
    roundRect(r.x, r.y, r.w, r.h, 4);
    ctx.fill();
    const win = { x: r.x + r.w * 0.12, y: r.y + r.h * 0.12, w: r.w * 0.76, h: r.h * 0.6 };
    ctx.fillStyle = '#cfefff';
    roundRect(win.x, win.y, win.w, win.h, 3);
    ctx.fill();
    const size = Math.max(5, Math.min(win.w, win.h) / 3.2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = 'rgba(80,150,190,0.6)';
    ctx.lineWidth = 1;
    for (let iy = win.y + 3; iy + size <= win.y + win.h - 1; iy += size + 2) {
      for (let ix = win.x + 3; ix + size <= win.x + win.w - 1; ix += size + 2) {
        roundRect(ix, iy, size, size, 2);
        ctx.fill();
        ctx.stroke();
      }
    }
  },
  fridge(r) {
    const doors = 2;
    const gap = 3;
    const dw = (r.w - gap) / doors;
    for (let i = 0; i < doors; i += 1) {
      const dx = r.x + i * (dw + gap);
      ctx.fillStyle = steelFill(dx, r.y, dw, r.h);
      roundRect(dx, r.y, dw, r.h, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(80,90,100,0.45)';
      ctx.lineWidth = 1;
      roundRect(dx, r.y, dw, r.h, 4);
      ctx.stroke();
      ctx.fillStyle = '#7d8890';
      ctx.fillRect(dx + dw * 0.3, r.y + 5, dw * 0.4, 4);
    }
    const vent = { x: r.x + 6, y: r.y + r.h * 0.3, w: Math.min(dw * 0.3, 40), h: r.h * 0.5 };
    ctx.fillStyle = 'rgba(60,70,78,0.55)';
    for (let vy = vent.y; vy < vent.y + vent.h; vy += 5) ctx.fillRect(vent.x, vy, vent.w, 2);
    const packs = ['M78', 'M82', 'M35', 'M84', 'M44'];
    const slotW = Math.min(22, (dw - vent.w - 20) / 3);
    if (slotW >= 10) {
      const winX = r.x + dw + gap + 6;
      const winW = dw - 12;
      const winY = r.y + 14;
      const winH = r.h - 20;
      ctx.fillStyle = 'rgba(214,236,248,0.9)';
      roundRect(winX, winY, winW, winH, 3);
      ctx.fill();
      const count = Math.max(1, Math.min(packs.length, Math.floor(winW / (slotW + 2))));
      const packH = Math.min(winH - 6, slotW * 1.4);
      for (let i = 0; i < count; i += 1) {
        paintPack(packs[i], winX + 3 + i * (slotW + 2), winY + winH - packH - 3, slotW, packH);
      }
    }
    const hintW = dw - vent.w - 18;
    if (hintW >= 40) {
      ctx.fillStyle = 'rgba(28,42,36,0.72)';
      ctx.font = `600 ${hintW < 80 ? 9 : 10}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(clipText('点开取果汁 · 牛奶', hintW), r.x + vent.w + 12 + hintW / 2, r.y + r.h - 8);
      ctx.textAlign = 'left';
    }
  },
};

function paintStationPage(deck, engine, key) {
  const station = STATIONS[key];
  const headH = 34;
  paintButton(deck.x + 8, deck.y + 6, 72, 24, '‹ 操作台', '#1a2e28', '#fff8ee', closeStation, false, 12);
  ctx.fillStyle = '#3a2e22';
  ctx.font = '700 14px sans-serif';
  ctx.textBaseline = 'middle';
  const titleX = deck.x + 90;
  ctx.fillText(station.title, titleX, deck.y + 18);
  const titleW = ctx.measureText(station.title).width;
  ctx.fillStyle = '#8a7355';
  ctx.font = '400 10px sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(clipText(station.tip || '', deck.w - (titleX - deck.x) - titleW - 20), deck.x + deck.w - 10, deck.y + 18);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  const body = { x: deck.x, y: deck.y + headH, w: deck.w, h: deck.h - headH - 2 };
  state.deck = body;
  const preview = walkStation(body, engine, key);
  state.scrollMax = Math.max(0, preview.contentBottom + 12 - (body.y + body.h));
  const token = `${key}:${engine.stepIndex}:${engine.itemIndex}:${engine.finished}`;
  if (token !== state.focusToken) {
    state.focusToken = token;
    state.scroll = preview.focus != null ? clamp(preview.focus - body.y - 8, 0, state.scrollMax) : 0;
  }
  if (state.scroll > state.scrollMax) state.scroll = state.scrollMax;

  const contentH = Math.max(body.h, preview.contentBottom - body.y + 16);
  const cached = ensureDeckCache(body, engine, contentH, key);
  ctx.save();
  ctx.beginPath();
  ctx.rect(body.x, body.y, body.w, body.h);
  ctx.clip();
  if (cached) {
    const dpr = deckCache.dpr;
    const visible = Math.min(body.h, deckCache.cssH - state.scroll);
    if (visible > 0) {
      ctx.drawImage(
        deckCanvas,
        0,
        state.scroll * dpr,
        body.w * dpr,
        visible * dpr,
        body.x,
        body.y,
        body.w,
        visible,
      );
    }
  } else {
    ctx.translate(0, -state.scroll);
    walkStation(body, engine, key, { paint: true });
  }
  ctx.restore();
  walkStation(body, engine, key, { hits: true });

  if (state.scrollMax > 12 && state.scroll < 8) {
    ctx.fillStyle = 'rgba(28,42,36,0.62)';
    ctx.font = '400 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('上滑查看更多物料', body.x + body.w / 2, body.y + body.h - 6);
    ctx.textAlign = 'left';
  }
}

function paintDeck(deck, engine) {
  state.deck = null;
  state.scrollMax = 0;
  const open = Boolean(state.station && STATIONS[state.station]?.zones);
  const ease = open ? stationEase() : 1;
  ctx.save();
  if (open && ease < 1) {
    ctx.globalAlpha = 0.25 + ease * 0.75;
    ctx.translate(0, (1 - ease) * 26);
  }
  ctx.fillStyle = open ? 'rgba(244, 236, 224, 0.94)' : 'rgba(232, 220, 204, 0.38)';
  roundRect(deck.x, deck.y, deck.w, deck.h, 12);
  ctx.fill();
  ctx.strokeStyle = open ? 'rgba(122, 84, 48, 0.35)' : 'rgba(160,130,90,0.35)';
  ctx.lineWidth = 1;
  roundRect(deck.x, deck.y, deck.w, deck.h, 12);
  ctx.stroke();
  if (open) paintStationPage(deck, engine, state.station);
  else paintOverview(deck, engine);
  ctx.restore();
}

function paintDoseIcon(id, x, y, w, h, value) {
  if (id === 'M31') {
    ctx.fillStyle = '#eef1f4';
    roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.fillStyle = '#1d2a4a';
    roundRect(x + 5, y + 12, w - 10, h - 24, 6);
    ctx.fill();
    ctx.fillStyle = '#ff4d3a';
    ctx.font = '700 16px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formatMeasure(value), x + w / 2, y + h / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    return;
  }
  if (PACKS[id]) {
    ctx.fillStyle = '#e6f1f7';
    roundRect(x, y, w, h, 12);
    ctx.fill();
    paintPack(id, x + 6, y + 4, w - 12, h - 8);
    return;
  }
  picture(`assets/materials/${id}`, x, y, w, h, 12, MAT_COLORS[id] || '#d7c3a2');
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
  const iconId = dose.kind === 'ice'
    ? (engine.currentStep.expected.materialId || 'M45')
    : dose.kind === 'heat'
      ? null
      : item.materialId;
  const fructose = iconId === 'M31';
  const fillName = engine.materialMap[iconId]?.name || '冰块';
  const name = dose.kind === 'heat'
    ? '蒸汽机'
    : dose.kind === 'ice'
      ? fillName
      : fructose
        ? '果糖机出糖'
        : shownName(item.materialId, engine.materialMap[item.materialId]?.name);
  const value = snapSliderValue(item, state.sliderValue ?? item.min);
  state.sliderValue = value;
  const onTarget = isSliderOnTarget(item, value);
  if (iconId) paintDoseIcon(iconId, cardX + 16, cardY + 16, 56, 56, value);
  else {
    ctx.fillStyle = '#efe6d8';
    roundRect(cardX + 16, cardY + 16, 56, 56, 12);
    ctx.fill();
    ctx.fillStyle = '#1c2a24';
    ctx.font = '700 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('热', cardX + 44, cardY + 44);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 20px sans-serif';
  ctx.fillText(clipText(name, cardW - 100), cardX + 84, cardY + 38);
  ctx.fillStyle = '#5d6f66';
  ctx.font = '400 13px sans-serif';
  const subtitle = dose.kind === 'heat'
    ? `设定加热至 ${item.target}°`
    : dose.kind === 'ice'
      ? `液位 ${engine.currentStep.expected.fillLineCc}cc · 最高 ${item.max}cc`
      : fructose
        ? `设定出糖量 ${formatAmount(item.target, item)} · 每格 ${item.step}`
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
    ctx.fillText(
      dose.kind === 'heat' ? '已到目标温度，请确认' : dose.kind === 'ice' ? '已到液位线，请确认' : '已对准，请确认加入',
      cardX + 148,
      trackY - 18,
    );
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
  const confirm = dose.kind === 'heat'
    ? '确认加热'
    : dose.kind === 'ice'
      ? `确认加${engine.materialMap[engine.currentStep.expected.materialId]?.name || '冰'}`
      : '确认加入';
  paintButton(cardX + 24, buttonY, btnW, 40, '取消', '#efe6d8', '#1c2a24', closeDose);
  paintButton(cardX + 32 + btnW, buttonY, btnW, 40, confirm, '#1a2e28', '#fff8ee', () => {
    const result = dose.kind === 'heat'
      ? engine.heat(state.sliderValue)
      : dose.kind === 'ice'
        ? engine.confirmFillSlider(item.materialId, state.sliderValue)
        : engine.confirmSlider(item.materialId, state.sliderValue, { auto: false });
    const target = engine.currentStep.expected.target;
    const heatTo = dose.kind === 'heat' ? state.sliderValue : null;
    apply(result, {
      matId: dose.kind === 'heat' ? null : item.materialId,
      toMixer: dose.kind === 'ice' || dose.kind === 'heat' ? true : target !== '出品杯',
    });
    if (heatTo != null && result.ok && result.advanced) kickHeat(heatTo);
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
    closeStation();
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
    if (item.type === 'fly') paintFlyTool(item, t);
    if (item.type === 'cup') paintCupDrop(item, t);
  });
  if (heatingActive()) paintHeatFx();
}

function heatProgress() {
  if (!state.heating) return 1;
  return clamp((Date.now() - state.heating.start) / HEAT_DUR, 0, 1);
}

function heatTemp() {
  if (!state.heating) return 0;
  return Math.round(lerp(HEAT_FROM, state.heating.to, easeOutCubic(clamp(heatProgress() / 0.88, 0, 1))));
}

// 蒸汽团：从 (x, y) 向上飘、变大、变淡。
function paintSteamPuffs(x, y, spread, rise, count, intensity, tag = 0) {
  const now = Date.now();
  ctx.save();
  // 浅底上白色蒸汽不显眼，加一圈淡灰的柔边
  ctx.shadowColor = 'rgba(110,125,140,0.55)';
  ctx.shadowBlur = 7;
  for (let i = 0; i < count; i += 1) {
    const phase = ((now / 1000) * 0.85 + i / count + tag * 0.37) % 1;
    const px = x + Math.sin(i * 2.3 + phase * 5 + tag) * spread * (0.3 + phase);
    const py = y - phase * rise;
    const r = 3 + phase * 11;
    ctx.globalAlpha = (1 - phase) * 0.55 * intensity;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function paintHeatFx() {
  const mix = state.vessels.mix;
  const t = heatProgress();
  const intensity = Math.min(1, t * 5) * (t > 0.9 ? Math.max(0, (1 - t) * 10) : 1);
  const now = Date.now();
  // 操作台上真实的蒸汽机也冒气
  const rect = state.steamerRect;
  if (rect) paintSteamPuffs(rect.x + rect.w * 0.5, rect.y + rect.h * 0.08, rect.w * 0.6, rect.h * 0.9, 6, intensity, 1);
  if (!mix?.body) return;
  const body = mix.body;
  const cx = body.x + body.w * (mix.measure ? 0.46 : 0.5);
  const surfaceY = body.y + body.h * 0.34;
  // 蒸汽棒：从上方伸进量杯，快结束时抽出来
  const dip = easeOutCubic(clamp(t / 0.14, 0, 1)) * (t > 0.9 ? 1 - easeInOutQuad((t - 0.9) / 0.1) : 1);
  const tipY = lerp(body.y - 6, body.y + body.h * 0.5, dip);
  const wandX = cx + 3;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(30,20,10,0.25)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetY = 2;
  // 软管弯向右边的蒸汽机
  ctx.strokeStyle = '#7f8a93';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wandX, body.y - 26);
  ctx.quadraticCurveTo(wandX + 6, body.y - 38, wandX + 30, body.y - 36);
  ctx.stroke();
  // 钢棒
  const rod = ctx.createLinearGradient(wandX - 3, 0, wandX + 3, 0);
  rod.addColorStop(0, '#9aa5ad');
  rod.addColorStop(0.5, '#eef2f4');
  rod.addColorStop(1, '#8a959d');
  ctx.strokeStyle = rod;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(wandX, body.y - 26);
  ctx.lineTo(wandX, tipY);
  ctx.stroke();
  ctx.fillStyle = '#5f6a72';
  ctx.beginPath();
  ctx.ellipse(wandX, tipY + 1, 3.6, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // 杯口蒸汽 + 杯里翻泡
  paintSteamPuffs(cx, surfaceY - 2, body.w * 0.16, body.h * 0.34, 9, intensity, 0);
  if (dip > 0.6) {
    ctx.save();
    for (let i = 0; i < 7; i += 1) {
      const ph = ((now / 420) + i * 0.31) % 1;
      const bx = cx + Math.sin(i * 4.1) * body.w * 0.1 + (ph - 0.5) * 4;
      const by = surfaceY + body.h * 0.04 + Math.cos(i * 2.7) * body.h * 0.03 - ph * 6;
      ctx.globalAlpha = (1 - ph) * 0.8 * intensity;
      ctx.strokeStyle = 'rgba(255,255,255,0.95)';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bx, by, 1.4 + ph * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
  // 温度读数
  const temp = heatTemp();
  const warm = clamp((temp - HEAT_FROM) / Math.max(1, state.heating.to - HEAT_FROM), 0, 1);
  const label = `${temp}°`;
  ctx.font = '700 13px sans-serif';
  const pillW = ctx.measureText(label).width + 22;
  const pillX = body.x + (body.w - pillW) / 2;
  const pillY = body.y + body.h * 0.04;
  ctx.fillStyle = `rgb(${Math.round(lerp(61, 214, warm))},${Math.round(lerp(126, 84, warm))},${Math.round(lerp(166, 52, warm))})`;
  roundRect(pillX, pillY, pillW, 22, 11);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, pillX + pillW / 2, pillY + 11.5);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

function paintCupDrop(item, t) {
  const ease = easeInOutQuad(t);
  const size = lerp(item.size0, item.size1, ease);
  const px = lerp(item.x0, item.x1, ease);
  const py = lerp(item.y0, item.y1, ease) - Math.sin(Math.PI * ease) * 30;
  ctx.save();
  ctx.globalAlpha = t < 0.08 ? t / 0.08 : t > 0.88 ? Math.max(0, 1 - (t - 0.88) / 0.12) : 1;
  ctx.translate(px, py);
  ctx.rotate(-0.2 * Math.sin(Math.PI * ease));
  ctx.shadowColor = 'rgba(30,20,10,0.28)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;
  picture(`assets/materials/${item.cupId}`, -size / 2, -size / 2, size, size, 8, CUP_COLORS[item.cupId] || '#d8e4ea');
  ctx.restore();
}

function easeInOutQuad(t) {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// 工具在时间 t（0~1）的位置、倾角、装料量。
function flyPose(item, t) {
  const { x0, y0, hx, hy } = item;
  let px = hx;
  let py = hy;
  let angle = 0;
  let alpha = 1;
  let scale = item.scale;
  if (t < 0.2) {
    const u = t / 0.2;
    px = x0;
    py = y0 - Math.sin(Math.PI * u) * 5;
    alpha = Math.min(1, t / 0.07);
    scale *= 0.88 + 0.12 * u;
  } else if (t < 0.55) {
    const u = easeInOutQuad((t - 0.2) / 0.35);
    px = lerp(x0, hx, u);
    py = lerp(y0, hy, u) - Math.sin(Math.PI * u) * 26;
    angle = 0.12 * Math.sin(Math.PI * 2 * u) * (1 - u);
  } else if (t < 0.7) {
    angle = item.angle * easeOutCubic((t - 0.55) / 0.15);
  } else if (t < POUR_END) {
    angle = item.angle * (1 + 0.05 * Math.sin((t - 0.7) * 42));
  } else {
    const u = (t - POUR_END) / (1 - POUR_END);
    py = hy - 16 * u;
    angle = item.angle * (1 - easeOutCubic(u));
    alpha = u < 0.5 ? 1 : 1 - (u - 0.5) * 2;
  }
  let fill = 1;
  if (t < 0.2) fill = easeOutCubic(t / 0.2);
  else fill = 1 - easeInOutQuad(clamp((t - 0.66) / 0.22, 0, 1));
  return { px, py, angle, fill, alpha, scale };
}

function lipWorld(item, pose) {
  const [lx, ly] = rotatePoint(item.style.lip[0] * pose.scale, item.style.lip[1] * pose.scale, pose.angle);
  return [pose.px + lx, pose.py + ly];
}

function paintFlyTool(item, t) {
  const pose = flyPose(item, t);
  if (t > POUR_AT + 0.1) landFly(item);
  if (!item.splashed && t >= POUR_AT + 0.06) {
    item.splashed = true;
    kickSplash(420, item.vesselKey);
  }
  const style = item.style;
  const liquid = style.shape === 'cup';
  // 倒下去的东西：液体是一道水柱，固体是一粒粒落下
  if (liquid) {
    const env = smoothstep(clamp((t - POUR_AT) / 0.06, 0, 1)) * (1 - smoothstep(clamp((t - (POUR_END - 0.06)) / 0.06, 0, 1)));
    if (env > 0.02) {
      const [lx, ly] = lipWorld(item, pose);
      ctx.save();
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = item.color;
      ctx.lineWidth = 4.4 * env * pose.scale;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.quadraticCurveTo(lx - 3, ly + (item.y1 - ly) * 0.55, item.x1, item.y1);
      ctx.stroke();
      ctx.globalAlpha = 0.5 * env;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2 * pose.scale;
      ctx.beginPath();
      ctx.moveTo(lx + 1, ly);
      ctx.quadraticCurveTo(lx - 2, ly + (item.y1 - ly) * 0.55, item.x1 + 1, item.y1);
      ctx.stroke();
      ctx.restore();
    }
  } else {
    paintFlyGrains(item, t);
  }
  ctx.save();
  ctx.globalAlpha = clamp(pose.alpha, 0, 1);
  ctx.translate(pose.px, pose.py);
  ctx.scale(pose.scale, pose.scale);
  ctx.shadowColor = 'rgba(30,20,10,0.28)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  paintToolSprite(item, pose, t);
  ctx.restore();
}

// 固体料：从勺口/夹口一粒一粒落进杯里
function paintFlyGrains(item, t) {
  const style = item.style;
  const n = style.grains;
  const span = POUR_END - 0.06 - POUR_AT;
  const g = 0.0011;
  for (let i = 0; i < n; i += 1) {
    const ti = POUR_AT + (n > 1 ? (i / (n - 1)) * span : 0);
    if (t < ti) continue;
    const start = lipWorld(item, flyPose(item, ti));
    const seed = Math.sin((i + 1) * 12.9898 + item.t0 * 0.001) * 43758.5453;
    const rand = seed - Math.floor(seed);
    const tx = item.x1 + (rand - 0.5) * item.halfW * 2;
    const fall = Math.sqrt((2 * Math.max(8, item.y1 - start[1])) / g);
    const ms = (t - ti) * item.dur;
    if (ms > fall) continue;
    const k = ms / fall;
    const x = lerp(start[0], tx, k);
    const y = start[1] + 0.5 * g * ms * ms;
    const r = style.grain * item.scale * (0.85 + rand * 0.3);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ms * 0.006 + i);
    if (style.cube) {
      ctx.fillStyle = 'rgba(232,248,255,0.92)';
      ctx.strokeStyle = 'rgba(120,170,195,0.9)';
      ctx.lineWidth = 0.8;
      roundRect(-r, -r, r * 2, r * 2, 1.5);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = item.color;
      ctx.beginPath();
      ctx.ellipse(0, 0, r, r * 0.86, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-r * 0.3, -r * 0.3, r * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

// 画勺/量杯/夹子本身。原点在勺心/杯心；里面的料面始终保持水平。
function paintToolSprite(item, pose, t) {
  const st = item.style;
  const angle = pose.angle;
  const fill = pose.fill;
  ctx.rotate(angle);
  if (st.shape === 'spoon') {
    const steel = ctx.createLinearGradient(0, -st.ry, 0, st.ry);
    steel.addColorStop(0, '#f1f4f6');
    steel.addColorStop(1, '#aab4bc');
    // 柄
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#8f9aa3';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(st.rx * 0.75, -1);
    ctx.lineTo(st.rx * 0.75 + st.handle, -st.handle * 0.3);
    ctx.stroke();
    ctx.strokeStyle = '#d7dde2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(st.rx * 0.75, -2);
    ctx.lineTo(st.rx * 0.75 + st.handle, -st.handle * 0.3 - 1.4);
    ctx.stroke();
    // 勺碗
    const bowl = () => {
      ctx.beginPath();
      ctx.ellipse(0, 0, st.rx, st.ry, 0, 0, Math.PI);
      ctx.closePath();
    };
    bowl();
    ctx.fillStyle = steel;
    ctx.fill();
    if (fill > 0.02) {
      ctx.save();
      bowl();
      ctx.clip();
      ctx.rotate(-angle);
      const lowest = Math.hypot(st.rx * Math.sin(angle), st.ry * Math.cos(angle));
      const lipY = st.lip[0] * Math.sin(angle);
      const level = lowest + fill * (lipY - lowest) - 1;
      ctx.fillStyle = st.cube ? 'rgba(226,246,255,0.95)' : item.color;
      ctx.fillRect(-st.rx * 2, level, st.rx * 4, st.ry * 3);
      ctx.restore();
      if (Math.abs(angle) < 0.3) {
        // 水平时料堆出一个小尖
        ctx.save();
        ctx.fillStyle = st.cube ? 'rgba(226,246,255,0.95)' : item.color;
        ctx.beginPath();
        ctx.ellipse(0, -1, st.rx * 0.82, 3 + 4 * fill, 0, Math.PI, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    if (st.holes) {
      ctx.fillStyle = 'rgba(40,50,58,0.45)';
      [[-5, 3], [0, 5.5], [5, 3], [0, 1.6]].forEach(([hx, hy]) => {
        ctx.beginPath();
        ctx.ellipse(hx, hy, 1.4, 1.4, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    bowl();
    ctx.strokeStyle = '#7f8a93';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    return;
  }
  if (st.shape === 'cup') {
    const { w, h } = st;
    const cupPath = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, -h / 2);
      ctx.lineTo(w * 0.36, h / 2);
      ctx.lineTo(-w * 0.36, h / 2);
      ctx.closePath();
    };
    // 把手
    ctx.strokeStyle = 'rgba(140,160,170,0.95)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 1, -h * 0.3);
    ctx.quadraticCurveTo(w / 2 + 14, -h * 0.28, w / 2 + 11, h * 0.08);
    ctx.quadraticCurveTo(w / 2 + 8, h * 0.26, w * 0.4, h * 0.26);
    ctx.stroke();
    cupPath();
    ctx.fillStyle = 'rgba(235,245,250,0.55)';
    ctx.fill();
    if (fill > 0.02) {
      ctx.save();
      cupPath();
      ctx.clip();
      ctx.rotate(-angle);
      const sin = Math.sin(angle);
      const cos = Math.cos(angle);
      const ys = [[-w / 2, -h / 2], [w / 2, -h / 2], [w * 0.36, h / 2], [-w * 0.36, h / 2]].map(([x, y]) => x * sin + y * cos);
      const lowest = Math.max(...ys);
      const lipY = -w / 2 * sin + (-h / 2) * cos;
      const level = lowest + fill * (lipY - lowest);
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = item.color;
      ctx.fillRect(-w * 2, level, w * 4, h * 3);
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-w * 2, level, w * 4, 1.4);
      ctx.restore();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1;
    [-0.18, 0.02, 0.22].forEach((k) => {
      ctx.beginPath();
      ctx.moveTo(-w * 0.38, h * k);
      ctx.lineTo(-w * 0.38 + 5, h * k);
      ctx.stroke();
    });
    cupPath();
    ctx.strokeStyle = 'rgba(110,135,148,0.95)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    return;
  }
  // 夹子：夹着一块料，倒的时候嘴张开，料掉下去
  const holding = t < POUR_AT + 0.02;
  const gap = holding ? 3 : lerp(3, 13, easeOutCubic(clamp((t - POUR_AT) / 0.08, 0, 1)));
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#8f9aa3';
  ctx.lineWidth = 3;
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(34, side * 3.5);
    ctx.lineTo(-14, side * (gap / 2));
    ctx.stroke();
    ctx.fillStyle = '#c3cbd1';
    ctx.beginPath();
    ctx.ellipse(-14, side * (gap / 2), 5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  });
  if (holding && fill > 0.1) {
    ctx.fillStyle = item.color;
    roundRect(-17, -4.5, 9, 9, 3);
    ctx.fill();
  }
}

function paintPlay() {
  const engine = state.engine;
  const boxes = layout();
  state.binPos = {};
  state.steamerRect = null;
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
  startBgm();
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
    scroll0: state.screen === 'home' ? state.homeScroll : state.scroll,
    moved: false,
    scrolling: false,
    canScroll: (inDeck && state.screen === 'play' && !state.dose && !state.engine?.finished)
      || (state.screen === 'home' && state.homeScrollMax > 0),
    home: state.screen === 'home',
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
    if (gesture.home) state.homeScroll = clamp(gesture.scroll0 + (gesture.y - point.y), 0, state.homeScrollMax);
    else state.scroll = clamp(gesture.scroll0 + (gesture.y - point.y), 0, state.scrollMax);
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
