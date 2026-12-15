import {
  DrinkGameEngine,
  formatAmount,
  isSliderOnTarget,
  snapSliderValue,
} from './engine.js';
import { playFeedback } from './audio.js';

const CUP_COLORS = {
  M46: '#9fd6e8',
  M47: '#f2c97d',
  M48: '#d4a5ff',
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
};

/** 门店器具：舀取/夹取配套工具 */
const TOOL_MAP = {
  M02: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M05: { id: 'tongs', label: '夹子', verb: '夹取' },
  M09: { id: 'slotted', label: '漏勺', verb: '舀取' },
  M23: { id: 'round', label: '圆勺', verb: '舀取' },
  M31: { id: 'jigger', label: '盎司杯', verb: '量取' },
  M32: { id: 'jigger', label: '量杯', verb: '量取' },
  M34: { id: 'jigger', label: '量杯', verb: '量取' },
  M35: { id: 'jigger', label: '量杯', verb: '量取' },
  M44: { id: 'jigger', label: '量杯', verb: '量取' },
  M45: { id: 'ice', label: '冰铲', verb: '铲取' },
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
};

function materialImage(id) {
  return assetPair(`assets/materials/${id}`);
}

function productImage(levelId) {
  return PRODUCT_IMAGES[levelId] || PRODUCT_IMAGES.G01;
}

function vesselImage(kind) {
  if (kind === '雪克杯') return assetPair('assets/vessels/shaker');
  if (kind === '冰沙杯') return assetPair('assets/vessels/blender');
  return assetPair('assets/vessels/serve');
}

function toolImage(toolId) {
  return assetPair(`assets/tools/${toolId}`);
}

function toolFor(matId) {
  return TOOL_MAP[matId] || { id: 'slotted', label: '工具', verb: '取用' };
}

