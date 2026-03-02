'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
    ArrowLeft,
    Layers,
    ListTodo,
    Database,
    Bell,
    Share2,
    Grid,
    Table,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { getCurrentUser } from '@/lib/auth/api'

// --- Types ---

// Update ModuleTab to string to support dynamic group IDs
export type ModuleTab = string

export interface ModuleConfig {
    name: string
    description: string
    icon: LucideIcon
    themeColor: string
    stats?: {
        running?: number
        total?: number
    }
}

export interface ModuleShellRenderProps {
    navigate: (tab: ModuleTab) => void
    activeGroupId?: string // e.g., 'group-1', 'group-2'
    onViewTask: (taskId: string) => void
    onViewAsset: (assetId: string) => void
}
export interface ModuleShellProps {
    config: ModuleConfig
    renderStudio: (props: ModuleShellRenderProps) => React.ReactNode
    renderMonitor: (props: ModuleShellRenderProps) => React.ReactNode
    renderAssets: (props: ModuleShellRenderProps) => React.ReactNode
    renderDetails?: (props: { taskId: string; onBack: () => void }) => React.ReactNode
    renderAssetDetails?: (props: { assetId: string; onBack: () => void }) => React.ReactNode
}

interface ModuleTabItem {
    id: string
    label: string
    type: 'group' | 'database'
    icon?: LucideIcon
}

// Configuration for specific modules
const MODULE_TABS: Record<string, ModuleTabItem[]> = {
    'Uni-ELF': [
        { id: 'group-1', label: 'Electrolyte Calc.', type: 'group', icon: Grid },
        { id: 'group-2', label: 'Uni-ELF Model', type: 'group', icon: Layers },
        { id: 'database', label: 'Database', type: 'database', icon: Database },
    ],
    'ETA': [
        { id: 'group-1', label: 'Exp. Data Analysis', type: 'group', icon: Grid },
        { id: 'database', label: 'Database', type: 'database', icon: Database },
    ],
    'Uni-AIMS': [
        { id: 'group-1', label: 'EM Image Analysis', type: 'group', icon: Grid },
        { id: 'database', label: 'Database', type: 'database', icon: Database },
    ]
}

// Fallback for unknown modules
const DEFAULT_TABS: ModuleTabItem[] = [
    { id: 'monitor', label: 'Tasks', type: 'group', icon: ListTodo },
    { id: 'studio', label: 'Studio', type: 'group', icon: Layers },
    { id: 'assets', label: 'Assets', type: 'database', icon: Database },
]

