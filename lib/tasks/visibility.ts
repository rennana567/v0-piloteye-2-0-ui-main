import type { ModuleId, ModuleType, TaskCategory } from './types'

interface TaskIdentity {
  appKey: string
  subModelName: string
  appTitle: string
  srcAppTitle: string
  projectName: string
  jobName: string
  workPath: string
}

function normalize(value: unknown): string {
  return String(value ?? '').trim()
}

function lower(value: unknown): string {
  return normalize(value).toLowerCase()
}

function extractAppKeyFromWorkPath(workPath: string): string {
  // Example: launching/app/unielf-doe-uuid1763037993/...
  const marker = '/app/'
  const idx = workPath.indexOf(marker)
  if (idx < 0) return ''
  const rest = workPath.slice(idx + marker.length)
  const end = rest.indexOf('-uuid')
  if (end <= 0) return ''
  return rest.slice(0, end)
}

function extractAppKeyFromJobName(jobName: string): string {
  // Example: job-unielf-doe-xxxx
  const value = lower(jobName)
  if (!value.startsWith('job-')) return ''
  const tail = value.slice(4)
  const parts = tail.split('-')
  if (parts.length < 3) return ''
  return parts.slice(0, -1).join('-')
}

export function getTaskIdentity(raw: Record<string, unknown>): TaskIdentity {
  const workPath = normalize(raw.workPath)
  const jobName = normalize(raw.jobName)
  const appKeyFromFields = normalize(
    raw.appKey ?? raw.srcAppKey ?? raw.sourceAppKey ?? raw.app_key,
  )

  const appKey = (
    appKeyFromFields ||
    extractAppKeyFromWorkPath(workPath) ||
    extractAppKeyFromJobName(jobName)
  ).toLowerCase()

  return {
    appKey,
    subModelName: lower(raw.subModelName),
    appTitle: lower(raw.appTitle),
    srcAppTitle: lower(raw.srcAppTitle),
    projectName: lower(raw.projectName),
    jobName: lower(jobName),
    workPath: lower(workPath),
  }
}

export function inferTaskCategory(raw: Record<string, unknown>): TaskCategory {
  const info = getTaskIdentity(raw)
  return info.appKey || 'unknown'
}

export function inferModule(raw: Record<string, unknown>): { module: ModuleType; moduleId: ModuleId } {
  const info = getTaskIdentity(raw)
  const merged = [info.appKey, info.appTitle, info.srcAppTitle, info.projectName].join(' ')

  if (merged.includes('eta')) {
    return { module: 'ETA', moduleId: 'eta' }
  }
  if (merged.includes('aims')) {
    return { module: 'Uni-AIMS', moduleId: 'uni-aims' }
  }
  return { module: 'Uni-ELF', moduleId: 'uni-elf' }
}
