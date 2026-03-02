'use client'

import { useMemo } from 'react'
import useSWR from 'swr'

import { listUnifiedTasks, UNIFIED_TASKS_ALL_SWR_KEY } from './api'
import type { ModuleId, UnifiedTask } from './types'

export function useUnifiedTasksCache(moduleId: ModuleId | 'all' = 'all') {
  const { data, error, isLoading, isValidating, mutate } = useSWR<UnifiedTask[]>(
    UNIFIED_TASKS_ALL_SWR_KEY,
    () => listUnifiedTasks('all'),
    {
      refreshInterval: 10000,
      dedupingInterval: 3000,
      revalidateOnFocus: false,
    },
  )

  const tasks = useMemo(() => {
    const all = data ?? []
    if (moduleId === 'all') return all
    return all.filter((item) => item.moduleId === moduleId)
  }, [data, moduleId])

  return {
    tasks,
    error,
    isLoading,
    isValidating,
    refresh: () => mutate(),
  }
}

