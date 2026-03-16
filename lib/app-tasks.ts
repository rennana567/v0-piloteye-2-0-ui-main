import { API_BASE, handleJson } from '@/lib/uni-elf/client'

export interface AppProjectItem {
  project_id: number
  project_name: string
}

export interface AppTaskUploadFile {
  input_field: string
  filename: string
  content_base64: string
}

export interface AppTaskSubmitPayload {
  project_id: number
  input: Record<string, unknown>
  files?: AppTaskUploadFile[]
  sub_model_name?: string
}

export async function listAppProjects(appKey: string): Promise<AppProjectItem[]> {
  const res = await fetch(`${API_BASE}/api/apps/${appKey}/projects`, {
    cache: 'no-store',
    credentials: 'include',
  })
  const body = await handleJson<Record<string, unknown>>(res)
  const items = Array.isArray((body.data as Record<string, unknown> | undefined)?.items)
    ? (((body.data as Record<string, unknown>).items as Array<Record<string, unknown>>))
    : []

  return items.map((item) => ({
    project_id: Number(item.project_id ?? 0),
    project_name: String(item.project_name ?? ''),
  }))
}

export async function submitAppTask(appKey: string, payload: AppTaskSubmitPayload): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${appKey}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  return handleJson<Record<string, unknown>>(res)
}

