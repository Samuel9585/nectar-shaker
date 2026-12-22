import {
  DrinkGameEngine,
  formatAmount,
  formatMeasure,
  isSliderOnTarget,
  snapSliderValue,
} from './engine.js';
import { isBgmOn, playFeedback, startBgm, toggleBgm } from './audio.js';
import { codeAllowed, loadInviteCodes, readSavedCode, saveCode } from './invite.js';

const CUP_COLORS = {
  M46: '#9fd6e8',
  M47: '#f2c97d',
  M48: '#d4a5ff',
  M88: '#f0d2a0',
  M89: '#f4efe4',
  M90: '#efe6d4',
};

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
  M86: '#6b2d8b',
};

/** 门店器具：舀取/夹取配套工具 */
const TOOL_MAP = {
  M02: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M05: { id: 'tongs', label: '夹子', verb: '夹取' },
  M09: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M23: { id: 'round', label: '圆勺', verb: '舀取' },
  M31: { id: 'jigger', label: '盎司杯', verb: '量取' },
  M32: { id: 'jigger', label: '茶桶', verb: '放出' },
  M34: { id: 'jigger', label: '茶桶', verb: '放出' },
  M35: { id: 'jigger', label: '盎司杯', verb: '量取' },
  M44: { id: 'jigger', label: '量杯', verb: '量取' },
  M45: { id: 'ice', label: '冰铲', verb: '定容' },
  M50: { id: 'jigger', label: '茶桶', verb: '放出' },
  M51: { id: 'round', label: '圆勺', verb: '舀取' },
  M52: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M53: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M54: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M55: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M56: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M57: { id: 'jigger', label: '茶桶', verb: '放出' },
  M58: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M59: { id: 'slotted', label: '仙草勺', verb: '舀取' },
  M60: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M61: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M62: { id: 'tongs', label: '夹子', verb: '夹取' },
  M63: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M64: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M65: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M66: { id: 'round', label: '圆勺', verb: '舀取' },
  M67: { id: 'round', label: '圆勺', verb: '舀取' },
  M68: { id: 'round', label: '模具', verb: '取出' },
  M69: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M70: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M71: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M72: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M73: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M74: { id: 'jigger', label: '标准勺', verb: '舀取' },
  M75: { id: 'round', label: '冰淇淋勺', verb: '舀取' },
  M76: { id: 'round', label: '冰淇淋勺', verb: '舀取' },
  M77: { id: 'round', label: '冰淇淋勺', verb: '舀取' },
  M78: { id: 'jigger', label: '量杯', verb: '量取' },
  M79: { id: 'jigger', label: '盎司杯', verb: '量取' },
  M80: { id: 'jigger', label: '量杯', verb: '量取' },
  M81: { id: 'jigger', label: '量杯', verb: '量取' },
  M82: { id: 'jigger', label: '量杯', verb: '量取' },
  M83: { id: 'jigger', label: '量杯', verb: '量取' },
  M84: { id: 'jigger', label: '量杯', verb: '量取' },
  M85: { id: 'jigger', label: '量杯', verb: '量取' },
  M86: { id: 'slotted', label: '漏勺', verb: '舀取' },
};

const HAS_PHOTO = new Set([
  'M02',
  'M05',
  'M09',
  'M23',
  'M31',
  'M32',
  'M34',
  'M35',
  'M44',
  'M45',
  'M46',
  'M47',
  'M48',
  'M50',
  'M51',
  'M52',
  'M53',
  'M54',
  'M55',
  'M56',
  'M57',
  'M58',
  'M59',
  'M60',
  'M61',
  'M62',
  'M63',
  'M64',
  'M65',
  'M66',
  'M67',
  'M68',
  'M69',
  'M70',
  'M71',
  'M72',
  'M73',
  'M74',
  'M75',
  'M76',
  'M77',
  'M78',
  'M79',
  'M80',
  'M81',
  'M82',
  'M83',
  'M84',
  'M85',
]);

/** 盆面展示名：按门店切份，而不是整颗物料 */
const PAN_LABEL = {
  M05: '金桔一半',
  M62: '1/4柠檬',
};

function shownName(id, fallback = '') {
  return PAN_LABEL[id] || fallback || id;
}

const ZONE_META = {
  teaBarrel: { title: '茶桶' },
  fructose: { title: '果糖机' },
  ambientShelf: { title: '常温小料台' },
  coldTopping: { title: '冷藏小料台' },
  coldLiquid: { title: '冷藏冰箱' },
  fillZone: { title: '定容' },
  cups: { title: '包材' },
};

const BASE = import.meta.env.BASE_URL || '/';

function assetUrl(path) {
  return `${BASE}${String(path).replace(/^\//, '')}`;
}

function assetPair(pathNoExt) {
  const base = assetUrl(pathNoExt);
  return { webp: `${base}.webp`, jpg: `${base}.jpg` };
}

const PRODUCT_IMAGES = {
  G01: assetPair('assets/products/g01'),
  G02: assetPair('assets/products/g02'),
  G03: assetPair('assets/products/g03'),
  G04: assetPair('assets/products/g04'),
  G05: assetPair('assets/products/g05'),
};

function materialImage(id) {
  return assetPair(`assets/materials/${id}`);
}

function productImage(levelId) {
  return PRODUCT_IMAGES[levelId] || PRODUCT_IMAGES.G01;
}

function vesselImage(kind) {
  if (kind === '雪克杯') return assetPair('assets/vessels/shaker');
  if (kind === '量杯') return assetPair('assets/vessels/measure');
  if (kind === '冰沙杯') return assetPair('assets/vessels/blender');
  return assetPair('assets/vessels/serve');
}

function serveVesselImage(cupId) {
  return cupId ? materialImage(cupId) : vesselImage('serve');
}

function toolImage(toolId) {
  return assetPair(`assets/tools/${toolId}`);
}

function toolFor(matId) {
  return TOOL_MAP[matId] || { id: 'slotted', label: '工具', verb: '取用' };
}

