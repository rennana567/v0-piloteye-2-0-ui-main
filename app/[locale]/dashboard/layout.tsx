'use client'

import React, { Suspense, useEffect, useMemo, useState } from 'react'
import { TranslationOutlined } from '@ant-design/icons'
import { useTranslations, useLocale } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { usePathname, useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  MessageSquare,
  MessageSquarePlus,
  LayoutGrid,
  Sparkles,
  Database,
  Atom,
  FlaskConical,
  LogOut,
  Menu,
  X,
  ListTodo,
  Calendar,
  Building,
  AppWindow,
  UserRound,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { createConversation, deleteConversation, renameConversation } from '@/lib/copilot/api'
import { loadRecentConversations, persistRecentConversations, RecentConversationItem } from '@/lib/copilot/storage'
import { CurrentUser, getCurrentUser, logout } from '@/lib/auth/api'
import { SessionListItem } from './_components/session-list-item'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const t = useTranslations()
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">{t('common.loadingInterface')}</div>}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  )
}

function formatRecentTime(updatedAt: string): string {
  const updatedTime = new Date(updatedAt).getTime()
  const deltaMs = Date.now() - updatedTime
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour

  if (deltaMs < hour) return `${Math.max(1, Math.floor(deltaMs / minute))}m ago`
  if (deltaMs < day) return `${Math.floor(deltaMs / hour)}h ago`
  return `${Math.floor(deltaMs / day)}d ago`
}

