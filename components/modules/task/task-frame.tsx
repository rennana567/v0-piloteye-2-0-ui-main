'use client'

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    ArrowLeft,
    Clock,
    CheckCircle2,
    XCircle,
    Play,
    Settings,
    FileText,
    BarChart3,
    Terminal,
    Download,
    Share2,
    MoreHorizontal,
    Box
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

interface TaskFrameProps {
    taskId: string
    onBack: () => void
}

import { TaskSidebar } from './task-sidebar'
import { TaskOverview } from './views/task-overview'
import { TaskAnalysis } from './views/task-analysis'
import { TaskResults } from './views/task-results'

// Mock Data (Ideally passed from parent or fetched here)
const MOCK_DETAILS = {
    id: '1',
    name: 'Electrolyte Screening Batch A',
    status: 'running',
    duration: '2h 15m',
    startedAt: '2023-10-27 10:30',
    progress: 45,
    author: 'Dr. Reeve',
    type: 'High-Throughput Screening',
    params: [
        { label: 'Temperature', value: '298 K' },
        { label: 'Pressure', value: '1 atm' },
        { label: 'Solvent', value: 'EC/DMC' },
        { label: 'Salt Conc', value: '1.0 M' },
        { label: 'Force Field', value: 'OPLS-AA' },
        { label: 'Ensemble', value: 'NPT' },
    ]
}

export function TaskFrame({ taskId, onBack }: TaskFrameProps) {
    const [activeSection, setActiveSection] = useState('overview')

    // Render Content Based on Active Section
    const renderContent = () => {
        switch (activeSection) {
            case 'overview':
                return <TaskOverview details={MOCK_DETAILS} />
            case 'analysis':
                return <TaskAnalysis type="AIMS" /> // Type would come from details
            case 'results':
                return <TaskResults />
            default:
                return <TaskOverview details={MOCK_DETAILS} />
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
                <div className="flex items-center gap-4">
                    <div>
                        <h2 className="text-xl font-bold font-display flex items-center gap-3">
                            {MOCK_DETAILS.name}
                            <StatusBadge status={MOCK_DETAILS.status as any} />
                        </h2>
                        <div className="flex items-center gap-4 text-xs text-muted-foreground font-mono mt-1">
                            <span className="flex items-center gap-1.5">
                                <Box className="h-3 w-3" />
                                {MOCK_DETAILS.type}
                            </span>
                            <span className="w-1 h-1 rounded-full bg-border" />
                            <span className="flex items-center gap-1.5">
                                <Clock className="h-3 w-3" />
                                Started {MOCK_DETAILS.startedAt}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" className="h-8 gap-2 bg-background/50 border-primary/20 hover:border-primary/50 text-primary">
                        <Play className="h-3 w-3" /> Resume
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                        <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                        <Share2 className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground">
                        <MoreHorizontal className="h-4 w-4" />
                    </Button>
                </div>
            </motion.div>

            {/* 2. Main Layout - 2 Columns (Sidebar + Content) */}
            <div className="flex-1 grid grid-cols-12 gap-8 min-h-0">

                {/* Left Column: Navigation (2 cols) */}
                <TaskSidebar activeSection={activeSection} setActiveSection={setActiveSection} />

                {/* Right Column: Dynamic Content (10 cols) */}
                <motion.div
                    key={activeSection}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3 }}
                    className="col-span-10 flex flex-col min-h-[500px]"
                >
                    {renderContent()}
                </motion.div>

            </div>
        </div>
    )
}

function NavButton({ active, onClick, icon: Icon, label, indicator }: { active: boolean, onClick: () => void, icon: any, label: string, indicator?: boolean }) {
    return (
        <button
            onClick={onClick}
            className={`
                w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200
                ${active
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'text-muted-foreground hover:bg-white/5 hover:text-foreground border border-transparent'}
            `}
        >
            <div className="flex items-center gap-3">
                <Icon className={`h-4 w-4 ${active ? 'opacity-100' : 'opacity-70'}`} />
                {label}
            </div>
            {indicator && (
                <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
            )}
        </button>
    )
}

function StatusBadge({ status }: { status: 'running' | 'completed' | 'failed' | 'queued' }) {
    switch (status) {
        case 'running':
            return (
                <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border-blue-500/20 gap-1.5 pl-1.5 pr-2.5">
                    <Play className="h-3 w-3 fill-current" /> Running
                </Badge>
            )
        case 'completed':
            return (
                <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20 gap-1.5 pl-1.5 pr-2.5">
                    <CheckCircle2 className="h-3 w-3" /> Completed
                </Badge>
            )
        case 'failed':
            return (
                <Badge variant="secondary" className="bg-red-500/10 text-red-500 border-red-500/20 gap-1.5 pl-1.5 pr-2.5">
                    <XCircle className="h-3 w-3" /> Failed
                </Badge>
            )
        default:
            return (
                <Badge variant="outline" className="text-muted-foreground gap-1.5 pl-1.5 pr-2.5">
                    <Clock className="h-3 w-3" /> {status}
                </Badge>
            )
    }
}
