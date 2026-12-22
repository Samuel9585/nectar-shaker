/**
 * V3 状态机：点选计次 + 液体滑块精确判定。
 */

export function createMaterialMap(materials) {
  return Object.fromEntries(materials.map((m) => [m.id, m]));
}

export function findVariant(config, levelId, size) {
  return config.variants.find((v) => v.levelId === levelId && v.size === size);
}

export function findStepMachine(config, levelId, size) {
  return config.stepMachines.find((s) => s.levelId === levelId && s.size === size);
}

export function formatAmount(value, item) {
  const unit = item.unitLabel || item.unit || '';
  return formatMeasure(value, unit);
}

export function formatMeasure(value, unit = '') {
  const n = Math.round(Number(value) * 1000) / 1000;
  return `${Number.isInteger(n) ? String(n) : String(n)}${unit}`;
}

export function isSliderOnTarget(item, value) {
  const tol = (item.toleranceSteps ?? 0) * item.step;
  return Math.abs(Number(value) - Number(item.target)) <= tol + 1e-9;
}

export function snapSliderValue(item, raw) {
  const min = item.min;
  const max = item.max;
  const step = item.step;
  const clamped = Math.min(max, Math.max(min, Number(raw)));
  const steps = Math.round((clamped - min) / step);
  return Number((min + steps * step).toFixed(4));
}

export class DrinkGameEngine {
  constructor(config, levelId, size) {
    this.config = config;
    this.materialMap = createMaterialMap(config.materials);
    this.reset(levelId, size);
  }

  reset(levelId = this.levelId, size = this.size) {
    this.levelId = levelId;
    this.size = size;
    this.variant = findVariant(this.config, levelId, size);
    this.machine = findStepMachine(this.config, levelId, size);
    if (!this.variant || !this.machine) {
      throw new Error(`未找到关卡: ${levelId} / ${size}`);
    }

    this.stepIndex = 0;
    this.cupId = null;
    this.baseAdded = [];
    this.mixAdded = [];
    this.itemIndex = 0;
    this.clickCount = 0;
    this.stirDone = false;
    this.iceFilled = false;
    this.shakeCount = 0;
    this.blendDone = false;
    this.strainDone = false;
    this.heatDone = false;
    this.poured = false;
    this.finished = false;
    this.success = false;
    this.lastMessage = '';
    this.lastTone = 'info';
    this.history = [];
  }

  get currentStep() {
    return this.machine.steps[this.stepIndex];
  }

  get sequenceList() {
    const step = this.currentStep;
    if (step?.expected?.type !== 'addSequence') return null;
    return step.expected.target === '出品杯' ? this.baseAdded : this.mixAdded;
  }

  get currentItem() {
    const step = this.currentStep;
    if (step?.expected?.type !== 'addSequence') return null;
    return step.expected.items[this.itemIndex] || null;
  }

  get sequenceDone() {
    const step = this.currentStep;
    if (step?.expected?.type !== 'addSequence') return false;
    return this.itemIndex >= step.expected.items.length;
  }

  canPour() {
    const action = this.variant.action;
    if (action.type === 'shake') {
      if (this.shakeCount < action.count) return false;
      return !action.strain || this.strainDone;
    }
    if (action.type === 'blend') return this.blendDone;
    if (action.type === 'heat') return this.heatDone;
    return false;
  }

  selectCup(cupId) {
    const step = this.currentStep;
    if (step.expected.type !== 'selectCup') {
      return this._fail('当前步骤不是选杯');
    }
    if (cupId !== step.expected.cupId) {
      const name = this.materialMap[step.expected.cupId]?.name || step.expected.cupId;
      return this._fail(`杯子选错，请取${name}`, 'error');
    }
    this.cupId = cupId;
    this.itemIndex = 0;
    this.clickCount = 0;
    return this._advance('贴杯完成，开始加杯底底料', 'success');
  }

