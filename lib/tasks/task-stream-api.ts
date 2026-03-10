import { API_BASE, handleJson } from '@/lib/uni-elf/client'

import type { TaskSnapshotResponse, TaskStreamEvent } from './task-stream-types'

export async function getTaskSnapshot(appKey: string, taskId: string): Promise<TaskSnapshotResponse> {
  const res = await fetch(`${API_BASE}/api/apps/${appKey}/tasks/${taskId}/snapshot`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<TaskSnapshotResponse>(res)
}

export async function streamTaskEvents(
  appKey: string,
  taskId: string,
  signal: AbortSignal,
  onEvent: (event: TaskStreamEvent) => void,
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/apps/${appKey}/tasks/${taskId}/stream`, {
    headers: { Accept: 'text/event-stream' },
    credentials: 'include',
    signal,
  })

  if (!res.ok || !res.body) {
    throw new Error(await res.text() || `Stream request failed: ${res.status}`)
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const takeNextEvent = (): string | null => {
    const normalized = buffer.replace(/\r\n/g, '\n')
    const separatorIndex = normalized.indexOf('\n\n')
    if (separatorIndex === -1) {
      buffer = normalized
      return null
    }
    const rawEvent = normalized.slice(0, separatorIndex)
    buffer = normalized.slice(separatorIndex + 2)
    return rawEvent
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let rawEvent = takeNextEvent()
    while (rawEvent !== null) {
      const line = rawEvent.split('\n').find((item) => item.startsWith('data: '))
      if (line) {
        const payload = line.slice(6)
        onEvent(JSON.parse(payload) as TaskStreamEvent)
      }
      rawEvent = takeNextEvent()
    }
  }
}
