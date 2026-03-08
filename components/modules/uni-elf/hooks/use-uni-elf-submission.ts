'use client'

import { useState } from 'react'

import { toast } from '@/hooks/use-toast'
import { submitUniElfTask, type UniElfTaskUploadFile } from '@/lib/uni-elf'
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

  const submit = async (payload: { input: Record<string, unknown>; files?: UniElfTaskUploadFile[] }) => {
    if (!projectState.projectId) return false
    setSubmitLoading(true)
    try {
      await submitUniElfTask({
        module_id: moduleId,
        project_id: projectState.projectId,
        input: payload.input,
        files: payload.files,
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