  /** 点选类：每点 +1 最低单位 */
  clickAdd(materialId, target) {
    const step = this.currentStep;
    const expected = step.expected;

    if (expected.type === 'fillIce') {
      if (materialId !== expected.materialId) {
        const fillName = this.materialMap[expected.materialId]?.name || '冰块';
        return this._fail(`请使用${fillName}加至液位线`, 'error');
      }
      return this.addIce(target);
    }

    if (expected.type !== 'addSequence') {
      return this._fail('当前步骤不能添加物料');
    }
    if (target && target !== expected.target) {
      return this._fail('加错容器了，请放到正确的杯子里', 'error');
    }

    const item = this.currentItem;
    if (!item) {
      if (expected.items.some((x) => x.materialId === materialId)) {
        return this._soft('已添加', 'warn');
      }
      return this._fail('本步物料已加齐', 'error');
    }

    if (materialId !== item.materialId) {
      const hint =
        expected.target === '出品杯'
          ? '杯底添加错误，请重新选择'
          : '添加错误，请重新选择';
      return this._fail(hint, 'error');
    }

    if (item.interaction !== 'click') {
      return this._fail('该物料请使用滑块调节用量', 'error');
    }

    if (this.clickCount >= item.clicksNeeded) {
      return this._fail(`已超量，本杯仅需${item.clicksNeeded}次`, 'error');
    }

    this.clickCount += 1;
    const name = this.materialMap[materialId]?.name || materialId;

    if (this.clickCount < item.clicksNeeded) {
      return this._ok(
        `${name} 已加 ${this.clickCount}/${item.clicksNeeded} 次`,
        'success',
        'click'
      );
    }

    return this._completeCurrentItem(
      {
        materialId,
        interaction: 'click',
        clicks: item.clicksNeeded,
        amount: item.totalAmount,
        unit: item.unit,
      },
      `${name} 已加满 ${item.clicksNeeded} 次 ✔`
    );
  }

  /**
   * 弹窗一次选定小料份数。份数不对只提示，不记入杯中。
   */
  confirmPortion(materialId, clicks) {
    const step = this.currentStep;
    const expected = step?.expected;
    if (!expected || expected.type !== 'addSequence') {
      return this._fail('当前步骤不能添加物料');
    }

    const item = this.currentItem;
    if (!item) {
      return this._fail('本步物料已加齐', 'error');
    }
    if (materialId !== item.materialId) {
      const hint =
        expected.target === '出品杯' ? '杯底添加错误，请重新选择' : '添加错误，请重新选择';
      return this._fail(hint, 'error');
    }
    if (item.interaction !== 'click') {
      return this._fail('该物料请使用滑块调节用量', 'error');
    }

    const n = Math.round(Number(clicks));
    if (!Number.isInteger(n) || n < 1) {
      return this._fail('请选择加入量', 'error');
    }
    if (n !== item.clicksNeeded) {
      const need = formatMeasure(item.totalAmount, item.unit || '');
      return this._fail(`用量不准，请调整到 ${need}`, 'error');
    }

    this.clickCount = n;
    const name = this.materialMap[materialId]?.name || materialId;
    const amt = formatMeasure(item.totalAmount, item.unit || '');
    return this._completeCurrentItem(
      {
        materialId,
        interaction: 'click',
        clicks: n,
        amount: item.totalAmount,
        unit: item.unit,
      },
      `${name} ${amt} ✔`
    );
  }

  /**
   * 滑块确认。exactMatch / 拖到目标时 UI 可 auto=true 自动提交。
   */
  confirmSlider(materialId, value, { auto = false } = {}) {
    const step = this.currentStep;
    const expected = step?.expected;
    if (!expected || expected.type !== 'addSequence') {
      return this._fail('当前步骤不能加液体');
    }

    const item = this.currentItem;
    if (!item) {
      return this._fail('本步物料已加齐', 'error');
    }
    if (materialId !== item.materialId) {
      return this._fail('添加错误，请重新选择', 'error');
    }
    if (item.interaction !== 'slider') {
      return this._fail('该物料请点击添加', 'error');
    }

    const snapped = snapSliderValue(item, value);
    if (!isSliderOnTarget(item, snapped)) {
      const need = formatAmount(item.target, item);
      return this._fail(`用量不准，请调整到 ${need}`, 'error');
    }

    const name = this.materialMap[materialId]?.name || materialId;
    const amt = formatAmount(item.target, item);
    return this._completeCurrentItem(
      {
        materialId,
        interaction: 'slider',
        amount: item.target,
        unit: item.unitLabel || item.unit,
      },
      `${name} ${amt} ✔`,
      auto ? 'slider' : 'ok'
    );
  }

