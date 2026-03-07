import { API_BASE, handleJson, UNI_ELF_APP_KEY } from './client'
import type { UniElfProjectItem } from './types'

export async function listUniElfProjects(): Promise<UniElfProjectItem[]> {
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/projects`, {
    cache: 'no-store',
    credentials: 'include',
  })
  const body = await handleJson<Record<string, unknown>>(res)
  const items = (body.data as { items?: Array<Record<string, unknown>> } | undefined)?.items ?? []
  return items
    .map((item) => ({
      project_id: Number(item.project_id),
      project_name: String(item.project_name ?? ''),
    }))
    .filter((item) => Number.isFinite(item.project_id) && item.project_id > 0)
}
