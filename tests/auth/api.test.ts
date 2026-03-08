import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

describe('auth api dev bypass', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.unstubAllEnvs()
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('stores a mock user when the development bypass token is used', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { loginWithAccessKey, getStoredDevBypassUser } = await import('../../lib/auth/api')

    const user = await loginWithAccessKey('__DEV_BYPASS__')

    expect(user).toMatchObject({ username: 'Dev User', bohrium_user_id: 'dev-bypass-user' })
    expect(getStoredDevBypassUser()).toEqual(user)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('falls back to backend login for non-bypass values', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const backendUser = { id: 9, bohrium_user_id: 'real-user', username: 'Real User' }
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(backendUser), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    )
    const { loginWithAccessKey, getStoredDevBypassUser } = await import('../../lib/auth/api')

    const user = await loginWithAccessKey('ak-real')

    expect(user).toEqual(backendUser)
    expect(getStoredDevBypassUser()).toBeNull()
    expect(fetchSpy).toHaveBeenCalledTimes(1)
  })

  it('returns the stored mock user before contacting the backend', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { loginWithAccessKey, getCurrentUser } = await import('../../lib/auth/api')

    await loginWithAccessKey('__DEV_BYPASS__')
    const user = await getCurrentUser()

    expect(user).toMatchObject({ username: 'Dev User', bohrium_user_id: 'dev-bypass-user' })
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('clears the stored mock user on logout without calling the backend', async () => {
    vi.stubEnv('NODE_ENV', 'development')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const { loginWithAccessKey, logout, getStoredDevBypassUser } = await import('../../lib/auth/api')

    await loginWithAccessKey('__DEV_BYPASS__')
    await logout()

    expect(getStoredDevBypassUser()).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('treats preview bypass env as a valid bypass source for non-local hosts', async () => {
    const { isBypassAllowedForHostname } = await import('../../lib/auth/api')

    expect(isBypassAllowedForHostname('preview.example.vercel.app', true)).toBe(true)
    expect(isBypassAllowedForHostname('preview.example.vercel.app', false)).toBe(false)
  })
})
