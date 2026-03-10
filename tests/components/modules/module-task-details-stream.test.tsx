import React from 'react'
import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const streamCallbacks: Array<(event: any) => void> = []

vi.mock('@/lib/tasks/task-stream-api', () => ({
  getTaskSnapshot: vi.fn(async () => ({
    code: 0,
    data: {
      task: {
        id: 174769,
        appKey: 'uni-elf',
        name: 'Realtime Task',
        status: 'running',
        createdAt: '2026-03-10T10:00:00Z',
        startedAt: '2026-03-10T10:00:00Z',
      },
      steps: [{ key: 'running', label: 'Running', status: 'running' }],
      logs: { text: 'line 1\n', cursor: 'len:7', truncated: false },
      files: [{ path: 'stdout.log', name: 'stdout.log', is_dir: false }],
    },
  })),
  streamTaskEvents: vi.fn(async (_appKey: string, _taskId: string, _signal: AbortSignal, onEvent: (event: any) => void) => {
    streamCallbacks.push(onEvent)
  }),
}))

import { ModuleTaskDetails } from '@/components/modules/module-task-details'

describe('ModuleTaskDetails realtime stream', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    streamCallbacks.length = 0
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  it('renders snapshot data and applies streamed log updates', async () => {
    await act(async () => {
      root.render(<ModuleTaskDetails taskId="174769" moduleId="uni-elf" />)
    })

    expect(container.textContent).toContain('Realtime Task')
    expect(container.textContent).toContain('line 1')

    await act(async () => {
      streamCallbacks[0]?.({
        type: 'task.logs.delta',
        data: { append: 'line 2\n', cursor: 'len:14', truncated: false },
      })
    })

    expect(container.textContent).toContain('line 2')
  })
})
