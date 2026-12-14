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

const PRODUCT_IMAGES = {
  G01: '/assets/products/g01.jpg',
  G02: '/assets/products/g02.jpg',
};

function materialImage(id) {
  return `/assets/materials/${id}.jpg`;
}

function productImage(levelId) {
  return PRODUCT_IMAGES[levelId] || PRODUCT_IMAGES.G01;
}

function vesselImage(kind) {
  if (kind === '雪克杯') return '/assets/vessels/shaker.jpg';
  if (kind === '冰沙杯') return '/assets/vessels/blender.jpg';
  return '/assets/vessels/serve.jpg';
}

function describeItem(item, mats) {
  const name = mats[item.materialId]?.name || item.materialId;
  if (item.interaction === 'click') {
    return `${name} · 点 ${item.clicksNeeded} 次（${item.clickIncrement}${item.unit}/次）`;
  }
  return `${name} · 滑块至 ${formatAmount(item.target, item)}（${item.step}${item.unitLabel || item.unit || ''}/格 · 第${item.gridIndex}格）`;
}

export class GameApp {
  constructor(root, config) {
    this.root = root;
    this.config = config;
    this.engine = null;
    this.blendProgress = 0;
    this.blending = false;
    this.shakeAnimating = false;
    this.sliderValue = null;
  }

  start() {
    this.renderHome();
  }

