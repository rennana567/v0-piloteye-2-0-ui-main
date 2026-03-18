'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { TranslationOutlined } from '@ant-design/icons'
import { Link, usePathname, useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { useTranslations, useLocale } from 'next-intl'
import {
    ArrowLeft,
    Grid,
    Building,
    Calendar,
    LogOut,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Progress } from '@/components/ui/progress'
import { CurrentUser, getCurrentUser, logout } from '@/lib/auth/api'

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
    const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)

    const t = useTranslations('moduleShell')
    const td = useTranslations('dashboard')
    const tc = useTranslations('common')
    const locale = useLocale()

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
                const user = await getCurrentUser()
                if (!cancelled) {
                    setCurrentUser(user)
                }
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

    const handleSignOut = async () => {
        try {
            await logout()
        } finally {
            router.replace('/login')
        }
    }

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
                {tc('checkingAuth')}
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
                                {t('back')}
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
        const showStandaloneBack = moduleIdFromPath !== 'uni-aims'

        return (
            <div className="min-h-screen bg-background text-foreground relative w-full">
                {/* 对于 uni-aims 模块，不显示 Back 按钮，让子应用完整显示 */}
                <div className={showStandaloneBack ? 'container mx-auto max-w-7xl px-4 py-8' : 'w-full h-full'}>
                    {showStandaloneBack ? (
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
                                    {t('back')}
                                </span>
                            </motion.button>
                        </div>
                    ) : null}

                    {renderStudio({
                        navigate,
                        activeGroupId,
                        onViewTask: handleViewTask,
                        onViewAsset: handleViewAsset,
                    })}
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
                                <div className={`p-2.5 rounded-xl bg-linear-to-br from-white/10 to-white/5 border border-white/10 shadow-inner ${config.themeColor}`}>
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

                        <div className="flex items-center gap-5">
                            <button
                                type="button"
                                aria-label={t('switchLanguage')}
                                className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-slate-500 transition-colors duration-200 hover:text-blue-600"
                                onClick={() => {
                                    const targetLocale = locale === 'zh' ? 'en' : 'zh'
                                    const search = searchParams.toString()
                                    const url = search ? `${pathname}?${search}` : pathname
                                    router.replace(url, { locale: targetLocale })
                                }}
                            >
                                <TranslationOutlined className="text-[20px]" />
                                <span className="text-xs font-medium">{locale === 'zh' ? 'EN' : '中文'}</span>
                            </button>

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" className="relative h-10 w-10 rounded-full p-0 hover:bg-transparent">
                                        <Avatar className="h-10 w-10 border border-slate-200/80 shadow-sm">
                                            <AvatarFallback className="bg-linear-to-br from-blue-100 to-indigo-100 text-blue-700">
                                                US
                                            </AvatarFallback>
                                        </Avatar>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-[420px] rounded-[22px] border border-slate-200 bg-white p-0 shadow-[0_18px_48px_rgba(15,23,42,0.14)]">
                                    <div className="border-b border-slate-100 px-5 py-5">
                                        <div className="flex items-center gap-4">
                                            <Avatar className="h-14 w-14 border border-slate-100">
                                                <AvatarFallback className="bg-linear-to-br from-blue-50 to-indigo-50 text-xl font-semibold text-blue-600">
                                                    US
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col gap-1">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[14px] font-semibold leading-none text-slate-900">
                                                        {currentUser?.username || 'User'}
                                                    </span>
                                                    <Badge className="h-6 rounded-full bg-blue-100 px-2.5 text-[10px] font-bold uppercase tracking-wide text-blue-600 hover:bg-blue-100">
                                                        Pro Max
                                                    </Badge>
                                                </div>
                                                <span className="text-sm font-medium leading-none text-slate-500">
                                                    {currentUser?.bohrium_user_id || '-'}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="space-y-4 px-5 py-5">
                                        <div className="grid grid-cols-2 gap-3">
                                            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                                                <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                                                    {td('organization')}
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-900">
                                                    <Building className="h-4 w-4 text-blue-500" />
                                                    <span className="text-sm font-medium">DP Team</span>
                                                </div>
                                            </div>
                                            <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4">
                                                <div className="mb-2 text-[12px] font-semibold uppercase tracking-wider text-slate-400">
                                                    {td('validUntil')}
                                                </div>
                                                <div className="flex items-center gap-2 text-slate-900">
                                                    <Calendar className="h-4 w-4 text-blue-500" />
                                                    <span className="text-sm font-medium">2026/01/01</span>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between text-sm">
                                                <span className="font-medium text-slate-500">{td('usageCredits')}</span>
                                                <div className="font-mono font-semibold text-slate-900">
                                                    $100 <span className="text-slate-400">/ 1000</span>
                                                </div>
                                            </div>
                                            <Progress value={10} className="h-2 bg-slate-100" />
                                        </div>
                                    </div>

                                    <div className="px-5 pb-5">
                                        <Button
                                            variant="outline"
                                            className="h-12 w-full rounded-2xl border-red-200 text-red-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600"
                                            onClick={() => void handleSignOut()}
                                        >
                                            <LogOut className="mr-2 h-4 w-4" />
                                            {tc('signOut')}
                                        </Button>
                                    </div>
                                </DropdownMenuContent>
                            </DropdownMenu>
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
                                                    relative flex items-center gap-3 px-8 py-3.5 rounded-full text-base font-semibold transition-all duration-300 outline-none select-none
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
