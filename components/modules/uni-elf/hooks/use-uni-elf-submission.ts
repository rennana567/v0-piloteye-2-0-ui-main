'use client'

import { useState } from 'react'

import { toast } from '@/hooks/use-toast'
import { submitUniElfTask } from '@/lib/uni-elf'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'

import { useUniElfProjects } from './use-uni-elf-projects'

interface UseUniElfSubmissionOptions {
  moduleId: string
  successTitle: string
  successDescription: string
}

export function useUniElfSubmission({ moduleId, successTitle, successDescription }: UseUniElfSubmissionOptions) {
  const projectState = useUniElfProjects()
  const { refresh } = useUnifiedTasksCache('uni-elf')
  const [submitLoading, setSubmitLoading] = useState(false)

  const submit = async (input: Record<string, unknown>) => {
    if (!projectState.projectId) return false
    setSubmitLoading(true)
    try {
      await submitUniElfTask({
        module_id: moduleId,
        project_id: projectState.projectId,
        input,
      })
      await refresh()
      toast({ title: successTitle, description: successDescription })
      return true
    } catch (err) {
      toast({ title: 'Submit failed', description: err instanceof Error ? err.message : 'Unknown error' })
      return false
    } finally {
      setSubmitLoading(false)
    }
  }

  return {
    ...projectState,
    submitLoading,
    submit,
  }
}
