const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'
const DEV_BYPASS_TOKEN = '__DEV_BYPASS__'
const DEV_BYPASS_STORAGE_KEY = 'piloteye_dev_bypass_user'

const DEV_BYPASS_USER: CurrentUser = {
  id: -1,
  bohrium_user_id: 'dev-bypass-user',
  username: 'Dev User',
}

export interface CurrentUser {
  id: number
  bohrium_user_id: string
  username: string
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

function canUseDevBypass(accessKey?: string): boolean {
  if (accessKey !== DEV_BYPASS_TOKEN) return false
  if (typeof window === 'undefined') {
    return process.env.NODE_ENV === 'test'
  }
  return isBypassAllowedForHostname(
    window.location.hostname,
    process.env.NEXT_PUBLIC_ENABLE_PREVIEW_BYPASS === 'true',
  )
}

export function isBypassAllowedForHostname(hostname: string, previewBypassEnabled: boolean): boolean {
  return hostname === 'localhost' || hostname === '127.0.0.1' || previewBypassEnabled
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null
  return window.localStorage
}

function setStoredDevBypassUser(user: CurrentUser | null): void {
  const storage = getStorage()
  if (!storage) return
  if (user) {
    storage.setItem(DEV_BYPASS_STORAGE_KEY, JSON.stringify(user))
    return
  }
  storage.removeItem(DEV_BYPASS_STORAGE_KEY)
}

export function getStoredDevBypassUser(): CurrentUser | null {
  const storage = getStorage()
  const raw = storage?.getItem(DEV_BYPASS_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as CurrentUser
  } catch {
    storage?.removeItem(DEV_BYPASS_STORAGE_KEY)
    return null
  }
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new ApiError(res.status, text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export async function loginWithAccessKey(accessKey: string): Promise<CurrentUser> {
  if (canUseDevBypass(accessKey)) {
    setStoredDevBypassUser(DEV_BYPASS_USER)
    return DEV_BYPASS_USER
  }

  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ access_key: accessKey }),
  })
  return handleJson<CurrentUser>(res)
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const devBypassUser = getStoredDevBypassUser()
  if (devBypassUser) {
    return devBypassUser
  }

  const res = await fetch(`${API_BASE}/api/auth/me`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<CurrentUser>(res)
}

export async function logout(): Promise<void> {
  if (getStoredDevBypassUser()) {
    setStoredDevBypassUser(null)
    return
  }

  const res = await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!res.ok) {
    throw new ApiError(res.status, 'Logout failed')
  }
}
