'use client'

import React, { useState } from 'react'
import Link from 'next/link'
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
    PaginationEllipsis,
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
    Filter,
    ArrowUpDown,
    ListTodo,
    Atom,
    Zap,
    Network
} from "lucide-react"

// --- Mock Data ---

type TaskStatus = 'Running' | 'Completed' | 'Failed' | 'Waiting'
type ModuleType = 'Uni-ELF' | 'ETA' | 'Uni-AIMS'

interface Task {
    id: string
    name: string
    module: ModuleType
    status: TaskStatus
    createdAt: string
    creator: string // 'Agent' | 'User'
    creatorName: string
}

// Generated 25 mock tasks for pagination demo
const TASKS: Task[] = [
    { id: 'TASK-2024-001', name: 'Electrolyte Optimization Batch #1', module: 'Uni-ELF', status: 'Running', createdAt: '2025-01-28 14:30', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-002', name: 'Cycle Life Analysis - Cell 402', module: 'ETA', status: 'Completed', createdAt: '2025-01-28 10:15', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-003', name: 'SEM Image Segmentation - Anode', module: 'Uni-AIMS', status: 'Waiting', createdAt: '2025-01-28 09:00', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-004', name: 'High Voltage Additive Screening', module: 'Uni-ELF', status: 'Failed', createdAt: '2025-01-27 16:45', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-005', name: 'P2D Simulation - Thermal Runaway', module: 'ETA', status: 'Completed', createdAt: '2025-01-27 14:20', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-006', name: 'Molecular Property Prediction (Batch 12)', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-27 09:30', creator: 'User', creatorName: 'Research Assistant' },
    { id: 'TASK-2024-007', name: 'Full Cell Diagnostics', module: 'ETA', status: 'Running', createdAt: '2025-01-26 15:10', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-008', name: 'Surface Reconstruction Analysis', module: 'Uni-AIMS', status: 'Completed', createdAt: '2025-01-26 11:20', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-009', name: 'Solvent Diffusion Simulation', module: 'Uni-ELF', status: 'Completed', createdAt: '2025-01-25 16:40', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-010', name: 'Impedance Spectroscopy Fitting', module: 'ETA', status: 'Waiting', createdAt: '2025-01-25 13:15', creator: 'User', creatorName: 'Research Assistant' },
    { id: 'TASK-2024-011', name: 'Novel Cathode Material Screening', module: 'Uni-ELF', status: 'Running', createdAt: '2025-01-25 09:00', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-012', name: 'Battery Safety Stress Test', module: 'ETA', status: 'Failed', createdAt: '2025-01-24 18:20', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-013', name: 'Graphene Anode Coating Analysis', module: 'Uni-AIMS', status: 'Completed', createdAt: '2025-01-24 14:10', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-014', name: 'Electrolyte Viscosity Prediction', module: 'Uni-ELF', status: 'Completed', createdAt: '2025-01-24 11:05', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-015', name: 'Charge/Discharge Rate Capability', module: 'ETA', status: 'Completed', createdAt: '2025-01-23 17:30', creator: 'User', creatorName: 'Research Assistant' },
    { id: 'TASK-2024-016', name: 'Transition Metal Dissolution', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-23 15:45', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-017', name: 'Solid Electrolyte Interface Formation', module: 'Uni-AIMS', status: 'Running', createdAt: '2025-01-23 12:20', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-018', name: 'Calendar Aging Prediction', module: 'ETA', status: 'Completed', createdAt: '2025-01-23 09:10', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-019', name: 'Binding Energy Calculation', module: 'Uni-ELF', status: 'Failed', createdAt: '2025-01-22 16:55', creator: 'User', creatorName: 'Research Assistant' },
    { id: 'TASK-2024-020', name: 'Lithium Plating Detection', module: 'ETA', status: 'Completed', createdAt: '2025-01-22 14:30', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-021', name: 'Redox Potential Simulation', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-22 10:15', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-022', name: 'CT Scan Defect Analysis', module: 'Uni-AIMS', status: 'Completed', createdAt: '2025-01-21 17:00', creator: 'User', creatorName: 'Dr. Chen' },
    { id: 'TASK-2024-023', name: 'Ionic Transport Mechanism', module: 'Uni-ELF', status: 'Running', createdAt: '2025-01-21 11:45', creator: 'Agent', creatorName: 'AI Copilot' },
    { id: 'TASK-2024-024', name: 'Thermal Stability Assessment', module: 'ETA', status: 'Completed', createdAt: '2025-01-20 15:30', creator: 'User', creatorName: 'Research Assistant' },
    { id: 'TASK-2024-025', name: 'Recycling Efficiency Model', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-20 09:20', creator: 'Agent', creatorName: 'AI Copilot' },
]

export default function TasksPage() {
    const [searchTerm, setSearchTerm] = useState('')
    const [statusFilters, setStatusFilters] = useState<TaskStatus[]>([])
    const [moduleFilters, setModuleFilters] = useState<ModuleType[]>([])
    const [creatorFilters, setCreatorFilters] = useState<string[]>([])

    const [currentPage, setCurrentPage] = useState(1)
    const itemsPerPage = 10

    // Filter tasks based on search and status
    const filteredTasks = TASKS.filter(task => {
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
        running: TASKS.filter(t => t.status === 'Running').length,
        completed: TASKS.filter(t => t.status === 'Completed').length,
        failed: TASKS.filter(t => t.status === 'Failed').length,
        waiting: TASKS.filter(t => t.status === 'Waiting').length,
    }

    // Helper to get status color/icon
    const getStatusBadge = (status: TaskStatus) => {
        switch (status) {
            case 'Running':
                return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 border-blue-200"><PlayCircle className="w-3 h-3 mr-1 animate-pulse" /> Running</Badge>
            case 'Completed':
                return <Badge variant="secondary" className="bg-green-500/10 text-green-600 hover:bg-green-500/20 border-green-200"><CheckCircle2 className="w-3 h-3 mr-1" /> Completed</Badge>
            case 'Failed':
                return <Badge variant="secondary" className="bg-red-500/10 text-red-600 hover:bg-red-500/20 border-red-200"><XCircle className="w-3 h-3 mr-1" /> Failed</Badge>
            case 'Waiting':
                return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-200"><Clock className="w-3 h-3 mr-1" /> Waiting</Badge>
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
        <div className="space-y-8 animate-in fade-in duration-500">

            {/* Page Header */}
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">Task Management</h1>
                <p className="text-muted-foreground">Monitor and manage execution status across all Piloteye modules.</p>
            </div>

            {/* Stats Cards */}
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {/* Running */}
                <div className="relative overflow-hidden rounded-2xl border border-blue-500/20 bg-gradient-to-br from-blue-500/5 via-blue-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-blue-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both">
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-blue-500/10 blur-2xl transition-all group-hover:bg-blue-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-blue-600/80 mb-1">Processing</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-blue-700 dark:text-blue-400">{stats.running}</h3>
                                <span className="text-sm font-medium text-blue-600/60">tasks</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-500"></span>
                                </span>
                                Active execution
                            </p>
                        </div>
                        <div className="rounded-xl bg-blue-500/10 p-2.5 text-blue-600 ring-1 ring-inset ring-blue-500/20">
                            <PlayCircle className="h-6 w-6 animate-pulse" />
                        </div>
                    </div>
                </div>

                {/* Completed */}
                <div className="relative overflow-hidden rounded-2xl border border-green-500/20 bg-gradient-to-br from-green-500/5 via-green-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-green-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both" style={{ animationDelay: '100ms' }}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-green-500/10 blur-2xl transition-all group-hover:bg-green-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-green-600/80 mb-1">Finished</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-green-700 dark:text-green-400">{stats.completed}</h3>
                                <span className="text-sm font-medium text-green-600/60">tasks</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                Completed today
                            </p>
                        </div>
                        <div className="rounded-xl bg-green-500/10 p-2.5 text-green-600 ring-1 ring-inset ring-green-500/20">
                            <CheckCircle2 className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                {/* Waiting */}
                <div className="relative overflow-hidden rounded-2xl border border-amber-500/20 bg-gradient-to-br from-amber-500/5 via-amber-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-amber-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both" style={{ animationDelay: '200ms' }}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-amber-500/10 blur-2xl transition-all group-hover:bg-amber-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-amber-600/80 mb-1">Queued</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-amber-700 dark:text-amber-400">{stats.waiting}</h3>
                                <span className="text-sm font-medium text-amber-600/60">tasks</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <Clock className="h-3.5 w-3.5 text-amber-500" />
                                Awaiting resources
                            </p>
                        </div>
                        <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600 ring-1 ring-inset ring-amber-500/20">
                            <Clock className="h-6 w-6" />
                        </div>
                    </div>
                </div>

                {/* Failed */}
                <div className="relative overflow-hidden rounded-2xl border border-red-500/20 bg-gradient-to-br from-red-500/5 via-red-500/10 to-transparent p-6 shadow-sm transition-all hover:shadow-md hover:border-red-500/30 group animate-in zoom-in-50 fade-in duration-500 fill-mode-both" style={{ animationDelay: '300ms' }}>
                    <div className="absolute -right-6 -top-6 h-24 w-24 rounded-full bg-red-500/10 blur-2xl transition-all group-hover:bg-red-500/20" />
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-widest text-red-600/80 mb-1">Issues</p>
                            <div className="flex items-baseline gap-2">
                                <h3 className="text-4xl font-extrabold text-red-700 dark:text-red-400">{stats.failed}</h3>
                                <span className="text-sm font-medium text-red-600/60">tasks</span>
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground flex items-center gap-1.5">
                                <XCircle className="h-3.5 w-3.5 text-red-500" />
                                Requires attention
                            </p>
                        </div>
                        <div className="rounded-xl bg-red-500/10 p-2.5 text-red-600 ring-1 ring-inset ring-red-500/20">
                            <XCircle className="h-6 w-6" />
                        </div>
                    </div>
                </div>
            </div>

            {/* Task List Section */}
            <Card className="border shadow-sm animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both" style={{ animationDelay: '400ms' }}>
                <CardHeader className="pb-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="space-y-1">
                            <CardTitle>All Tasks</CardTitle>
                            <div className="text-sm text-muted-foreground">
                                Showing {startIndex + 1}-{Math.min(startIndex + itemsPerPage, sortedTasks.length)} of {sortedTasks.length} tasks
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    placeholder="Search tasks..."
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
                                        Status
                                        {statusFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {statusFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    {statusFilters.length > 2 ? (
                                                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                            {statusFilters.length} selected
                                                        </Badge>
                                                    ) : (
                                                        statusFilters.map((status) => (
                                                            <Badge variant="secondary" key={status} className="rounded-sm px-1 font-normal">
                                                                {status}
                                                            </Badge>
                                                        ))
                                                    )}
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
                                    <DropdownMenuSeparator />
                                    {['Running', 'Completed', 'Failed', 'Waiting'].map((status) => {
                                        const s = status as TaskStatus
                                        return (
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
                                                {s}
                                            </DropdownMenuCheckboxItem>
                                        )
                                    })}
                                    {statusFilters.length > 0 && (
                                        <>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => setStatusFilters([])}
                                                className="justify-center text-center"
                                            >
                                                Clear filters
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
                                        Module
                                        {moduleFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {moduleFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    {moduleFilters.length > 2 ? (
                                                        <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                            {moduleFilters.length} selected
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
                                    <DropdownMenuLabel>Filter by Module</DropdownMenuLabel>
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
                                                Clear filters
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
                                        Creator
                                        {creatorFilters.length > 0 && (
                                            <>
                                                <div className="mx-2 h-4 w-[1px] bg-accent-foreground/20" />
                                                <Badge variant="secondary" className="rounded-sm px-1 font-normal lg:hidden">
                                                    {creatorFilters.length}
                                                </Badge>
                                                <div className="hidden space-x-1 lg:flex">
                                                    <Badge variant="secondary" className="rounded-sm px-1 font-normal">
                                                        {creatorFilters.length} selected
                                                    </Badge>
                                                </div>
                                            </>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[200px]">
                                    <DropdownMenuLabel>Filter by Creator</DropdownMenuLabel>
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
                                                Clear filters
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
                                    Reset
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
                                        Task Name
                                        <ArrowUpDown className="h-3 w-3 opacity-50 group-hover:opacity-100" />
                                    </div>
                                </TableHead>
                                <TableHead>Module</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="cursor-pointer hover:text-foreground">
                                    Created (Newest First)
                                </TableHead>
                                <TableHead>Creator</TableHead>
                                <TableHead className="text-right w-[80px]">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {paginatedTasks.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No tasks found matching your criteria.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedTasks.map((task, index) => (
                                    <TableRow key={task.id} className="group hover:bg-muted/50 transition-colors animate-in fade-in slide-in-from-left-4 duration-500 fill-mode-both" style={{ animationDelay: `${index * 50}ms` }}>
                                        <TableCell className="font-medium">
                                            <div className="flex flex-col">
                                                <Link
                                                    href={`/apps/${task.module === 'Uni-ELF' ? 'uni-elf' :
                                                        task.module === 'ETA' ? 'eta' :
                                                            'uni-aims'
                                                        }?taskId=${task.id}`}
                                                    className="hover:underline hover:text-primary transition-colors text-base"
                                                >
                                                    {task.name}
                                                </Link>
                                                <span className="text-xs text-muted-foreground">{task.id}</span>
                                            </div>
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
                                            {task.createdAt}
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
                                                        <span className="sr-only">Open menu</span>
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                                    <DropdownMenuItem onClick={() => navigator.clipboard.writeText(task.id)}>
                                                        Copy Task ID
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`/apps/${task.module === 'Uni-ELF' ? 'uni-elf' :
                                                                task.module === 'ETA' ? 'eta' :
                                                                    'uni-aims'
                                                            }?taskId=${task.id}`}>
                                                            View Details
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem>View Logs</DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="text-red-600">
                                                        Delete Task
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
