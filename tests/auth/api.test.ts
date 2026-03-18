import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('auth api', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('gets the current user from the backend session api', async () => {
    const backendUser = {
      id: 9,
      bohrium_user_id: 'real-user',
      org_id: 'org-1',
      username: 'Real User',
      email: 'real@example.com',
      phone: '13800000000',
      nickname: 'Real Nick',
      nickname_en: 'Real Nick EN',
      user_no: 'uno-real',
      login_source: 'google_oauth',
      account_profile: {
        name: 'Real Name',
        orgs: [{ id: 1, orgNo: 'ORG-1', status: 1 }],
      },
    }
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(backendUser), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )

    const { getCurrentUser } = await import('../../lib/auth/api')
    const user = await getCurrentUser()

    expect(user).toEqual(backendUser)
  })

  it('posts to the backend logout endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(null, { status: 200 }),
    )

    const { logout } = await import('../../lib/auth/api')
    await logout()

    expect(fetchSpy).toHaveBeenCalledWith(
      'http://127.0.0.1:8000/api/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
      }),
    )
  })

  it('does not export legacy access key login helpers', async () => {
    const authApi = await import('../../lib/auth/api')

    expect('loginWithAccessKey' in authApi).toBe(false)
    expect('getStoredDevBypassUser' in authApi).toBe(false)
    expect('isBypassAllowedForHostname' in authApi).toBe(false)
  })
})