function pictureTag(
  pair,
  { alt = '', className = '', loading = 'lazy', fetchpriority, width, height, sizes } = {}
) {
  const attrs = [
    className ? `class="${className}"` : '',
    `src="${pair.webp}"`,
    `alt="${alt}"`,
    loading ? `loading="${loading}"` : '',
    'decoding="async"',
    fetchpriority ? `fetchpriority="${fetchpriority}"` : '',
    width ? `width="${width}"` : '',
    height ? `height="${height}"` : '',
    sizes ? `sizes="${sizes}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `<picture>
      <source srcset="${pair.webp}" type="image/webp" />
      <source srcset="${pair.jpg}" type="image/jpeg" />
      <img ${attrs} />
    </picture>`;
}

function describeItem(item, mats) {
  const name = mats[item.materialId]?.name || item.materialId;
  const tool = toolFor(item.materialId);
  if (item.interaction === 'click') {
    return `${name} · 用${tool.label}${tool.verb} ${item.clicksNeeded} 次（${item.clickIncrement}${item.unit}/次）`;
  }
  const stepLabel = item.materialId === 'M31' ? '0.25/格' : `${item.step}${item.unitLabel || item.unit || ''}/格`;
  return `${name} · 滑块至 ${formatAmount(item.target, item)}（${stepLabel}）`;
}

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
}

export class GameApp {
  constructor(root, config) {
    this.root = root;
    this.config = config;
    this.engine = null;
    this.blendProgress = 0;
    this.blending = false;
    this.shakeAnimating = false;
    this.pouring = false;
    this.sliderValue = null;
    this.pickedMatId = null;
    this.dose = null;
    this._fxBusy = false;
    this.inviteOk = false;
    this.inviteCodes = [];
  }

  start() {
    this.clearModal();
    this.renderInvite('正在核对邀请码…');
    this.bootInvite();
    const unlock = () => {
      startBgm();
      window.removeEventListener('pointerdown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
  }

  clearModal() {
    document.body.classList.remove('modal-open');
    document.getElementById('result-modal')?.remove();
    document.getElementById('dose-modal')?.remove();
  }

  mountModal(modalHtml) {
    this.clearModal();
    if (!modalHtml) return;
    document.body.insertAdjacentHTML('beforeend', modalHtml);
    document.body.classList.add('modal-open');
    const modal = document.getElementById('result-modal');
    modal?.querySelector('#btn-again')?.addEventListener('click', () => {
      this.engine.reset();
      this.sliderValue = null;
      this.pickedMatId = null;
      this.blendProgress = 0;
      this.clearModal();
      this.renderStation();
    });
    modal?.querySelector('#btn-back')?.addEventListener('click', () => {
      this.clearModal();
      this.renderHome();
    });
  }

  ensureProductPreloads() {
    Object.values(PRODUCT_IMAGES).forEach((pair) => {
      const id = `preload-${pair.webp}`;
      if (document.getElementById(id)) return;
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'preload';
      link.as = 'image';
      link.href = pair.webp;
      link.type = 'image/webp';
      document.head.appendChild(link);
    });
  }

  async bootInvite() {
    try {
      this.inviteCodes = await loadInviteCodes();
      if (codeAllowed(readSavedCode(), this.inviteCodes)) {
        this.inviteOk = true;
        this.renderHome();
        return;
      }
      this.renderInvite();
    } catch (error) {
      this.renderInvite(error.message || '邀请码列表读取失败', true);
    }
  }

  renderInvite(message = '', failed = false) {
    this.clearModal();
    const homeBg = assetPair('assets/bg/home-store');
    this.root.innerHTML = `
      <div class="shell home store-home invite-home">
        <div class="home-scene" aria-hidden="true">
          ${pictureTag(homeBg, {
            alt: '',
            className: 'home-scene-photo',
            loading: 'eager',
            fetchpriority: 'high',
            width: 1600,
            height: 900,
          })}
          <div class="home-scene-veil"></div>
        </div>
        <form class="invite-card" id="invite-form">
          <p class="eyebrow">门店实训</p>
          <h1>悸动摇摇乐</h1>
          <p class="lede">输入邀请码后开始练习</p>
          <label>
            邀请码
            <input id="invite-input" name="invite" maxlength="32" autocomplete="one-time-code" spellcheck="false" ${failed || message.startsWith('正在') ? 'disabled' : ''} />
          </label>
          <p class="invite-error" id="invite-error">${message}</p>
          ${
            failed
              ? '<button type="button" class="btn" id="invite-retry">重新读取</button>'
              : '<button type="submit" class="btn" id="invite-submit">进入游戏</button>'
          }
        </form>
      </div>
    `;
    const input = this.root.querySelector('#invite-input');
    if (input && !input.disabled) input.focus();
    this.root.querySelector('#invite-retry')?.addEventListener('click', () => {
      this.renderInvite('正在核对邀请码…');
      this.bootInvite();
    });
    this.root.querySelector('#invite-form')?.addEventListener('submit', (event) => {
      event.preventDefault();
      const value = input?.value || '';
      const error = this.root.querySelector('#invite-error');
      if (!this.inviteCodes.length) {
        if (error) error.textContent = '邀请码列表还没准备好';
        return;
      }
      if (!codeAllowed(value, this.inviteCodes)) {
        if (error) error.textContent = '邀请码不正确';
        input?.focus();
        return;
      }
      saveCode(value);
      this.inviteOk = true;
      playFeedback('ok');
      this.renderHome();
    });
  }

  renderHome() {
    if (!this.inviteOk) {
      this.renderInvite();
      return;
    }
    this.clearModal();
    this.ensureProductPreloads();
    const products = [...new Map(this.config.variants.map((v) => [v.levelId, v.productName])).entries()];
    const homeBg = assetPair('assets/bg/home-store');
    this.root.innerHTML = `
      <div class="shell home store-home">
        <div class="home-scene" aria-hidden="true">
          ${pictureTag(homeBg, {
            alt: '',
            className: 'home-scene-photo',
            loading: 'eager',
            fetchpriority: 'high',
            width: 1600,
            height: 900,
          })}
          <div class="home-scene-veil"></div>
        </div>
        <header class="hero">
          <p class="eyebrow">门店实训</p>
          <h1>悸动摇摇乐</h1>
          <p class="lede">按真实操作台流程做一杯</p>
          <button type="button" class="btn ghost music-toggle" id="btn-music">${isBgmOn() ? '音乐开' : '音乐关'}</button>
        </header>
        <section class="level-grid">
          ${products
            .map(([id, name], idx) => {
              const sizes = this.config.variants.filter((v) => v.levelId === id);
              const tip = sizes.some((s) => s.action?.type === 'blend')
                ? '冰沙机 · 1档打碎'
                : sizes.some((s) => s.action?.strain)
                  ? '摇雪克 · 捞泡后倒杯'
                  : sizes.some((s) => s.action?.type === 'heat')
                    ? '冰饮摇雪克 · 热饮蒸汽机'
                    : '摇雪克 · 点一下=20下';
              const badge = sizes.some((s) => s.action?.type === 'blend')
                ? '冰沙机'
                : sizes.some((s) => s.action?.type === 'heat')
                  ? '冰/热'
                  : '雪克杯';
              return `
              <article class="level-card" style="--i:${idx}">
                <div class="level-media">
                  <span class="level-badge">${badge}</span>
                  ${pictureTag(productImage(id), {
                    alt: name,
                    loading: idx === 0 ? 'eager' : 'lazy',
                    fetchpriority: idx === 0 ? 'high' : 'low',
                    width: 420,
                    height: 420,
                    sizes: '180px',
                  })}
                </div>
                <div class="level-body">
                  <div class="level-title-row">
                    <h2>${name}</h2>
                    <span class="level-id">${id}</span>
                  </div>
                  <p class="level-tip">${tip}</p>
                  <div class="size-row">
                    ${sizes
                      .map(
                        (s) => `
                      <button type="button" class="btn size-btn" data-level="${id}" data-size="${s.size}">
                        <strong>${s.size}</strong>
                        <span>${s.fillLineCc}cc · ${s.action.label}</span>
                      </button>`
                      )
                      .join('')}
                  </div>
                </div>
              </article>`;
            })
            .join('')}
        </section>
        <p class="home-foot">点规格进入操作台 · 建议横屏</p>
      </div>
    `;
    this.root.querySelector('#btn-music')?.addEventListener('click', () => {
      startBgm();
      const on = toggleBgm();
      const btn = this.root.querySelector('#btn-music');
      if (btn) btn.textContent = on ? '音乐开' : '音乐关';
      playFeedback('click');
    });
    this.root.querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine = new DrinkGameEngine(this.config, btn.dataset.level, btn.dataset.size);
        this.sliderValue = null;
        this.pickedMatId = null;
        this.blendProgress = 0;
        this.renderStation();
      });
    });
  }

  renderBin(m, { done, active, expected }) {
    const tool = toolFor(m.id);
    const kind = m.interaction === 'slider' ? 'liquid' : m.zone === 'fillZone' ? 'ice' : 'solid';
    const face = HAS_PHOTO.has(m.id)
      ? pictureTag(materialImage(m.id), {
          alt: m.name,
          loading: 'eager',
          width: 64,
          height: 64,
        })
      : `<span class="bin-face">${m.name.slice(0, 2)}</span>`;
    return `
      <button type="button"
        class="bin pan ${kind} ${done ? 'used' : ''} ${active ? 'active' : ''} ${expected ? 'expected' : ''}"
        data-mat="${m.id}"
        style="--mat:${MAT_COLORS[m.id] || '#c5d0d8'}"
        title="${shownName(m.id, m.name)} · ${tool.label}${tool.verb}">
        <span class="pan-shell">
          <span class="pan-well">${face}</span>
          <span class="pan-rim" aria-hidden="true"></span>
        </span>
        <span class="pan-label">${shownName(m.id, m.name)}${done ? ' ✓' : ''}</span>
      </button>`;
  }

  renderZone(zoneKey, materials, state) {
    const meta = ZONE_META[zoneKey];
    if (!meta || !materials.length) return '';
    const tips = {
      teaBarrel: '5ml 步进',
      fructose: '每格 0.25',
      ambientShelf: '常温货架',
      coldTopping: '冷藏台面',
      coldLiquid: '果汁 · 牛奶',
      fillZone: '最高700cc',
    };
    return `
      <div class="bin-section zone-${zoneKey}">
        <div class="zone-head"><h3>${meta.title}</h3><span>${tips[zoneKey] || ''}</span></div>
        <div class="zone-tray"><div class="bin-grid">${materials
          .map((m) =>
            this.renderBin(m, {
              done: state.isDone(m.id),
              active: false,
              expected: false,
            })
          )
          .join('')}</div></div>
      </div>`;
  }

  renderStation() {
    const keepScroll = {
      rail: this.root.querySelector('.order-rail')?.scrollTop ?? 0,
      deck: this.root.querySelector('.counter-deck')?.scrollTop ?? 0,
    };
    const e = this.engine;
    const v = e.variant;
    const mats = e.materialMap;
    const step = e.currentStep;
    const cups = this.config.materials.filter((m) => m.zone === 'cups' && m.inUse !== false);
    const byZone = (zone) => this.config.materials.filter((m) => m.zone === zone && m.inUse !== false);

    const current = e.currentItem;
    const isDone = (id) =>
      e.baseAdded.some((x) => x.materialId === id) ||
      e.mixAdded.some((x) => x.materialId === id) ||
      (id === 'M45' && e.iceFilled);

    const zoneState = {
      isDone,
      currentId: current?.materialId || null,
      fillIceExpected: step.expected.type === 'fillIce' ? step.expected.materialId : null,
    };
    const inBlender = v.blendContainer && (step.expected.type === 'blend' || step.expected.type === 'pour');
    const mixVessel = inBlender ? v.blendContainer : v.mixContainer;

    const cupBins = cups
      .map((c) => {
        const selected = e.cupId === c.id ? 'selected' : '';
        return `
          <button type="button" class="bin pan cup ${selected}" data-cup="${c.id}" style="--mat:${CUP_COLORS[c.id] || '#ccc'}">
            <span class="pan-shell">
              <span class="pan-well">${pictureTag(materialImage(c.id), {
                alt: c.name,
                loading: 'eager',
                width: 64,
                height: 64,
              })}</span>
              <span class="pan-rim" aria-hidden="true"></span>
            </span>
            <span class="pan-label">${c.name}</span>
          </button>`;
      })
      .join('');
    const layerMarkup = (x, i) => {
      const label =
        x.interaction === 'slider'
          ? `${shownName(x.materialId, mats[x.materialId]?.name)} ${x.amount}${x.unit || ''}`
          : shownName(x.materialId, mats[x.materialId]?.name);
      return `<div class="layer" style="--c:${MAT_COLORS[x.materialId]};--i:${i}">${label}</div>`;
    };
    const serveItems = [...e.baseAdded, ...(e.poured ? e.mixAdded : [])];
    const serveFillHtml = serveItems.map((x, i) => layerMarkup(x, i)).join('');
    const mixLayers = e.mixAdded.map((x, i) => layerMarkup(x, i)).join('');
    const fillMark = (v.fillMaterialId || 'M45') === 'M57' ? '热水' : '❄';
    const mixIceHtml = e.iceFilled && !e.poured ? `<div class="ice">${fillMark} ${v.fillLineCc}cc</div>` : '';
    const mixFillHtml = `${!e.poured ? mixLayers : ''}${mixIceHtml}`;
    const serveFillCount = e.baseAdded.length + (e.poured ? e.mixAdded.length : 0);
    const mixFillCount = (!e.poured ? e.mixAdded.length : 0) + (e.iceFilled && !e.poured ? 1 : 0);

    const stepHint = this.describeExpected(step, mats);
    const guide =
      step.expected.type === 'selectCup'
        ? '请在台面自己选取正确杯子并贴杯'
        : step.expected.type === 'addSequence'
          ? current
            ? '请在右侧台面点选物料，在弹窗中选择加入量'
            : step.expected.requireStir && !e.stirDone
              ? '物料已齐，请搅拌均匀'
              : '本步物料已完成'
          : step.expected.type === 'fillIce'
            ? `请在台面点选${mats[step.expected.materialId]?.name || '冰块'}，在弹窗中加至 ${step.expected.fillLineCc}cc`
            : step.expected.type === 'shake'
              ? `点一下雪克杯 = 摇满 ${step.expected.count} 下`
              : step.expected.type === 'strain'
                ? '摇完后捞泡，再倒入出品杯'
                : step.expected.type === 'blend'
                  ? '启动冰沙机 1 档打碎'
                  : step.expected.type === 'heat'
                    ? '点蒸汽机，在弹窗中设定加热温度'
                    : `将${mixVessel}倒入出品杯`;

    const steelBg = assetPair('assets/bg/counter').webp;
    this.root.innerHTML = `
      <div class="shell station store" style="--store-steel:url('${steelBg}')">
        <div class="fx-layer" id="fx-layer" aria-hidden="true"></div>
        <div class="rotate-gate" role="dialog" aria-live="polite">
          <div class="rotate-card">
            <div class="rotate-icon" aria-hidden="true">📱↻</div>
            <h2>请横屏游玩</h2>
            <p>本实训模拟真实门店操作台，横屏可完整显示茶桶、常温货架与冷藏台面。</p>
            <p class="muted">旋转手机后将自动进入操作台</p>
          </div>
        </div>

        <div class="store-layout q-store">
          <aside class="order-rail">
            <div class="rail-top">
              <button type="button" class="btn ghost rail-btn" id="btn-home">选关</button>
              <button type="button" class="btn danger-solid" id="btn-discard">丢弃重做</button>
            </div>
            <div class="order-card">
              <p class="order-kicker">${v.levelId} · ${v.size}</p>
              <h1>${v.productName}</h1>
            </div>
            <div class="step-dots" aria-label="步骤">
              ${e.machine.steps
                .map((s, i) => {
                  const cls = i < e.stepIndex ? 'done' : i === e.stepIndex ? 'current' : '';
                  return `<span class="dot ${cls}" title="${s.stepName}">${i + 1}</span>`;
                })
                .join('')}
            </div>
            <div class="toast ${e.lastTone}" id="toast">${e.lastMessage || guide}</div>
            <p class="guide-one">${guide}</p>

            <div class="rail-vessels">
              <div class="vessel serve ${e.cupId ? 'has-cup' : ''} ${this.pouring ? 'receiving' : ''}">
                <div class="vessel-label">出品杯</div>
                <div class="cup-visual" style="--cup:${CUP_COLORS[e.cupId] || '#bcd'}">
                  ${pictureTag(serveVesselImage(e.cupId), {
                    alt: '出品杯',
                    className: 'vessel-photo',
                    loading: 'lazy',
                    width: 140,
                    height: 180,
                  })}
                  <div class="fill-stage"><div class="fill" data-count="${serveFillCount}">${serveFillHtml}</div></div>
                  <div class="splash" aria-hidden="true"></div>
                </div>
              </div>
              <div class="vessel mix ${e.shakeAnimating ? 'shaking' : ''} ${this.blending ? 'blending' : ''} ${this.pouring ? 'pouring' : ''}">
                <div class="vessel-label">${mixVessel}</div>
                <div class="shaker-visual ${mixVessel === '量杯' ? 'measure' : ''}">
                  ${pictureTag(vesselImage(mixVessel), {
                    alt: mixVessel,
                    className: 'vessel-photo',
                    loading: 'lazy',
                    width: 140,
                    height: 180,
                  })}
                  <div class="fill-stage">
                    <div class="fill" data-count="${mixFillCount}">${mixFillHtml}</div>
                    <div class="fill-line" data-cc="${v.fillLineCc}"></div>
                  </div>
                  <div class="pour-stream" aria-hidden="true"></div>
                  <div class="splash" aria-hidden="true"></div>
                </div>
              </div>
            </div>

            <div class="rail-controls">
              ${this.renderCurrentPanel(step, mats)}
              ${this.renderFillPanel(step)}
              ${this.renderActionPanel(step, v)}
            </div>
          </aside>

          <section class="counter" aria-label="门店操作台">
            <div class="counter-deck">
              <div class="bin-section zone-cups">
                <div class="zone-head"><h3>包材</h3><span>取杯贴标</span></div>
                <div class="zone-tray"><div class="bin-grid cups">${cupBins}</div></div>
              </div>
              ${this.renderZone('teaBarrel', byZone('teaBarrel'), zoneState)}
              ${this.renderZone('fructose', byZone('fructose'), zoneState)}
              ${this.renderZone('ambientShelf', byZone('ambientShelf'), zoneState)}
              ${this.renderZone('coldTopping', byZone('coldTopping'), zoneState)}
              ${this.renderZone('coldLiquid', byZone('coldLiquid'), zoneState)}
              ${this.renderZone('fillZone', byZone('fillZone'), zoneState)}
            </div>
          </section>
        </div>
      </div>
    `;
    this.bindStation();
    this.fitStationLayout();
    this.restoreStationScroll(keepScroll);
    if (e.finished) this.dose = null;
    this.mountModal(
      e.finished
        ? `<div class="modal show" id="result-modal" role="dialog" aria-modal="true">
          <div class="modal-card celebrate">
            <div class="confetti" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div>
            <h2>制作正确</h2>
            <div class="finish-art" style="--accent:${CUP_COLORS[e.cupId] || '#9fd6e8'}">
              ${pictureTag(productImage(v.levelId), { alt: v.productName, loading: 'eager' })}
            </div>
            <p class="finish-name">${v.productName} · ${v.size}</p>
            <div class="modal-actions">
              <button type="button" class="btn primary" id="btn-again">再做一杯</button>
              <button type="button" class="btn ghost" id="btn-back">返回选关</button>
            </div>
          </div>
        </div>`
        : ''
    );
    this.mountDoseModal();
  }

  fitStationLayout() {
    /* 左侧改为自行滚动，不再把杯子和说明压进一屏 */
  }

  restoreStationScroll(keep) {
    const apply = () => {
      const rail = this.root.querySelector('.order-rail');
      const deck = this.root.querySelector('.counter-deck');
      if (rail) rail.scrollTop = keep.rail;
      if (deck) deck.scrollTop = keep.deck;
    };
    apply();
    requestAnimationFrame(apply);
  }

  pulsePress(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('is-press');
    void el.offsetWidth;
    el.classList.add('is-press');
  }

  burstAt(x, y, color = '#e2a35a') {
    if (prefersReducedMotion()) return;
    const layer = this.root.querySelector('#fx-layer');
    if (!layer) return;
    for (let i = 0; i < 8; i += 1) {
      const p = document.createElement('span');
      p.className = 'spark';
      const ang = (Math.PI * 2 * i) / 8;
      const dist = 28 + Math.random() * 28;
      p.style.setProperty('--x', `${Math.cos(ang) * dist}px`);
      p.style.setProperty('--y', `${Math.sin(ang) * dist}px`);
      p.style.setProperty('--c', color);
      p.style.left = `${x}px`;
      p.style.top = `${y}px`;
      layer.appendChild(p);
      setTimeout(() => p.remove(), 520);
    }
  }

  /** 沙威玛式舀取：工具从料槽飞向杯子 */
  flyChipToVessel(fromEl, matId, toMixer = true) {
    if (prefersReducedMotion() || !fromEl) return Promise.resolve();
    const layer = this.root.querySelector('#fx-layer');
    const target = this.root.querySelector(toMixer ? '.vessel.mix .shaker-visual' : '.vessel.serve .cup-visual');
    if (!layer || !target) return Promise.resolve();

    const tool = toolFor(matId);
    const a = fromEl.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const landY = toMixer ? 0.55 : 0.3;

    const scoop = document.createElement('div');
    scoop.className = `scoop-actor tool-${tool.id}`;
    scoop.innerHTML = `
      <span class="scoop-tool" style="background-image:url(${toolImage(tool.id).webp})"></span>
      <span class="scoop-mat" style="background-image:url(${materialImage(matId).webp})"></span>
      <span class="scoop-label">${tool.verb}</span>
    `;
    scoop.style.left = `${a.left + a.width / 2 - 36}px`;
    scoop.style.top = `${a.top + a.height / 2 - 36}px`;
    layer.appendChild(scoop);

    fromEl.classList.add('scooping');
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height * landY - (a.top + a.height / 2);

    requestAnimationFrame(() => {
      scoop.style.transform = `translate(${dx}px, ${dy}px) rotate(-18deg) scale(0.85)`;
      scoop.style.opacity = '0.2';
    });

    return new Promise((resolve) => {
      setTimeout(() => {
        scoop.remove();
        fromEl.classList.remove('scooping');
        target.classList.add('catch');
        const color = MAT_COLORS[matId] || '#e2a35a';
        const landX = b.left + b.width / 2;
        const landTop = b.top + b.height * landY;
        this.burstAt(landX, landTop, color);
        this.dropBits(landX, landTop, color);
        setTimeout(() => target.classList.remove('catch'), 380);
        resolve();
      }, 520);
    });
  }

  dropBits(x, y, color) {
    if (prefersReducedMotion()) return;
    const layer = this.root.querySelector('#fx-layer');
    if (!layer) return;
    for (let i = 0; i < 5; i += 1) {
      const bit = document.createElement('span');
      bit.className = 'drop-bit';
      bit.style.left = `${x + (i - 2) * 8}px`;
      bit.style.top = `${y - 6}px`;
      bit.style.setProperty('--c', color);
      bit.style.setProperty('--dx', `${(i - 2) * 5}px`);
      bit.style.animationDelay = `${i * 0.035}s`;
      layer.appendChild(bit);
      setTimeout(() => bit.remove(), 480);
    }
  }

  splashVessel(selector = '.vessel.mix') {
    const splash = this.root.querySelector(`${selector} .splash`);
    if (!splash || prefersReducedMotion()) return;
    splash.classList.remove('go');
    void splash.offsetWidth;
    splash.classList.add('go');
  }

  describeExpected(step, mats) {
    const ex = step.expected;
    if (ex.type === 'selectCup') return `正确杯子：${mats[ex.cupId]?.name}`;
    if (ex.type === 'addSequence') {
      return ex.items.map((it, i) => `${i + 1}. ${describeItem(it, mats)}`).join(' → ');
    }
    if (ex.type === 'fillIce') return `${mats[ex.materialId]?.name || '冰块'}在弹窗中加到 ${ex.fillLineCc}cc（最高 700cc）后确认`;
    if (ex.type === 'shake') return `点一下雪克 = 摇满 ${ex.count} 下`;
    if (ex.type === 'strain') return '捞泡后倒入出品杯';
    if (ex.type === 'blend') return `启动冰沙机 ${ex.gear} 档打碎`;
    if (ex.type === 'heat') return `蒸汽机设定加热至 ${ex.tempC || 65}°`;
    if (ex.type === 'pour') return `将 ${ex.from} 倒入 ${ex.to}`;
    return '';
  }

  iceSliderItem(ex) {
    return {
      materialId: ex.materialId,
      step: ex.step ?? 5,
      min: ex.min ?? 5,
      max: ex.max ?? 700,
      target: ex.amountTarget ?? ex.fillLineCc,
      unitLabel: 'cc',
      toleranceSteps: 0,
    };
  }

  heatSliderItem(ex) {
    return {
      materialId: 'heat',
      step: ex.step ?? 1,
      min: ex.min ?? 40,
      max: ex.max ?? 90,
      target: ex.tempC ?? 65,
      unitLabel: '°',
      toleranceSteps: 0,
    };
  }

  renderFillPanel(step) {
    const e = this.engine;
    if (step.expected.type !== 'fillIce' || e.iceFilled) return '';
    return `
      <div class="interact-panel compact">
        <h3>请在台面点选${this.engine.materialMap[step.expected.materialId]?.name || '冰块'}</h3>
        <p class="pick-hint">点中后在弹窗里加到 ${step.expected.fillLineCc}cc</p>
      </div>`;
  }

  renderCurrentPanel(step, mats) {
    const e = this.engine;
    if (step.expected.type !== 'addSequence') return '';

    const items = step.expected.items;
    const checklist = items
      .map((it, i) => {
        const done = i < e.itemIndex;
        const name = mats[it.materialId]?.name;
        return `<li class="${done ? 'done' : ''}">${done ? `✔ ${name}` : '· 待添加'}</li>`;
      })
      .join('');

    const item = e.currentItem;
    if (!item) {
      if (step.expected.requireStir && !e.stirDone) {
        return `
          <div class="interact-panel">
            <h3>物料已加齐</h3>
            <ul class="item-check">${checklist}</ul>
            <button type="button" class="btn action" id="btn-stir">搅拌均匀</button>
          </div>`;
      }
      return `<div class="interact-panel"><ul class="item-check">${checklist}</ul></div>`;
    }

    if (item.interaction === 'click') {
      return `
        <div class="interact-panel compact">
          <h3>请在右侧台面点选小料</h3>
          <ul class="item-check desk-only">${checklist}</ul>
          <p class="pick-hint">点中后在弹窗里选择加入量</p>
        </div>`;
    }

    return `
      <div class="interact-panel compact">
        <h3>请在右侧台面点选液体物料</h3>
        <ul class="item-check desk-only">${checklist}</ul>
        <p class="pick-hint">点中后在弹窗里选择用量</p>
      </div>`;
  }

  renderActionPanel(step, variant) {
    const e = this.engine;
    const canShake = step.expected.type === 'shake';
    const canStrain = step.expected.type === 'strain';
    const canBlend = step.expected.type === 'blend';
    const canHeat = step.expected.type === 'heat';
    const canPour = step.expected.type === 'pour' && e.canPour();

    return `
      <div class="actions">
        ${
          canShake
            ? `<button type="button" class="btn action shake" id="btn-shake">摇雪克一键 ${variant.action.count} 下</button>`
            : ''
        }
        ${
          canStrain
            ? `<button type="button" class="btn action" id="btn-strain">捞泡</button>`
            : ''
        }
        ${
          canBlend
            ? `<button type="button" class="btn action blend" id="btn-blend" ${e.blendDone ? 'disabled' : ''}>
                启动打碎（1档）
                <span class="bar"><i style="width:${e.blendDone ? 100 : this.blendProgress}%"></i></span>
              </button>`
            : ''
        }
        ${
          canHeat
            ? `<button type="button" class="btn action" id="btn-heat">使用蒸汽机</button>`
            : ''
        }
        <button type="button" class="btn action pour" id="btn-pour" ${canPour ? '' : 'disabled'}>
          倒入出品杯
        </button>
      </div>
    `;
  }

  bindStation() {
    const e = this.engine;
    this.root.querySelector('#btn-home')?.addEventListener('click', () => {
      this.dose = null;
      this.clearModal();
      this.renderHome();
    });
    this.root.querySelector('#btn-discard')?.addEventListener('click', () => {
      const r = e.discard();
      this.sliderValue = null;
      this.pickedMatId = null;
      this.dose = null;
      this.blendProgress = 0;
      this.applyResult(r);
    });

    this.root.querySelectorAll('[data-cup]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.pulsePress(btn);
        this.applyResult(e.selectCup(btn.dataset.cup), {
          fromEl: btn,
          matId: btn.dataset.cup,
          toMixer: false,
        });
      });
    });

    this.root.querySelectorAll('[data-mat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const matId = btn.dataset.mat;
        const step = e.currentStep;
        const item = e.currentItem;
        this.pulsePress(btn);

        if (step.expected.type === 'fillIce') {
          if (matId !== step.expected.materialId) {
            this.pickedMatId = null;
            this.dose = null;
            this.applyResult({
              ok: false,
              advanced: false,
              message: `请点选${e.materialMap[step.expected.materialId]?.name || '冰块'}进行定容`,
              tone: 'error',
              feedbackKey: 'error',
            });
            return;
          }
          this.openDose({ kind: 'ice', matId });
          return;
        }

        if (step.expected.type !== 'addSequence') {
          this.applyResult({
            ok: false,
            advanced: false,
            message: '当前步骤请按左侧指引操作',
            tone: 'error',
            feedbackKey: 'error',
          });
          return;
        }

        if (item?.interaction === 'click') {
          const mat = this.config.materials.find((m) => m.id === matId);
          if (!mat || mat.interaction !== 'click') {
            this.dose = null;
            this.pickedMatId = null;
            this.applyResult(e.clickAdd(matId, step.expected.target), {
              fromEl: btn,
              matId,
              toMixer: step.expected.target !== '出品杯',
            });
            return;
          }
          this.openDose({ kind: 'portion', matId, clicks: 1 });
          return;
        }

        if (item?.interaction === 'slider') {
          if (matId !== item.materialId) {
            this.dose = null;
            this.pickedMatId = null;
            this.applyResult(e.clickAdd(matId, step.expected.target));
            return;
          }
          this.openDose({ kind: 'slider', matId });
          return;
        }

        this.pickedMatId = null;
        this.applyResult(e.clickAdd(matId, step.expected.target), {
          fromEl: btn,
          matId,
          toMixer: step.expected.target !== '出品杯',
        });
      });
    });

    this.root.querySelector('#btn-stir')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      this.root.querySelector('.vessel.mix')?.classList.add('stirring');
      setTimeout(() => this.root.querySelector('.vessel.mix')?.classList.remove('stirring'), 520);
      this.applyResult(e.stir());
    });

    this.root.querySelector('#btn-strain')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      this.applyResult(e.strain());
    });
    this.root.querySelector('#btn-heat')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      if (e.currentStep.expected.type !== 'heat') {
        this.applyResult(e.heat());
        return;
      }
      this.openDose({ kind: 'heat' });
    });

    this.root.querySelector('#btn-shake')?.addEventListener('click', (ev) => {
      if (this._fxBusy) return;
      this.pulsePress(ev.currentTarget);
      this.shakeAnimating = true;
      this.root.querySelector('.vessel.mix')?.classList.add('shaking');
      this.splashVessel('.vessel.mix');
      const r = e.shakeOnce();
      this.applyResult(r, { delayMs: prefersReducedMotion() ? 0 : 520 }).finally(() => {
        this.shakeAnimating = false;
      });
    });

    this.root.querySelector('#btn-blend')?.addEventListener('click', (ev) => {
      if (this.blending || e.blendDone) return;
      this.pulsePress(ev.currentTarget);
      this.blending = true;
      this.blendProgress = 0;
      playFeedback('blend');
      this.root.querySelector('.vessel.mix')?.classList.add('blending');
      const timer = setInterval(() => {
        this.blendProgress += 8;
        const bar = this.root.querySelector('#btn-blend .bar i');
        if (bar) bar.style.width = `${Math.min(this.blendProgress, 100)}%`;
        if (this.blendProgress % 24 === 0) this.splashVessel('.vessel.mix');
        if (this.blendProgress >= 100) {
          clearInterval(timer);
          this.blending = false;
          this.applyResult(e.startBlend());
        }
      }, 60);
    });

    this.root.querySelector('#btn-pour')?.addEventListener('click', async (ev) => {
      if (this._fxBusy || !e.canPour()) return;
      this.pulsePress(ev.currentTarget);
      if (!prefersReducedMotion()) {
        this._fxBusy = true;
        this.pouring = true;
        this.renderStation();
        await new Promise((r) => setTimeout(r, 620));
        this.pouring = false;
        this._fxBusy = false;
      }
      this.applyResult(e.pour());
    });
  }

  openDose(dose) {
    this.dose = dose;
    this.pickedMatId = dose.matId;
    if (dose.kind === 'ice') {
      const item = this.iceSliderItem(this.engine.currentStep.expected);
      if (this.sliderValue == null || this._sliderFor !== 'fill-ice') {
        this.sliderValue = item.min;
        this._sliderFor = 'fill-ice';
      }
    } else if (dose.kind === 'slider') {
      const item = this.engine.currentItem;
      if (item && (this.sliderValue == null || this._sliderFor !== dose.matId)) {
        this.sliderValue = item.min;
        this._sliderFor = dose.matId;
      }
    } else if (dose.kind === 'heat') {
      const item = this.heatSliderItem(this.engine.currentStep.expected);
      if (this.sliderValue == null || this._sliderFor !== 'heat') {
        this.sliderValue = item.min;
        this._sliderFor = 'heat';
      }
    }
    this.renderStation();
  }

  closeDose() {
    this.dose = null;
    this.pickedMatId = null;
    this.sliderValue = null;
    this._sliderFor = null;
    this.renderStation();
  }

  portionSpec(matId) {
    const mat = this.config.materials.find((m) => m.id === matId);
    const item = this.engine.currentItem;
    const recipe = item && item.materialId === matId && item.interaction === 'click' ? item : null;
    return {
      increment: recipe?.clickIncrement ?? mat?.step ?? 0.5,
      unit: recipe?.unit || mat?.unit || '',
      maxClicks: 8,
      name: shownName(matId, mat?.name || matId),
    };
  }

  doseShell(title, sub, body, photoHtml = '') {
    return `<div class="modal show" id="dose-modal" role="dialog" aria-modal="true" aria-labelledby="dose-title">
      <div class="modal-card dose">
        <div class="dose-head">
          ${photoHtml}
          <div class="dose-head-text">
            <h2 id="dose-title">${title}</h2>
            <p class="dose-sub">${sub}</p>
          </div>
        </div>
        ${body}
      </div>
    </div>`;
  }

  sliderDoseBody(item, { confirmId, confirmLabel, onTargetNote }) {
    const val = snapSliderValue(item, this.sliderValue ?? item.min);
    this.sliderValue = val;
    const onTarget = isSliderOnTarget(item, val);
    return `
      <div class="slider-readout ${onTarget ? 'on-target' : ''}">
        <span class="cur-val" id="slider-cur">${formatAmount(val, item)}</span>
        ${onTarget ? `<span class="ok-tag">${onTargetNote}</span>` : ''}
      </div>
      <div class="slider-row">
        <button type="button" class="btn tiny" id="btn-slider-dec" aria-label="减少">−</button>
        <input type="range" id="amount-slider" min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" />
        <button type="button" class="btn tiny" id="btn-slider-inc" aria-label="增加">＋</button>
      </div>
      <p class="dose-error" id="dose-error" role="alert"></p>
      <div class="modal-actions">
        <button type="button" class="btn ghost" id="dose-cancel">取消</button>
        <button type="button" class="btn action" id="${confirmId}">${confirmLabel}</button>
      </div>`;
  }

  renderDoseModal() {
    const dose = this.dose;
    if (!dose || this.engine.finished) return '';
    if (dose.kind === 'portion') {
      const spec = this.portionSpec(dose.matId);
      const clicks = Math.min(spec.maxClicks, Math.max(1, dose.clicks || 1));
      dose.clicks = clicks;
      const tool = toolFor(dose.matId);
      const photo = `<div class="dose-photo">${pictureTag(materialImage(dose.matId), {
        alt: spec.name,
        loading: 'eager',
        width: 96,
        height: 96,
      })}</div>`;
      const body = `
        <div class="dose-stepper">
          <button type="button" class="btn tiny" id="dose-dec" aria-label="减少" ${clicks <= 1 ? 'disabled' : ''}>−</button>
          <span class="dose-amount" id="dose-amount">${formatMeasure(clicks * spec.increment, spec.unit)}</span>
          <button type="button" class="btn tiny" id="dose-inc" aria-label="增加" ${clicks >= spec.maxClicks ? 'disabled' : ''}>＋</button>
        </div>
        <p class="dose-error" id="dose-error" role="alert"></p>
        <div class="modal-actions">
          <button type="button" class="btn ghost" id="dose-cancel">取消</button>
          <button type="button" class="btn action" id="dose-confirm">确认加入</button>
        </div>`;
      return this.doseShell(spec.name, `${tool.label}${tool.verb} · 每次 ${formatMeasure(spec.increment, spec.unit)}`, body, photo);
    }
    if (dose.kind === 'slider') {
      const item = this.engine.currentItem;
      if (!item || item.interaction !== 'slider') return '';
      const name = shownName(item.materialId, this.engine.materialMap[item.materialId]?.name || item.materialId);
      const photo = `<div class="dose-photo">${pictureTag(materialImage(item.materialId), {
        alt: name,
        loading: 'eager',
        width: 96,
        height: 96,
      })}</div>`;
      return this.doseShell(
        name,
        `调至 ${formatAmount(item.target, item)}`,
        this.sliderDoseBody(item, {
          confirmId: 'btn-slider-confirm',
          confirmLabel: '确认加入',
          onTargetNote: '✔ 已对准，请确认加入',
        }),
        photo
      );
    }
    if (dose.kind === 'ice') {
      const ex = this.engine.currentStep.expected;
      if (!ex || ex.type !== 'fillIce') return '';
      const item = this.iceSliderItem(ex);
      const photo = `<div class="dose-photo">${pictureTag(materialImage(ex.materialId), {
        alt: '冰块',
        loading: 'eager',
        width: 96,
        height: 96,
      })}</div>`;
      return this.doseShell(
        this.engine.materialMap[ex.materialId]?.name || '冰块',
        `液位 ${ex.fillLineCc}cc · 最高 ${item.max}cc`,
        this.sliderDoseBody(item, {
          confirmId: 'btn-fill-confirm',
          confirmLabel: `确认加${this.engine.materialMap[ex.materialId]?.name || '冰块'}`,
          onTargetNote: '✔ 已到液位线，请确认',
        }),
        photo
      );
    }
    if (dose.kind === 'heat') {
      const ex = this.engine.currentStep.expected;
      if (!ex || ex.type !== 'heat') return '';
      const item = this.heatSliderItem(ex);
      return this.doseShell(
        '蒸汽机',
        `设定加热至 ${item.target}°`,
        this.sliderDoseBody(item, {
          confirmId: 'btn-heat-confirm',
          confirmLabel: '确认加热',
          onTargetNote: '✔ 已到目标温度，请确认',
        })
      );
    }
    return '';
  }

  mountDoseModal() {
    document.getElementById('dose-modal')?.remove();
    const html = this.renderDoseModal();
    if (!html) {
      if (!document.getElementById('result-modal')) document.body.classList.remove('modal-open');
      return;
    }
    document.body.insertAdjacentHTML('beforeend', html);
    document.body.classList.add('modal-open');
    this.bindDoseModal(document.getElementById('dose-modal'));
  }

  showDoseError(message) {
    const el = document.getElementById('dose-error');
    if (el) el.textContent = message;
    playFeedback('error');
  }

  acceptDose(result, matId, toMixer) {
    if (!result.ok) {
      this.showDoseError(result.message);
      return;
    }
    const fromEl = this.root.querySelector(`[data-mat="${matId}"]`);
    this.dose = null;
    this.pickedMatId = null;
    this.sliderValue = null;
    this._sliderFor = null;
    document.getElementById('dose-modal')?.remove();
    if (!document.getElementById('result-modal')) document.body.classList.remove('modal-open');
    this.applyResult(result, {
      fromEl,
      matId,
      toMixer,
    });
  }

  bindDoseModal(modal) {
    if (!modal) return;
    const e = this.engine;
    const dose = this.dose;
    modal.querySelector('#dose-cancel')?.addEventListener('click', () => this.closeDose());
    modal.addEventListener('click', (ev) => {
      if (ev.target === modal) this.closeDose();
    });
    modal.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') this.closeDose();
    });

    if (dose?.kind === 'portion') {
      const spec = this.portionSpec(dose.matId);
      const paint = () => {
        const clicks = Math.min(spec.maxClicks, Math.max(1, dose.clicks || 1));
        dose.clicks = clicks;
        const amount = modal.querySelector('#dose-amount');
        if (amount) amount.textContent = formatMeasure(clicks * spec.increment, spec.unit);
        const dec = modal.querySelector('#dose-dec');
        const inc = modal.querySelector('#dose-inc');
        if (dec) dec.disabled = clicks <= 1;
        if (inc) inc.disabled = clicks >= spec.maxClicks;
        const err = modal.querySelector('#dose-error');
        if (err) err.textContent = '';
      };
      modal.querySelector('#dose-dec')?.addEventListener('click', (ev) => {
        this.pulsePress(ev.currentTarget);
        dose.clicks = (dose.clicks || 1) - 1;
        paint();
      });
      modal.querySelector('#dose-inc')?.addEventListener('click', (ev) => {
        this.pulsePress(ev.currentTarget);
        dose.clicks = (dose.clicks || 1) + 1;
        paint();
      });
      modal.querySelector('#dose-confirm')?.addEventListener('click', (ev) => {
        this.pulsePress(ev.currentTarget);
        const target = e.currentStep.expected?.target;
        this.acceptDose(e.confirmPortion(dose.matId, dose.clicks), dose.matId, target !== '出品杯');
      });
      return;
    }

    const fillEx = dose?.kind === 'ice' ? e.currentStep.expected : null;
    const heatEx = dose?.kind === 'heat' ? e.currentStep.expected : null;
    const sliderItem = heatEx?.type === 'heat'
      ? this.heatSliderItem(heatEx)
      : fillEx?.type === 'fillIce'
        ? this.iceSliderItem(fillEx)
        : e.currentItem?.interaction === 'slider'
          ? e.currentItem
          : null;
    const slider = modal.querySelector('#amount-slider');
    if (!slider || !sliderItem) return;

    const sync = (raw) => {
      const val = snapSliderValue(sliderItem, raw);
      this.sliderValue = val;
      const cur = modal.querySelector('#slider-cur');
      const readout = modal.querySelector('.slider-readout');
      if (cur) cur.textContent = formatAmount(val, sliderItem);
      if (readout) readout.classList.toggle('on-target', isSliderOnTarget(sliderItem, val));
      const tag = modal.querySelector('.ok-tag');
      if (isSliderOnTarget(sliderItem, val)) {
        if (!tag && readout) {
          const span = document.createElement('span');
          span.className = 'ok-tag';
          span.textContent = heatEx
            ? '✔ 已到目标温度，请确认'
            : fillEx
              ? '✔ 已到液位线，请确认'
              : '✔ 已对准，请确认加入';
          readout.appendChild(span);
        }
        modal.querySelector('#btn-slider-confirm, #btn-fill-confirm, #btn-heat-confirm')?.classList.add('ready-pulse');
      } else {
        if (tag) tag.remove();
        modal.querySelector('#btn-slider-confirm, #btn-fill-confirm, #btn-heat-confirm')?.classList.remove('ready-pulse');
      }
      const err = modal.querySelector('#dose-error');
      if (err) err.textContent = '';
    };

    slider.addEventListener('input', () => sync(slider.value));
    modal.querySelector('#btn-slider-dec')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      sync(Number(this.sliderValue) - sliderItem.step);
      slider.value = this.sliderValue;
    });
    modal.querySelector('#btn-slider-inc')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      sync(Number(this.sliderValue) + sliderItem.step);
      slider.value = this.sliderValue;
    });
    modal.querySelector('#btn-slider-confirm')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      const item = e.currentItem;
      this.acceptDose(
        e.confirmSlider(item.materialId, this.sliderValue, { auto: false }),
        item.materialId,
        e.currentStep.expected.target !== '出品杯'
      );
    });
    modal.querySelector('#btn-fill-confirm')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      this.acceptDose(e.confirmFillSlider(fillEx.materialId, this.sliderValue), fillEx.materialId, true);
    });
    modal.querySelector('#btn-heat-confirm')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      this.acceptDose(e.heat(this.sliderValue), null, true);
    });
  }

  async applyResult(result, opts = {}) {
    if (this._fxBusy && opts.fromEl) return;
    playFeedback(result.feedbackKey || (result.ok ? 'ok' : 'error'));
    if (result.advanced || result.feedbackKey === 'slider' || result.feedbackKey === 'ok') {
      if (result.ok) this.sliderValue = null;
    }
    if (result.advanced) {
      this.pickedMatId = null;
    }
    if (!result.ok) {
      const toast = this.root.querySelector('#toast');
      if (toast) {
        toast.className = `toast ${result.tone} pop`;
        toast.textContent = result.message;
      }
      this.root.querySelector('.order-rail')?.classList.add('error-flash');
      this.root.querySelector('.vessel.mix')?.classList.add('reject');
      this.engine.lastMessage = result.message;
      this.engine.lastTone = result.tone;
      setTimeout(() => this.renderStation(), 320);
      return;
    }

    if (result.ok && opts.fromEl && opts.matId && !prefersReducedMotion()) {
      this._fxBusy = true;
      await this.flyChipToVessel(opts.fromEl, opts.matId, opts.toMixer !== false);
      this.splashVessel(opts.toMixer === false ? '.vessel.serve' : '.vessel.mix');
      await new Promise((r) => setTimeout(r, 420));
      this._fxBusy = false;
    }

    if (opts.delayMs) {
      await new Promise((r) => setTimeout(r, opts.delayMs));
    }

    this.engine.lastMessage = result.message;
    this.engine.lastTone = result.tone;
    this.renderStation();
  }
}
