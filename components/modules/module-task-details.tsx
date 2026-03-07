'use client'

import React, { useEffect, useRef, useState } from 'react'
import { TaskFrame } from './task/task-frame'
import { getUnifiedTaskDetail } from '@/lib/tasks/api'
import type { ModuleId, UnifiedTaskDetail } from '@/lib/tasks/types'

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
    const [detail, setDetail] = useState<UnifiedTaskDetail | null>(null)
    const detailSignatureRef = useRef<string>('')

    useEffect(() => {
        let active = true
        let timer: number | null = null
        const shouldPoll = !taskId.startsWith('demo-')

        const isTerminalStatus = (status: string | undefined) => {
            const normalized = String(status ?? '').toLowerCase()
            return normalized.includes('complete')
                || normalized.includes('finish')
                || normalized.includes('success')
                || normalized.includes('fail')
                || normalized.includes('stop')
                || normalized.includes('terminate')
        }

        const scheduleNext = () => {
            if (!active || !shouldPoll || timer !== null) return
            timer = window.setTimeout(() => {
                timer = null
                void load()
            }, 10000)
        }

        const load = async () => {
            try {
                const data = await getUnifiedTaskDetail(moduleId ?? 'all', taskId)
                if (!active) return

                const nextSignature = JSON.stringify(data)
                if (detailSignatureRef.current !== nextSignature) {
                    detailSignatureRef.current = nextSignature
                    setDetail(data)
                }

                if (!isTerminalStatus(data?.status)) scheduleNext()
            } catch {
                if (active && shouldPoll) scheduleNext()
            }
        }

        void load()

        return () => {
            active = false
            if (timer !== null) window.clearTimeout(timer)
        }
    }, [moduleId, taskId])

    return (
        <TaskFrame
            taskId={taskId}
            details={detail}
            backMeta={backMeta}
        />
    )
}
