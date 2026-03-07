import { API_BASE, handleJson, UNI_ELF_APP_KEY } from './client'
import type { UniElfTaskSubmitPayload } from './types'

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
