import { fields, seedRecords } from '../domain/records'
import { controls } from '../domain/controls'
import { readState, watchExternalStorage, writeState } from './storage'
import { evaluate } from '../domain/analysis'
import { buildRetestSheet } from '../domain/retest'
import { validateFields } from './validation'
import type { Item, Parameters, Role, Snapshot, State } from './types'

// 更新函数返回该符号表示：在最新状态上本次变更不应落地（例如已被其它标签页抢先签发）。
const NOT_APPLIED = Symbol('not-applied')

function migrateSeed(state: State): State {
  const existing = new Set(state.items.map(item => item.id))
  const appended = seedRecords.filter(item => !existing.has(item.id))
  return appended.length ? { ...state, items: [...state.items, ...appended] } : state
}

function loadInitial(): State {
  return migrateSeed(readState() ?? { items: structuredClone(seedRecords), runs: [], handoffs: [], role: 'operator' })
}

export function createWorkspace() {
  let current: State = loadInitial()
  const observers = new Set<() => void>()

  function adopt(next: State | undefined) {
    if (!next) return
    current = migrateSeed(next)
    for (const refresh of observers) refresh()
  }

  watchExternalStorage(adopt)

  // 所有变更统一走"重读最新存储 → 在最新状态上做函数式更新 → 整体写回"，
  // 这样同一浏览器里多个标签页同时操作也不会用各自的陈旧内存覆盖彼此的写入。
  function commit(updater: (latest: State) => State | typeof NOT_APPLIED, skipped: string): string {
    const latest = migrateSeed(readState() ?? current)
    const next = updater(latest)
    if (next === NOT_APPLIED) {
      current = latest
      for (const refresh of observers) refresh()
      return skipped
    }
    const error = writeState(next)
    if (error) return error
    current = next
    for (const refresh of observers) refresh()
    return ''
  }

  return {
    state: () => current,
    subscribe(refresh: () => void) {
      observers.add(refresh)
      return () => { observers.delete(refresh) }
    },
    role(role: Role) {
      return commit(latest => ({ ...latest, role }), '')
    },
    save(source: Item) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      const item = { ...source, name: source.name.trim(), group: source.group.trim(), values: { ...source.values } }
      if (!item.name || !item.group) return '请填写记录名称和分组。'
      const error = validateFields(fields, item.values)
      if (error) return error
      return commit(latest => {
        if (!item.id) return { ...latest, items: [...latest.items, { ...item, id: crypto.randomUUID() }] }
        return { ...latest, items: latest.items.map(existing => existing.id === item.id ? item : existing) }
      }, '')
    },
    remove(id: string) {
      if (current.role !== 'operator') return '当前身份仅可查看原始记录。'
      return commit(latest => ({ ...latest, items: latest.items.filter(item => item.id !== id) }), '')
    },
    run(parameters: Parameters, scenario: string, selected: string[]) {
      if (current.role === 'reader') return '访客仅可查看已有结论。'
      const error = validateFields(controls, parameters)
      if (error) return error
      return commit(latest => {
        const items = latest.items.filter(item => selected.includes(item.id))
        if (!items.length) return NOT_APPLIED
        try {
          const run: Snapshot = {
            id: crypto.randomUUID(),
            at: new Date().toISOString(),
            scenario,
            parameters: { ...parameters },
            inputs: items.map(item => item.name + ' · ' + item.id),
            result: evaluate(items, parameters),
          }
          return { ...latest, runs: [run, ...latest.runs] }
        } catch {
          return NOT_APPLIED
        }
      }, '请至少选择一条记录。')
    },
    sign(runId: string, note: string) {
      if (current.role !== 'reviewer') return '请切换到复核员后签发。'
      const trimmed = note.trim()
      if (!trimmed) return '请填写交接说明。'
      if (!current.runs.some(run => run.id === runId)) return '这份演算记录已经不存在。'
      if (current.handoffs.some(handoff => handoff.runId === runId)) return '这份记录已签发。'
      return commit(latest => {
        if (latest.role !== 'reviewer') return NOT_APPLIED
        const run = latest.runs.find(candidate => candidate.id === runId)
        if (!run || latest.handoffs.some(handoff => handoff.runId === runId)) return NOT_APPLIED
        const handoff = {
          runId,
          at: new Date().toISOString(),
          note: trimmed,
          sheet: buildRetestSheet(run, latest.items),
        }
        return { ...latest, handoffs: [handoff, ...latest.handoffs] }
      }, '这份记录已被另一个交接页签发，请查看同一份已生效的交接说明。')
    },
  }
}

export const workspace = createWorkspace()