  _completeCurrentItem(record, message, feedbackKey = 'ok') {
    const list = this.sequenceList;
    list.push(record);
    this.itemIndex += 1;
    this.clickCount = 0;

    const step = this.currentStep;
    const expected = step.expected;

    if (this.itemIndex < expected.items.length) {
      const next = expected.items[this.itemIndex];
      const nextName = this.materialMap[next.materialId]?.name || next.materialId;
      return this._ok(`${message}，下一项：${nextName}`, 'success', feedbackKey);
    }

    if (expected.requireStir && !this.stirDone) {
      return this._ok(`${message}，请搅拌均匀`, 'success', feedbackKey);
    }

    return this._advance(`${message}，加料完成`, 'success', feedbackKey);
  }

  stir() {
    const step = this.currentStep;
    if (step.expected.type !== 'addSequence' || !step.expected.requireStir) {
      return this._fail('当前步骤不需要搅拌');
    }
    if (!this.sequenceDone) {
      return this._fail('请先按顺序加完物料', 'error');
    }
    if (this.stirDone) {
      return this._soft('已搅拌均匀', 'warn');
    }
    this.stirDone = true;
    return this._advance('搅拌完成，可以定容', 'success');
  }

  fillName(expected = this.currentStep?.expected) {
    return this.materialMap[expected?.materialId]?.name || '冰块';
  }

  addIce(target) {
    const step = this.currentStep;
    if (step.expected.type !== 'fillIce') {
      return this._fail('当前步骤不是加冰');
    }
    if (target && target !== step.expected.target) {
      return this._fail('请往正确的杯子加冰', 'error');
    }
    const fillName = this.fillName(step.expected);
    if (this.iceFilled) {
      return this._soft(`已加${fillName}至液位线`, 'warn');
    }
    // 兼容旧点击：直接按液位线完成（新 UI 走 confirmFillSlider）
    this.iceFilled = true;
    return this._advance(`已加${fillName}至 ${step.expected.fillLineCc}cc 液位线`, 'success');
  }

  /** 冰块/热水等定容滑块：拖到 fillLineCc / amountTarget 后确认 */
  confirmFillSlider(materialId, value) {
    const step = this.currentStep;
    const expected = step?.expected;
    if (!expected || expected.type !== 'fillIce') {
      return this._fail('当前步骤不是定容加冰');
    }
    const fillName = this.fillName(expected);
    if (materialId !== expected.materialId) {
      return this._fail(`请使用${fillName}滑块加至液位线`, 'error');
    }
    if (this.iceFilled) {
      return this._soft(`已加${fillName}至液位线`, 'warn');
    }

    const item = {
      step: expected.step ?? 5,
      min: expected.min ?? 5,
      max: expected.max ?? 700,
      target: expected.amountTarget ?? expected.fillLineCc,
      toleranceSteps: 0,
      unitLabel: 'cc',
    };
    const snapped = snapSliderValue(item, value);
    if (!isSliderOnTarget(item, snapped)) {
      return this._fail(`未到液位线，请调整到 ${expected.fillLineCc}cc`, 'error');
    }

    this.iceFilled = true;
    return this._advance(`已加${fillName}至 ${expected.fillLineCc}cc 液位线`, 'success');
  }

