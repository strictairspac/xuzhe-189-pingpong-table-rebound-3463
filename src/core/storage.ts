import { meta } from './workspace'
import type { State } from './types'

const key = meta.slug + ':workspace:v1'

export function readState(): State | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (!data || !Array.isArray(data.items) || !Array.isArray(data.runs) || !Array.isArray(data.handoffs)) return
    if (!['operator', 'reviewer', 'reader'].includes(data.role)) return
    return data
  } catch {
    return undefined
  }
}

export function writeState(state: State) {
  try {
    localStorage.setItem(key, JSON.stringify(state))
    return ''
  } catch {
    return '浏览器无法保存本次更改，请释放存储空间后重试，或先导出交接凭证。'
  }
}

// 其它标签页写入 localStorage 后，浏览器会在本页派发 storage 事件；
// 监听该事件即可让同站所有页面收敛到同一份状态，避免各页用陈旧内存整体覆写。
export function watchExternalStorage(onChange: (state: State | undefined) => void): () => void {
  const listener = (event: StorageEvent) => {
    if (event.key !== key) return
    onChange(readState())
  }
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}
