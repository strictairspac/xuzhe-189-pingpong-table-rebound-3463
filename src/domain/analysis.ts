import type { Item, Parameters, Result } from '../core/types'

const decimal = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 })
const format = (value: number) => decimal.format(value)

export type ItemJudgement =
  | { possible: false; reason: string; result: null }
  | {
      possible: true
      reason: string
      result: { firstRatio: number; secondRatio: number; difference: number; coefficient: number }
    }

export function judgeItem(item: Item, parameters: Parameters): ItemJudgement {
  const lower = Number(parameters.lower)
  const upper = Number(parameters.upper)
  const spread = Number(parameters.spread)
  const release = Number(item.values.release)
  const first = Number(item.values.first)
  const second = Number(item.values.second)
  const possible = 0 < second && second < first && first < release
  if (!possible) return { possible: false, reason: '需要正值且严格递减的三个高度。', result: null }
  const firstRatio = Math.sqrt(first / release)
  const secondRatio = Math.sqrt(second / first)
  const coefficient = Math.sqrt(firstRatio * secondRatio)
  const difference = Math.abs(firstRatio - secondRatio)
  const reason = difference > spread ? '两次恢复系数相差较大，复拍并重读峰值。'
    : coefficient < lower || coefficient > upper ? '配对系数超出本轮验收范围。' : ''
  return { possible: true, reason, result: { firstRatio, secondRatio, difference, coefficient } }
}

export function evaluate(items: Item[], parameters: Parameters): Result {
  const lower = Number(parameters.lower)
  const upper = Number(parameters.upper)
  const spread = Number(parameters.spread)
  const validRange = lower <= upper
  const rows = items.map(item => {
    const judged = judgeItem(item, parameters)
    return { item, reason: judged.reason, result: judged.result }
  })
  const needsRetest = rows.filter(row => row.reason).length
  const observed = rows.flatMap(row => row.result ? [row.result] : [])
  const maxDifference = observed.length ? Math.max(...observed.map(value => value.difference)) : null
  return {
    headline: !validRange ? '系数范围上下限需要调整' : !rows.length ? '录入球台配对后开始判读' : needsRetest ? '有配对需复拍' : '双跳读数一致',
    summary: '在竖直回弹模型下，用两跳的平方根高度比估算恢复系数。尺标下缘应与台面齐平，两次峰值应出自同一释放录像。',
    metrics: [
      { label: '判读范围', value: `${format(lower)}–${format(upper)}`, detail: '两跳系数几何均值的下限与上限' },
      { label: '待复拍配对', value: validRange ? `${needsRetest} / ${rows.length}` : '—', detail: '包括无效读数、双跳不一致和系数超限' },
      { label: '最大双跳差', value: maxDifference === null ? '—' : format(maxDifference), detail: `两跳系数的绝对差，本轮限值 ${format(spread)}` },
    ],
    findings: rows.map(row => ({
      id: row.item.id, title: row.item.name, value: row.result ? format(row.result.coefficient) : '无有效系数',
      detail: row.result ? `第一跳 ${format(row.result.firstRatio)}，第二跳 ${format(row.result.secondRatio)}，差 ${format(row.result.difference)}。${validRange ? row.reason || '符合本轮配对条件。' : '请调整方案范围。'}` : row.reason,
      tone: !validRange && row.result ? 'neutral' : row.reason ? 'warn' : 'good',
    })),
    plot: { title: '双跳一致性与差值上限', unit: '系数差', variant: 'bars',
      marks: rows.flatMap(row => row.result ? [{ label: row.item.name, value: row.result.difference, limit: spread }] : []) },
  }
}
