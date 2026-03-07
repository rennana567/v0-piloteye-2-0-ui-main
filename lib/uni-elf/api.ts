const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'
const UNI_ELF_APP_KEY = 'uni-elf'

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export interface UniElfProjectItem {
  project_id: number
  project_name: string
}

export interface UniElfModuleMeta {
  module_id: string
  name: string
  description: string
  group_id: string
  group_name: string
}

export interface UniElfTaskSubmitPayload {
  module_id: string
  project_id: number
  input: Record<string, unknown>
}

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

export async function submitUniElfTask(payload: UniElfTaskSubmitPayload): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function listUniElfTasks(params?: {
  page?: number
  pageSize?: number
  queryType?: string
}): Promise<Record<string, unknown>> {
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 20
  const queryType = params?.queryType ?? 'all'
  const res = await fetch(
    `${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks?page=${page}&page_size=${pageSize}&query_type=${queryType}`,
    {
      cache: 'no-store',
      credentials: 'include',
    },
  )
  return handleJson<Record<string, unknown>>(res)
}

export async function getUniElfTaskDetail(taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks/${taskId}`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getUniElfTaskLogs(taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks/${taskId}/logs`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getUniElfTaskSteps(taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks/${taskId}/steps`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getUniElfTaskFiles(
  taskId: number,
  remoteTarget = '',
): Promise<Record<string, unknown>> {
  const query = remoteTarget ? `?remote_target=${encodeURIComponent(remoteTarget)}` : ''
  const res = await fetch(`${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks/${taskId}/files${query}`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getUniElfTaskFileContent(
  taskId: number,
  path: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(
    `${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks/${taskId}/files/content?path=${encodeURIComponent(path)}`,
    {
      cache: 'no-store',
      credentials: 'include',
    },
  )
  return handleJson<Record<string, unknown>>(res)
}

export function getUniElfTaskFileDownloadUrl(taskId: number, path: string): string {
  return `${API_BASE}/api/apps/${UNI_ELF_APP_KEY}/tasks/${taskId}/files/download?path=${encodeURIComponent(path)}`
}

export { UNI_ELF_APP_KEY }