  shakeOnce() {
    const step = this.currentStep;
    const action = this.variant.action;
    if (step.expected.type !== 'shake' || action.type !== 'shake') {
      return this._fail('本关不需要摇雪克', 'error');
    }
    // 门店实训：点一下雪克 = 摇满规定次数（默认 20 下）
    this.shakeCount = action.count;
    const next = action.strain ? '请捞泡' : '可以倒杯';
    return this._advance(`摇雪克完成 ${action.count} 下，${next}`, 'success', 'shake');
  }

  strain() {
    const step = this.currentStep;
    const action = this.variant.action;
    if (step.expected.type !== 'strain' || !action.strain) {
      return this._fail('本款不需要捞泡', 'error');
    }
    if (this.shakeCount < (action.count || 0)) {
      return this._fail('请先摇完雪克再捞泡', 'error');
    }
    if (this.strainDone) {
      return this._soft('已捞泡', 'warn');
    }
    this.strainDone = true;
    return this._advance('捞泡完成，可以倒杯', 'success');
  }

  heat(tempC) {
    const step = this.currentStep;
    const action = this.variant.action;
    if (step.expected.type !== 'heat' || action.type !== 'heat') {
      return this._fail('本款不用蒸汽机加热', 'error');
    }
    if (this.heatDone) {
      return this._soft('已经加热完成', 'warn');
    }
    const target = step.expected.tempC ?? action.tempC ?? 65;
    if (tempC == null || tempC === '') {
      return this._fail('请设定加热温度', 'error');
    }
    const n = Number(tempC);
    if (!Number.isFinite(n) || Math.round(n) !== Number(target)) {
      return this._fail(`温度不准，请加热至 ${target}°`, 'error');
    }
    this.heatDone = true;
    return this._advance(`蒸汽机加热至 ${target}°，可以倒杯`, 'success');
  }

  startBlend() {
    const step = this.currentStep;
    const action = this.variant.action;
    if (step.expected.type !== 'blend' || action.type !== 'blend') {
      return this._fail('本关不使用冰沙机打碎', 'error');
    }
    if (this.blendDone) {
      return this._soft('已经打碎完成', 'warn');
    }
    this.blendDone = true;
    return this._advance('冰沙打碎完成，可以倒杯', 'success', 'blend');
  }

  pour() {
    const step = this.currentStep;
    if (step.expected.type !== 'pour') {
      return this._fail('当前还不能倒杯');
    }
    if (!this.canPour()) {
      return this._fail('请先完成摇制、捞泡、打碎或加热', 'error');
    }
    this.poured = true;
    this.finished = true;
    this.success = true;
    this.lastMessage = '制作正确！';
    this.lastTone = 'success';
    return {
      ok: true,
      advanced: true,
      message: this.lastMessage,
      tone: 'success',
      feedbackKey: 'success',
      finished: true,
    };
  }

  discard() {
    this.reset();
    this.lastMessage = '已丢弃本杯，重新从贴杯开始';
    this.lastTone = 'info';
    return { ok: true, advanced: false, message: this.lastMessage, tone: 'info', feedbackKey: 'reset' };
  }

  _ok(message, tone = 'info', feedbackKey = 'ok') {
    this.lastMessage = message;
    this.lastTone = tone;
    return { ok: true, advanced: false, message, tone, feedbackKey };
  }

  _soft(message, tone = 'warn') {
    this.lastMessage = message;
    this.lastTone = tone;
    return { ok: true, advanced: false, message, tone, feedbackKey: 'soft' };
  }

  _fail(message, tone = 'error') {
    this.lastMessage = message;
    this.lastTone = tone;
    return { ok: false, advanced: false, message, tone, feedbackKey: 'error' };
  }

  _advance(message, tone = 'success', feedbackKey = 'ok') {
    this.stepIndex = Math.min(this.stepIndex + 1, this.machine.steps.length - 1);
    this.itemIndex = 0;
    this.clickCount = 0;
    this.lastMessage = message;
    this.lastTone = tone;
    this.history.push({ step: this.stepIndex, message });
    return { ok: true, advanced: true, message, tone, feedbackKey };
  }
}
