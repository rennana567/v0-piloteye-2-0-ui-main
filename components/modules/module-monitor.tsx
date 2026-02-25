'use client'

import React, { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Plus, Play, CheckCircle2, XCircle, Clock, MoreHorizontal, FileText, ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ModuleTab } from './module-shell'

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
    tasks?: MonitorTask[]
    onViewTask?: (taskId: string) => void
}

const MOCK_TASKS: MonitorTask[] = [
    { id: '1', name: 'Electrolyte Screening Batch A', type: 'High-Throughput Screening', status: 'running', progress: 45, createdAt: '2023-10-27 10:30', author: 'Dr. Reeve' },
    { id: '2', name: 'Li-Metal Interface Sim', type: 'P2D Simulation', status: 'completed', createdAt: '2023-10-26 15:45', author: 'Dr. Reeve' },
    { id: '3', name: 'Solvent Optimization', type: 'Molecular Generation', status: 'failed', createdAt: '2023-10-26 09:12', author: 'System' },
    { id: '4', name: 'Cycle Life Prediction', type: 'Data Analysis', status: 'completed', createdAt: '2023-10-25 14:20', author: 'Dr. Reeve' },
]

export function ModuleMonitor({ navigate, tasks = MOCK_TASKS, onViewTask }: ModuleMonitorProps) {
    // Note: Detail view logic has been lifted to ModuleShell to support full-page viewing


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
                    className="group relative flex-1 min-h-[160px] p-6 rounded-2xl border-2 border-dashed border-primary/20 hover:border-primary/50 bg-primary/5 hover:bg-primary/10 transition-colors duration-200 flex flex-col justify-between text-left overflow-hidden"
                >
                    <div className="relative z-10">
                        <div className="space-y-2 max-w-[80%]">
                            <h3 className="text-xl font-bold font-display">Create New Task</h3>
                            <p className="text-muted-foreground text-sm max-w-sm leading-relaxed">
                                Configure a new simulation, analysis, or design task using the studio tools.
                            </p>
                        </div>
                    </div>

                    <div className="absolute right-6 top-1/2 -translate-y-1/2 p-3 rounded-2xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground group-hover:scale-110 group-hover:rotate-90 transition-all duration-500 shadow-sm z-20">
                        <Plus className="h-6 w-6" />
                    </div>

                    <div className="relative z-10 mt-auto pt-4 flex items-center gap-2 text-sm font-bold text-primary transition-transform duration-300 group-hover:translate-x-2">
                        Enter Studio <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                    </div>

                    {/* Decorative Background Blur */}
                    <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary/5 rounded-full blur-3xl group-hover:bg-primary/10 transition-colors duration-500" />
                </motion.button>

                {/* KPI Cards (Optional Stats) */}
                <motion.div
                    initial={{ opacity: 0, filter: 'blur(4px)' }}
                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                    transition={{ duration: 0.5, delay: 0.1 }}
                    className="flex-1 grid grid-cols-2 gap-4"
                >
                    <Card className="p-6 bg-white/5 border-white/10 backdrop-blur-sm flex flex-col justify-between hover:bg-white/10 transition-colors duration-300">
                        <div className="flex justify-between items-start">
                            <div className="p-2 rounded-lg bg-green-500/10 text-green-500">
                                <CheckCircle2 className="h-5 w-5" />
                            </div>
                            <span className="text-4xl font-mono font-bold">12</span>
                        </div>
                        <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Completed Today</p>
                    </Card>
                    <Card className="p-6 bg-white/5 border-white/10 backdrop-blur-sm flex flex-col justify-between hover:bg-white/10 transition-colors duration-300">
                        <div className="flex justify-between items-start">
                            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                                <Play className="h-5 w-5 fill-current" />
                            </div>
                            <span className="text-4xl font-mono font-bold">3</span>
                        </div>
                        <p className="text-sm text-muted-foreground font-medium uppercase tracking-wider">Running Now</p>
                    </Card>
                </motion.div>
            </div>

            {/* 2. Task List */}
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold flex items-center gap-2">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        Recent Tasks
                    </h2>
                    <Button variant="ghost" size="sm" className="text-muted-foreground">View All</Button>
                </div>

                <motion.div
                    className="grid gap-3"
                    initial="hidden"
                    animate="show"
                    variants={{
                        hidden: { opacity: 0 },
                        show: {
                            opacity: 1,
                            transition: {
                                delayChildren: 0.1,
                                staggerChildren: 0.08
                            }
                        }
                    }}
                >
                    {tasks.map((task) => (
                        <motion.div
                            key={task.id}
                            variants={{
                                hidden: { opacity: 0, scale: 0.98, filter: 'blur(4px)' },
                                show: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.3, ease: "easeOut" } }
                            }}
                            onClick={() => onViewTask?.(task.id)}
                            className="group grid grid-cols-[auto_1fr_200px_140px_auto] items-center gap-6 p-4 rounded-xl bg-white/5 border border-white/10 hover:border-primary/20 hover:bg-white/10 transition-colors duration-200 cursor-pointer"
                        >
                            {/* 1. Icon */}
                            <div className="h-12 w-12 rounded-lg bg-muted/40 flex items-center justify-center shrink-0 border border-white/5 group-hover:scale-105 transition-transform duration-300">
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
                                <StatusBadge status={task.status} progress={task.progress} />
                            </div>

                            {/* 5. Actions */}
                            <div className="pl-2 border-l border-white/10" onClick={(e) => e.stopPropagation()}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-foreground">
                                            <MoreHorizontal className="h-4 w-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => onViewTask?.(task.id)}>View Details</DropdownMenuItem>
                                        <DropdownMenuItem>Duplicate Params</DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem className="text-red-500">Stop Task</DropdownMenuItem>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        </motion.div>
                    ))}
                </motion.div>
            </div>
        </div>
    )
}

function StatusBadge({ status, progress }: { status: MonitorTask['status'], progress?: number }) {
    const badgeBase = "w-[120px] justify-center text-xs py-1 font-medium border"

    switch (status) {
        case 'running':
        case 'running':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="secondary" className={`${badgeBase} bg-blue-500/10 text-blue-500 border-blue-500/20`}>
                        <Play className="h-3 w-3 mr-2 fill-current" /> Running
                    </Badge>
                </div>
            )
        case 'completed':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="secondary" className={`${badgeBase} bg-green-500/10 text-green-500 border-green-500/20`}>
                        <CheckCircle2 className="h-3 w-3 mr-2" /> Completed
                    </Badge>
                </div>
            )
        case 'failed':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="secondary" className={`${badgeBase} bg-red-500/10 text-red-500 border-red-500/20`}>
                        <XCircle className="h-3 w-3 mr-2" /> Failed
                    </Badge>
                </div>
            )
        case 'queued':
            return (
                <div className="w-[120px] flex justify-end">
                    <Badge variant="outline" className={`${badgeBase} text-muted-foreground`}>
                        <Clock className="h-3 w-3 mr-2" /> Queued
                    </Badge>
                </div>
            )
    }
}
