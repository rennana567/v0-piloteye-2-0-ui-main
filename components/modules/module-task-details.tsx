'use client'

import React, { useEffect, useState } from 'react'
import { TaskFrame } from './task/task-frame'
import { getUnifiedTaskDetail } from '@/lib/tasks/api'
import type { ModuleId, UnifiedTaskDetail } from '@/lib/tasks/types'

interface ModuleTaskDetailsProps {
    taskId: string
    onBack: () => void
    moduleId: ModuleId
}

/**
 * Container component for the Task Details view.
 * This component is responsible for fetching data (if needed in the future)
 * and passing it to the purely presentational TaskFrame.
 */
export function ModuleTaskDetails({ taskId, onBack, moduleId }: ModuleTaskDetailsProps) {
    const [detail, setDetail] = useState<UnifiedTaskDetail | null>(null)

    useEffect(() => {
        let active = true
        const load = async () => {
            const data = await getUnifiedTaskDetail(moduleId, taskId)
            if (!active) return
            setDetail(data)
        }
        void load()
        const shouldPoll = !taskId.startsWith('demo-')
        const timer = shouldPoll
            ? window.setInterval(() => {
                  void load()
              }, 10000)
            : null
        return () => {
            active = false
            if (timer !== null) window.clearInterval(timer)
        }
    }, [moduleId, taskId])

    return (
        <TaskFrame
            taskId={taskId}
            onBack={onBack}
            details={detail}
        />
    )
}
