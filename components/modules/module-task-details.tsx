'use client'

import React from 'react'
import { TaskFrame } from './task/task-frame'
import type { ModuleId } from '@/lib/tasks/types'
import { useTaskStream } from './task/use-task-stream'

interface ModuleTaskDetailsProps {
    taskId: string
    moduleId?: ModuleId | 'all'
    backMeta?: { href: string; label: string }
}

/**
 * Container component for the Task Details view.
 * This component is responsible for fetching data (if needed in the future)
 * and passing it to the purely presentational TaskFrame.
 */
export function ModuleTaskDetails({ taskId, moduleId, backMeta }: ModuleTaskDetailsProps) {
    const { detail } = useTaskStream(taskId, moduleId)

    return (
        <TaskFrame
            taskId={taskId}
            details={detail}
            backMeta={backMeta}
        />
    )
}
