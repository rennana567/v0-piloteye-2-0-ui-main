'use client'

import React, { useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from "@/components/ui/card"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
    MoreHorizontal,
    PlayCircle,
    CheckCircle2,
    XCircle,
    Clock,
    Search,
    ArrowUpDown,
    Atom,
    Zap,
    Network,
    RefreshCw,
    Pencil,
    Check,
    X,
    Trash2,
    Square
} from "lucide-react"
import { useLocale } from 'next-intl'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'
import { formatTaskDateTime } from '@/lib/tasks/time-format'
import { useSWRConfig } from 'swr'
import { UNIFIED_TASKS_ALL_SWR_KEY } from '@/lib/tasks/api'
import type { UnifiedTask } from '@/lib/tasks/types'

type TaskStatus = 'Running' | 'Completed' | 'Failed' | 'Waiting'
type ModuleType = 'Uni-ELF' | 'ETA' | 'Uni-AIMS'

interface Task {
    id: string
    name: string
    module: ModuleType
    moduleId: 'uni-elf' | 'eta' | 'uni-aims'
    status: TaskStatus
    createdAt: string
    creator: string // 'Agent' | 'User'
    creatorName: string
}

export default function TasksPage() {
    const t = useTranslations('tasks')
    const tc = useTranslations('common')
    const locale = useLocale()
    const { mutate } = useSWRConfig()
    const [refreshing, setRefreshing] = useState(false)
    const { tasks: unifiedTasks, refresh } = useUnifiedTasksCache('all')
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilters, setStatusFilters] = useState<TaskStatus[]>([])
    const [moduleFilters, setModuleFilters] = useState<ModuleType[]>([])
    const [creatorFilters, setCreatorFilters] = useState<string[]>([])

    // Rename states
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
    const [editValue, setEditValue] = useState("")
    const [isSaving, setIsSaving] = useState(false)

    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 10

    const [shouldAnimate, setShouldAnimate] = useState(false)
    useEffect(() => {
        if (typeof window !== 'undefined') {
            if (!sessionStorage.getItem('tasks_waterfall_animated')) {
                setShouldAnimate(true)
                sessionStorage.setItem('tasks_waterfall_animated', 'true')
            }
        }
    }, [])

    const handleRenameSave = async (task: Task) => {
        if (!editValue.trim() || editValue === task.name) {
            setEditingTaskId(null)
            return
        }

        setIsSaving(true)
        try {
            // SWR 乐观更新：本地直接修改内存缓存中的 Task Name，实现瞬间切换体验
            mutate(
                UNIFIED_TASKS_ALL_SWR_KEY,
                (cachedTasks: UnifiedTask[] = []) =>
                    cachedTasks.map((t) =>
                        t.id === task.id ? { ...t, name: editValue } : t
                    ),
                false // 不立刻触发拉取，保持本次手动修改直到下一次轮询或强制刷新
            )

            // TODO: 后续在这里对接后端 API，如：
            // await renameTaskApi(task.id, editValue)

        } catch (error) {
            console.error("Failed to rename task:", error)
        } finally {
            setIsSaving(false)
            setEditingTaskId(null)
        }
    }

    const tasks = useMemo<Task[]>(
        () => unifiedTasks.map((item) => ({
            id: item.id,
            name: item.name,
            module: item.module,
            moduleId: item.moduleId,
            status: item.status,
            createdAt: item.createdAt,
            creator: item.creator,
            creatorName: item.creatorName,
        })),
        [unifiedTasks],
    )

    const buildTaskHref = (task: Task) => {
        return `/dashboard/tasks/${encodeURIComponent(task.id)}`
    }

    // Filter tasks based on search and status
    const filteredTasks = tasks.filter(task => {
        const matchesSearch = task.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            task.id.toLowerCase().includes(searchTerm.toLowerCase())

        const matchesStatus = statusFilters.length === 0 || statusFilters.includes(task.status)
        const matchesModule = moduleFilters.length === 0 || moduleFilters.includes(task.module)
        const matchesCreator = creatorFilters.length === 0 || creatorFilters.includes(task.creator)

        return matchesSearch && matchesStatus && matchesModule && matchesCreator
    })

    // Sort tasks by createdAt (descending)
    const sortedTasks = [...filteredTasks].sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )

    // Pagination Logic
    const totalPages = Math.ceil(sortedTasks.length / itemsPerPage)
    const startIndex = (currentPage - 1) * itemsPerPage
    const paginatedTasks = sortedTasks.slice(startIndex, startIndex + itemsPerPage)

    const handlePageChange = (page: number) => {
        setCurrentPage(page)
    }

    // Calculate Statistics (based on total filtered list or overall? Usually overall makes more sense for top cards)
    const stats = {
        running: tasks.filter(t => t.status === 'Running').length,
        completed: tasks.filter(t => t.status === 'Completed').length,
        failed: tasks.filter(t => t.status === 'Failed').length,
        waiting: tasks.filter(t => t.status === 'Waiting').length,
    }

    // Helper to get status color/icon
    const statusLabelMap: Record<TaskStatus, string> = {
        Running: t('statusRunning'),
        Completed: t('statusCompleted'),
        Failed: t('statusFailed'),
        Waiting: t('statusWaiting'),
    }

    const getStatusBadge = (status: TaskStatus) => {
        const label = statusLabelMap[status]
        switch (status) {
            case 'Running':
                return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-blue-200"><PlayCircle className="w-3 h-3 mr-1 animate-pulse" /> {label}</Badge>
            case 'Completed':
                return <Badge variant="secondary" className="bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-200"><CheckCircle2 className="w-3 h-3 mr-1" /> {label}</Badge>
            case 'Failed':
                return <Badge variant="secondary" className="bg-red-500/10 text-red-600 hover:bg-red-500/20 border-red-200"><XCircle className="w-3 h-3 mr-1" /> {label}</Badge>
            case 'Waiting':
                return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-200"><Clock className="w-3 h-3 mr-1" /> {label}</Badge>
        }
    }

    // Helper for Module Icon
    const getModuleIcon = (module: ModuleType) => {
        switch (module) {
            case 'Uni-ELF': return <Atom className="h-4 w-4 text-purple-500" />
            case 'ETA': return <Zap className="h-4 w-4 text-amber-500" />
            case 'Uni-AIMS': return <Network className="h-4 w-4 text-cyan-500" />
        }
    }

    return (
        <div className={`space-y-8 ${shouldAnimate ? 'animate-in fade-in duration-500' : ''}`}>

            {/* Page Header */}
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">{t('title')}</h1>
                <p className="text-muted-foreground">{t('description')}</p>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {/* Running */}
                <div className={`relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/5 via-blue-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-blue-500/30 group ${shouldAnimate ? 'animate-in zoom-in-50 fade-in duration-500 fill-mode-both' : ''}`}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl transition-all group-hover:bg-blue-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-blue-600/80 mb-1">{t('processing')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-blue-700 dark:text-blue-400">{stats.running}</h3>
                                <span className="text-sm font-medium text-blue-600/60">{t('tasks')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                </span>
                                {t('activeExecution')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-600 ring-1 ring-inset ring-blue-500/20">
                            <PlayCircle className="h-6 w-6 animate-pulse" />
                        </div>
                    </div>
                </div>

                {/* Completed */}
                <div className={`relative overflow-hidden rounded-2xl border border-green-500/20 bg-gradient-to-br from-green-500/5 via-green-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-green-500/30 group ${shouldAnimate ? 'animate-in zoom-in-50 fade-in duration-500 fill-mode-both' : ''}`} style={shouldAnimate ? { animationDelay: '100ms' } : undefined}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-green-500/10 blur-2xl transition-all group-hover:bg-green-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-green-600/80 mb-1">{t('finished')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-green-700 dark:text-green-400">{stats.completed}</h3>
                                <span className="text-sm font-medium text-green-600/60">{t('tasks')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                {t('completedToday')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-green-500/10 p-2.5 text-green-600 ring-1 ring-inset ring-green-500/20">
                            <CheckCircle2 className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                {/* Waiting */}
                <div className={`relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/5 via-amber-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-amber-500/30 group ${shouldAnimate ? 'animate-in zoom-in-50 fade-in duration-500 fill-mode-both' : ''}`} style={shouldAnimate ? { animationDelay: '200ms' } : undefined}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-amber-500/10 blur-2xl transition-all group-hover:bg-amber-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-amber-600/80 mb-1">{t('queued')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-amber-700 dark:text-amber-400">{stats.waiting}</h3>
                                <span className="text-sm font-medium text-amber-600/60">{t('tasks')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-amber-500" />
                                {t('awaitingResources')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600 ring-1 ring-inset ring-amber-500/20">
                            <Clock className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                {/* Failed */}
                <div className={`relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-500/5 via-red-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-red-500/30 group ${shouldAnimate ? 'animate-in zoom-in-50 fade-in duration-500 fill-mode-both' : ''}`} style={shouldAnimate ? { animationDelay: '300ms' } : undefined}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-red-500/10 blur-2xl transition-all group-hover:bg-red-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-red-600/80 mb-1">{t('issues')}</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-red-700 dark:text-red-400">{stats.failed}</h3>
                                <span className="text-sm font-medium text-red-600/60">{t('tasks')}</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <XCircle className="h-3.5 w-3.5 text-red-500" />
                                {t('requiresAttention')}
                            </p>
                        </div>
                        <div className="rounded-xl bg-red-500/10 p-2.5 text-red-600 ring-1 ring-inset ring-red-500/20">
                            <XCircle className="h-6 w-6" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Task List Section */}
            <Card className={`border shadow-sm ${shouldAnimate ? 'animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both' : ''}`} style={shouldAnimate ? { animationDelay: '400ms' } : undefined}>
                <CardHeader className="pb-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle>{t('allTasks')}</CardTitle>
                            <div className="text-sm text-muted-foreground">
                                {t('showingTasks', { start: startIndex + 1, end: Math.min(startIndex + itemsPerPage, sortedTasks.length), total: sortedTasks.length })}
                            </div>
                        </div>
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
                                {tc('refresh')}
                            </Button>
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder={t('searchTasks')}
                                    className="pl-9 w-[250px]"
                                    value={searchTerm}
                                    onChange={(e) => {
                                        setSearchTerm(e.target.value)
                                        setCurrentPage(1)
                                    }}
                                />
                            </div>

                            {/* Status Filter */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={`h-9 border-dashed ${statusFilters.length > 0 ? "bg-accent" : ""}`}>
                                        <Clock className="mr-2 h-4 w-4" />
                                        {t('status')}
                                        {statusFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {statusFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    {statusFilters.length > 2 ? (
                                                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                            {statusFilters.length} {tc('selected')}
                                                        </Badge>
                                                    ) : (
                                                        statusFilters.map((status) => (
                                                            <Badge variant="secondary" key={status} className="rounded-sm px-1 font-normal">
                                                                {statusLabelMap[status]}
                                                            </Badge>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>{t('filterByStatus')}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {(['Running', 'Completed', 'Failed', 'Waiting'] as TaskStatus[]).map((s) => (
                                            <DropdownMenuCheckboxItem
                                                key={s}
                                                checked={statusFilters.includes(s)}
                                                onCheckedChange={(checked) => {
                                                    if (checked) {
                                                        setStatusFilters([...statusFilters, s])
                                                    } else {
                                                        setStatusFilters(statusFilters.filter((f) => f !== s))
                                                    }
                                                    setCurrentPage(1)
                                                }}
                                            >
                                                {statusLabelMap[s]}
                                            </DropdownMenuCheckboxItem>
                                    ))}
                                    {statusFilters.length > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => setStatusFilters([])}
                                                className="justify-center text-center"
                                            >
                                                {tc('clearFilters')}
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Module Filter */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={`h-9 border-dashed ${moduleFilters.length > 0 ? "bg-accent" : ""}`}>
                                        <Atom className="mr-2 h-4 w-4" />
                                        {t('module')}
                                        {moduleFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {moduleFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    {moduleFilters.length > 2 ? (
                                                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                            {moduleFilters.length} {tc('selected')}
                                                        </Badge>
                                                    ) : (
                                                        moduleFilters.map((module) => (
                                                            <Badge variant="secondary" key={module} className="rounded-sm px-1 font-normal">
                                                                {module}
                                                            </Badge>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>{t('filterByModule')}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {['Uni-ELF', 'ETA', 'Uni-AIMS'].map((module) => {
                                        const m = module as ModuleType
                                        return (
                                            <DropdownMenuCheckboxItem
                                                key={m}
                                                checked={moduleFilters.includes(m)}
                                                onCheckedChange={(checked) => {
                                                    if (checked) {
                                                        setModuleFilters([...moduleFilters, m])
                                                    } else {
                                                        setModuleFilters(moduleFilters.filter((f) => f !== m))
                                                    }
                                                    setCurrentPage(1)
                                                }}
                                            >
                                                {m}
                                            </DropdownMenuCheckboxItem>
                                        )
                                    })}
                                    {moduleFilters.length > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => setModuleFilters([])}
                                                className="justify-center text-center"
                                            >
                                                {tc('clearFilters')}
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* Creator Filter */}
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline" size="sm" className={`h-9 border-dashed ${creatorFilters.length > 0 ? "bg-accent" : ""}`}>
                                        <Network className="mr-2 h-4 w-4" />
                                        {t('creator')}
                                        {creatorFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {creatorFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                        {creatorFilters.length} {tc('selected')}
                                                    </Badge>
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>{t('filterByCreator')}</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {['Agent', 'User'].map((creator) => (
                                        <DropdownMenuCheckboxItem
                                            key={creator}
                                            checked={creatorFilters.includes(creator)}
                                            onCheckedChange={(checked) => {
                                                if (checked) {
                                                    setCreatorFilters([...creatorFilters, creator])
                                                } else {
                                                    setCreatorFilters(creatorFilters.filter((f) => f !== creator))
                                                }
                                                setCurrentPage(1)
                                            }}
                                        >
                                            {creator}
                                        </DropdownMenuCheckboxItem>
                                    ))}
                                    {creatorFilters.length > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => setCreatorFilters([])}
                                                className="justify-center text-center"
                                            >
                                                {tc('clearFilters')}
                                            </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {(statusFilters.length > 0 || moduleFilters.length > 0 || creatorFilters.length > 0) && (
                                <Button
                                    variant="ghost"
                                    onClick={() => {
                                        setStatusFilters([])
                                        setModuleFilters([])
                                        setCreatorFilters([])
                                        setSearchTerm('')
                                    }}
                                    className="h-8 px-2 lg:px-3"
                                >
                                    {tc('reset')}
                                    <XCircle className="ml-2 h-4 w-4" />
                                </Button>
                            )}

                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[400px]">
                                    <div className="flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors group">
                                        {t('taskName')}
                                        <ArrowUpDown className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                                    </div>
                                </TableHead>
                                <TableHead>{t('module')}</TableHead>
                                <TableHead>{t('status')}</TableHead>
                                <TableHead className="cursor-pointer hover:text-foreground">
                                    {t('createdNewestFirst')}
                                </TableHead>
                                <TableHead>{t('creator')}</TableHead>
                                <TableHead className="text-right w-[80px]">{t('actions')}</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedTasks.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        {t('noTasksFound')}
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedTasks.map((task, index) => (
                                    <TableRow key={task.id} className={`group hover:bg-muted/50 transition-colors ${shouldAnimate ? 'animate-in fade-in slide-in-from-left-4 duration-500 fill-mode-both' : ''}`} style={shouldAnimate ? { animationDelay: `${index * 50}ms` } : undefined}>
                                        <TableCell className="font-medium">
                                            {editingTaskId === task.id ? (
                                                <div className="flex flex-col gap-1 w-full min-w-[300px] max-w-full xl:min-w-[350px]">
                                                    <div className="flex items-center gap-1 w-full">
                                                        <Input
                                                            autoFocus
                                                            className="h-7 px-2 text-sm w-full"
                                                            value={editValue}
                                                            onChange={(e) => setEditValue(e.target.value)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === 'Enter') void handleRenameSave(task)
                                                                if (e.key === 'Escape') setEditingTaskId(null)
                                                            }}
                                                            disabled={isSaving}
                                                        />
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-7 w-7 text-green-600 hover:text-green-700 hover:bg-green-50"
                                                            onClick={() => { void handleRenameSave(task) }}
                                                            disabled={isSaving}
                                                        >
                                                            <Check className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-7 w-7 text-muted-foreground hover:bg-slate-100"
                                                            onClick={() => setEditingTaskId(null)}
                                                            disabled={isSaving}
                                                        >
                                                            <X className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">{task.id}</span>
                                                </div>
                                            ) : (
                                                <div className="flex flex-col group/name w-fit">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            href={buildTaskHref(task)}
                                                            className="hover:underline hover:text-primary transition-colors text-base"
                                                        >
                                                            {task.name}
                                                        </Link>
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-6 w-6 opacity-0 group-hover/name:opacity-100 transition-opacity"
                                                            onClick={() => {
                                                                setEditingTaskId(task.id)
                                                                setEditValue(task.name)
                                                            }}
                                                        >
                                                            <Pencil className="h-3 w-3 text-muted-foreground" />
                                                        </Button>
                                                    </div>
                                                    <span className="text-xs text-muted-foreground">{task.id}</span>
                                                </div>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                {getModuleIcon(task.module)}
                                                <span>{task.module}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {getStatusBadge(task.status)}
                                        </TableCell>
                                        <TableCell className="text-muted-foreground">
                                            {formatTaskDateTime(task.createdAt, locale)}
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${task.creator === 'Agent' ? 'bg-purple-100 text-purple-700' : 'bg-slate-100 text-slate-700'}`}>
                                                    {task.creator === 'Agent' ? 'AI' : 'U'}
                                                </div>
                                                <span className="text-sm">{task.creatorName}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" className="h-8 w-8 p-0">
                                                        <span className="sr-only">{tc('openMenu')}</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem disabled={task.status !== 'Running'} className="gap-2 cursor-pointer">
                                                        <Square className="h-4 w-4" />
                                                        <span>{t('stopTask')}</span>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="text-red-600 focus:bg-red-50 focus:text-red-700 gap-2 cursor-pointer">
                                                        <Trash2 className="h-4 w-4 text-red-500" />
                                                        <span>{t('deleteTask')}</span>
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>

                    {/* Pagination Controls */}
                    <div className="mt-4 border-t pt-4">
                        <Pagination>
                            <PaginationContent>
                                <PaginationItem>
                                    <PaginationPrevious
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            if (currentPage > 1) handlePageChange(currentPage - 1)
                                        }}
                                        className={currentPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                    />
                                </PaginationItem>

                                {Array.from({ length: totalPages }).map((_, i) => (
                                    <PaginationItem key={i}>
                                        <PaginationLink
                                            isActive={currentPage === i + 1}
                                            onClick={(e) => {
                                                e.preventDefault()
                                                handlePageChange(i + 1)
                                            }}
                                            href="#"
                                        >
                                            {i + 1}
                                        </PaginationLink>
                                    </PaginationItem>
                                ))}

                                <PaginationItem>
                                    <PaginationNext
                                        href="#"
                                        onClick={(e) => {
                                            e.preventDefault()
                                            if (currentPage < totalPages) handlePageChange(currentPage + 1)
                                        }}
                                        className={currentPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                                    />
                                </PaginationItem>
                            </PaginationContent>
                        </Pagination>
                    </div>

                </CardContent>
            </Card>
        </div>
    )
}
