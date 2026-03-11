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
    if (!projectState.projectId) return null
    setSubmitLoading(true)
    try {
      const result = await submitUniElfTask({
        module_id: moduleId,
        project_id: projectState.projectId,
        input: payload.input,
        files: payload.files,
      })
      
      // The backend submit API currently forwards Bohrium's response, which uses `data.jobId`.
      let taskId: number | null = null
      
      if (typeof result === 'object' && result !== null) {
        const r = result as Record<string, unknown>
        
        // Try direct fields first
        if (typeof r.task_id === 'number') {
          taskId = r.task_id
        } else if (typeof r.id === 'number') {
          taskId = r.id
        } else if (typeof r.taskId === 'number') {
          taskId = r.taskId
        } else if (typeof r.jobId === 'number') {
          taskId = r.jobId
        }
        // Try nested structures
        else if (typeof r.task === 'object' && r.task !== null) {
          const task = r.task as Record<string, unknown>
          if (typeof task.id === 'number') {
            taskId = task.id
          } else if (typeof task.task_id === 'number') {
            taskId = task.task_id
          } else if (typeof task.jobId === 'number') {
            taskId = task.jobId
          }
        } else if (typeof r.data === 'object' && r.data !== null) {
          const data = r.data as Record<string, unknown>
          if (typeof data.task_id === 'number') {
            taskId = data.task_id
          } else if (typeof data.id === 'number') {
            taskId = data.id
          } else if (typeof data.taskId === 'number') {
            taskId = data.taskId
          } else if (typeof data.jobId === 'number') {
            taskId = data.jobId
          } else if (typeof data.launchingId === 'number') {
            taskId = data.launchingId
          } else if (typeof data.task === 'object' && data.task !== null) {
            const task = data.task as Record<string, unknown>
            if (typeof task.id === 'number') {
              taskId = task.id
            } else if (typeof task.task_id === 'number') {
              taskId = task.task_id
            } else if (typeof task.jobId === 'number') {
              taskId = task.jobId
            }
          }
        }
      }
      
      // Log the response for debugging if taskId is not found
      if (!taskId) {
        console.warn('Could not extract task_id from submit response. Response structure:', result)
        console.warn('Please check the API response format. Task ID should be returned in the response.')
      }
      
      // Always refresh the task cache
      await refresh()
      
      toast({ title: successTitle, description: successDescription })
      return taskId
    } catch (err) {
      toast({ title: 'Submit failed', description: err instanceof Error ? err.message : 'Unknown error' })
      return null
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
