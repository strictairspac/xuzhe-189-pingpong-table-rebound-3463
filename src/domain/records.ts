import type { Field, Item } from '../core/types'

export const fields: Field[] = [
  {
    "key": "release",
    "label": "释放高度",
    "unit": "cm",
    "min": 1,
    "max": 250,
    "step": 0.1,
    "type": "number"
  },
  {
    "key": "first",
    "label": "第一跳峰值",
    "unit": "cm",
    "min": 0,
    "max": 250,
    "step": 0.1,
    "type": "number"
  },
  {
    "key": "second",
    "label": "第二跳峰值",
    "unit": "cm",
    "min": 0,
    "max": 250,
    "step": 0.1,
    "type": "number"
  }
]

const originalRecords: Item[] = [
  {
    "id": "189-1",
    "name": "松木桌橙球",
    "group": "左侧台面",
    "note": "从桌边 12 cm 处释放。",
    "values": {
      "release": 30,
      "first": 23.8,
      "second": 18.2
    }
  },
  {
    "id": "189-2",
    "name": "松木桌白球",
    "group": "左侧台面",
    "note": "两跳在同一平面读取。",
    "values": {
      "release": 30,
      "first": 22.7,
      "second": 16.1
    }
  },
  {
    "id": "189-3",
    "name": "折叠桌橙球",
    "group": "右侧球台",
    "note": "短边补测。",
    "values": {
      "release": 30,
      "first": 23.1,
      "second": 17.9
    }
  },
  {
    "id": "189-4",
    "name": "折叠桌白球",
    "group": "右侧球台",
    "note": "第二跳靠近刻度下端。",
    "values": {
      "release": 30,
      "first": 24.3,
      "second": 19.2
    }
  },
  {
    "id": "189-5",
    "name": "便携桌轻拍球",
    "group": "右侧球台",
    "note": "在护板旁读取。",
    "values": {
      "release": 40,
      "first": 28.9,
      "second": 19.2
    }
  },
  {
    "id": "189-6",
    "name": "松木桌黄球",
    "group": "左侧台面",
    "note": "从 40 cm 刻度复拍。",
    "values": {
      "release": 40,
      "first": 30.3,
      "second": 23.1
    }
  }
]

// 本批共 600 对：除 6 对原始配对卡外，其余 594 对统一为 30 / 22.5 / 16.9 cm。
const batchTotal = 600
const batchRecords: Item[] = Array.from({ length: batchTotal - originalRecords.length }, (_, index) => {
  const ordinal = index + 1
  return {
    id: '189-b' + ordinal,
    name: '批次配对 ' + String(ordinal).padStart(3, '0'),
    group: '批次配对',
    note: '同高度释放的批次配对。',
    values: { release: 30, first: 22.5, second: 16.9 },
  }
})

export const seedRecords: Item[] = [...originalRecords, ...batchRecords]
