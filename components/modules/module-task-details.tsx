'use client'

import React from 'react'
import { TaskFrame } from './task/task-frame'

interface ModuleTaskDetailsProps {
    taskId: string
    onBack: () => void
}

/**
 * Container component for the Task Details view.
 * This component is responsible for fetching data (if needed in the future)
 * and passing it to the purely presentational TaskFrame.
 */
export function ModuleTaskDetails({ taskId, onBack }: ModuleTaskDetailsProps) {
    // In a real app, useQuery(taskId) here...

    return (
        <TaskFrame
            taskId={taskId}
            onBack={onBack}
        />
    )
}
