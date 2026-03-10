'use client'

import { useEffect, useMemo, useReducer } from 'react'

import { getTaskSnapshot, streamTaskEvents } from '@/lib/tasks/task-stream-api'
import { applyTaskStreamEvent, createTaskStreamState } from '@/lib/tasks/task-stream-reducer'
import type { UnifiedTaskDetail, ModuleId } from '@/lib/tasks/types'

function resolveAppKey(moduleId?: ModuleId | 'all') {
  if (!moduleId || moduleId === 'all') return 'uni-elf'
  return moduleId
}

function normalizeStatus(status: string | undefined): UnifiedTaskDetail['status'] {
  const normalized = String(status ?? '').toLowerCase()
  if (normalized.includes('fail') || normalized.includes('error')) return 'Failed'
  if (normalized.includes('complete') || normalized.includes('finish') || normalized.includes('success')) return 'Completed'
  if (normalized.includes('run')) return 'Running'
  return 'Waiting'
}

function mapSnapshotToUnifiedDetail(snapshot: NonNullable<ReturnType<typeof createTaskStreamState>['snapshot']>): UnifiedTaskDetail {
  return {
    id: String(snapshot.task.id ?? ''),
    name: snapshot.task.name || `Task ${snapshot.task.id ?? ''}`,
    module: 'Uni-ELF',
    moduleId: 'uni-elf',
    taskCategory: 'Task',
    appKey: snapshot.task.appKey,
    status: normalizeStatus(snapshot.task.status),
    createdAt: snapshot.task.createdAt || '-',
    creator: 'User',
    creatorName: snapshot.task.creatorName || '-',
    source: 'app',
    duration: snapshot.task.duration,
    startedAt: snapshot.task.startedAt,
    progress: snapshot.task.progress,
    workspacePath: snapshot.task.workspacePath,
    type: snapshot.task.name || 'Task',
    logs: snapshot.logs.text,
    steps: snapshot.steps,
    files: snapshot.files,
  }
}

export function useTaskStream(taskId: string, moduleId?: ModuleId | 'all') {
  const [state, dispatch] = useReducer(applyTaskStreamEvent, undefined, createTaskStreamState)
  const appKey = useMemo(() => resolveAppKey(moduleId), [moduleId])

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    void getTaskSnapshot(appKey, taskId)
      .then((body) => {
        if (!active) return
        dispatch({ type: 'task.snapshot', data: body.data })
        return streamTaskEvents(appKey, taskId, controller.signal, (event) => {
          if (!active) return
          dispatch(event)
        })
      })
      .catch((error) => {
        if (!active) return
        dispatch({
          type: 'task.error',
          data: { message: error instanceof Error ? error.message : 'Failed to load task stream' },
        })
      })

    return () => {
      active = false
      controller.abort()
    }
  }, [appKey, taskId])

  return {
    ...state,
    detail: state.snapshot ? mapSnapshotToUnifiedDetail(state.snapshot) : null,
  }
}
