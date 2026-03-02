const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export interface DoeSubmitPayload {
  app_key: string
  sub_model_name: string
  project_id: number
  input: {
    design_method: 'extreme_vertices' | 'simplex_centroid' | 'simplex_lattice' | 'sobol_maximin'
    design_params: Record<string, unknown>
    extra_constraint_functions: string[]
    name_list: string[]
  }
  output_dir?: string
}

export interface DoeProjectItem {
  project_id: number
  project_name: string
}

export async function submitDoeJob(payload: DoeSubmitPayload): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/doe/jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify(payload),
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function listDoeProjects(appKey: string): Promise<DoeProjectItem[]> {
  const res = await fetch(`${API_BASE}/api/doe/jobs/projects?app_key=${encodeURIComponent(appKey)}`, {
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

export async function listDoeJobs(params?: {
  page?: number
  pageSize?: number
  queryType?: string
}): Promise<Record<string, unknown>> {
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 20
  const queryType = params?.queryType ?? 'all'
  const res = await fetch(
    `${API_BASE}/api/doe/jobs?page=${page}&page_size=${pageSize}&query_type=${queryType}`,
    {
      cache: 'no-store',
      credentials: 'include',
    },
  )
  return handleJson<Record<string, unknown>>(res)
}

export async function getDoeJobDetail(jobId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/doe/jobs/${jobId}`, {
    cache: 'no-store',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}

export async function deleteDoeJob(jobId: number): Promise<Record<string, unknown>> {
  const res = await fetch(`${API_BASE}/api/doe/jobs/${jobId}`, {
    method: 'DELETE',
    credentials: 'include',
  })
  return handleJson<Record<string, unknown>>(res)
}
