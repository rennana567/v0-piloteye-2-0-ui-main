import { API_BASE, handleJson, UNI_ELF_APP_KEY } from './client'
import type { UniElfModuleMeta } from './types'

export async function listUniElfModules(): Promise<UniElfModuleMeta[]> {
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/modules`, {
    cache: 'no-store',
    credentials: 'include',
  })
  const body = await handleJson<Record<string, unknown>>(res)
  const items = (body.data as { items?: Array<Record<string, unknown>> } | undefined)?.items ?? []
  return items.map((item) => ({
    module_id: String(item.module_id ?? ''),
    name: String(item.name ?? ''),
    description: String(item.description ?? ''),
    group_id: String(item.group_id ?? ''),
    group_name: String(item.group_name ?? ''),
  }))
}
