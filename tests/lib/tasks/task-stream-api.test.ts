import { afterEach, describe, expect, it, vi } from 'vitest'

import { getTaskSnapshot, streamTaskEvents } from '@/lib/tasks/task-stream-api'

describe('task-stream-api', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('loads task snapshot from the new snapshot endpoint', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            code: 0,
            data: {
              task: { id: 174769, appKey: 'uni-elf', status: 'running' },
              steps: [],
              logs: { text: 'line 1\n', cursor: 'len:7', truncated: false },
              files: [],
            },
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    )

    const body = await getTaskSnapshot('uni-elf', '174769')
    expect(body.data.task.id).toBe(174769)
  })

  it('parses fetch-based sse task events', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          'data: {"type":"task.snapshot","data":{"task":{"id":174769},"steps":[],"logs":{"text":"line 1\\n","cursor":"len:7","truncated":false},"files":[]}}\n\n' +
            'data: {"type":"task.logs.delta","data":{"append":"line 2\\n","cursor":"len:14","truncated":false}}\n\n',
          { status: 200, headers: { 'Content-Type': 'text/event-stream' } },
        ),
      ),
    )

    const events: Array<{ type: string }> = []
    await streamTaskEvents('uni-elf', '174769', new AbortController().signal, (event) => {
      events.push(event)
    })

    expect(events.map((item) => item.type)).toEqual(['task.snapshot', 'task.logs.delta'])
  })
})
