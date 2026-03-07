import {
  getUniElfTaskDetail,
  getUniElfTaskFiles,
  getUniElfTaskLogs,
  getUniElfTaskSteps,
  listUniElfTasks,
  UNI_ELF_APP_KEY,
} from '@/lib/uni-elf/api'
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

export async function getUnifiedTaskDetail(moduleId: ModuleId | 'all', taskId: string): Promise<UnifiedTaskDetail | null> {
  if (taskId.startsWith('demo-')) {
    const scoped = moduleId === 'all' ? getDemoTasks('all') : getDemoTasks(moduleId)
    const demo = scoped.find((item) => item.id === taskId)
    return demo ? normalizeTaskDetail(demo) : null
  }

  const numericId = Number(taskId)
  if (!Number.isFinite(numericId) || numericId <= 0) {
    return null
  }

  try {
    const detailBody = await getUniElfTaskDetail(numericId)
    const data = (detailBody.data as Record<string, unknown> | undefined) ?? {}
    const merged = mapDoeJob({ ...data, id: numericId })
    let hydrated = merged
    const missingCreator = hydrated.creatorName === 'Unknown'
    const missingCreatedAt = hydrated.createdAt === '-'

    // Only backfill from list when detail payload lacks metadata.
    if (missingCreator || missingCreatedAt) {
      try {
        const listBody = await listUniElfTasks({ page: 1, pageSize: 200, queryType: 'all' })
        const items = (listBody.data as { items?: Array<Record<string, unknown>> } | undefined)?.items ?? []
        const fromListRaw = items.find((item) => String(item.id ?? item.jobId ?? item.bohrId ?? '') === String(numericId))
        if (fromListRaw) {
          const fromList = mapDoeJob(fromListRaw)
          hydrated = {
            ...hydrated,
            creatorName: missingCreator ? fromList.creatorName : hydrated.creatorName,
            createdAt: missingCreatedAt ? fromList.createdAt : hydrated.createdAt,
            creator: missingCreator ? fromList.creator : hydrated.creator,
          }
        }
      } catch {
        // Keep detail payload as source of truth when list backfill is unavailable.
      }
    }
    const normalized = normalizeTaskDetail(hydrated)
    const resolvedAppKey = hydrated.appKey || UNI_ELF_APP_KEY

    const [logsResult, stepsResult, filesResult] = await Promise.allSettled([
      getUniElfTaskLogs(numericId),
      getUniElfTaskSteps(numericId),
      getUniElfTaskFiles(numericId),
    ])

    const logsData =
      logsResult.status === 'fulfilled'
        ? ((logsResult.value.data as { text?: unknown } | undefined) ?? {})
        : {}
    const stepsData =
      stepsResult.status === 'fulfilled'
        ? ((stepsResult.value.data as { items?: Array<Record<string, unknown>> } | undefined) ?? {})
        : {}
    const filesData =
      filesResult.status === 'fulfilled'
        ? ((filesResult.value.data as { items?: Array<Record<string, unknown>> } | undefined) ?? {})
        : {}
    return {
      ...normalized,
      appKey: resolvedAppKey,
      workspacePath: typeof data.workPath === 'string' ? data.workPath : undefined,
      logs: typeof logsData.text === 'string' ? logsData.text : '',
      steps: (stepsData.items ?? []).map((item) => ({
        key: String(item.key ?? ''),
        label: String(item.label ?? item.key ?? ''),
        status:
          item.status === 'completed' || item.status === 'running' || item.status === 'pending' || item.status === 'failed'
            ? item.status
            : 'pending',
      })),
      files: (filesData.items ?? []).map((item) => ({
        path: String(item.path ?? ''),
        name: String(item.name ?? ''),
        is_dir: typeof item.is_dir === 'boolean' ? item.is_dir : undefined,
        size: typeof item.size === 'number' ? item.size : undefined,
        updated_at: typeof item.updated_at === 'string' ? item.updated_at : undefined,
        file_type: typeof item.file_type === 'string' ? item.file_type : undefined,
      })),
      subtasks: Array.isArray(data.subTasks)
        ? data.subTasks.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
        : [],
    }
  } catch {
    return null
  }
}
