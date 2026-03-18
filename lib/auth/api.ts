const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'

export interface CurrentUserOrg {
  id: number
  orgNo: string
  status: number
  name?: string
  fullName?: string
}

export interface CurrentUserAccountProfile {
  id: number
  name?: string
  email?: string
  phone?: string
  countryCode?: string
  userNo?: string
  loginSource?: string
  orgs?: CurrentUserOrg[]
  [key: string]: unknown
}

export interface CurrentUser {
  id: number
  bohrium_user_id: string
  org_id: string | null
  username: string
  email: string | null
  phone: string | null
  nickname: string | null
  nickname_en: string | null
  user_no: string | null
  login_source: string | null
  account_profile: CurrentUserAccountProfile | null
}

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function getOAuthStartUrl(): string {
  return `${API_BASE}/api/auth/oauth/start`
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new ApiError(res.status, text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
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
