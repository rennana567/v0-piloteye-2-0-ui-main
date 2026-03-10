import { listUniElfTasks, UNI_ELF_APP_KEY } from '@/lib/uni-elf'
import { getDemoTasks } from './demo'
import { getTaskIdentity, inferModule, inferTaskCategory } from './visibility'
import type { ModuleId, TaskStatus, UnifiedTask, UnifiedTaskDetail } from './types'
import { getUniElfTaskType, getUniElfModuleLabel } from '@/components/modules/uni-elf/module-meta'

export const UNIFIED_TASKS_ALL_SWR_KEY = 'tasks:unified:all'

function firstNonEmptyString(...values: unknown[]): string {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim()
    if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  }
  return ''
}

function mapDoeStatus(status: unknown): TaskStatus {
  const statusCode =
    typeof status === 'number'
      ? status
      : (typeof status === 'string' && /^-?\d+$/.test(status.trim()) ? Number(status.trim()) : null)

  if (typeof statusCode === 'number' && Number.isFinite(statusCode)) {
    // App job status code (dp-bohrium-web AppStatusCode).
    if (statusCode === 10) return 'Completed'
    if ([30, 31].includes(statusCode)) return 'Failed'
    if ([0].includes(statusCode)) return 'Waiting'

    // Aligned with dp-bohrium-web StatusCode.
    if (statusCode === -1) return 'Failed'
    if (statusCode === 1) return 'Running'
    if (statusCode === 2) return 'Completed'
    if ([-11, -10, 0, 3, 4, 5, 6, 9, 20].includes(statusCode)) return 'Waiting'
    if (statusCode === 21) return 'Running'
    return 'Waiting'
  }

  const value = String(status ?? '').toLowerCase()
  if (value.includes('finish') || value.includes('success') || value.includes('complete')) return 'Completed'
  if (value.includes('fail') || value.includes('error') || value.includes('stop') || value.includes('terminate')) return 'Failed'
  if (value.includes('running') || value.includes('run') || value.includes('process') || value.includes('运行')) return 'Running'
  if (value.includes('queue') || value.includes('pending') || value.includes('wait') || value.includes('排队') || value.includes('提交')) return 'Waiting'
  return 'Waiting'
}

function toDateText(value: unknown): string {
  if (typeof value === 'string' && value.trim()) return value
  if (typeof value === 'number' && Number.isFinite(value)) {
    const maybeMs = value > 1e12 ? value : value * 1000
    const d = new Date(maybeMs)
    if (!Number.isNaN(d.getTime())) return d.toISOString().replace('T', ' ').slice(0, 19)
  }
  return '-'
}

function mapDoeJob(item: Record<string, unknown>): UnifiedTask {
  const rawId = item.id ?? item.jobId ?? item.bohrId
  const id = String(rawId ?? '')
  const title = String(item.jobName ?? item.appTitle ?? item.subModelName ?? `Job ${id}`)
  const creatorName =
    firstNonEmptyString(
      item.creator,
      item.submitUserName,
      item.userName,
      item.username,
      item.creatorName,
      item.createUserName,
      item.createdBy,
      item.ownerName,
      item.bohriumUsername,
    ) || 'Unknown'
  const createdAt = toDateText(
    item.createTime ??
      item.createdAt ??
      item.gmtCreate ??
      item.ctime ??
      item.startTime ??
      item.submitTime ??
      item.gmtCreateTime,
  )
  const { module, moduleId } = inferModule(item)
  const identity = getTaskIdentity(item)

  return {
    id,
    name: title,
    module,
    moduleId,
    taskCategory: inferTaskCategory(item),
    appKey: identity.appKey || UNI_ELF_APP_KEY,
    status: mapDoeStatus(item.webStatus ?? item.status ?? item.statusEn ?? item.stateEn),
    createdAt,
    creator: 'User',
    creatorName,
    source: 'app',
    raw: item,
  }
}

function normalizeTaskDetail(task: UnifiedTask): UnifiedTaskDetail {
  const raw = task.raw ?? {}
  return {
    ...task,
    startedAt: task.createdAt,
    duration: String(raw.spendTime ?? raw.duration ?? '-'),
    progress: typeof raw.progress === 'number' ? raw.progress : undefined,
    type: getUniElfTaskType(typeof raw.moduleId === 'string' ? raw.moduleId : undefined, String(raw.subModelName ?? raw.appTitle ?? 'Uni-ELF')),
    params: [
      { label: 'App', value: String(raw.appKey ?? raw.appTitle ?? UNI_ELF_APP_KEY) },
      { label: 'Module', value: getUniElfModuleLabel(typeof raw.moduleId === 'string' ? raw.moduleId : undefined) },
      { label: 'Sub Model', value: String(raw.subModelName ?? '-') },
      { label: 'Project', value: String(raw.projectId ?? raw.project_id ?? '-') },
      { label: 'Job ID', value: task.id },
    ],
  }
}

export async function listUnifiedTasks(moduleId: ModuleId | 'all'): Promise<UnifiedTask[]> {
  const demoTasks = getDemoTasks(moduleId)
  try {
    const body = await listUniElfTasks({ page: 1, pageSize: 200, queryType: 'all' })
    const items = (body.data as { items?: Array<Record<string, unknown>> } | undefined)?.items ?? []
    const realTasks = items.map(mapDoeJob).filter((item) => moduleId === 'all' || item.moduleId === moduleId)
    return [...realTasks, ...demoTasks]
  } catch {
    return demoTasks
  }
}
