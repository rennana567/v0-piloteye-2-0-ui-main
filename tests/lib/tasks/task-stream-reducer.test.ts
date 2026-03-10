import { describe, expect, it } from 'vitest'

import { applyTaskStreamEvent, createTaskStreamState } from '@/lib/tasks/task-stream-reducer'

describe('task-stream-reducer', () => {
  it('seeds snapshot state and appends log deltas', () => {
    const seeded = applyTaskStreamEvent(
      createTaskStreamState(),
      {
        type: 'task.snapshot',
        data: {
          task: { id: 174769, appKey: 'uni-elf', status: 'running', name: 'Demo Task' },
          steps: [],
          logs: { text: 'line 1\n', cursor: 'len:7', truncated: false },
          files: [],
        },
      },
    )

    const updated = applyTaskStreamEvent(seeded, {
      type: 'task.logs.delta',
      data: { append: 'line 2\n', cursor: 'len:14', truncated: false },
    })

    expect(updated.snapshot?.task.id).toBe(174769)
    expect(updated.snapshot?.logs.text).toBe('line 1\nline 2\n')
    expect(updated.snapshot?.logs.cursor).toBe('len:14')
  })
})
