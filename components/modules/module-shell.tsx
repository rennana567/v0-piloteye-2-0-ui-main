'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
    ArrowLeft,
    Bell,
    Share2,
    Grid,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { getCurrentUser } from '@/lib/auth/api'

export type ModuleTab = string

export interface ModuleTabItem {
    id: string
    label: string
    type: 'group' | 'database'
    icon?: LucideIcon
}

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
    activeGroupId?: string
    onViewTask: (taskId: string) => void
    onViewAsset: (assetId: string) => void
}

export interface ModuleShellProps {
    config: ModuleConfig
    tabs: ModuleTabItem[]
    renderStudio: (props: ModuleShellRenderProps) => React.ReactNode
    renderMonitor: (props: ModuleShellRenderProps) => React.ReactNode
    renderAssets: (props: ModuleShellRenderProps) => React.ReactNode
    renderAssetDetails?: (props: { assetId: string }) => React.ReactNode
}

export function ModuleShell({ config, tabs, renderStudio, renderMonitor, renderAssets, renderAssetDetails }: ModuleShellProps) {
    const router = useRouter()
    const pathname = usePathname()
    const searchParams = useSearchParams()
    const ConfigIcon: LucideIcon = config.icon
    const [authChecking, setAuthChecking] = useState(true)
    const [scrolled, setScrolled] = useState(false)

    const tabIds = useMemo(() => new Set(tabs.map((tab) => tab.id)), [tabs])
    const fallbackTab = tabs[0]?.id ?? 'group-1'
    const rawTab = searchParams.get('tab')
    const activeTab = rawTab && tabIds.has(rawTab) ? rawTab : fallbackTab

    const currentTab = tabs.find((tab) => tab.id === activeTab)
    const activeGroupId = currentTab?.type === 'group' ? activeTab : undefined
    const groupView = searchParams.get('view') === 'studio' ? 'studio' : 'monitor'
    const selectedAssetId = searchParams.get('assetId')
    const moduleIdFromPath = useMemo(() => {
        const segments = pathname.split('/').filter(Boolean)
        if (segments.length < 2) return null
        if (segments[0] !== 'apps') return null
        return segments[1] ?? null
    }, [pathname])

    const updateSearch = useCallback(
        (mutator: (next: URLSearchParams) => void, replace = false) => {
            const next = new URLSearchParams(searchParams.toString())
            mutator(next)
            const query = next.toString()
            const url = query ? `${pathname}?${query}` : pathname
            if (replace) {
                router.replace(url)
            } else {
                router.push(url)
            }
        },
        [pathname, router, searchParams],
    )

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

    useEffect(() => {
        if (tabs.length === 0) return
        if (!rawTab || !tabIds.has(rawTab)) {
            updateSearch((next) => {
                next.set('tab', fallbackTab)
                if (!next.get('view')) {
                    next.set('view', 'monitor')
                }
            }, true)
        }
    }, [fallbackTab, rawTab, tabIds, tabs.length, updateSearch])

    const handleViewTask = (taskId: string) => {
        const query = new URLSearchParams({ src: 'apps' })
        if (moduleIdFromPath) {
            query.set('m', moduleIdFromPath)
        }
        query.set('t', activeTab)
        if (currentTab?.type === 'group') {
            query.set('v', groupView)
        }
        router.push(`/dashboard/tasks/${encodeURIComponent(taskId)}?${query.toString()}`)
    }

    const handleViewAsset = (assetId: string) => {
        updateSearch((next) => {
            next.set('assetId', assetId)
        })
    }

    const onBackAssetDetail = () => {
        updateSearch((next) => {
            next.delete('assetId')
        })
    }

    const navigate = (tab: ModuleTab) => {
        if (tab === 'studio') {
            updateSearch((next) => {
                next.set('view', 'studio')
                next.delete('assetId')
            })
            return
        }

        if (tab === 'monitor') {
            updateSearch((next) => {
                next.set('view', 'monitor')
                next.delete('assetId')
            })
            return
        }

        if (!tabIds.has(tab)) return
        const target = tabs.find((item) => item.id === tab)
        updateSearch((next) => {
            next.set('tab', tab)
            if (target?.type === 'group') {
                next.set('view', 'monitor')
            } else {
                next.delete('view')
            }
            next.delete('assetId')
        })
    }

    if (authChecking) {
        return (
            <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
                Checking authentication...
            </div>
        )
    }

    if (selectedAssetId && renderAssetDetails) {
        return (
            <div className="min-h-screen bg-background text-foreground relative">
                <div className="container mx-auto max-w-7xl px-4 py-8">
                    <div className="mb-6">
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3, ease: 'easeOut' }}
                            onClick={onBackAssetDetail}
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

                    <div>
                        {renderAssetDetails({
                            assetId: selectedAssetId,
                        })}
                    </div>
                </div>
            </div>
        )
    }

    if (currentTab?.type === 'group' && groupView === 'studio') {
        return (
            <div className="min-h-screen bg-background text-foreground relative">
                <div className="container mx-auto max-w-7xl px-4 py-8">
                    <div className="mb-6">
                        <motion.button
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.3, ease: 'easeOut' }}
                            onClick={() => navigate('monitor')}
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

                    <div>
                        {renderStudio({
                            navigate,
                            activeGroupId,
                            onViewTask: handleViewTask,
                            onViewAsset: handleViewAsset,
                        })}
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col relative overflow-hidden">
            <header className={`sticky top-0 z-50 transition-all duration-300 border-b ${scrolled ? 'bg-background/90 backdrop-blur-xl border-border shadow-md' : 'bg-background/60 backdrop-blur-lg border-white/5'}`}>
                <div className="flex flex-col">
                    <div className="container mx-auto max-w-7xl px-4 h-20 flex items-center justify-between">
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

                        <div className="flex items-center gap-2">
                            <div className="hidden md:flex h-9 px-4 rounded-full bg-white/5 border border-white/10 items-center gap-2.5 text-xs font-mono text-muted-foreground mr-2">
                                <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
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

                    <div className="w-full pb-6 pt-2">
                        <div className="container mx-auto max-w-7xl px-4">
                            <div className="inline-flex items-center p-2 rounded-full bg-white/5 border border-white/10 backdrop-blur-2xl ring-1 ring-white/5">
                                <nav className="flex items-center relative gap-1">
                                    {tabs.map((tab) => {
                                        const isActive = activeTab === tab.id
                                        const Icon: LucideIcon = tab.icon || Grid
                                        return (
                                            <button
                                                key={tab.id}
                                                onClick={() => navigate(tab.id)}
                                                className={`
                                                    relative flex items-center gap-2.5 px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-300 outline-none select-none
                                                    ${isActive ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-white/5'}
                                                `}
                                            >
                                                {isActive && (
                                                    <motion.div
                                                        layoutId="activeTabPill"
                                                        className="absolute inset-0 bg-primary rounded-full shadow-lg shadow-primary/25"
                                                        initial={false}
                                                        transition={{ type: 'spring', stiffness: 400, damping: 35 }}
                                                    />
                                                )}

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

            <main className="flex-1 relative container mx-auto px-4 py-6 max-w-7xl">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={`${activeTab}-${groupView}`}
                        initial={{ opacity: 0, scale: 1, filter: 'blur(8px)' }}
                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                        exit={{ opacity: 0, scale: 1, filter: 'blur(4px)' }}
                        transition={{ duration: 0.3, ease: 'easeInOut' }}
                        className="h-full flex flex-col"
                    >
                        {currentTab?.type === 'group'
                            ? renderMonitor({
                                  navigate,
                                  activeGroupId,
                                  onViewTask: handleViewTask,
                                  onViewAsset: handleViewAsset,
                              })
                            : renderAssets({
                                  navigate,
                                  activeGroupId,
                                  onViewTask: handleViewTask,
                                  onViewAsset: handleViewAsset,
                              })}
                    </motion.div>
                </AnimatePresence>
            </main>
        </div>
    )
}
