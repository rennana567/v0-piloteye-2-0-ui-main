import React from 'react'
import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('?error=invalid_state'),
}))

import LoginPage from '@/app/login/page'

describe('LoginPage', () => {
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
    window.history.replaceState({}, '', 'http://localhost:3000/login')
  })

  it('starts oauth login when the button is clicked', async () => {
    await act(async () => {
      root.render(<LoginPage />)
    })

    const link = Array.from(container.querySelectorAll('a')).find((item) =>
      item.textContent?.includes('玻尔平台账号'),
    )
    expect(link).not.toBeNull()
    expect(link?.getAttribute('href')).toBe('http://127.0.0.1:8000/api/auth/oauth/start')
  })

  it('renders a friendly oauth error message from the query string', async () => {
    await act(async () => {
      root.render(<LoginPage />)
    })

    expect(container.textContent).toContain('登录校验失败，请重试')
  })
})
