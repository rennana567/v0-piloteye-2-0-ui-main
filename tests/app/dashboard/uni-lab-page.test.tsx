import React from 'react'
import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const navigationState = vi.hoisted(() => ({
  pathname: '/dashboard/uni-lab',
}))

const router = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

vi.mock('next/navigation', () => ({
  usePathname: () => navigationState.pathname,
  useRouter: () => router,
  useSearchParams: () => new URLSearchParams(),
}))

vi.mock('@/lib/auth/api', () => ({
  getCurrentUser: vi.fn(async () => ({
    id: 1,
    bohrium_user_id: '10001',
    org_id: 'ORG-1',
    username: 'piloteye',
    email: 'piloteye@example.com',
    phone: '',
    nickname: 'Piloteye User',
    nickname_en: '',
    user_no: 'USR-1',
    login_source: 'mock',
    account_profile: {
      id: 1,
      orgs: [{ id: 1, orgNo: 'ORG-1', status: 1 }],
    },
  })),
  logout: vi.fn(async () => {}),
}))

vi.mock('@/lib/copilot/storage', () => ({
  loadRecentConversations: vi.fn(() => []),
  persistRecentConversations: vi.fn((items) => items),
}))

vi.mock('@/lib/copilot/api', () => ({
  createConversation: vi.fn(),
  deleteConversation: vi.fn(),
  renameConversation: vi.fn(),
}))

vi.mock('@/app/dashboard/_components/session-list-item', () => ({
  SessionListItem: ({ title }: { title: string }) => <div>{title}</div>,
}))

import DashboardLayout from '@/app/dashboard/layout'
import UniLabPage from '@/app/dashboard/uni-lab/page'

describe('UniLab dashboard integration', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
    navigationState.pathname = '/dashboard/uni-lab'
    router.push.mockReset()
    router.replace.mockReset()
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  it('renders a mock uni-lab workspace page', async () => {
    await act(async () => {
      root.render(<UniLabPage />)
    })

    expect(container.textContent).toContain('Uni-Lab')
    expect(container.textContent).toContain('Mock workspace')
  })

  it('shows the uni-lab item in the dashboard sidebar and marks it active', async () => {
    await act(async () => {
      root.render(
        <DashboardLayout>
          <div>Child page</div>
        </DashboardLayout>,
      )
      await Promise.resolve()
    })

    const uniLabLink = Array.from(container.querySelectorAll<HTMLAnchorElement>('a')).find(
      (link) => link.textContent?.includes('Uni-Lab'),
    )

    expect(uniLabLink).not.toBeUndefined()
    expect(uniLabLink?.getAttribute('href')).toBe('/dashboard/uni-lab')
    expect(uniLabLink?.className).toContain('bg-primary text-primary-foreground')
  })
})
