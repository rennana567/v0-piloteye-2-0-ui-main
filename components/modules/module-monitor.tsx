'use client'

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Play, CheckCircle2, XCircle, Clock, MoreHorizontal, FileText, ArrowRight, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ModuleTab } from './module-shell'
import type { ModuleId } from '@/lib/tasks/types'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'
import { useTranslations } from 'next-intl'

export interface MonitorTask {
    id: string
    name: string
    type: string
    status: 'running' | 'completed' | 'failed' | 'queued'
    progress?: number
    createdAt: string
    author: string
}

interface ModuleMonitorProps {
    navigate: (tab: ModuleTab) => void
    moduleId: ModuleId
    onViewTask?: (taskId: string) => void
}

export function ModuleMonitor({ navigate, moduleId, onViewTask }: ModuleMonitorProps) {
    const [refreshing, setRefreshing] = useState(false)
    const { tasks, refresh } = useUnifiedTasksCache(moduleId)
    const t = useTranslations('moduleMonitor')

    const liveTasks = useMemo<MonitorTask[]>(() =>
        tasks.map((item) => ({
            id: item.id,
            name: item.name,
            type: item.raw?.subModelName ? String(item.raw.subModelName) : 'Task',
            status:
                item.status === 'Completed'
                    ? 'completed'
                    : item.status === 'Failed'
                        ? 'failed'
                        : item.status === 'Running'
                            ? 'running'
                            : 'queued',
            progress: typeof item.raw?.progress === 'number' ? item.raw.progress : undefined,
            createdAt: String(item.createdAt ?? '-'),
            author: String(item.creatorName ?? 'Unknown'),
        })), [tasks])

    const sourceNotReady = useMemo(
        () => moduleId !== 'uni-elf' && liveTasks.length > 0 && liveTasks.every((x) => x.id.startsWith('demo-')),
        [liveTasks, moduleId],
    )

    const stats = useMemo(() => ({
        completed: liveTasks.filter((task) => task.status === 'completed').length,
        running: liveTasks.filter((task) => task.status === 'running').length,
    }), [liveTasks])


    return (
        <div className="space-y-6">

            {/* 1. Header / Quick Actions */}
            <div className="flex flex-col md:flex-row gap-6 items-stretch">
                {/* New Task Entry Card */}
                <motion.button
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.4 }}
                    whileHover={{ transition: { duration: 0.2 } }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => navigate('studio')}
                    className="group relative flex-1 min-h-[90px] p-5 rounded-2xl border-2 border-dashed border-primary/20 hover:border-primary/50 bg-primary/5 hover:bg-primary/10 transition-colors duration-200 flex flex-col justify-between text-left overflow-hidden"
                >
                    <div className="relative z-10 flex items-center justify-between w-full h-full">
                        <div className="space-y-1.5 max-w-[80%]">
                            <h3 className="text-lg font-bold font-display flex items-center gap-2">
                                <span className="p-1.5 rounded-lg bg-primary/10 text-primary">
                                    <Plus className="h-4 w-4" />
                                </span>
                                {t('createNewTask')}
                            </h3>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                {t('createNewTaskDesc')}
                            </p>
                        </div>
                        <div
                            className="
                                relative z-10 inline-flex shrink-0 items-center gap-2 self-center rounded-full
                                border border-primary/20 bg-white/80 px-4 py-2 text-sm font-semibold text-primary
                                shadow-[0_8px_24px_-16px_rgba(37,99,235,0.55)] backdrop-blur-sm
                                transition-all duration-200
                                group-hover:border-primary/40 group-hover:bg-primary group-hover:text-primary-foreground group-hover:shadow-[0_12px_28px_-14px_rgba(37,99,235,0.45)]
                                group-active:scale-[0.98]
                                group-focus-visible:ring-2 group-focus-visible:ring-primary/30
                            "
                        >
                            <span>{t('enterStudio')}</span>
                            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </div>
                    </div>

                    {/* Decorative Background Blur */}
                    <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-500" />
                </motion.button>
            </div>

            {/* 2. Task List */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        {t('recentTasks')}
                    </h2>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                            onClick={() => {
                                setRefreshing(true)
                                void refresh().finally(() => setRefreshing(false))
                            }}
                            disabled={refreshing}
                        >
                            <RefreshCw className={`h-4 w-4 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
                            {t('refresh')}
                        </Button>
                        <Button variant="ghost" size="sm" className="text-muted-foreground">{t('viewAll')}</Button>
                    </div>
                </div>
                {sourceNotReady ? (
                    <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        {t('demoData')}
                    </div>
                ) : null}

                <div className="grid gap-3">
                    {liveTasks.length === 0 ? (
                        <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                            {t('noTasks')}
                        </div>
                    ) : null}
                    {liveTasks.map((task, index) => (
                        <div
                            key={`${task.id}-${index}`}
                            onClick={() => onViewTask?.(task.id)}
                            className="group grid grid-cols-[auto_1fr_200px_140px_auto] items-center gap-6 p-4 rounded-xl border bg-card hover:border-primary/40 hover:bg-accent/40 transition-colors duration-200 cursor-pointer"
                        >
                            {/* 1. Icon */}
                            <div className="h-12 w-12 rounded-lg bg-muted/40 flex items-center justify-center shrink-0 border border-border group-hover:scale-105 transition-transform duration-300">
                                <FileText className="h-6 w-6 text-foreground/70" />
                            </div>

                            {/* 2. Main Info (Name + Meta) */}
                            <div className="min-w-0 flex flex-col gap-1">
                                <h4 className="font-bold text-base truncate group-hover:text-primary transition-colors">
                                    {task.name}
                                </h4>
                                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span className="font-medium">{task.author}</span>
                                    <span className="text-border">•</span>
                                    <span className="font-mono">{task.createdAt}</span>
                                </div>
                            </div>

                            {/* 3. Type Badge */}
                            <div className="flex justify-start">
                                <Badge variant="outline" className="text-xs h-7 px-3 bg-background/50 text-muted-foreground font-medium">
                                    {task.type}
                                </Badge>
                            </div>

                            {/* 4. Status */}
                            <div className="flex justify-end w-full">
                                <StatusBadge status={task.status} labels={{ running: t('running'), completed: t('completed'), failed: t('failed'), queued: t('queued') }} />
                            </div>

                            {/* 5. Actions */}
                            <div className="pl-2 border-l border-border" onClick={(e) => e.stopPropagation()}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => onViewTask?.(task.id)}>{t('viewDetails')}</DropdownMenuItem>
                                        <DropdownMenuItem>{t('duplicateParams')}</DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem className="text-red-500">{t('stopTask')}</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    )
}

function StatusBadge({ status, labels }: { status: MonitorTask['status']; labels: Record<string, string> }) {
    const badgeBase = "w-[120px] justify-center text-xs py-1 font-medium border"

    switch (status) {
        case 'running':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="secondary" className={`${badgeBase} bg-blue-500/10 text-blue-500 border-blue-500/20`}>
                        <Play className="h-3 w-3 mr-2 fill-current" /> {labels.running}
                    </Badge>
                </div>
            )
        case 'completed':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="secondary" className={`${badgeBase} bg-green-500/10 text-green-500 border-green-500/20`}>
                        <CheckCircle2 className="h-3 w-3 mr-2" /> {labels.completed}
                    </Badge>
                </div>
            )
        case 'failed':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="secondary" className={`${badgeBase} bg-red-500/10 text-red-500 border-red-500/20`}>
                        <XCircle className="h-3 w-3 mr-2" /> {labels.failed}
                    </Badge>
                </div>
            )
        case 'queued':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="outline" className={`${badgeBase} text-muted-foreground`}>
                        <Clock className="h-3 w-3 mr-2" /> {labels.queued}
                    </Badge>
                </div>
            )
    }
}
