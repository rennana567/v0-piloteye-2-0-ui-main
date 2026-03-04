const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export interface DoeSubmitPayload {
  project_id: number
  input: {
    design_method: 'extreme_vertices' | 'simplex_centroid' | 'simplex_lattice' | 'sobol_maximin'
    design_params: Record<string, unknown>
    extra_constraint_functions: string[]
    name_list: string[]
  }
}

export interface DoeProjectItem {
  project_id: number
  project_name: string
}

export async function submitDoeJob(appKey: string, payload: DoeSubmitPayload): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function listDoeProjects(appKey: string): Promise<DoeProjectItem[]> {
  const res = await fetch(`${API_BASE}/api/apps/${encodeURIComponent(appKey)}/projects`, {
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

export async function listDoeTasks(params?: {
  appKey: string
  page?: number
  pageSize?: number
  queryType?: string
}): Promise<Record<string, unknown>> {
  const appKey = params?.appKey
  if (!appKey) throw new Error('appKey is required')
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 20
  const queryType = params?.queryType ?? 'all'
  const res = await fetch(
    `${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks?page=${page}&page_size=${pageSize}&query_type=${queryType}`,
    {
      cache: 'no-store',
      credentials: 'include',
    },
  )
  return handleJson<Record<string, unknown>>(res)
}

export async function getDoeTaskDetail(appKey: string, taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function deleteDoeTask(appKey: string, taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getDoeTaskLogs(appKey: string, taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}/logs`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getDoeTaskSteps(appKey: string, taskId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}/steps`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function getDoeTaskFiles(
  appKey: string,
  taskId: number,
  remoteTarget = '',
): Promise<Record<string, unknown>> {
  const query = remoteTarget ? `?remote_target=${encodeURIComponent(remoteTarget)}` : ''
  const res = await fetch(
    `${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}/files${query}`,
    {
      cache: 'no-store',
      credentials: 'include',
    },
  )
  return handleJson<Record<string, unknown>>(res)
}

export async function getDoeTaskFileContent(
  appKey: string,
  taskId: number,
  path: string,
): Promise<Record<string, unknown>> {
  const res = await fetch(
    `${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}/files/content?path=${encodeURIComponent(path)}`,
    {
      cache: 'no-store',
      credentials: 'include',
    },
  )
  return handleJson<Record<string, unknown>>(res)
}

export function getDoeTaskFileDownloadUrl(appKey: string, taskId: number, path: string): string {
  return `${API_BASE}/api/apps/${encodeURIComponent(appKey)}/tasks/${taskId}/files/download?path=${encodeURIComponent(path)}`
}
