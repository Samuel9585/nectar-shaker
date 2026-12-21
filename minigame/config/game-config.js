// 由 scripts/sync-minigame.mjs 从 config/game-config.json 生成，不要手改。
export default {
  "meta": {
    "title": "饮品制作互动小游戏 · 门店操作台",
    "version": 6,
    "stepMachine": [
      "贴杯",
      "杯底底料",
      "加料",
      "定容",
      "摇制/打碎",
      "倒杯"
    ],
    "sliderRules": {
      "liquidRangeMl": [
        5,
        300
      ],
      "sugarRange": [
        0.25,
        5
      ],
      "sugarStep": 0.25,
      "defaultLiquidStepMl": 5,
      "juiceStepMl": 10,
      "toleranceSteps": 0,
      "autoConfirmOnTarget": false,
      "fineTuneButtons": true,
      "fillRangeMl": [
        5,
        700
      ],
      "fillStepMl": 5
    },
    "pendingConfirm": [
      "夏黑葡萄暂按果汁果浆 10ml/格（80ml=8格，100ml=10格）",
      "容差按必须精确到格（toleranceSteps=0）"
    ],
    "keyDifferences": [
      "操作台分区：茶桶 / 果糖机 / 常温小料台 / 冷藏小料台 / 冷藏冰箱（果汁、牛奶） / 冰块",
      "黄金百香、多肉葡萄Plus、椰果奶茶、红豆奶茶冰饮：摇雪克20下；多肉葡萄Plus摇完要捞泡；多肉葡萄Plus冰沙版：雪克杯调好后倒入冰沙杯，冰沙机1档打碎",
      "奶茶热饮：热水定容后蒸汽机加热至65°，不摇雪克",
      "糖每格0.25；茶汤/净水/红茶浓奶5ml；冰块/热水滑块最高700cc"
    ]
  },
  "materials": [
    {
      "id": "M32",
      "name": "茉莉绿茶",
      "aliases": [
        "五窨茉莉",
        "茉莉"
      ],
      "zone": "teaBarrel",
      "category": "茶桶",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "茶桶",
      "note": "每次5ml按需添加",
      "inUse": true
    },
    {
      "id": "M34",
      "name": "净水",
      "zone": "teaBarrel",
      "category": "茶桶",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "茶桶",
      "note": "每次5ml按需添加",
      "inUse": true
    },
    {
      "id": "M50",
      "name": "红茶浓奶",
      "zone": "teaBarrel",
      "category": "茶桶",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "茶桶",
      "note": "每次5ml按需添加",
      "inUse": true
    },
    {
      "id": "M57",
      "name": "热水",
      "zone": "teaBarrel",
      "category": "茶桶",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 700,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "茶桶",
      "note": "滑块最高700cc",
      "inUse": true
    },
    {
      "id": "M23",
      "name": "黑糖珍珠",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "圆勺",
      "tool": "圆勺",
      "inUse": true
    },
    {
      "id": "M51",
      "name": "西米",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "圆勺",
      "tool": "圆勺",
      "inUse": true
    },
    {
      "id": "M52",
      "name": "小芋圆",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M53",
      "name": "白糯米丸子",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M54",
      "name": "大芋圆",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 1,
      "unit": "漏勺",
      "tool": "漏勺",
      "note": "每勺黄白各5颗",
      "inUse": true
    },
    {
      "id": "M55",
      "name": "花生碎",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M56",
      "name": "葡萄干",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M58",
      "name": "奶底",
      "zone": "ambientShelf",
      "category": "常温小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M02",
      "name": "椰果",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M05",
      "name": "金桔",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "颗",
      "tool": "夹子",
      "note": "用夹子夹取",
      "inUse": true
    },
    {
      "id": "M09",
      "name": "阳光玫瑰果肉",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M59",
      "name": "仙草冻",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "仙草勺",
      "tool": "仙草勺",
      "inUse": true
    },
    {
      "id": "M60",
      "name": "红豆",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M61",
      "name": "红西柚粒",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M62",
      "name": "柠檬",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "片",
      "tool": "夹子",
      "note": "用夹子夹取",
      "inUse": true
    },
    {
      "id": "M63",
      "name": "仙草丸子",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "漏勺",
      "tool": "漏勺",
      "note": "每勺4颗",
      "inUse": true
    },
    {
      "id": "M64",
      "name": "莲子",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M65",
      "name": "木薯",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M66",
      "name": "桃胶",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "圆勺",
      "tool": "圆勺",
      "inUse": true
    },
    {
      "id": "M67",
      "name": "芝士奶盖",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "圆勺",
      "tool": "圆勺",
      "inUse": true
    },
    {
      "id": "M68",
      "name": "双皮奶",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "个",
      "tool": "模具",
      "note": "1个模具",
      "inUse": true
    },
    {
      "id": "M69",
      "name": "双皮奶(盆)",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    },
    {
      "id": "M70",
      "name": "芒果块",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "漏勺",
      "tool": "漏勺",
      "note": "每勺4-5块",
      "inUse": true
    },
    {
      "id": "M71",
      "name": "芒果丁",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M72",
      "name": "草莓果肉",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M73",
      "name": "酒酿",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M74",
      "name": "车厘子果肉",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "标准勺",
      "tool": "标准勺",
      "inUse": true
    },
    {
      "id": "M75",
      "name": "芋泥",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "冰淇淋勺",
      "tool": "冰淇淋勺",
      "inUse": true
    },
    {
      "id": "M76",
      "name": "米麻薯",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "冰淇淋勺",
      "tool": "冰淇淋勺",
      "inUse": true
    },
    {
      "id": "M77",
      "name": "血糯米",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 1,
      "unit": "冰淇淋勺",
      "tool": "冰淇淋勺",
      "inUse": true
    },
    {
      "id": "M31",
      "name": "糖",
      "aliases": [
        "果糖",
        "糖浆"
      ],
      "zone": "fructose",
      "category": "果糖机",
      "interaction": "slider",
      "step": 0.25,
      "min": 0.25,
      "max": 5,
      "unit": "",
      "unitLabel": "",
      "tool": "果糖机",
      "note": "每格0.25",
      "inUse": true
    },
    {
      "id": "M35",
      "name": "百香果汁(无籽)",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 10,
      "min": 10,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "盎司杯",
      "inUse": true
    },
    {
      "id": "M44",
      "name": "夏黑葡萄",
      "aliases": [
        "葡萄汁"
      ],
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次5ml按需",
      "inUse": true
    },
    {
      "id": "M78",
      "name": "悦鲜活牛乳",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 100,
      "min": 100,
      "max": 500,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次100ml",
      "inUse": true
    },
    {
      "id": "M79",
      "name": "特调芒果浆",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 100,
      "min": 100,
      "max": 500,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "盎司杯",
      "note": "每次100ml",
      "inUse": true
    },
    {
      "id": "M80",
      "name": "糖水茉莉奶底",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 100,
      "min": 100,
      "max": 500,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次100ml",
      "inUse": true
    },
    {
      "id": "M81",
      "name": "鲜牛乳基底",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次5ml按需",
      "inUse": true
    },
    {
      "id": "M82",
      "name": "椰浆",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次5ml按需",
      "inUse": true
    },
    {
      "id": "M83",
      "name": "青提汁",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次5ml按需",
      "inUse": true
    },
    {
      "id": "M84",
      "name": "芒果汁",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次5ml按需",
      "inUse": true
    },
    {
      "id": "M85",
      "name": "芒果特调椰浆",
      "zone": "coldLiquid",
      "category": "冷藏液体",
      "interaction": "slider",
      "step": 10,
      "min": 10,
      "max": 300,
      "unit": "ml",
      "unitLabel": "ml",
      "tool": "量杯",
      "note": "每次10ml按需",
      "inUse": true
    },
    {
      "id": "M45",
      "name": "冰块",
      "zone": "fillZone",
      "category": "定容",
      "interaction": "slider",
      "step": 5,
      "min": 5,
      "max": 700,
      "unit": "cc",
      "unitLabel": "cc",
      "tool": "冰铲",
      "note": "滑块最高700cc，滑到液位线",
      "inUse": true
    },
    {
      "id": "M46",
      "name": "PET透明杯",
      "zone": "cups",
      "category": "杯具",
      "interaction": "click",
      "tool": "手取",
      "inUse": true,
      "aliases": [
        "PET中杯",
        "PET 中杯"
      ]
    },
    {
      "id": "M47",
      "name": "大塑杯",
      "zone": "cups",
      "category": "杯具",
      "interaction": "click",
      "tool": "手取",
      "inUse": true,
      "aliases": [
        "PP大塑杯",
        "PP 大塑杯"
      ]
    },
    {
      "id": "M48",
      "name": "火炬杯",
      "zone": "cups",
      "category": "杯具",
      "interaction": "click",
      "tool": "手取",
      "inUse": true
    },
    {
      "id": "M88",
      "name": "PP中杯",
      "zone": "cups",
      "category": "杯具",
      "interaction": "click",
      "tool": "手取",
      "inUse": true
    },
    {
      "id": "M89",
      "name": "中纸杯",
      "zone": "cups",
      "category": "杯具",
      "interaction": "click",
      "tool": "手取",
      "inUse": true
    },
    {
      "id": "M90",
      "name": "大纸杯",
      "zone": "cups",
      "category": "杯具",
      "interaction": "click",
      "tool": "手取",
      "inUse": true
    },
    {
      "id": "M86",
      "name": "葡萄冻",
      "zone": "coldTopping",
      "category": "冷藏小料",
      "interaction": "click",
      "step": 0.5,
      "unit": "漏勺",
      "tool": "漏勺",
      "inUse": true
    }
  ],
  "variants": [
    {
      "levelId": "G01",
      "productName": "黄金百香双享炮",
      "size": "M冰",
      "cupId": "M46",
      "cupLabel": "取PET透明杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M02",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.0,
          "note": "40g"
        },
        {
          "materialId": "M23",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "圆勺",
          "totalAmount": 1.0,
          "note": "40g"
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M05",
          "interaction": "click",
          "clicksNeeded": 4,
          "clickIncrement": 0.5,
          "unit": "颗",
          "totalAmount": 2.0,
          "note": "半挤汁去籽"
        },
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 2.25,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 9,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M32",
          "interaction": "slider",
          "target": 125,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 25,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M34",
          "interaction": "slider",
          "target": 50,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 10,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M35",
          "interaction": "slider",
          "target": 20,
          "step": 10,
          "min": 10,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 2,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "mixContainer": "雪克杯",
      "fillLineCc": 400,
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下"
      },
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖"
      ],
      "defaultSweetness": "7分糖",
      "finishImage": "黄金百香-M冰成品图"
    },
    {
      "levelId": "G01",
      "productName": "黄金百香双享炮",
      "size": "L冰",
      "cupId": "M47",
      "cupLabel": "取大塑杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M02",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.0,
          "note": "40g"
        },
        {
          "materialId": "M23",
          "interaction": "click",
          "clicksNeeded": 3,
          "clickIncrement": 0.5,
          "unit": "圆勺",
          "totalAmount": 1.5,
          "note": "60g"
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M05",
          "interaction": "click",
          "clicksNeeded": 5,
          "clickIncrement": 0.5,
          "unit": "颗",
          "totalAmount": 2.5,
          "note": "半挤汁去籽"
        },
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 2.75,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 11,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M32",
          "interaction": "slider",
          "target": 175,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 35,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M34",
          "interaction": "slider",
          "target": 100,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 20,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M35",
          "interaction": "slider",
          "target": 30,
          "step": 10,
          "min": 10,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 3,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "mixContainer": "雪克杯",
      "fillLineCc": 550,
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下"
      },
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖"
      ],
      "defaultSweetness": "7分糖",
      "finishImage": "黄金百香-L冰成品图"
    },
    {
      "levelId": "G02",
      "productName": "多肉葡萄Plus冰沙版",
      "size": "M冰",
      "cupId": "M46",
      "cupLabel": "取PET透明杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M09",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.0,
          "note": "40g"
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1.75,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 7,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M32",
          "interaction": "slider",
          "target": 100,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 20,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M44",
          "interaction": "slider",
          "target": 80,
          "step": 10,
          "min": 10,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 8,
          "toleranceSteps": 0,
          "note": "暂按10ml/格"
        }
      ],
      "mixRequiresStir": true,
      "mixContainer": "雪克杯",
      "fillLineCc": 400,
      "action": {
        "type": "blend",
        "label": "冰沙机1档打碎",
        "gear": 1
      },
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖"
      ],
      "defaultSweetness": "7分糖",
      "finishImage": "多肉葡萄Plus-M冰成品图",
      "blendContainer": "冰沙杯"
    },
    {
      "levelId": "G02",
      "productName": "多肉葡萄Plus冰沙版",
      "size": "L冰",
      "cupId": "M47",
      "cupLabel": "取大塑杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M09",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.0,
          "note": "40g"
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 2.25,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 9,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M32",
          "interaction": "slider",
          "target": 125,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 25,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M44",
          "interaction": "slider",
          "target": 100,
          "step": 10,
          "min": 10,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 10,
          "toleranceSteps": 0,
          "note": "暂按10ml/格"
        }
      ],
      "mixRequiresStir": true,
      "mixContainer": "雪克杯",
      "fillLineCc": 550,
      "action": {
        "type": "blend",
        "label": "冰沙机1档打碎",
        "gear": 1
      },
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖"
      ],
      "defaultSweetness": "7分糖",
      "finishImage": "多肉葡萄Plus-L冰成品图",
      "blendContainer": "冰沙杯"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G03",
      "productName": "多肉葡萄Plus",
      "size": "M冰",
      "cupId": "M46",
      "cupLabel": "取PET透明杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M09",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.0,
          "note": "40g"
        },
        {
          "materialId": "M86",
          "interaction": "click",
          "clicksNeeded": 2,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.0,
          "note": "40g"
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 4,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M32",
          "interaction": "slider",
          "target": 75,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 15,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M34",
          "interaction": "slider",
          "target": 100,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 20,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M44",
          "interaction": "slider",
          "target": 60,
          "step": 10,
          "min": 10,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 6,
          "toleranceSteps": 0,
          "note": "暂按10ml/格"
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 400,
      "fillMaterialId": "M45",
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下",
        "strain": true
      },
      "finishImage": "多肉葡萄Plus-M冰成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G03",
      "productName": "多肉葡萄Plus",
      "size": "L冰",
      "cupId": "M47",
      "cupLabel": "取PP大塑杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M09",
          "interaction": "click",
          "clicksNeeded": 3,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.5,
          "note": "60g"
        },
        {
          "materialId": "M86",
          "interaction": "click",
          "clicksNeeded": 3,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 1.5,
          "note": "60g"
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1.5,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 6,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M32",
          "interaction": "slider",
          "target": 100,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 20,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M34",
          "interaction": "slider",
          "target": 150,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 30,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M44",
          "interaction": "slider",
          "target": 90,
          "step": 10,
          "min": 10,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 9,
          "toleranceSteps": 0,
          "note": "暂按10ml/格"
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 550,
      "fillMaterialId": "M45",
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下",
        "strain": true
      },
      "finishImage": "多肉葡萄Plus-L冰成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G04",
      "productName": "椰果奶茶",
      "size": "M冰",
      "cupId": "M46",
      "cupLabel": "取PET中杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M02",
          "interaction": "click",
          "clicksNeeded": 4,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 2.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1.25,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 5,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 175,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 35,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 400,
      "fillMaterialId": "M45",
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下"
      },
      "finishImage": "椰果奶茶-M冰成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G04",
      "productName": "椰果奶茶",
      "size": "L冰",
      "cupId": "M47",
      "cupLabel": "取PP大塑杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M02",
          "interaction": "click",
          "clicksNeeded": 6,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 3.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1.75,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 7,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 250,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 50,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 500,
      "fillMaterialId": "M45",
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下"
      },
      "finishImage": "椰果奶茶-L冰成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G04",
      "productName": "椰果奶茶",
      "size": "M热",
      "cupId": "M88",
      "cupLabel": "取PP中杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M02",
          "interaction": "click",
          "clicksNeeded": 4,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 2.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1.25,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 5,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 175,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 35,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 350,
      "fillMaterialId": "M57",
      "action": {
        "type": "heat",
        "label": "蒸汽机加热至65°",
        "tempC": 65
      },
      "finishImage": "椰果奶茶-M热成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G04",
      "productName": "椰果奶茶",
      "size": "L热",
      "cupId": "M47",
      "cupLabel": "取PP大塑杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M02",
          "interaction": "click",
          "clicksNeeded": 6,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 3.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1.75,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 7,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 250,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 50,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 450,
      "fillMaterialId": "M57",
      "action": {
        "type": "heat",
        "label": "蒸汽机加热至65°",
        "tempC": 65
      },
      "finishImage": "椰果奶茶-L热成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G05",
      "productName": "红豆奶茶",
      "size": "M冰",
      "cupId": "M46",
      "cupLabel": "取PET透明杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M60",
          "interaction": "click",
          "clicksNeeded": 4,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 2.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 0.75,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 3,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 175,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 35,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 400,
      "fillMaterialId": "M45",
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下"
      },
      "finishImage": "红豆奶茶-M冰成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G05",
      "productName": "红豆奶茶",
      "size": "L冰",
      "cupId": "M47",
      "cupLabel": "取PP大塑杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M60",
          "interaction": "click",
          "clicksNeeded": 6,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 3.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 4,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 250,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 50,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 500,
      "fillMaterialId": "M45",
      "action": {
        "type": "shake",
        "label": "摇雪克",
        "count": 20,
        "unit": "下"
      },
      "finishImage": "红豆奶茶-L冰成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G05",
      "productName": "红豆奶茶",
      "size": "M热",
      "cupId": "M89",
      "cupLabel": "取中纸杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M60",
          "interaction": "click",
          "clicksNeeded": 4,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 2.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 0.75,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 3,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 175,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 35,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 350,
      "fillMaterialId": "M57",
      "action": {
        "type": "heat",
        "label": "蒸汽机加热至65°",
        "tempC": 65
      },
      "finishImage": "红豆奶茶-M热成品图"
    },
    {
      "pourTarget": "出品杯",
      "sweetnessOptions": [
        "7分糖(推荐)",
        "5分糖",
        "3分糖",
        "10分糖",
        "不另外加糖"
      ],
      "defaultSweetness": "7分糖",
      "mixContainer": "雪克杯",
      "levelId": "G05",
      "productName": "红豆奶茶",
      "size": "L热",
      "cupId": "M90",
      "cupLabel": "取大纸杯-贴标签",
      "baseIngredients": [
        {
          "materialId": "M60",
          "interaction": "click",
          "clicksNeeded": 6,
          "clickIncrement": 0.5,
          "unit": "漏勺",
          "totalAmount": 3.0,
          "note": null
        }
      ],
      "mixIngredients": [
        {
          "materialId": "M31",
          "interaction": "slider",
          "target": 1,
          "step": 0.25,
          "min": 0.25,
          "max": 5,
          "unit": "",
          "unitLabel": "",
          "gridIndex": 4,
          "toleranceSteps": 0,
          "note": null
        },
        {
          "materialId": "M50",
          "interaction": "slider",
          "target": 250,
          "step": 5,
          "min": 5,
          "max": 300,
          "unit": "ml",
          "unitLabel": "ml",
          "gridIndex": 50,
          "toleranceSteps": 0,
          "note": null
        }
      ],
      "mixRequiresStir": false,
      "fillLineCc": 450,
      "fillMaterialId": "M57",
      "action": {
        "type": "heat",
        "label": "蒸汽机加热至65°",
        "tempC": 65
      },
      "finishImage": "红豆奶茶-L热成品图"
    }
  ],
  "stepMachines": [
    {
      "levelId": "G01",
      "size": "M冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PET透明杯并贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M46"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取PET透明杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次点击加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M02",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.0,
                "note": "40g"
              },
              {
                "materialId": "M23",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "圆勺",
                "totalAmount": 1.0,
                "note": "40g"
              }
            ],
            "ordered": true
          },
          "completion": "各项点满次数",
          "errorHint": "物料错/顺序错→报警不进杯；超量→提示“已超量”"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序点击/拖动滑块加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M05",
                "interaction": "click",
                "clicksNeeded": 4,
                "clickIncrement": 0.5,
                "unit": "颗",
                "totalAmount": 2.0,
                "note": "半挤汁去籽"
              },
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 2.25,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 9,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M32",
                "interaction": "slider",
                "target": 125,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 25,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M34",
                "interaction": "slider",
                "target": 50,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 10,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M35",
                "interaction": "slider",
                "target": 20,
                "step": 10,
                "min": 10,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 2,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "加冰定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 400cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 400,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 400
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰至400cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能倒杯；未满时按钮置灰"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "点击“倒入杯中”，整体复核",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→显示“制作正确”+成品图；有误→报警并指出错误步，可重做"
        }
      ]
    },
    {
      "levelId": "G01",
      "size": "L冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取大塑杯并贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M47"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大塑杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次点击加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M02",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.0,
                "note": "40g"
              },
              {
                "materialId": "M23",
                "interaction": "click",
                "clicksNeeded": 3,
                "clickIncrement": 0.5,
                "unit": "圆勺",
                "totalAmount": 1.5,
                "note": "60g"
              }
            ],
            "ordered": true
          },
          "completion": "各项点满次数",
          "errorHint": "物料错/顺序错→报警不进杯；超量→提示“已超量”"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序点击/拖动滑块加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M05",
                "interaction": "click",
                "clicksNeeded": 5,
                "clickIncrement": 0.5,
                "unit": "颗",
                "totalAmount": 2.5,
                "note": "半挤汁去籽"
              },
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 2.75,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 11,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M32",
                "interaction": "slider",
                "target": 175,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 35,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M34",
                "interaction": "slider",
                "target": 100,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 20,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M35",
                "interaction": "slider",
                "target": 30,
                "step": 10,
                "min": 10,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 3,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "加冰定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 550cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 550,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 550
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰至550cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能倒杯；未满时按钮置灰"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "点击“倒入杯中”，整体复核",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→显示“制作正确”+成品图；有误→报警并指出错误步，可重做"
        }
      ]
    },
    {
      "levelId": "G02",
      "size": "M冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PET透明杯并贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M46"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取PET透明杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次点击加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M09",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.0,
                "note": "40g"
              }
            ],
            "ordered": true
          },
          "completion": "各项点满次数",
          "errorHint": "物料错/顺序错→报警不进杯；超量→提示“已超量”"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序点击/拖动滑块加料并搅拌均匀",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1.75,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 7,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M32",
                "interaction": "slider",
                "target": 100,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 20,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M44",
                "interaction": "slider",
                "target": 80,
                "step": 10,
                "min": 10,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 8,
                "toleranceSteps": 0,
                "note": "暂按10ml/格"
              }
            ],
            "ordered": true,
            "requireStir": true
          },
          "completion": "全部加完且数值达标且完成搅拌",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "加冰定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 400cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 400,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 400
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰至400cc"
        },
        {
          "stepIndex": 4,
          "stepName": "冰沙打碎",
          "container": "冰沙杯",
          "correctAction": "雪克杯倒入冰沙杯，冰沙机1档打碎",
          "expected": {
            "type": "blend",
            "label": "冰沙机1档打碎",
            "gear": 1
          },
          "errorHint": "未完成打碎不能倒杯；此步不使用手摇20下"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "点击“倒入杯中”，整体复核",
          "expected": {
            "type": "pour",
            "from": "冰沙杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→显示“制作正确”+成品图；有误→报警并指出错误步，可重做"
        }
      ]
    },
    {
      "levelId": "G02",
      "size": "L冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取大塑杯并贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M47"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大塑杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次点击加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M09",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.0,
                "note": "40g"
              }
            ],
            "ordered": true
          },
          "completion": "各项点满次数",
          "errorHint": "物料错/顺序错→报警不进杯；超量→提示“已超量”"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序点击/拖动滑块加料并搅拌均匀",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 2.25,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 9,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M32",
                "interaction": "slider",
                "target": 125,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 25,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M44",
                "interaction": "slider",
                "target": 100,
                "step": 10,
                "min": 10,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 10,
                "toleranceSteps": 0,
                "note": "暂按10ml/格"
              }
            ],
            "ordered": true,
            "requireStir": true
          },
          "completion": "全部加完且数值达标且完成搅拌",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "加冰定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 550cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 550,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 550
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰至550cc"
        },
        {
          "stepIndex": 4,
          "stepName": "冰沙打碎",
          "container": "冰沙杯",
          "correctAction": "雪克杯倒入冰沙杯，冰沙机1档打碎",
          "expected": {
            "type": "blend",
            "label": "冰沙机1档打碎",
            "gear": 1
          },
          "errorHint": "未完成打碎不能倒杯；此步不使用手摇20下"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "点击“倒入杯中”，整体复核",
          "expected": {
            "type": "pour",
            "from": "冰沙杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→显示“制作正确”+成品图；有误→报警并指出错误步，可重做"
        }
      ]
    },
    {
      "levelId": "G03",
      "size": "M冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PET透明杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M46"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取PET透明杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M09",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.0,
                "note": "40g"
              },
              {
                "materialId": "M86",
                "interaction": "click",
                "clicksNeeded": 2,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.0,
                "note": "40g"
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 4,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M32",
                "interaction": "slider",
                "target": 75,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 15,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M34",
                "interaction": "slider",
                "target": 100,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 20,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M44",
                "interaction": "slider",
                "target": 60,
                "step": 10,
                "min": 10,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 6,
                "toleranceSteps": 0,
                "note": "暂按10ml/格"
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 400cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 400,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 400
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰块至400cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能进入下一步"
        },
        {
          "stepIndex": 5,
          "stepName": "捞泡",
          "container": "雪克杯",
          "correctAction": "捞泡后倒入杯中",
          "expected": {
            "type": "strain"
          },
          "errorHint": "未捞泡不能倒杯"
        },
        {
          "stepIndex": 6,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G03",
      "size": "L冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PP大塑杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M47"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大塑杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M09",
                "interaction": "click",
                "clicksNeeded": 3,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.5,
                "note": "60g"
              },
              {
                "materialId": "M86",
                "interaction": "click",
                "clicksNeeded": 3,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 1.5,
                "note": "60g"
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1.5,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 6,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M32",
                "interaction": "slider",
                "target": 100,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 20,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M34",
                "interaction": "slider",
                "target": 150,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 30,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M44",
                "interaction": "slider",
                "target": 90,
                "step": 10,
                "min": 10,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 9,
                "toleranceSteps": 0,
                "note": "暂按10ml/格"
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 550cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 550,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 550
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰块至550cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能进入下一步"
        },
        {
          "stepIndex": 5,
          "stepName": "捞泡",
          "container": "雪克杯",
          "correctAction": "捞泡后倒入杯中",
          "expected": {
            "type": "strain"
          },
          "errorHint": "未捞泡不能倒杯"
        },
        {
          "stepIndex": 6,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G04",
      "size": "M冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PET中杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M46"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取PET透明杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M02",
                "interaction": "click",
                "clicksNeeded": 4,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 2.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1.25,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 5,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 175,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 35,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 400cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 400,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 400
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰块至400cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能进入下一步"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G04",
      "size": "L冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PP大塑杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M47"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大塑杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M02",
                "interaction": "click",
                "clicksNeeded": 6,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 3.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1.75,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 7,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 250,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 50,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 500cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 500,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 500
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰块至500cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能进入下一步"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G04",
      "size": "M热",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PP中杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M88"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取PP中杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M02",
                "interaction": "click",
                "clicksNeeded": 4,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 2.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1.25,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 5,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 175,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 35,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动热水滑块至 350cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 350,
            "materialId": "M57",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 350
          },
          "errorHint": "未到液位线→不能进入下一步：请加热水至350cc"
        },
        {
          "stepIndex": 4,
          "stepName": "蒸汽加热",
          "container": "雪克杯",
          "correctAction": "蒸汽机加热至 65°",
          "expected": {
            "type": "heat",
            "tempC": 65
          },
          "errorHint": "未加热不能倒杯"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G04",
      "size": "L热",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PP大塑杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M47"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大塑杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M02",
                "interaction": "click",
                "clicksNeeded": 6,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 3.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1.75,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 7,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 250,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 50,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动热水滑块至 450cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 450,
            "materialId": "M57",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 450
          },
          "errorHint": "未到液位线→不能进入下一步：请加热水至450cc"
        },
        {
          "stepIndex": 4,
          "stepName": "蒸汽加热",
          "container": "雪克杯",
          "correctAction": "蒸汽机加热至 65°",
          "expected": {
            "type": "heat",
            "tempC": 65
          },
          "errorHint": "未加热不能倒杯"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G05",
      "size": "M冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PET透明杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M46"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取PET透明杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M60",
                "interaction": "click",
                "clicksNeeded": 4,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 2.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 0.75,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 3,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 175,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 35,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 400cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 400,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 400
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰块至400cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能进入下一步"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G05",
      "size": "L冰",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取PP大塑杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M47"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大塑杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M60",
                "interaction": "click",
                "clicksNeeded": 6,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 3.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 4,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 250,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 50,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动冰块滑块至 500cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 500,
            "materialId": "M45",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 500
          },
          "errorHint": "未到液位线→不能进入下一步：请加冰块至500cc"
        },
        {
          "stepIndex": 4,
          "stepName": "摇雪克",
          "container": "雪克杯",
          "correctAction": "摇雪克，累计20下",
          "expected": {
            "type": "shake",
            "label": "摇雪克",
            "count": 20,
            "unit": "下"
          },
          "errorHint": "未满20下不能进入下一步"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G05",
      "size": "M热",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取中纸杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M89"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取中纸杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M60",
                "interaction": "click",
                "clicksNeeded": 4,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 2.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 0.75,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 3,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 175,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 35,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动热水滑块至 350cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 350,
            "materialId": "M57",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 350
          },
          "errorHint": "未到液位线→不能进入下一步：请加热水至350cc"
        },
        {
          "stepIndex": 4,
          "stepName": "蒸汽加热",
          "container": "雪克杯",
          "correctAction": "蒸汽机加热至 65°",
          "expected": {
            "type": "heat",
            "tempC": 65
          },
          "errorHint": "未加热不能倒杯"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    },
    {
      "levelId": "G05",
      "size": "L热",
      "steps": [
        {
          "stepIndex": 0,
          "stepName": "贴杯",
          "container": "杯子选择区",
          "correctAction": "取大纸杯-贴标签",
          "expected": {
            "type": "selectCup",
            "cupId": "M90"
          },
          "errorHint": "拿错杯子→报警：“杯子选错，请取大纸杯”"
        },
        {
          "stepIndex": 1,
          "stepName": "杯底底料",
          "container": "出品杯",
          "correctAction": "依次加入杯底底料",
          "expected": {
            "type": "addSequence",
            "target": "出品杯",
            "items": [
              {
                "materialId": "M60",
                "interaction": "click",
                "clicksNeeded": 6,
                "clickIncrement": 0.5,
                "unit": "漏勺",
                "totalAmount": 3.0,
                "note": null
              }
            ],
            "ordered": true
          },
          "completion": "各项份数正确",
          "errorHint": "物料错/顺序错→报警不进杯"
        },
        {
          "stepIndex": 2,
          "stepName": "雪克杯加料",
          "container": "雪克杯",
          "correctAction": "按顺序加料",
          "expected": {
            "type": "addSequence",
            "target": "雪克杯",
            "items": [
              {
                "materialId": "M31",
                "interaction": "slider",
                "target": 1,
                "step": 0.25,
                "min": 0.25,
                "max": 5,
                "unit": "",
                "unitLabel": "",
                "gridIndex": 4,
                "toleranceSteps": 0,
                "note": null
              },
              {
                "materialId": "M50",
                "interaction": "slider",
                "target": 250,
                "step": 5,
                "min": 5,
                "max": 300,
                "unit": "ml",
                "unitLabel": "ml",
                "gridIndex": 50,
                "toleranceSteps": 0,
                "note": null
              }
            ],
            "ordered": true,
            "requireStir": false
          },
          "completion": "全部加完且数值达标",
          "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”"
        },
        {
          "stepIndex": 3,
          "stepName": "定容",
          "container": "雪克杯",
          "correctAction": "拖动热水滑块至 450cc 液位线",
          "expected": {
            "type": "fillIce",
            "target": "雪克杯",
            "fillLineCc": 450,
            "materialId": "M57",
            "interaction": "slider",
            "step": 5,
            "min": 5,
            "max": 700,
            "unitLabel": "cc",
            "amountTarget": 450
          },
          "errorHint": "未到液位线→不能进入下一步：请加热水至450cc"
        },
        {
          "stepIndex": 4,
          "stepName": "蒸汽加热",
          "container": "雪克杯",
          "correctAction": "蒸汽机加热至 65°",
          "expected": {
            "type": "heat",
            "tempC": 65
          },
          "errorHint": "未加热不能倒杯"
        },
        {
          "stepIndex": 5,
          "stepName": "倒入出品杯",
          "container": "出品杯",
          "correctAction": "倒入杯中",
          "expected": {
            "type": "pour",
            "from": "雪克杯",
            "to": "出品杯"
          },
          "errorHint": "全部正确→制作正确"
        }
      ]
    }
  ],
  "feedback": [
    {
      "scene": "点对物料（+1份未达标）",
      "result": "份数+1，停留本步",
      "sfx": "清脆点击音",
      "visual": "物料落杯、计数+1"
    },
    {
      "scene": "点对物料（达标）",
      "result": "该物料打勾",
      "sfx": "确认音",
      "visual": "物料高亮打勾，切换下一项"
    },
    {
      "scene": "点错物料",
      "result": "不进杯、不推进",
      "sfx": "报警“嘀”声",
      "visual": "红框抖动 + 添加错误提示"
    },
    {
      "scene": "超过所需份数",
      "result": "该次点击作废",
      "sfx": "短促报警",
      "visual": "提示已超量"
    },
    {
      "scene": "滑块拖到目标值",
      "result": "该液体打勾",
      "sfx": "轻柔确认音",
      "visual": "数值变绿 + 打勾，进入下一项"
    },
    {
      "scene": "滑块未到目标值就确认",
      "result": "不进杯",
      "sfx": "轻微提示音",
      "visual": "用量不准，请调整到X"
    },
    {
      "scene": "摇雪克（黄金百香）",
      "result": "计数累计",
      "sfx": "冰块碰撞声",
      "visual": "杯体晃动，计数1→20"
    },
    {
      "scene": "冰沙打碎（多肉葡萄）",
      "result": "进度条走满",
      "sfx": "冰沙机运转声",
      "visual": "杯体震动 + 进度条"
    },
    {
      "scene": "加冰到液位线",
      "result": "解锁下一步",
      "sfx": "提示音",
      "visual": "液位线高亮"
    },
    {
      "scene": "出品成功",
      "result": "关卡通过",
      "sfx": "成功庆祝音",
      "visual": "成品图 + 制作正确弹窗"
    },
    {
      "scene": "丢弃本杯重做",
      "result": "清空全部",
      "sfx": "重置音",
      "visual": "回到第0步贴杯"
    }
  ]
};
