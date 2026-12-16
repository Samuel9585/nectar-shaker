/**
 * 调饮大师 · 微信小游戏入口。
 * 浏览器里的 H5 仍在仓库根目录，这里不替换那些页面。
 * 配方和判定用同一套引擎（minigame/js/engine.js，来自 src/engine.js）。
 */
import config from './config/game-config.js';
import { DrinkGameEngine } from './js/engine.js';

const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');

function windowBox() {
  if (typeof wx.getWindowInfo === 'function') {
    const info = wx.getWindowInfo();
    return {
      width: info.windowWidth,
      height: info.windowHeight,
      pixelRatio: info.pixelRatio || 2,
    };
  }
  const info = wx.getSystemInfoSync();
  return {
    width: info.windowWidth,
    height: info.windowHeight,
    pixelRatio: info.pixelRatio || 2,
  };
}

const view = windowBox();
const dpr = view.pixelRatio;
canvas.width = view.width * dpr;
canvas.height = view.height * dpr;
ctx.scale(dpr, dpr);

const W = view.width;
const H = view.height;

const products = [...new Map(config.variants.map((v) => [v.levelId, v])).values()].map((v) => ({
  id: v.levelId,
  name: v.productName,
  tip: v.levelId === 'G01' ? '摇雪克 · 点一下计满' : '冰沙机 · 1 档打碎',
  image: `assets/products/${v.levelId.toLowerCase()}.webp`,
  sizes: config.variants.filter((item) => item.levelId === v.levelId),
}));

const cups = config.materials.filter((m) => m.zone === 'cups' && m.inUse !== false);
const photos = {};

const state = {
  screen: 'home',
  engine: null,
  buttons: [],
};

function roundRect(x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function hit(x, y, w, h, onTap) {
  state.buttons.push({ x, y, w, h, onTap });
}

function wrap(text, maxWidth) {
  const lines = [];
  let line = '';
  for (const ch of text) {
    const next = line + ch;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function paintBackground() {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#fff6ea');
  sky.addColorStop(1, '#f3d2a4');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
}

function paintHome() {
  paintBackground();
  ctx.fillStyle = '#1c2a24';
  ctx.textAlign = 'left';
  ctx.font = '600 13px sans-serif';
  ctx.fillStyle = '#c4782c';
  ctx.fillText('按配方调制', 22, 48);
  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 32px sans-serif';
  ctx.fillText('调饮大师', 22, 88);
  ctx.font = '400 14px sans-serif';
  ctx.fillStyle = '#5d6f66';
  ctx.fillText('选一个规格，从贴杯开始', 22, 114);

  let y = 140;
  products.forEach((product) => {
    const cardH = 168;
    ctx.fillStyle = 'rgba(255,252,247,0.94)';
    roundRect(16, y, W - 32, cardH, 18);
    ctx.fill();

    const photo = photos[product.id];
    if (photo) {
      ctx.save();
      roundRect(28, y + 18, 72, 72, 14);
      ctx.clip();
      ctx.drawImage(photo, 28, y + 18, 72, 72);
      ctx.restore();
    }

    ctx.fillStyle = '#1c2a24';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(product.name, 112, y + 40);
    ctx.font = '400 13px sans-serif';
    ctx.fillStyle = '#5d6f66';
    ctx.fillText(product.tip, 112, y + 64);

    const gap = 8;
    const btnW = (W - 32 - 24 - gap) / 2;
    product.sizes.forEach((size, index) => {
      const x = 28 + index * (btnW + gap);
      const by = y + 108;
      ctx.fillStyle = '#1a2e28';
      roundRect(x, by, btnW, 42, 12);
      ctx.fill();
      ctx.fillStyle = '#fff8ee';
      ctx.font = '600 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${size.size}  ${size.fillLineCc}cc`, x + btnW / 2, by + 27);
      ctx.textAlign = 'left';
      hit(x, by, btnW, 42, () => {
        state.engine = new DrinkGameEngine(config, product.id, size.size);
        state.screen = 'play';
      });
    });
    y += cardH + 14;
  });
}

function paintPlay() {
  const engine = state.engine;
  const step = engine.currentStep;
  paintBackground();

  ctx.fillStyle = '#1a2e28';
  roundRect(16, 28, 72, 34, 10);
  ctx.fill();
  ctx.fillStyle = '#fff8ee';
  ctx.font = '600 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('返回', 52, 50);
  ctx.textAlign = 'left';
  hit(16, 28, 72, 34, () => {
    state.engine = null;
    state.screen = 'home';
  });

  ctx.fillStyle = '#1c2a24';
  ctx.font = '700 22px sans-serif';
  ctx.fillText(engine.variant.productName, 100, 44);
  ctx.font = '400 13px sans-serif';
  ctx.fillStyle = '#5d6f66';
  ctx.fillText(`${engine.variant.size} · ${engine.stepIndex + 1}/${engine.machine.steps.length} ${step.stepName}`, 100, 66);

  ctx.fillStyle = 'rgba(255,252,247,0.94)';
  roundRect(16, 96, W - 32, 132, 18);
  ctx.fill();
  ctx.fillStyle = '#c4782c';
  ctx.font = '600 13px sans-serif';
  ctx.fillText(step.stepName, 32, 124);
  ctx.fillStyle = '#1c2a24';
  ctx.font = '400 15px sans-serif';
  const lines = wrap(step.correctAction || '', W - 64);
  lines.slice(0, 3).forEach((line, i) => ctx.fillText(line, 32, 152 + i * 22));

  if (engine.lastMessage) {
    ctx.fillStyle = engine.lastTone === 'error' ? '#c4473a' : '#2f8f62';
    ctx.font = '500 14px sans-serif';
    ctx.fillText(engine.lastMessage, 32, 214);
  }

  if (step.expected.type === 'selectCup') {
    ctx.fillStyle = '#1c2a24';
    ctx.font = '600 16px sans-serif';
    ctx.fillText('选择杯子', 22, 268);
    cups.forEach((cup, index) => {
      const y = 284 + index * 58;
      const picked = engine.cupId === cup.id;
      ctx.fillStyle = picked ? '#1a2e28' : 'rgba(255,252,247,0.94)';
      roundRect(16, y, W - 32, 48, 14);
      ctx.fill();
      ctx.fillStyle = picked ? '#fff8ee' : '#1c2a24';
      ctx.font = '600 16px sans-serif';
      ctx.fillText(cup.name, 32, y + 30);
      if (!picked) {
        hit(16, y, W - 32, 48, () => {
          engine.selectCup(cup.id);
        });
      }
    });
    return;
  }

  ctx.fillStyle = '#5d6f66';
  ctx.font = '400 14px sans-serif';
  const note = wrap('贴杯之后的操作台还在从 H5 接到这里，判定仍用同一套规则。', W - 44);
  note.forEach((line, i) => ctx.fillText(line, 22, 280 + i * 22));
}

function render() {
  state.buttons = [];
  ctx.clearRect(0, 0, W, H);
  if (state.screen === 'play' && state.engine) paintPlay();
  else paintHome();
}

function loadPhotos() {
  products.forEach((product) => {
    const img = wx.createImage();
    img.onload = () => {
      photos[product.id] = img;
      if (state.screen === 'home') render();
    };
    img.src = product.image;
  });
}

wx.onTouchStart((event) => {
  const touch = event.touches[0];
  const x = touch.clientX;
  const y = touch.clientY;
  const button = state.buttons.find((item) => x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h);
  if (!button) return;
  button.onTap();
  render();
});

wx.onWindowResize?.(() => render());

loadPhotos();
render();
