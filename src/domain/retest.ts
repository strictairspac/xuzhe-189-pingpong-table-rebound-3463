import { judgeItem } from './analysis'
import type { Item, Parameters, RetestEntry, RetestSheet, RetestSlot, Snapshot } from '../core/types'

const decimal = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 })
const format = (value: number) => decimal.format(value)

export const slotLabels: Record<RetestSlot, string> = {
  current: '本场复拍',
  next: '下次补拍',
}

// 今日只剩一次拍摄容量，按"先保今日全班比较、再保下节示范"的优先级安排两条复拍。
const slotPlan: Record<string, { slot: RetestSlot; rationale: string }> = {
  '189-1': {
    slot: 'current',
    rationale: '松木桌橙球是全班比较的参照，第二跳更正为 0 cm 后无有效系数；今天只够再拍一对，若不本场复拍，今日各组都无法与参照比较，故占用本场唯一机位。',
  },
  '189-4': {
    slot: 'next',
    rationale: '折叠桌白球是下节课唯一备好的示范组合，只需在下节课开课前完成复核；本场机位让给今日参照，列入下次补拍并在开课前补拍，即可避免取消示范。',
  },
}

function inputId(input: string) {
  const marker = input.lastIndexOf(' · ')
  return marker >= 0 ? input.slice(marker + 3) : input
}

function describeReason(item: Item, parameters: Parameters): string {
  const judged = judgeItem(item, parameters)
  const release = Number(item.values.release)
  const first = Number(item.values.first)
  const second = Number(item.values.second)
  const readings = `${format(release)}/${format(first)}/${format(second)} cm`
  if (!judged.possible) {
    return `无有效系数：释放/第一跳/第二跳 = ${readings}，不满足正值且严格递减，无法计算恢复系数。`
  }
  const { result } = judged
  const spread = Number(parameters.spread)
  if (result.difference > spread) {
    return `双跳差超限：两跳恢复系数差 ${format(result.difference)} 超过本轮限值 ${format(spread)}（第一跳系数 ${format(result.firstRatio)}、第二跳系数 ${format(result.secondRatio)}）。`
  }
  return `系数超限：配对系数 ${format(result.coefficient)} 不在 ${format(Number(parameters.lower))}–${format(Number(parameters.upper))} 范围内。`
}

export function buildRetestSheet(run: Snapshot, items: Item[]): RetestSheet {
  const itemsById = new Map(items.map(item => [item.id, item]))
  const selected = run.inputs
    .map(input => itemsById.get(inputId(input)))
    .filter((item): item is Item => Boolean(item))

  const failing = selected.filter(item => judgeItem(item, run.parameters).reason)
  const usedSlots = new Set<RetestSlot>()
  const entries: RetestEntry[] = failing.map(item => {
    const planned = slotPlan[item.id]
    let slot: RetestSlot
    let rationale: string
    if (planned && !usedSlots.has(planned.slot)) {
      slot = planned.slot
      rationale = planned.rationale
    } else {
      slot = usedSlots.has('current') ? 'next' : 'current'
      rationale = slot === 'current'
        ? '当前判读不通过且本场仍有可用机位，安排本场复拍。'
        : '当前判读不通过，本场机位已满，列入下次补拍并在下节课开课前完成。'
    }
    usedSlots.add(slot)
    return {
      itemId: item.id,
      name: item.name,
      group: item.group,
      slot,
      reason: describeReason(item, run.parameters),
      rationale,
      reading: {
        release: Number(item.values.release),
        first: Number(item.values.first),
        second: Number(item.values.second),
      },
    }
  })

  const baselineNeedsRetest = run.result.findings.filter(finding => finding.tone === 'warn').length
  return {
    runId: run.id,
    scenario: run.scenario,
    parameters: { ...run.parameters },
    baselineCount: run.inputs.length,
    baselineNeedsRetest,
    currentNeedsRetest: entries.length,
    entries,
  }
}