  renderHome() {
    const products = [...new Map(this.config.variants.map((v) => [v.levelId, v.productName])).entries()];
    this.root.innerHTML = `
      <div class="shell home">
        <div class="atmosphere" aria-hidden="true"></div>
        <header class="hero">
          <p class="eyebrow">茶饮实训 · 互动关卡</p>
          <h1>饮品制作小游戏</h1>
          <p class="lede">跟着配方一步步做：小料点一下加一份，液体拖滑块调用量。加错了会提醒你，做对了才往下走。</p>
        </header>
        <section class="level-grid">
          ${products
            .map(([id, name]) => {
              const sizes = this.config.variants.filter((v) => v.levelId === id);
              return `
              <article class="level-card">
                <div class="level-media">
                  <img src="${productImage(id)}" alt="${name}" loading="lazy" />
                </div>
                <div class="level-body">
                  <h2>${name}</h2>
                  <p class="level-id">${id}</p>
                  <p class="level-tip">${
                    id === 'G01' ? '关键动作：摇雪克 20 下' : '关键动作：冰沙机 1 档打碎'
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

  renderStation() {
    const e = this.engine;
    const v = e.variant;
    const mats = e.materialMap;
    const step = e.currentStep;
    const cups = this.config.materials.filter((m) => m.category === '杯具');
    const ingredients = this.config.materials.filter((m) => m.category !== '杯具' && m.inUse !== false);

    const stepList = e.machine.steps
      .map((s, i) => {
        const cls = i < e.stepIndex ? 'done' : i === e.stepIndex ? 'current' : '';
        return `<li class="${cls}"><span class="n">${i}</span>${s.stepName}</li>`;
      })
      .join('');

    const cupChoices = cups
      .map((c) => {
        const selected = e.cupId === c.id ? 'selected' : '';
        return `<button type="button" class="mat cup ${selected}" data-cup="${c.id}" style="--mat:${CUP_COLORS[c.id] || '#ccc'}">
          <span class="mat-thumb"><img src="${materialImage(c.id)}" alt="" loading="lazy" /></span>
          <b>${c.name}</b>
        </button>`;
      })
      .join('');

    const current = e.currentItem;
    const matChoices = ingredients
      .map((m) => {
        const done =
          e.baseAdded.some((x) => x.materialId === m.id) ||
          e.mixAdded.some((x) => x.materialId === m.id) ||
          (m.id === 'M45' && e.iceFilled);
        const active = current?.materialId === m.id;
        return `<button type="button" class="mat ${done ? 'used' : ''} ${active ? 'active' : ''}" data-mat="${m.id}" style="--mat:${MAT_COLORS[m.id] || '#ddd'}">
          <span class="mat-thumb"><img src="${materialImage(m.id)}" alt="" loading="lazy" /></span>
          <b>${m.name}${done ? ' ✔' : ''}</b><small>${m.interaction === 'slider' ? '滑块' : m.category}</small>
        </button>`;
      })
      .join('');

    const baseLayers = e.baseAdded
      .map((x) => `<div class="layer" style="--c:${MAT_COLORS[x.materialId]}">${mats[x.materialId]?.name}</div>`)
      .join('');
    const mixLayers = e.mixAdded
      .map((x) => {
        const label =
          x.interaction === 'slider'
            ? `${mats[x.materialId]?.name} ${x.amount}${x.unit || ''}`
            : mats[x.materialId]?.name;
        return `<div class="layer" style="--c:${MAT_COLORS[x.materialId]}">${label} ✔</div>`;
      })
      .join('');

    this.root.innerHTML = `
      <div class="shell station">
        <div class="atmosphere" aria-hidden="true"></div>
        <header class="topbar">
          <button type="button" class="btn ghost" id="btn-home">返回选关</button>
          <div class="title-block">
            <h1>${v.productName}</h1>
            <p>${v.levelId} · ${v.size} · 默认${v.defaultSweetness}</p>
          </div>
          <button type="button" class="btn ghost danger" id="btn-discard">丢弃重做</button>
        </header>

        <ol class="steps">${stepList}</ol>

        <div class="workspace">
          <aside class="panel shelf">
            <h3>杯子选择区</h3>
            <div class="mat-grid cups">${cupChoices}</div>
            <h3>物料陈列</h3>
            <div class="mat-grid">${matChoices}</div>
          </aside>

          <main class="panel bench">
            <div class="toast ${e.lastTone}" id="toast">${e.lastMessage || step.correctAction}</div>

            <div class="bench-row">
              <div class="vessel serve ${e.cupId ? 'has-cup' : ''}">
                <div class="vessel-label">出品杯</div>
                <div class="cup-visual" style="--cup:${CUP_COLORS[e.cupId] || '#bcd'}">
                  <img class="vessel-photo" src="${vesselImage('serve')}" alt="出品杯" />
                  <div class="fill-stage">
                    <div class="fill">${baseLayers}${e.poured ? mixLayers : ''}</div>
                  </div>
                </div>
              </div>

              <div class="vessel mix ${e.shakeAnimating ? 'shaking' : ''} ${this.blending ? 'blending' : ''}">
                <div class="vessel-label">${v.mixContainer}</div>
                <div class="shaker-visual">
                  <img class="vessel-photo" src="${vesselImage(v.mixContainer)}" alt="${v.mixContainer}" />
                  <div class="fill-stage">
                    <div class="fill">${!e.poured ? mixLayers : ''}${e.iceFilled && !e.poured ? `<div class="ice">❄ 液位 ${v.fillLineCc}cc</div>` : ''}</div>
                    <div class="fill-line" data-cc="${v.fillLineCc}"></div>
                  </div>
                </div>
              </div>
            </div>

            ${this.renderCurrentPanel(step, mats)}
            ${this.renderActionPanel(step, v)}

            <div class="hint-box">
              <strong>当前步骤：${step.stepName}</strong>
              <p>${step.correctAction}</p>
              <p class="muted">${this.describeExpected(step, mats)}</p>
            </div>
          </main>
        </div>

        ${
          e.finished
            ? `<div class="modal show" id="result-modal" role="dialog" aria-modal="true">
          <div class="modal-card">
            <h2>制作正确</h2>
            <div class="finish-art" style="--accent:${CUP_COLORS[e.cupId] || '#9fd6e8'}">
              <div class="finish-cup"></div>
              <p>${v.finishImage}</p>
            </div>
            <p>${v.productName} · ${v.size}</p>
            <div class="modal-actions">
              <button type="button" class="btn primary" id="btn-again">再做一杯</button>
              <button type="button" class="btn ghost" id="btn-back">返回选关</button>
            </div>
          </div>
        </div>`
            : ''
        }
      </div>
    `;

    this.bindStation();
  }

  describeExpected(step, mats) {
    const ex = step.expected;
    if (ex.type === 'selectCup') return `正确杯子：${mats[ex.cupId]?.name}`;
    if (ex.type === 'addSequence') {
      return ex.items.map((it, i) => `${i + 1}. ${describeItem(it, mats)}`).join(' → ');
    }
    if (ex.type === 'fillIce') return `加冰块至 ${ex.fillLineCc}cc 液位线`;
    if (ex.type === 'shake') return `点击摇雪克，累计 ${ex.count} 下`;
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
        let detail = '';
        if (it.interaction === 'click') {
          const n = cur ? e.clickCount : done ? it.clicksNeeded : 0;
          detail = `${n}/${it.clicksNeeded} 次`;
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

    if (item.interaction === 'click') {
      return `
        <div class="interact-panel">
          <h3>当前：${name}（点选）</h3>
          <ul class="item-check">${checklist}</ul>
          <p class="progress-line">已加 <strong>${e.clickCount}</strong> / 需 ${item.clicksNeeded} 次
            （每次 +${item.clickIncrement}${item.unit}）</p>
          <button type="button" class="btn action" id="btn-click-add" data-mat="${item.materialId}">
            点一下加入（夹子/勺）
          </button>
        </div>`;
    }

    // slider
    if (this.sliderValue == null || this._sliderFor !== item.materialId) {
      this.sliderValue = item.min;
      this._sliderFor = item.materialId;
    }
    const val = snapSliderValue(item, this.sliderValue);
    this.sliderValue = val;
    const onTarget = isSliderOnTarget(item, val);
    const need = formatAmount(item.target, item);

    return `
      <div class="interact-panel slider-panel">
        <h3>当前：${name}（滑块）</h3>
        <ul class="item-check">${checklist}</ul>
        <div class="slider-readout ${onTarget ? 'on-target' : ''}">
          <span class="cur-val" id="slider-cur">${formatAmount(val, item)}</span>
          <span class="need-val">需 ${need}</span>
          ${onTarget ? '<span class="ok-tag">✔ 已对准，请点确认加入</span>' : ''}
        </div>
        <div class="slider-row">
          <button type="button" class="btn tiny" id="btn-slider-dec" aria-label="减一格">−</button>
          <input type="range" id="amount-slider"
            min="${item.min}" max="${item.max}" step="${item.step}" value="${val}" />
          <button type="button" class="btn tiny" id="btn-slider-inc" aria-label="加一格">＋</button>
        </div>
        <button type="button" class="btn action" id="btn-slider-confirm" data-mat="${item.materialId}">
          确认加入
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
            ? `<button type="button" class="btn action shake" id="btn-shake">摇雪克 <em>${e.shakeCount}/${variant.action.count}</em></button>`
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
          倒入杯中
        </button>
      </div>
    `;
  }

  bindStation() {
    const e = this.engine;
    this.root.querySelector('#btn-home')?.addEventListener('click', () => this.renderHome());
    this.root.querySelector('#btn-back')?.addEventListener('click', () => this.renderHome());
    this.root.querySelector('#btn-again')?.addEventListener('click', () => {
      e.reset();
      this.sliderValue = null;
      this.blendProgress = 0;
      this.renderStation();
    });
    this.root.querySelector('#btn-discard')?.addEventListener('click', () => {
      const r = e.discard();
      this.sliderValue = null;
      this.blendProgress = 0;
      this.applyResult(r);
    });

    this.root.querySelectorAll('[data-cup]').forEach((btn) => {
      btn.addEventListener('click', () => this.applyResult(e.selectCup(btn.dataset.cup)));
    });

    this.root.querySelectorAll('[data-mat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const matId = btn.dataset.mat;
        const step = e.currentStep;
        const item = e.currentItem;

        if (step.expected.type === 'fillIce' && matId === 'M45') {
          this.applyResult(e.addIce(step.expected.target));
          return;
        }

        if (step.expected.type !== 'addSequence') {
          this.applyResult({
            ok: false,
            advanced: false,
            message: '当前步骤不能添加该物料',
            tone: 'error',
            feedbackKey: 'error',
          });
          return;
        }

        if (item?.interaction === 'click' && matId === item.materialId) {
          this.applyResult(e.clickAdd(matId, step.expected.target));
          return;
        }

        if (item?.interaction === 'slider') {
          if (matId !== item.materialId) {
            this.applyResult(e.clickAdd(matId, step.expected.target));
            return;
          }
          // 已是当前滑块物料，聚焦面板即可
          this.root.querySelector('#amount-slider')?.focus();
          return;
        }

        this.applyResult(e.clickAdd(matId, step.expected.target));
      });
    });

    this.root.querySelector('#btn-click-add')?.addEventListener('click', (ev) => {
      const matId = ev.currentTarget.dataset.mat;
      this.applyResult(e.clickAdd(matId, e.currentStep.expected.target));
    });

    this.root.querySelector('#btn-stir')?.addEventListener('click', () => {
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
            span.textContent = '✔ 已对准，请点确认加入';
            readout.appendChild(span);
          }
        } else if (tag) {
          tag.remove();
        }
      };