function DashboardContent({
  children,
}: {
  children: React.ReactNode
}) {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [recents, setRecents] = useState<RecentConversationItem[]>([])
  const [authLoading, setAuthLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null)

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
          setAuthLoading(false)
        }
      }
    }
    void checkAuth()
    return () => {
      cancelled = true
    }
  }, [router])

  useEffect(() => {
    setIsMounted(true)
    setRecents(loadRecentConversations())

    const syncRecents = () => {
      setRecents(loadRecentConversations())
    }

    window.addEventListener('copilot-recents-updated', syncRecents)
    window.addEventListener('storage', syncRecents)

    return () => {
      window.removeEventListener('copilot-recents-updated', syncRecents)
      window.removeEventListener('storage', syncRecents)
    }
  }, [])

  const navigation = useMemo(() => [
    { name: t('nav.aiCopilot'), href: '/dashboard', icon: Sparkles },
    { name: t('nav.module'), href: '/dashboard/module', icon: LayoutGrid },
    { name: t('nav.appGallery'), href: '/dashboard/app-gallery', icon: AppWindow },
    { name: t('nav.taskList'), href: '/dashboard/tasks', icon: ListTodo },
    { name: t('nav.uniLab'), href: '/dashboard/uni-lab', icon: FlaskConical },
    { name: t('nav.database'), href: '/dashboard/database', icon: Database },
  ], [t])

  const handleSignOut = async () => {
    try {
      await logout()
    } finally {
      router.replace('/login')
    }
  }

  const persistRecents = (next: RecentConversationItem[]) => {
    setRecents(next)
    persistRecentConversations(next)
  }

  const invalidateCopilotConversations = () => {
    window.dispatchEvent(new Event('copilot-conversations-invalidated'))
  }

  const handleRenameConversation = async (conversationId: string, title: string) => {
    const conversation = await renameConversation(conversationId, title)
    const nextRecents = recents.map((item) =>
      item.id === conversationId
        ? { ...item, title: conversation.title, updatedAt: conversation.updated_at }
        : item,
    )
    persistRecents(nextRecents)
    invalidateCopilotConversations()
  }

  const handleDeleteConversation = async (conversationId: string) => {
    await deleteConversation(conversationId)

    const nextRecents = recents.filter((item) => item.id !== conversationId)
    persistRecents(nextRecents)
    invalidateCopilotConversations()

    const activeConversationId = searchParams.get('conversation')
    if (activeConversationId !== conversationId) {
      return
    }

    if (nextRecents.length > 0) {
      router.push(`/dashboard/copilot?conversation=${nextRecents[0].id}`)
      return
    }

    const created = await createConversation()
    const replacementRecents: RecentConversationItem[] = [
      {
        id: created.id,
        title: created.title,
        updatedAt: created.updated_at,
      },
    ]
    persistRecents(replacementRecents)
    invalidateCopilotConversations()
    router.push(`/dashboard/copilot?conversation=${created.id}`)
  }

  if (authLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">{t('common.checkingAuth')}</div>
  }

  const isTaskDetailsPage = pathname.startsWith('/dashboard/tasks/')
  const primaryOrg = currentUser?.account_profile?.orgs?.[0]
  const displayName = currentUser?.nickname || currentUser?.username || 'User'
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('') || 'US'

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="flex h-16 items-center gap-4 px-6">
          {!isTaskDetailsPage ? (
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden"
            >
              {sidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          ) : null}
          <Link href="/" className="flex items-center gap-2">
            <Atom className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-foreground">Piloteye 2.0</span>
          </Link>
          <div className="ml-auto flex items-center gap-5">
            <button
              type="button"
              aria-label={t('dashboard.switchLanguage')}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-muted-foreground transition-colors duration-200 hover:text-primary hover:bg-accent"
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
            {isMounted ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full hover:bg-transparent">
                    <Avatar className="h-10 w-10 border border-border/50">
                      <AvatarFallback className="bg-primary/10 text-primary">{initials}</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[280px] border-border/40 bg-background/80 p-0 font-sans shadow-2xl backdrop-blur-xl">
                  <div className="border-b border-border/40 bg-linear-to-b from-muted/30 to-transparent p-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 ring-2 ring-background shadow-sm">
                        <AvatarFallback className="bg-linear-to-br from-primary/10 to-primary/5 text-primary text-xs font-semibold">{initials}</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm leading-none tracking-tight">
                            {displayName}
                          </span>
                          <Badge variant="secondary" className="h-4 border-blue-200/20 bg-linear-to-r from-blue-600/10 to-indigo-600/10 px-1.5 py-0 text-[9px] font-bold uppercase tracking-wider text-blue-600 shadow-[0_0_10px_-4px_rgba(37,99,235,0.3)]">
                            PRO MAX
                          </Badge>
                        </div>
                        <span className="text-[11px] text-muted-foreground leading-none font-medium">
                          {currentUser?.bohrium_user_id || '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="flex flex-col space-y-1 p-2 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors border border-border/20 group">
                        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-semibold">{t('dashboard.organization')}</span>
                        <div className="flex items-center gap-1.5 text-foreground/90">
                          <Building className="w-3.5 h-3.5 text-primary/60 group-hover:text-primary transition-colors" />
                          <span className="text-xs font-medium">{primaryOrg?.orgNo || currentUser?.org_id || '-'}</span>
                        </div>
                      </div>
                      <div className="flex flex-col space-y-1 p-2 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors border border-border/20 group">
                        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-semibold">{t('dashboard.loginSource')}</span>
                        <div className="flex items-center gap-1.5 text-foreground/90">
                          <Calendar className="w-3.5 h-3.5 text-primary/60 group-hover:text-primary transition-colors" />
                          <span className="text-xs font-medium">{currentUser?.login_source || '-'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 p-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground font-medium">{t('dashboard.usageCredits')}</span>
                        <div className="font-mono font-medium text-foreground">$100 <span className="text-muted-foreground/50">/ 1000</span></div>
                      </div>
                      <Progress value={10} className="h-1.5 bg-muted/80" />
                    </div>
                  </div>

                  <div className="p-3 pt-2">
                    <DropdownMenuItem asChild className="mb-2 h-9 rounded-md text-xs font-medium">
                      <Link href="/dashboard/profile" className="flex items-center gap-2">
                        <UserRound className="h-3.5 w-3.5" />
                        {t('dashboard.viewProfile')}
                      </Link>
                    </DropdownMenuItem>
                    <Button
                      variant="outline"
                      className="w-full h-9 text-xs font-medium border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-all group"
                      onClick={() => void handleSignOut()}
                    >
                      <LogOut className="mr-2 h-3.5 w-3.5 group-hover:rotate-12 transition-transform" />
                      {t('common.signOut')}
                    </Button>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="h-10 w-10 rounded-full bg-primary/10 animate-pulse" />
            )}
          </div>
        </div>
      </header>

      <div className="flex">
        {!isTaskDetailsPage ? (
          <aside
            className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 top-16 z-40 w-64 border-r border-border bg-background transition-transform duration-300 ease-in-out md:translate-x-0 flex flex-col`}
          >
            <nav className="p-3 space-y-1">
              {navigation.map((item) => {
                const isActive =
                  item.href === '/dashboard'
                    ? pathname === '/dashboard' || pathname.startsWith('/dashboard/copilot')
                    : pathname === item.href

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`}
                    onClick={() => {
                      setSidebarOpen(false)
                      if (item.href === '/dashboard/tasks' && typeof window !== 'undefined') {
                        sessionStorage.removeItem('tasks_waterfall_animated')
                      }
                    }}
                  >
                    <item.icon className="h-5 w-5 shrink-0" />
                    {item.name}
                  </Link>
                )
              })}
            </nav>

            <div className="px-4 py-2">
              <div className="h-px bg-border" />
            </div>

            <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 overflow-hidden">
              <div className="mb-3 mt-2 space-y-3 shrink-0">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    {t('dashboard.sessions')}
                  </h3>
                </div>

                <Link
                  href="/dashboard"
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-muted/40 px-3 py-2.5 text-sm font-medium text-foreground transition-all hover:border-primary/20 hover:bg-muted/70 hover:text-primary"
                  onClick={() => setSidebarOpen(false)}
                >
                  <MessageSquarePlus className="h-4 w-4" />
                  {t('dashboard.newChat')}
                </Link>
              </div>
              <ScrollArea type="hover" scrollHideDelay={100} className="sessions-scroll min-h-0 flex-1 pr-1 pb-2">
                <div className="space-y-1">
                  {recents.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-border/70 px-3 py-4 text-xs text-muted-foreground">
                      {t('dashboard.noSessionsYet')}
                    </p>
                  ) : recents.map((item) => (
                    <SessionListItem
                      key={item.id}
                      id={item.id}
                      href={`/dashboard/copilot?conversation=${item.id}`}
                      title={item.title}
                      updatedAtLabel={formatRecentTime(item.updatedAt)}
                      isActive={searchParams.get('conversation') === item.id}
                      onNavigate={(href) => {
                        setSidebarOpen(false)
                        router.push(href)
                      }}
                      onRename={handleRenameConversation}
                      onDelete={handleDeleteConversation}
                    />
                  ))}
                </div>
              </ScrollArea>
            </div>
          </aside>
        ) : null}

        <main className={`flex-1 ${isTaskDetailsPage ? '' : 'md:ml-64'}`}>
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>

      {sidebarOpen && !isTaskDetailsPage && (
        <div
          className="fixed inset-0 top-16 z-30 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
