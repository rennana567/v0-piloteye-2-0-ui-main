const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'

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

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new ApiError(res.status, text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export async function loginWithAccessKey(accessKey: string): Promise<CurrentUser> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ access_key: accessKey }),
  })
  return handleJson<CurrentUser>(res)
}

export async function getCurrentUser(): Promise<CurrentUser> {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<CurrentUser>(res)
}

export async function logout(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/auth/logout`, {
    method: 'POST',
    credentials: 'include',
  })
  if (!res.ok) {
    throw new ApiError(res.status, 'Logout failed')
  }
}
