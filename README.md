# Nectar Shaker · 饮品制作互动小游戏

按配方逐步制作饮品：做错只报警不推进，做对进入下一步。

**在线试玩：** [https://samuel9585.github.io/nectar-shaker/](https://samuel9585.github.io/nectar-shaker/)

## 快速开始

```bash
npm install
npm run dev
```

浏览器会自动打开开发地址（默认 [http://localhost:5173](http://localhost:5173)）。已开启局域网访问（`host: true`），同一 Wi‑Fi 下可用本机 IP 访问，例如 `http://192.168.x.x:5173`。

打包发布：

```bash
npm run build
npm run preview
```

推送到 `main` 后，GitHub Actions 会自动构建并部署到 GitHub Pages。

## 玩法

1. 选择产品与规格（M 冰 / L 冰）
2. 按步骤操作：贴杯 → 杯底底料 → 加料 → 定容 → 摇制/打碎 → 倒杯
3. **小料/粉类**：点击按最低单位加份（如椰果 0.5 漏勺/次）
4. **液体**：拖动滑块（糖 0.25/格；茶汤/净水 5ml/格；果汁 10ml/格），拖到目标自动打勾进入下一项；不准就确认会提示「用量不准，请调整到 X」；可用 ±1 格微调
5. 可随时「丢弃重做」

## 关键差异

- **黄金百香双享炮**：摇雪克 20 下
- **多肉葡萄 Plus**：冰沙机 1 档打碎（进度条）
- 切换 M/L 冰后，杯子、用量、液位线同步变化
- 滑块容差：必须精确到格（`toleranceSteps: 0`）
- 夏黑葡萄：暂按 10ml/格（可改）

## 目录

| 路径 | 说明 |
|---|---|
| `src/` | 游戏代码与样式 |
| `config/game-config.json` | 关卡/物料/反馈配置 |
| `docs/` | 原始 Excel 配置表 |
| `scripts/build_config.py` | 可选：从需求再生 JSON |

首期默认推荐 7 分糖；少冰/甜度分支留作二期。
