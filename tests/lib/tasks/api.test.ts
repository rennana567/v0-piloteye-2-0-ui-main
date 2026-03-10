import { describe, expect, it } from 'vitest'

describe('legacy task detail api cleanup', () => {
  it('does not export getUnifiedTaskDetail anymore', async () => {
    const api = await import('@/lib/tasks/api')
    expect('getUnifiedTaskDetail' in api).toBe(false)
  })

  it('does not export legacy uni-elf task detail helpers anymore', async () => {
    const api = await import('@/lib/uni-elf')
    expect('getUniElfTaskDetail' in api).toBe(false)
    expect('getUniElfTaskFiles' in api).toBe(false)
    expect('getUniElfTaskFileContent' in api).toBe(false)
    expect('getUniElfTaskFileDownloadUrl' in api).toBe(false)
  })
})