export function ModuleShell({ config, renderStudio, renderMonitor, renderAssets, renderDetails, renderAssetDetails }: ModuleShellProps) {
    const router = useRouter()
    const ConfigIcon: LucideIcon = config.icon
    // Determine tabs based on module name
    const tabs = useMemo(() => MODULE_TABS[config.name] || DEFAULT_TABS, [config.name])

    // Set initial tab to the first one available
    const [activeTab, setActiveTab] = useState<ModuleTab>(tabs[0].id)

    // Track whether we're in 'monitor' or 'studio' view for group tabs
    // This allows "Create New Task" to show Studio without changing the active tab
    const [groupView, setGroupView] = useState<'monitor' | 'studio'>('monitor')

    // Track active task for details view
    const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null)

    // Track active asset for details view
    const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null)
    const [authChecking, setAuthChecking] = useState(true)

    const [scrolled, setScrolled] = useState(false)

    // Handle scroll effect for header
    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20)
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    useEffect(() => {
        let cancelled = false
        const checkAuth = async () => {
            try {
                await getCurrentUser()
            } catch {
                if (!cancelled) {
                    router.replace('/login')
                }
            } finally {
                if (!cancelled) {
                    setAuthChecking(false)
                }
            }
        }
        void checkAuth()
        return () => {
            cancelled = true
        }
    }, [router])

    // When tab changes, reset views
    useEffect(() => {
        setGroupView('monitor')
        setSelectedTaskId(null)
        setSelectedAssetId(null)
    }, [activeTab])

    useEffect(() => {
        if (typeof window === 'undefined') return
        const params = new URLSearchParams(window.location.search)
        const taskId = params.get('taskId')
        if (taskId) {
            setSelectedTaskId(taskId)
        }
    }, [])

    if (authChecking) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
                Checking authentication...
            </div>
        )
    }

    const handleViewTask = (taskId: string) => {
        setSelectedTaskId(taskId)
    }

    const handleViewAsset = (assetId: string) => {
        setSelectedAssetId(assetId)
    }

    // When in Task Details view, render full-page Details
    if (selectedTaskId && renderDetails) {
        return (
            <div className="min-h-screen bg-background text-foreground relative">
                <div className="container mx-auto max-w-7xl px-4 py-8">
                    {/* Back Action - Consistent with Studio View */}
                    <div className="mb-6">
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            onClick={() => setSelectedTaskId(null)}
                            className="group flex items-center gap-3 pr-4 py-1 rounded-full transition-all duration-300 hover:bg-white/5"
                        >
                            <div className="h-9 w-9 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-muted-foreground group-hover:border-primary/50 group-hover:text-primary group-hover:bg-primary/10 transition-all duration-300 shadow-sm">
                                <ArrowLeft className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300 tracking-wide">
                                Back
                            </span>
                        </motion.button>
                    </div>

                    {/* Details Content */}
                    <div>
                        {renderDetails({
                            taskId: selectedTaskId,
                            onBack: () => setSelectedTaskId(null)
                        })}
                    </div>
                </div>
            </div>
        )
    }

    // When in Asset Details view, render full-page Asset Details
    if (selectedAssetId && renderAssetDetails) {
        return (
            <div className="min-h-screen bg-background text-foreground relative">
                <div className="container mx-auto max-w-7xl px-4 py-8">
                    {/* Back Action - Consistent with Studio View */}
                    <div className="mb-6">
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            onClick={() => setSelectedAssetId(null)}
                            className="group flex items-center gap-3 pr-4 py-1 rounded-full transition-all duration-300 hover:bg-white/5"
                        >
                            <div className="h-9 w-9 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-muted-foreground group-hover:border-primary/50 group-hover:text-primary group-hover:bg-primary/10 transition-all duration-300 shadow-sm">
                                <ArrowLeft className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300 tracking-wide">
                                Back
                            </span>
                        </motion.button>
                    </div>

                    {/* Asset Details Content */}
                    <div>
                        {renderAssetDetails({
                            assetId: selectedAssetId,
                            onBack: () => setSelectedAssetId(null)
                        })}
                    </div>
                </div>
            </div>
        )
    }

    // When in Studio view for a group tab, render full-page Studio instead of the normal layout
    const currentTab = tabs.find(t => t.id === activeTab)
    const activeGroupId = currentTab?.type === 'group' ? activeTab : undefined

    if (currentTab?.type === 'group' && groupView === 'studio') {
        // Full-page Studio view with clean, modern layout
        return (
            <div className="min-h-screen bg-background text-foreground relative">
                <div className="container mx-auto max-w-7xl px-4 py-8">
                    {/* Back Action - Enhanced Visualization */}
                    <div className="mb-6">
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3, ease: "easeOut" }}
                            onClick={() => setGroupView('monitor')}
                            className="group flex items-center gap-3 pr-4 py-1 rounded-full transition-all duration-300 hover:bg-white/5"
                        >
                            <div className="h-9 w-9 rounded-full border border-white/10 bg-white/5 flex items-center justify-center text-muted-foreground group-hover:border-primary/50 group-hover:text-primary group-hover:bg-primary/10 transition-all duration-300 shadow-sm">
                                <ArrowLeft className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-300 tracking-wide">
                                Back
                            </span>
                        </motion.button>
                    </div>

                    {/* Studio Content */}
                    <div>
                        {renderStudio({
                            navigate: (tab: ModuleTab) => {
                                if (tab === 'monitor') {
                                    setGroupView('monitor')
                                } else {
                                    setActiveTab(tab)
                                }
                            },
                            activeGroupId,
                            onViewTask: handleViewTask,
                            onViewAsset: handleViewAsset
                        })}
                    </div>
                </div>
            </div>
        )
    }

    // Normal Module layout with Header and navigation
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">

            {/* 2. Pro Max Header - Two Row Layout */}
            <header className={`sticky top-0 z-50 transition-all duration-300 border-b ${scrolled ? 'bg-background/90 backdrop-blur-xl border-border shadow-md' : 'bg-background/60 backdrop-blur-lg border-white/5'}`}>
                <div className="flex flex-col">
                    {/* Top Row: Identity & Actions */}
                    <div className="container mx-auto max-w-7xl px-4 h-20 flex items-center justify-between">
                        {/* Left: Exit & Identity */}
                        <div className="flex items-center gap-6">
                            <Link href="/dashboard/module" className="group flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
                                <div className="h-9 w-9 rounded-full border border-white/10 bg-white/5 flex items-center justify-center group-hover:border-primary/50 group-hover:bg-primary/10 group-hover:text-primary transition-all duration-300 shadow-sm">
                                    <ArrowLeft className="h-4 w-4" />
                                </div>
                            </Link>

                            <div className="flex items-center gap-4">
                                <div className={`p-2.5 rounded-xl bg-gradient-to-br from-white/10 to-white/5 border border-white/10 shadow-inner ${config.themeColor}`}>
                                    <ConfigIcon className="h-6 w-6" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <h1 className="text-lg font-bold font-display leading-none flex items-center gap-3">
                                        {config.name}
                                        <Badge variant="outline" className="text-[10px] h-5 px-1.5 rounded-md bg-white/5 border-white/10 text-muted-foreground font-mono font-medium tracking-tight">v2.4.0</Badge>
                                    </h1>
                                    <p className="text-xs text-muted-foreground/80 uppercase tracking-wider font-mono font-medium">
                                        {config.description}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Right: Actions */}
                        <div className="flex items-center gap-2">
                            <div className="hidden md:flex h-9 px-4 rounded-full bg-white/5 border border-white/10 items-center gap-2.5 text-xs font-mono text-muted-foreground mr-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                </span>
                                <span className="tracking-wide">SYSTEM NORMAL</span>
                            </div>

                            <div className="flex items-center gap-1 p-1 rounded-full border border-white/10 bg-white/5 backdrop-blur-md">
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all">
                                                <Bell className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Notifications</TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>

                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground hover:bg-white/10 transition-all">
                                                <Share2 className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Share Workspace</TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>

                                <div className="w-px h-4 bg-white/10 mx-1" />

                                <Button variant="ghost" size="icon" className="h-9 w-9 rounded-full hover:bg-transparent">
                                    <Avatar className="h-7 w-7 ring-2 ring-white/10 transition-all hover:ring-primary/50">
                                        <AvatarFallback className="text-[10px] bg-gradient-to-br from-primary/80 to-primary/20 text-white font-bold">DR</AvatarFallback>
                                    </Avatar>
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Bottom Row: Navigation Tabs */}
                    <div className="w-full pb-6 pt-2">
                        <div className="container mx-auto max-w-7xl px-4">

                            {/* "Double Layer" Floating Dock */}
                            {/* Layer 1: The "Big Frame" (Backplate) */}
                            <div className="inline-flex items-center p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-2xl ring-1 ring-white/5">
                                <nav className="flex items-center relative gap-1">
                                    {tabs.map((tab) => {
                                        const isActive = activeTab === tab.id
                                        const Icon: LucideIcon = tab.icon || Grid
                                        return (
                                            <button
                                                key={tab.id}
                                                onClick={() => setActiveTab(tab.id)}
                                                className={`
                                                    relative flex items-center gap-2.5 px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-300 outline-none select-none
                                                    ${isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}
                                                `}
                                            >
                                                {/* Active Pill (Inner Layer) */}
                                                {isActive && (
                                                    <motion.div
                                                        layoutId="activeTabPill"
                                                        className="absolute inset-0 bg-primary rounded-full shadow-lg shadow-primary/25"
                                                        initial={false}
                                                        transition={{ type: "spring", stiffness: 400, damping: 35 }}
                                                    />
                                                )}

                                                {/* Content */}
                                                <span className="relative z-10 flex items-center gap-2">
                                                    <Icon className={`h-4 w-4 ${isActive ? 'text-primary-foreground' : 'opacity-70'}`} />
                                                    <span className="tracking-wide">{tab.label}</span>
                                                </span>
                                            </button>
                                        )
                                    })}

                                </nav>
                            </div>

                        </div>
                    </div>
                </div>
            </header>

            {/* 3. Main Content Area */}
            <main className="flex-1 relative container mx-auto px-4 py-6 max-w-7xl">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={activeTab}
                        initial={{ opacity: 0, scale: 1, filter: 'blur(8px)' }}
                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, scale: 1, filter: 'blur(4px)' }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="h-full flex flex-col"
                    >
                        {/* 
                            Logic to direct to existing views based on type.
                            Note: This is an interim step. Future refactor will likely merge Monitor/Studio 
                            into a unified 'GroupView' and Assets into 'DatabaseView'.
                        */}
                        {(() => {
                            const currentTab = tabs.find(t => t.id === activeTab)

                            // Extract group ID from activeTab (e.g., 'group-1' -> 'group-1')
                            const activeGroupId = currentTab?.type === 'group' ? activeTab : undefined

                            // For group tabs, check the groupView state to decide between Monitor and Studio
                            if (currentTab?.type === 'group') {
                                if (groupView === 'studio') {
                                    // Show Studio with the filtered group tools
                                    return renderStudio({
                                        navigate: (tab: ModuleTab) => {
                                            // Special handling: if navigating to 'studio', stay in current group
                                            if (tab === 'studio') {
                                                setGroupView('studio')
                                            } else if (tab === 'monitor') {
                                                setGroupView('monitor')
                                            } else {
                                                // Navigate to a different tab entirely
                                                setActiveTab(tab)
                                            }
                                        },
                                        activeGroupId,
                                        onViewTask: handleViewTask,
                                        onViewAsset: handleViewAsset
                                    })
                                } else {
                                    // Show Monitor (task list) for this group
                                    return renderMonitor({
                                        navigate: (tab: ModuleTab) => {
                                            // Special handling: if navigating to 'studio', show studio view for current group
                                            if (tab === 'studio') {
                                                setGroupView('studio')
                                            } else {
                                                // Navigate to a different tab
                                                setActiveTab(tab)
                                            }
                                        },
                                        activeGroupId,
                                        onViewTask: handleViewTask,
                                        onViewAsset: handleViewAsset
                                    })
                                }
                            }

                            // If it's a "database" type tab, show Assets
                            if (currentTab?.type === 'database') {
                                return renderAssets({
                                    navigate: setActiveTab,
                                    activeGroupId,
                                    onViewTask: handleViewTask,
                                    onViewAsset: handleViewAsset
                                })
                            }

                            // Legacy tabs (from DEFAULT_TABS) - fallback for backwards compatibility
                            if (activeTab === 'studio') return renderStudio({ navigate: setActiveTab, activeGroupId, onViewTask: handleViewTask, onViewAsset: handleViewAsset })
                            if (activeTab === 'monitor') return renderMonitor({ navigate: setActiveTab, activeGroupId, onViewTask: handleViewTask, onViewAsset: handleViewAsset })
                            if (activeTab === 'assets') return renderAssets({ navigate: setActiveTab, activeGroupId, onViewTask: handleViewTask, onViewAsset: handleViewAsset })

                            // Final fallback
                            return renderMonitor({ navigate: setActiveTab, activeGroupId, onViewTask: handleViewTask, onViewAsset: handleViewAsset })
                        })()}
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    )
}
