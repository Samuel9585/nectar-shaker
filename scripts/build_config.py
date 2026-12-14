# -*- coding: utf-8 -*-
"""Generate V3 game-config with click/slider interactions."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# 夏黑葡萄：按果汁果浆类暂用 10ml/格（待确认可改）
# 容差：必须精确到格（toleranceSteps=0）

materials = [
    {"id": "M02", "name": "椰果", "category": "冷藏小料", "interaction": "click", "step": 0.5, "unit": "漏勺", "tool": "漏勺", "inUse": True},
    {"id": "M05", "name": "金桔", "category": "冷藏小料", "interaction": "click", "step": 0.5, "unit": "颗", "tool": "夹子", "inUse": True},
    {"id": "M09", "name": "阳光玫瑰果肉", "category": "冷藏小料", "interaction": "click", "step": 0.5, "unit": "漏勺", "tool": "漏勺", "inUse": True},
    {"id": "M23", "name": "黑糖珍珠", "category": "常温小料", "interaction": "click", "step": 0.5, "unit": "圆勺", "tool": "圆勺", "inUse": True},
    {
        "id": "M31",
        "name": "糖",
        "aliases": ["果糖", "糖浆"],
        "category": "液体类",
        "interaction": "slider",
        "step": 0.25,
        "min": 0.25,
        "max": 5,
        "unit": "",
        "unitLabel": "",
        "inUse": True,
    },
    {
        "id": "M32",
        "name": "五窨茉莉",
        "category": "液体类",
        "interaction": "slider",
        "step": 5,
        "min": 5,
        "max": 300,
        "unit": "ml",
        "unitLabel": "ml",
        "inUse": True,
    },
    {
        "id": "M34",
        "name": "净水",
        "category": "液体类",
        "interaction": "slider",
        "step": 5,
        "min": 5,
        "max": 300,
        "unit": "ml",
        "unitLabel": "ml",
        "inUse": True,
    },
    {
        "id": "M35",
        "name": "百果汁(无籽)",
        "category": "液体类",
        "interaction": "slider",
        "step": 10,
        "min": 10,
        "max": 300,
        "unit": "ml",
        "unitLabel": "ml",
        "inUse": True,
    },
    {
        "id": "M44",
        "name": "夏黑葡萄",
        "category": "液体类",
        "interaction": "slider",
        "step": 10,
        "min": 10,
        "max": 300,
        "unit": "ml",
        "unitLabel": "ml",
        "note": "暂按果汁果浆 10ml/格，待确认",
        "provisional": True,
        "inUse": True,
    },
    {"id": "M45", "name": "冰块", "category": "加冰", "interaction": "click", "unit": "液位线", "inUse": True},
    {"id": "M46", "name": "PET透明杯", "category": "杯具", "interaction": "click", "inUse": True},
    {"id": "M47", "name": "大塑杯", "category": "杯具", "interaction": "click", "inUse": True},
    {"id": "M48", "name": "火炬杯", "category": "杯具", "interaction": "click", "inUse": True},
]

mat_map = {m["id"]: m for m in materials}


def click_item(mid, clicks, note=None):
    m = mat_map[mid]
    return {
        "materialId": mid,
        "interaction": "click",
        "clicksNeeded": clicks,
        "clickIncrement": m["step"],
        "unit": m["unit"],
        "totalAmount": round(clicks * m["step"], 2),
        "note": note,
    }


def slider_item(mid, target, note=None):
    m = mat_map[mid]
    steps = round((target - m["min"]) / m["step"]) + 1 if target >= m["min"] else round(target / m["step"])
    # grid index from first step: target/step for sugar starting 0.25
    grid = round(target / m["step"])
    return {
        "materialId": mid,
        "interaction": "slider",
        "target": target,
        "step": m["step"],
        "min": m["min"],
        "max": m["max"],
        "unit": m.get("unit") or "",
        "unitLabel": m.get("unitLabel") or "",
        "gridIndex": grid,
        "toleranceSteps": 0,
        "note": note,
    }


variants = [
    {
        "levelId": "G01",
        "productName": "黄金百香双享炮",
        "size": "M冰",
        "cupId": "M46",
        "cupLabel": "取PET透明杯-贴标签",
        "baseIngredients": [
            click_item("M02", 2, "40g"),
            click_item("M23", 2, "40g"),
        ],
        "mixIngredients": [
            click_item("M05", 4, "半挤汁去籽"),
            slider_item("M31", 2.25),
            slider_item("M32", 125),
            slider_item("M34", 50),
            slider_item("M35", 20),
        ],
        "mixRequiresStir": False,
        "mixContainer": "雪克杯",
        "fillLineCc": 400,
        "action": {"type": "shake", "label": "摇雪克", "count": 20, "unit": "下"},
        "pourTarget": "出品杯",
        "sweetnessOptions": ["7分糖(推荐)", "5分糖", "3分糖", "10分糖"],
        "defaultSweetness": "7分糖",
        "finishImage": "黄金百香-M冰成品图",
    },
    {
        "levelId": "G01",
        "productName": "黄金百香双享炮",
        "size": "L冰",
        "cupId": "M47",
        "cupLabel": "取大塑杯-贴标签",
        "baseIngredients": [
            click_item("M02", 2, "40g"),
            click_item("M23", 3, "60g"),
        ],
        "mixIngredients": [
            click_item("M05", 5, "半挤汁去籽"),
            slider_item("M31", 2.75),
            slider_item("M32", 175),
            slider_item("M34", 100),
            slider_item("M35", 30),
        ],
        "mixRequiresStir": False,
        "mixContainer": "雪克杯",
        "fillLineCc": 550,
        "action": {"type": "shake", "label": "摇雪克", "count": 20, "unit": "下"},
        "pourTarget": "出品杯",
        "sweetnessOptions": ["7分糖(推荐)", "5分糖", "3分糖", "10分糖"],
        "defaultSweetness": "7分糖",
        "finishImage": "黄金百香-L冰成品图",
    },
    {
        "levelId": "G02",
        "productName": "多肉葡萄Plus",
        "size": "M冰",
        "cupId": "M46",
        "cupLabel": "取PET透明杯-贴标签",
        "baseIngredients": [click_item("M09", 2, "40g")],
        "mixIngredients": [
            slider_item("M31", 1.75),
            slider_item("M32", 100),
            slider_item("M44", 80, "暂按10ml/格"),
        ],
        "mixRequiresStir": True,
        "mixContainer": "冰沙杯",
        "fillLineCc": 400,
        "action": {"type": "blend", "label": "冰沙机1档打碎", "gear": 1},
        "pourTarget": "出品杯",
        "sweetnessOptions": ["7分糖(推荐)", "5分糖", "3分糖", "10分糖"],
        "defaultSweetness": "7分糖",
        "finishImage": "多肉葡萄Plus-M冰成品图",
    },
    {
        "levelId": "G02",
        "productName": "多肉葡萄Plus",
        "size": "L冰",
        "cupId": "M48",
        "cupLabel": "取火炬杯-贴标签",
        "baseIngredients": [click_item("M09", 2, "40g")],
        "mixIngredients": [
            slider_item("M31", 2.25),
            slider_item("M32", 125),
            slider_item("M44", 100, "暂按10ml/格"),
        ],
        "mixRequiresStir": True,
        "mixContainer": "冰沙杯",
        "fillLineCc": 550,
        "action": {"type": "blend", "label": "冰沙机1档打碎", "gear": 1},
        "pourTarget": "出品杯",
        "sweetnessOptions": ["7分糖(推荐)", "5分糖", "3分糖", "10分糖"],
        "defaultSweetness": "7分糖",
        "finishImage": "多肉葡萄Plus-L冰成品图",
    },
]

WRONG_CUP = {
    "M46": "杯子选错，请取PET透明杯",
    "M47": "杯子选错，请取大塑杯",
    "M48": "杯子选错，请取火炬杯",
}


def fmt_item(it):
    m = mat_map[it["materialId"]]
    if it["interaction"] == "click":
        return f'{m["name"]} 点{it["clicksNeeded"]}次（{it["clickIncrement"]}{it["unit"]}/次）'
    u = it["unitLabel"] or it["unit"] or ""
    return f'{m["name"]} 滑块至{it["target"]}{u}（{it["step"]}{u}/格，第{it["gridIndex"]}格）'


def build_steps(v):
    fill = v["fillLineCc"]
    mix_c = v["mixContainer"]
    action = v["action"]
    stir = bool(v.get("mixRequiresStir"))

    if action["type"] == "shake":
        step2_name, step4_name = "雪克杯加料", "摇雪克"
        step4_action = f'{action["label"]}，累计{action["count"]}下'
        step4_hint = "未满20下不能倒杯；未满时按钮置灰"
        expected4 = {"type": "shake", **{k: action[k] for k in action if k != "type"}}
    else:
        step2_name, step4_name = "冰沙杯加料", "冰沙打碎"
        step4_action = action["label"]
        step4_hint = "未完成打碎不能倒杯；此步不使用手摇20下"
        expected4 = {"type": "blend", **{k: action[k] for k in action if k != "type"}}

    steps = [
        {
            "stepIndex": 0,
            "stepName": "贴杯",
            "container": "杯子选择区",
            "correctAction": v["cupLabel"].replace("-", "并"),
            "expected": {"type": "selectCup", "cupId": v["cupId"]},
            "errorHint": f'拿错杯子→报警：“{WRONG_CUP[v["cupId"]]}”',
        },
        {
            "stepIndex": 1,
            "stepName": "杯底底料",
            "container": "出品杯",
            "correctAction": "依次点击加入杯底底料",
            "expected": {
                "type": "addSequence",
                "target": "出品杯",
                "items": v["baseIngredients"],
                "ordered": True,
            },
            "completion": "各项点满次数",
            "errorHint": "物料错/顺序错→报警不进杯；超量→提示“已超量”",
        },
        {
            "stepIndex": 2,
            "stepName": step2_name,
            "container": mix_c,
            "correctAction": "按顺序点击/拖动滑块加料" + ("并搅拌均匀" if stir else ""),
            "expected": {
                "type": "addSequence",
                "target": mix_c,
                "items": v["mixIngredients"],
                "ordered": True,
                "requireStir": stir,
            },
            "completion": "全部加完且数值达标" + ("且完成搅拌" if stir else ""),
            "errorHint": "物料/顺序/容器错→报警；数值不等于目标→“用量不准，请调整到X”",
        },
        {
            "stepIndex": 3,
            "stepName": "加冰定容",
            "container": mix_c,
            "correctAction": f"加冰块至{fill}cc液位线",
            "expected": {
                "type": "fillIce",
                "target": mix_c,
                "fillLineCc": fill,
                "materialId": "M45",
            },
            "errorHint": f"未到液位线→不能进入下一步：“请加冰至{fill}cc”",
        },
        {
            "stepIndex": 4,
            "stepName": step4_name,
            "container": mix_c,
            "correctAction": step4_action,
            "expected": expected4,
            "errorHint": step4_hint,
        },
        {
            "stepIndex": 5,
            "stepName": "倒入出品杯",
            "container": "出品杯",
            "correctAction": "点击“倒入杯中”，整体复核",
            "expected": {"type": "pour", "from": mix_c, "to": "出品杯"},
            "errorHint": "全部正确→显示“制作正确”+成品图；有误→报警并指出错误步，可重做",
        },
    ]
    return {"levelId": v["levelId"], "size": v["size"], "steps": steps}


feedback = [
    {"scene": "点对物料（+1份未达标）", "result": "份数+1，停留本步", "sfx": "清脆点击音", "visual": "物料落杯、计数+1"},
    {"scene": "点对物料（达标）", "result": "该物料打勾", "sfx": "确认音", "visual": "物料高亮打勾，切换下一项"},
    {"scene": "点错物料", "result": "不进杯、不推进", "sfx": "报警“嘀”声", "visual": "红框抖动 + 添加错误提示"},
    {"scene": "超过所需份数", "result": "该次点击作废", "sfx": "短促报警", "visual": "提示已超量"},
    {"scene": "滑块拖到目标值", "result": "该液体打勾", "sfx": "轻柔确认音", "visual": "数值变绿 + 打勾，进入下一项"},
    {"scene": "滑块未到目标值就确认", "result": "不进杯", "sfx": "轻微提示音", "visual": "用量不准，请调整到X"},
    {"scene": "摇雪克（黄金百香）", "result": "计数累计", "sfx": "冰块碰撞声", "visual": "杯体晃动，计数1→20"},
    {"scene": "冰沙打碎（多肉葡萄）", "result": "进度条走满", "sfx": "冰沙机运转声", "visual": "杯体震动 + 进度条"},
    {"scene": "加冰到液位线", "result": "解锁下一步", "sfx": "提示音", "visual": "液位线高亮"},
    {"scene": "出品成功", "result": "关卡通过", "sfx": "成功庆祝音", "visual": "成品图 + 制作正确弹窗"},
    {"scene": "丢弃本杯重做", "result": "清空全部", "sfx": "重置音", "visual": "回到第0步贴杯"},
]

config = {
    "meta": {
        "title": "饮品制作互动小游戏",
        "version": 3,
        "stepMachine": ["贴杯", "杯底底料", "加料", "定容", "摇制/打碎", "倒杯"],
        "sliderRules": {
            "liquidRangeMl": [5, 300],
            "sugarRange": [0.25, 5],
            "sugarStep": 0.25,
            "defaultLiquidStepMl": 5,
            "juiceStepMl": 10,
            "toleranceSteps": 0,
            "autoConfirmOnTarget": False,
            "fineTuneButtons": True,
        },
        "pendingConfirm": [
            "夏黑葡萄暂按果汁果浆 10ml/格（80ml=8格，100ml=10格）",
            "容差按必须精确到格（toleranceSteps=0）",
        ],
        "keyDifferences": [
            "黄金百香双享炮：摇雪克 20 下；多肉葡萄 Plus：冰沙机 1 档打碎，动作不可混用",
            "M冰/L冰切换后：杯子、物料用量、液位线全部同步变化",
            "小料点选按最低单位计次；液体滑块按步进跳格，必须精确达标",
        ],
    },
    "materials": materials,
    "variants": variants,
    "stepMachines": [build_steps(v) for v in variants],
    "feedback": feedback,
}


def main():
    out = ROOT / "config" / "game-config.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8")
    # sanity: grid indices for G01 M
    g01m = variants[0]["mixIngredients"]
    print("G01 M mix grids:", [(i["materialId"], i.get("target"), i.get("gridIndex"), i.get("clicksNeeded")) for i in g01m])
    print(f"wrote {out}")


if __name__ == "__main__":
    main()
