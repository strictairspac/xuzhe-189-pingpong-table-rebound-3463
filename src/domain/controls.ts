import type { Field, Scenario } from '../core/types'

export const controls: Field[] = [
  {
    "key": "lower",
    "label": "恢复系数下限",
    "unit": "",
    "min": 0,
    "max": 1,
    "step": 0.01,
    "type": "number"
  },
  {
    "key": "upper",
    "label": "恢复系数上限",
    "unit": "",
    "min": 0,
    "max": 1,
    "step": 0.01,
    "type": "number"
  },
  {
    "key": "spread",
    "label": "双跳差上限",
    "unit": "",
    "min": 0,
    "max": 1,
    "step": 0.01,
    "type": "number"
  }
]

export const scenarios: Scenario[] = [
  {
    "name": "课堂配对",
    "description": "先排除明显漏读和低回弹组合。",
    "values": {
      "lower": 0.75,
      "upper": 0.99,
      "spread": 0.12
    }
  },
  {
    "name": "挑球复验",
    "description": "要求回弹稳定且落在窄窗。",
    "values": {
      "lower": 0.87,
      "upper": 0.91,
      "spread": 0.015
    }
  },
  {
    "name": "听课快速筛查",
    "description": "先筛查更低的材料配对。",
    "values": {
      "lower": 0.82,
      "upper": 0.94,
      "spread": 0.08
    }
  }
]
