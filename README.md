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

## 邀请码

开局需要输入邀请码。名单只有一份：`public/invite-codes.json`。比对时不区分大小写，并忽略空格和短横线。

- **H5**：读线上名单 [https://samuel9585.github.io/nectar-shaker/invite-codes.json](https://samuel9585.github.io/nectar-shaker/invite-codes.json)，改完推送到 `main` 即生效。
- **微信小游戏**：request 合法域名要求 ICP 备案，`github.io` 加不进去，所以名单打包进代码。改完名单后运行 `npm run minigame:sync` 生成 `minigame/config/invite-codes.js`，再重新上传小游戏并提审。

## 玩法

1. 选择产品与规格（M 冰 / L 冰；奶茶另有 M 热 / L 热）
2. 按步骤操作：贴杯 → 杯底底料 → 加料 → 定容 → 摇制 / 捞泡 / 打碎 / 蒸汽加热 → 倒杯
3. **小料/粉类**：点击按最低单位加份（如椰果 0.5 漏勺/次）
4. **液体**：拖动滑块（糖 0.25/格；茶汤/净水 5ml/格；果汁 10ml/格），拖到目标自动打勾进入下一项；不准就确认会提示「用量不准，请调整到 X」；可用 ±1 格微调
5. 可随时「丢弃重做」

## 关键差异

- **黄金百香双享炮**：摇雪克 20 下
- **多肉葡萄 Plus**：摇雪克 20 下后捞泡再倒杯；杯底是阳光玫瑰果肉和葡萄冻
- **多肉葡萄 Plus 冰沙版**：雪克杯加料定容后倒入冰沙杯，冰沙机 1 档打碎（进度条）
- **椰果奶茶 / 红豆奶茶**：冰饮用雪克杯，加冰后摇雪克；热饮用量杯，加热水定容后点蒸汽机，自己设定加热至 65°
- 糖统一由**果糖机**出（0.25/格）
- 小游戏操作台用门店实景图（`assets/bg/station-real`），在图上点设备：热水器 / 净水 / 茉莉 / 红茶浓奶 / 果糖机 / 冰块直接弹用量，冰沙机启动打碎，包材 / 常温小料台 / 冷藏小料台 / 冷藏冰箱进二级页取料，果汁、牛奶在**冷藏冰箱**里；热区坐标在 `minigame/game.js` 的 `SCENE` 里，按原图像素标注
- 冰箱内果汁/牛奶/果泥用实拍风格的包装照片（`public/assets/packs/<物料ID>.jpg`，同步到小游戏的 `assets/packs`）；`minigame/game.js` 的 `PACK_PHOTOS` 里没有的 ID 或图片没加载出来时，退回程序绘制的包装造型
- 切换 M/L 冰后，杯子、用量、液位线同步变化
- 滑块容差：必须精确到格（`toleranceSteps: 0`）
- 夏黑葡萄：暂按 10ml/格（可改）

## 目录

| 路径 | 说明 |
|---|---|
| `src/` | 游戏代码与样式 |
| `config/game-config.json` | 关卡/物料/反馈配置 |
| `docs/` | 原始 Excel 配置表 |
| `minigame/` | 微信小游戏（Canvas 2D） |
| `scripts/sync-minigame.mjs` | 把配置、引擎、素材同步到 `minigame/` |
| `scripts/build_config.py` | 旧版生成脚本，已落后于 JSON，勿用 |

首期默认推荐 7 分糖；少冰/甜度分支留作二期。
