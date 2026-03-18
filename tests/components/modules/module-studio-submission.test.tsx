import React from 'react'
import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('@/components/modules/uni-elf/hooks/use-uni-elf-submission', () => ({
  useUniElfSubmission: () => ({
    projects: [{ project_id: 2644046, project_name: 'Uni-ELF' }],
    projectId: 2644046,
    setProjectId: vi.fn(),
    isLoading: false,
    error: null,
    submitLoading: false,
    submit: vi.fn(async () => true),
  }),
}))

import { ModuleStudioSubmission } from '@/components/modules/module-studio-submission'

describe('ModuleStudioSubmission', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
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

  it('renders a real QSAR workbench instead of the unavailable placeholder', async () => {
    await act(async () => {
      root.render(
        <ModuleStudioSubmission
          targetFunction={{
            id: 'qsar',
            name: 'UniELF-QSAR',
            description: 'DoE, Finetune, Inference, & Scoring.',
          }}
        />,
      )
    })

    expect(container.textContent).toContain('UniELF-QSAR')
    expect(container.textContent).toContain('Choose a sub-workflow')
    expect(container.textContent).not.toContain('UniELF-QSAR is not in this round')
  })
})