      slider.addEventListener('input', () => sync(slider.value));
      this.root.querySelector('#btn-slider-dec')?.addEventListener('click', () => {
        sync(Number(this.sliderValue) - item.step);
        slider.value = this.sliderValue;
      });
      this.root.querySelector('#btn-slider-inc')?.addEventListener('click', () => {
        sync(Number(this.sliderValue) + item.step);
        slider.value = this.sliderValue;
      });
      this.root.querySelector('#btn-slider-confirm')?.addEventListener('click', () => {
        this.applyResult(e.confirmSlider(item.materialId, this.sliderValue, { auto: false }));
      });
    }

    this.root.querySelector('#btn-shake')?.addEventListener('click', () => {
      this.shakeAnimating = true;
      const r = e.shakeOnce();
      this.applyResult(r);
      setTimeout(() => {
        this.shakeAnimating = false;
        if (!e.finished) this.renderStation();
      }, 280);
    });

    this.root.querySelector('#btn-blend')?.addEventListener('click', () => {
      if (this.blending || e.blendDone) return;
      this.blending = true;
      this.blendProgress = 0;
      playFeedback('blend');
      const timer = setInterval(() => {
        this.blendProgress += 8;
        const bar = this.root.querySelector('#btn-blend .bar i');
        if (bar) bar.style.width = `${Math.min(this.blendProgress, 100)}%`;
        if (this.blendProgress >= 100) {
          clearInterval(timer);
          this.blending = false;
          this.applyResult(e.startBlend());
        }
      }, 60);
    });

    this.root.querySelector('#btn-pour')?.addEventListener('click', () => {
      this.applyResult(e.pour());
    });
  }

  applyResult(result) {
    playFeedback(result.feedbackKey || (result.ok ? 'ok' : 'error'));
    if (result.advanced || result.feedbackKey === 'slider' || result.feedbackKey === 'ok') {
      // 完成一项后重置滑块
      if (result.ok) this.sliderValue = null;
    }
    if (!result.ok) {
      const toast = this.root.querySelector('#toast');
      if (toast) {
        toast.className = `toast ${result.tone} pop`;
        toast.textContent = result.message;
      }
      this.root.querySelector('.bench')?.classList.add('error-flash');
      this.engine.lastMessage = result.message;
      this.engine.lastTone = result.tone;
      setTimeout(() => this.renderStation(), 280);
      return;
    }
    this.engine.lastMessage = result.message;
    this.engine.lastTone = result.tone;
    this.renderStation();
  }
}
