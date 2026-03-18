'use client'

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from '@/i18n/navigation'
import {
    Clock,
    CheckCircle2,
    XCircle,
    Play,
    Download,
    Share2,
    MoreHorizontal,
    Box,
    User,
    CalendarDays,
    ArrowLeft,
} from 'lucide-react'
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import type { UnifiedTaskDetail } from '@/lib/tasks/types'
import { formatTaskDateTime } from '@/lib/tasks/time-format'

interface TaskFrameProps {
    taskId: string
    details?: (UnifiedTaskDetail & { author?: string }) | null
    backMeta?: { href: string; label: string }
}

import { TaskSidebar } from './task-sidebar'
import { TaskOverview } from './views/task-overview'
import { TaskAnalysis } from './views/task-analysis'
import { TaskResults } from './views/task-results'

export function TaskFrame({ taskId, details, backMeta }: TaskFrameProps) {
    const [activeSection, setActiveSection] = useState('overview')
    const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
    const resolvedDetails = useMemo(() => ({
        ...details,
        id: details?.id ?? taskId,
        name: details?.name ?? `Task ${taskId}`,
        status: details?.status ?? 'Waiting',
        duration: details?.duration ?? '-',
        startedAt: details?.startedAt ?? '-',
        type: details?.type ?? 'Task',
        author: details?.author ?? details?.creatorName ?? '-',
        files: details?.files ?? [],
    }), [details, taskId])

    // Render Content Based on Active Section
    const renderContent = () => {
        switch (activeSection) {
            case 'overview':
                return <TaskOverview details={resolvedDetails} />
            case 'analysis':
                return <TaskAnalysis type="AIMS" />
            case 'results':
                return (
                    <TaskResults
                        taskId={String(resolvedDetails.id)}
                        appKey={resolvedDetails.appKey}
                        files={resolvedDetails.files ?? []}
                        workspacePath={resolvedDetails.workspacePath}
                    />
                )
            default:
                return <TaskOverview details={resolvedDetails} />
        }
    }

    return (
        <div className="h-full flex flex-col space-y-6">

            {/* 1. Header Navigation */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between"
            >
                <div className="flex items-start gap-4">
                    {backMeta && (
                        <TooltipProvider delayDuration={150}>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button asChild variant="ghost" size="icon" className="h-8 w-8 rounded-full text-muted-foreground hover:bg-blue-50 hover:text-blue-600 mt-0.5 shrink-0 transition-colors">
                                        <Link href={backMeta.href}>
                                            <ArrowLeft className="h-4 w-4" />
                                            <span className="sr-only">{backMeta.label}</span>
                                        </Link>
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="right" className="text-xs">{backMeta.label}</TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                    )}
                    <div>
                        <h2 className="text-xl font-bold font-display flex items-center gap-3">
                            {resolvedDetails.name}
                            <StatusBadge status={resolvedDetails.status as any} />
                        </h2>
                        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted-foreground font-mono">
                            <span className="flex items-center gap-1.5">
                                <Box className="h-3 w-3" />
                                {resolvedDetails.type}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <User className="h-3 w-3" />
                                {resolvedDetails.author}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <CalendarDays className="h-3 w-3" />
                                {formatTaskDateTime(resolvedDetails.startedAt)}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <Clock className="h-3 w-3" />
                                {resolvedDetails.duration}
                            </span>
                        </div>
                    </div>
                </div>
            </motion.div>

            {/* 2. Main Layout - 2 Columns (Sidebar + Content) */}
            <div className={`flex-1 grid min-h-0 ${sidebarCollapsed ? 'grid-cols-[64px_minmax(0,1fr)] gap-5' : 'grid-cols-[220px_minmax(0,1fr)] gap-8'}`}>

                {/* Left Column: Navigation (2 cols) */}
                <TaskSidebar
                    activeSection={activeSection}
                    setActiveSection={setActiveSection}
                    collapsed={sidebarCollapsed}
                    onToggleCollapsed={() => setSidebarCollapsed((prev) => !prev)}
                />

                {/* Right Column: Dynamic Content (10 cols) */}
                <motion.div
                    key={activeSection}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="flex flex-col min-h-[500px]"
                >
                    {renderContent()}
                </motion.div>

            </div>
        </div>
    )
}

function StatusBadge({ status }: { status: string }) {
    const normalized = String(status ?? '').toLowerCase()
    switch (normalized) {
        case 'running':
        case 'run':
            return (
                <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border-blue-500/20 gap-1.5 pl-1.5 pr-2.5">
                    <Play className="h-3 w-3 fill-current" /> Running
                </Badge>
            )
        case 'completed':
        case 'finish':
        case 'finished':
        case 'success':
            return (
                <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20 gap-1.5 pl-1.5 pr-2.5">
                    <CheckCircle2 className="h-3 w-3" /> Completed
                </Badge>
            )
        case 'failed':
        case 'error':
            return (
                <Badge variant="secondary" className="bg-red-500/10 text-red-500 border-red-500/20 gap-1.5 pl-1.5 pr-2.5">
                    <XCircle className="h-3 w-3" /> Failed
                </Badge>
            )
        case 'stopped':
            return (
                <Badge variant="outline" className="text-muted-foreground gap-1.5 pl-1.5 pr-2.5">
                    <Clock className="h-3 w-3" /> Stopped
                </Badge>
            )
        case 'terminating':
            return (
                <Badge variant="outline" className="text-muted-foreground gap-1.5 pl-1.5 pr-2.5">
                    <Clock className="h-3 w-3" /> Terminating
                </Badge>
            )
        case 'waiting':
        case 'queued':
        default:
            return (
                <Badge variant="outline" className="text-muted-foreground gap-1.5 pl-1.5 pr-2.5">
                    <Clock className="h-3 w-3" /> Waiting
                </Badge>
            )
    }
}