function pictureTag(pair, { alt = '', className = '', loading = 'lazy', fetchpriority } = {}) {
  const attrs = [
    className ? `class="${className}"` : '',
    `src="${pair.jpg}"`,
    `alt="${alt}"`,
    loading ? `loading="${loading}"` : '',
    'decoding="async"',
    fetchpriority ? `fetchpriority="${fetchpriority}"` : '',
  ]
    .filter(Boolean)
    .join(' ');
  return `<picture>
      <source srcset="${pair.webp}" type="image/webp" />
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
    this._fxBusy = false;
  }

  start() {
    this.clearModal();
    this.renderHome();
  }

  clearModal() {
    document.body.classList.remove('modal-open');
    document.getElementById('result-modal')?.remove();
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

  renderHome() {
    this.clearModal();
    this.ensureProductPreloads();
    const products = [...new Map(this.config.variants.map((v) => [v.levelId, v.productName])).entries()];
    this.root.innerHTML = `
      <div class="shell home">
        <div class="atmosphere" aria-hidden="true"></div>
        <header class="hero">
          <p class="eyebrow">茶饮实训 · 门店操作台</p>
          <h1>饮品制作小游戏</h1>
          <p class="lede">模拟门店台面实操：用配套工具舀取/夹取小料，液体拖滑块（糖每格 0.25），摇雪克点一下即摇满 20 下。</p>
        </header>
        <section class="level-grid">
          ${products
            .map(([id, name]) => {
              const sizes = this.config.variants.filter((v) => v.levelId === id);
              return `
              <article class="level-card">
                <div class="level-media">
                  ${pictureTag(productImage(id), {
                    alt: name,
                    loading: 'eager',
                    fetchpriority: 'high',
                  })}
                </div>
                <div class="level-body">
                  <h2>${name}</h2>
                  <p class="level-id">${id}</p>
                  <p class="level-tip">${
                    id === 'G01' ? '关键动作：点一下摇雪克 = 20 下' : '关键动作：冰沙机 1 档打碎'
                  }</p>
                  <div class="size-row">
                    ${sizes
                      .map(
                        (s) => `
                      <button type="button" class="btn size-btn" data-level="${id}" data-size="${s.size}">
                        ${s.size}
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
      </div>
    `;
    this.root.querySelectorAll('.size-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.engine = new DrinkGameEngine(this.config, btn.dataset.level, btn.dataset.size);
        this.sliderValue = null;
        this.blendProgress = 0;
        this.renderStation();
      });
    });
  }

  renderBin(m, { done, active, expected }) {
    const tool = toolFor(m.id);
    const kind = m.interaction === 'slider' ? 'liquid' : m.category === '加冰' ? 'ice' : 'solid';
    return `
      <button type="button"
        class="bin ${kind} ${done ? 'used' : ''} ${active ? 'active' : ''} ${expected ? 'expected' : ''}"
        data-mat="${m.id}"
        style="--mat:${MAT_COLORS[m.id] || '#ddd'}">
        <span class="bin-tray">
          ${pictureTag(materialImage(m.id), { alt: m.name, loading: 'lazy' })}
          <span class="bin-tool" title="${tool.label}">
            ${pictureTag(toolImage(tool.id), { alt: tool.label, loading: 'lazy' })}
          </span>
        </span>
        <span class="bin-name">${m.name}${done ? ' ✔' : ''}</span>
        <span class="bin-meta">${tool.verb} · ${tool.label}${m.interaction === 'slider' ? ' · 滑块' : ''}</span>
      </button>`;
  }

  renderStation() {
    const e = this.engine;
    const v = e.variant;
    const mats = e.materialMap;
    const step = e.currentStep;
    const cups = this.config.materials.filter((m) => m.category === '杯具');
    const solids = this.config.materials.filter(
      (m) => m.inUse !== false && (m.category === '冷藏小料' || m.category === '常温小料')
    );
    const liquids = this.config.materials.filter((m) => m.inUse !== false && m.category === '液体类');
    const ices = this.config.materials.filter((m) => m.inUse !== false && m.category === '加冰');

    const current = e.currentItem;
    const isDone = (id) =>
      e.baseAdded.some((x) => x.materialId === id) ||
      e.mixAdded.some((x) => x.materialId === id) ||
      (id === 'M45' && e.iceFilled);

    const cupBins = cups
      .map((c) => {
        const selected = e.cupId === c.id ? 'selected' : '';
        const expected = step.expected.type === 'selectCup' && step.expected.cupId === c.id;
        return `
          <button type="button" class="bin cup ${selected} ${expected ? 'expected' : ''}" data-cup="${c.id}" style="--mat:${CUP_COLORS[c.id] || '#ccc'}">
            <span class="bin-tray">${pictureTag(materialImage(c.id), { alt: c.name, loading: 'lazy' })}</span>
            <span class="bin-name">${c.name}</span>
            <span class="bin-meta">取杯贴标</span>
          </button>`;
      })
      .join('');

    const solidBins = solids
      .map((m) =>
        this.renderBin(m, {
          done: isDone(m.id),
          active: current?.materialId === m.id,
          expected: current?.materialId === m.id,
        })
      )
      .join('');

    const liquidBins = liquids
      .map((m) =>
        this.renderBin(m, {
          done: isDone(m.id),
          active: current?.materialId === m.id,
          expected: current?.materialId === m.id,
        })
      )
      .join('');

    const iceBins = ices
      .map((m) =>
        this.renderBin(m, {
          done: isDone(m.id),
          active: step.expected.type === 'fillIce',
          expected: step.expected.type === 'fillIce',
        })
      )
      .join('');

    const baseLayers = e.baseAdded
      .map(
        (x, i) =>
          `<div class="layer" style="--c:${MAT_COLORS[x.materialId]};--i:${i}">${mats[x.materialId]?.name}</div>`
      )
      .join('');
    const mixLayers = e.mixAdded
      .map((x, i) => {
        const label =
          x.interaction === 'slider'
            ? `${mats[x.materialId]?.name} ${x.amount}${x.unit || ''}`
            : mats[x.materialId]?.name;
        return `<div class="layer" style="--c:${MAT_COLORS[x.materialId]};--i:${i}">${label}</div>`;
      })
      .join('');

    const stepHint = this.describeExpected(step, mats);
    const guide =
      step.expected.type === 'selectCup'
        ? '先在台面选取正确杯子并贴杯'
        : step.expected.type === 'addSequence'
          ? current
            ? `用${toolFor(current.materialId).label}${toolFor(current.materialId).verb}：${mats[current.materialId]?.name}`
            : step.expected.requireStir && !e.stirDone
              ? '物料已齐，请搅拌均匀'
              : '本步物料已完成'
          : step.expected.type === 'fillIce'
            ? '用冰铲加冰至液位线'
            : step.expected.type === 'shake'
              ? `点一下雪克杯 = 摇满 ${step.expected.count} 下`
              : step.expected.type === 'blend'
                ? '启动冰沙机 1 档打碎'
                : '将雪克/冰沙内容倒入出品杯';

    this.root.innerHTML = `
      <div class="shell station store">
        <div class="fx-layer" id="fx-layer" aria-hidden="true"></div>

        <div class="store-layout">
          <aside class="order-rail">
            <button type="button" class="btn ghost rail-btn" id="btn-home">返回选关</button>
            <div class="order-card">
              <p class="order-kicker">${v.levelId} · ${v.size}</p>
              <h1>${v.productName}</h1>
              <p class="order-sub">默认${v.defaultSweetness}</p>
            </div>
            <button type="button" class="btn danger-solid" id="btn-discard">丢弃本杯重做</button>

            <ol class="steps compact">${e.machine.steps
              .map((s, i) => {
                const cls = i < e.stepIndex ? 'done' : i === e.stepIndex ? 'current' : '';
                return `<li class="${cls}"><span class="n">${i + 1}</span>${s.stepName}</li>`;
              })
              .join('')}</ol>

            <div class="toast ${e.lastTone}" id="toast">${e.lastMessage || guide}</div>
            <div class="guide-box">
              <strong>当前：${step.stepName}</strong>
              <p>${guide}</p>
              <p class="muted">${stepHint}</p>
            </div>

            <div class="rail-vessels">
              <div class="vessel serve ${e.cupId ? 'has-cup' : ''} ${this.pouring ? 'receiving' : ''}">
                <div class="vessel-label">出品杯</div>
                <div class="cup-visual" style="--cup:${CUP_COLORS[e.cupId] || '#bcd'}">
                  ${pictureTag(vesselImage('serve'), {
                    alt: '出品杯',
                    className: 'vessel-photo',
                    loading: 'eager',
                  })}
                  <div class="fill-stage"><div class="fill">${baseLayers}${e.poured ? mixLayers : ''}</div></div>
                  <div class="splash" aria-hidden="true"></div>
                </div>
              </div>
              <div class="vessel mix ${e.shakeAnimating ? 'shaking' : ''} ${this.blending ? 'blending' : ''} ${this.pouring ? 'pouring' : ''}">
                <div class="vessel-label">${v.mixContainer}</div>
                <div class="shaker-visual">
                  ${pictureTag(vesselImage(v.mixContainer), {
                    alt: v.mixContainer,
                    className: 'vessel-photo',
                    loading: 'eager',
                  })}
                  <div class="fill-stage">
                    <div class="fill">${!e.poured ? mixLayers : ''}${e.iceFilled && !e.poured ? `<div class="ice">❄ ${v.fillLineCc}cc</div>` : ''}</div>
                    <div class="fill-line" data-cc="${v.fillLineCc}"></div>
                  </div>
                  <div class="pour-stream" aria-hidden="true"></div>
                  <div class="splash" aria-hidden="true"></div>
                </div>
              </div>
            </div>

            ${this.renderCurrentPanel(step, mats)}
            ${this.renderActionPanel(step, v)}
          </aside>

          <section class="counter" aria-label="门店操作台">
            <div class="counter-head">
              <h2>操作台</h2>
              <p>点击料槽，使用配套工具完成舀取 / 夹取 / 量取</p>
            </div>

            <div class="counter-deck">
              <div class="bin-section">
                <h3>杯具区</h3>
                <div class="bin-grid cups">${cupBins}</div>
              </div>
              <div class="bin-section">
                <h3>小料区 · 漏勺 / 圆勺 / 夹子</h3>
                <div class="bin-grid solids">${solidBins}</div>
              </div>
              <div class="bin-section">
                <h3>液体区 · 量杯 / 滑块（糖 0.25/格）</h3>
                <div class="bin-grid liquids">${liquidBins}</div>
              </div>
              <div class="bin-section">
                <h3>定容区 · 冰铲</h3>
                <div class="bin-grid ice">${iceBins}</div>
              </div>
            </div>
          </section>
        </div>
      </div>
    `;

    this.bindStation();
    this.root.querySelector('.steps li.current')?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      inline: 'center',
      block: 'nearest',
    });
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
    const dy = b.top + b.height * 0.55 - (a.top + a.height / 2);

    requestAnimationFrame(() => {
      scoop.style.transform = `translate(${dx}px, ${dy}px) rotate(-18deg) scale(0.85)`;
      scoop.style.opacity = '0.2';
    });

    return new Promise((resolve) => {
      setTimeout(() => {
        scoop.remove();
        fromEl.classList.remove('scooping');
        target.classList.add('catch');
        this.burstAt(b.left + b.width / 2, b.top + b.height * 0.55, MAT_COLORS[matId] || '#e2a35a');
        setTimeout(() => target.classList.remove('catch'), 380);
        resolve();
      }, 520);
    });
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
    if (ex.type === 'fillIce') return `用冰铲加冰至 ${ex.fillLineCc}cc 液位线`;
    if (ex.type === 'shake') return `点一下雪克 = 摇满 ${ex.count} 下`;
    if (ex.type === 'blend') return `启动冰沙机 ${ex.gear} 档打碎`;
    if (ex.type === 'pour') return `将 ${ex.from} 倒入 ${ex.to}`;
    return '';
  }

  renderCurrentPanel(step, mats) {
    const e = this.engine;
    if (step.expected.type !== 'addSequence') return '';

    const items = step.expected.items;
    const checklist = items
      .map((it, i) => {
        const done = i < e.itemIndex;
        const cur = i === e.itemIndex;
        const name = mats[it.materialId]?.name;
        const tool = toolFor(it.materialId);
        let detail = '';
        if (it.interaction === 'click') {
          const n = cur ? e.clickCount : done ? it.clicksNeeded : 0;
          detail = `${tool.label} ${n}/${it.clicksNeeded}`;
        } else {
          detail = done ? `${formatAmount(it.target, it)} ✔` : `需 ${formatAmount(it.target, it)}`;
        }
        return `<li class="${done ? 'done' : ''} ${cur ? 'cur' : ''}">${done ? '✔ ' : cur ? '▸ ' : ''}${name}<span>${detail}</span></li>`;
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

    const name = mats[item.materialId]?.name || item.materialId;
    const tool = toolFor(item.materialId);

    if (item.interaction === 'click') {
      return `
        <div class="interact-panel">
          <h3>${tool.verb}${name}</h3>
          <ul class="item-check">${checklist}</ul>
          <p class="progress-line">用<strong>${tool.label}</strong> · 已 ${e.clickCount}/${item.clicksNeeded} 次
            （每次 +${item.clickIncrement}${item.unit}）</p>
          <button type="button" class="btn action" id="btn-click-add" data-mat="${item.materialId}">
            ${tool.verb}一次
          </button>
        </div>`;
    }

    if (this.sliderValue == null || this._sliderFor !== item.materialId) {
      this.sliderValue = item.min;
      this._sliderFor = item.materialId;
    }
    const val = snapSliderValue(item, this.sliderValue);
    this.sliderValue = val;
    const onTarget = isSliderOnTarget(item, val);
    const need = formatAmount(item.target, item);
    const isSugar = item.materialId === 'M31';

    return `
      <div class="interact-panel slider-panel ${isSugar ? 'sugar' : ''}">
        <h3>${isSugar ? '糖浆量取' : name}（每格 ${item.step}${item.unitLabel || ''}）</h3>
        <ul class="item-check">${checklist}</ul>
        <div class="slider-readout ${onTarget ? 'on-target' : ''}">
          <span class="cur-val" id="slider-cur">${formatAmount(val, item)}</span>
          <span class="need-val">目标 ${need}</span>
          ${onTarget ? '<span class="ok-tag">✔ 已对准，请确认加入</span>' : ''}
        </div>
        <div class="slider-row">
          <button type="button" class="btn tiny" id="btn-slider-dec">−${item.step}</button>
          <input type="range" id="amount-slider"
            min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" />
          <button type="button" class="btn tiny" id="btn-slider-inc">+${item.step}</button>
        </div>
        <button type="button" class="btn action" id="btn-slider-confirm" data-mat="${item.materialId}">
          确认量取加入
        </button>
      </div>`;
  }

  renderActionPanel(step, variant) {
    const e = this.engine;
    const canShake = step.expected.type === 'shake';
    const canBlend = step.expected.type === 'blend';
    const canPour = step.expected.type === 'pour' && e.canPour();

    return `
      <div class="actions">
        ${
          canShake
            ? `<button type="button" class="btn action shake" id="btn-shake">摇雪克一键 ${variant.action.count} 下</button>`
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
        <button type="button" class="btn action pour" id="btn-pour" ${canPour ? '' : 'disabled'}>
          倒入出品杯
        </button>
      </div>
    `;
  }

  bindStation() {
    const e = this.engine;
    this.root.querySelector('#btn-home')?.addEventListener('click', () => {
      this.clearModal();
      this.renderHome();
    });
    this.root.querySelector('#btn-discard')?.addEventListener('click', () => {
      const r = e.discard();
      this.sliderValue = null;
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

        if (step.expected.type === 'fillIce' && matId === 'M45') {
          this.applyResult(e.addIce(step.expected.target), { fromEl: btn, matId, toMixer: true });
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

        if (item?.interaction === 'click' && matId === item.materialId) {
          this.applyResult(e.clickAdd(matId, step.expected.target), {
            fromEl: btn,
            matId,
            toMixer: step.expected.target !== '出品杯',
          });
          return;
        }

        if (item?.interaction === 'slider') {
          if (matId !== item.materialId) {
            this.applyResult(e.clickAdd(matId, step.expected.target));
            return;
          }
          this.root.querySelector('.slider-panel')?.classList.add('nudge');
          setTimeout(() => this.root.querySelector('.slider-panel')?.classList.remove('nudge'), 320);
          this.root.querySelector('#amount-slider')?.focus();
          return;
        }

        this.applyResult(e.clickAdd(matId, step.expected.target), {
          fromEl: btn,
          matId,
          toMixer: step.expected.target !== '出品杯',
        });
      });
    });

    this.root.querySelector('#btn-click-add')?.addEventListener('click', (ev) => {
      const matId = ev.currentTarget.dataset.mat;
      this.pulsePress(ev.currentTarget);
      const shelfBtn = this.root.querySelector(`[data-mat="${matId}"]`);
      this.applyResult(e.clickAdd(matId, e.currentStep.expected.target), {
        fromEl: shelfBtn || ev.currentTarget,
        matId,
        toMixer: e.currentStep.expected.target !== '出品杯',
      });
    });

    this.root.querySelector('#btn-stir')?.addEventListener('click', (ev) => {
      this.pulsePress(ev.currentTarget);
      this.root.querySelector('.vessel.mix')?.classList.add('stirring');
      setTimeout(() => this.root.querySelector('.vessel.mix')?.classList.remove('stirring'), 520);
      this.applyResult(e.stir());
    });

    const slider = this.root.querySelector('#amount-slider');
    const item = e.currentItem;
    if (slider && item?.interaction === 'slider') {
      const sync = (raw) => {
        const val = snapSliderValue(item, raw);
        this.sliderValue = val;
        const cur = this.root.querySelector('#slider-cur');
        const readout = this.root.querySelector('.slider-readout');
        if (cur) cur.textContent = formatAmount(val, item);
        if (readout) readout.classList.toggle('on-target', isSliderOnTarget(item, val));
        const tag = this.root.querySelector('.ok-tag');
        if (isSliderOnTarget(item, val)) {
          if (!tag && readout) {
            const span = document.createElement('span');
            span.className = 'ok-tag';
            span.textContent = '✔ 已对准，请确认加入';
            readout.appendChild(span);
          }
          this.root.querySelector('#btn-slider-confirm')?.classList.add('ready-pulse');
        } else {
          if (tag) tag.remove();
          this.root.querySelector('#btn-slider-confirm')?.classList.remove('ready-pulse');
        }
      };

      slider.addEventListener('input', () => sync(slider.value));
      this.root.querySelector('#btn-slider-dec')?.addEventListener('click', (ev) => {
        this.pulsePress(ev.currentTarget);
        sync(Number(this.sliderValue) - item.step);
        slider.value = this.sliderValue;
      });
      this.root.querySelector('#btn-slider-inc')?.addEventListener('click', (ev) => {
        this.pulsePress(ev.currentTarget);
        sync(Number(this.sliderValue) + item.step);
        slider.value = this.sliderValue;
      });
      this.root.querySelector('#btn-slider-confirm')?.addEventListener('click', (ev) => {
        this.pulsePress(ev.currentTarget);
        const shelfBtn = this.root.querySelector(`[data-mat="${item.materialId}"]`);
        this.applyResult(e.confirmSlider(item.materialId, this.sliderValue, { auto: false }), {
          fromEl: shelfBtn || ev.currentTarget,
          matId: item.materialId,
          toMixer: e.currentStep.expected.target !== '出品杯',
        });
      });
    }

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

  async applyResult(result, opts = {}) {
    if (this._fxBusy && opts.fromEl) return;
    playFeedback(result.feedbackKey || (result.ok ? 'ok' : 'error'));
    if (result.advanced || result.feedbackKey === 'slider' || result.feedbackKey === 'ok') {
      if (result.ok) this.sliderValue = null;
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
