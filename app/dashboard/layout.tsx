'use client'

import React, { Suspense, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  MessageSquare,
  LayoutGrid,
  Sparkles,
  Database,
  Atom,
  LogOut,
  Menu,
  X,
  ListTodo,
  Calendar,
  Building,
  AppWindow,
} from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { loadRecentConversations, RecentConversationItem } from '@/lib/copilot/storage'
import { CurrentUser, getCurrentUser, logout } from '@/lib/auth/api'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background flex items-center justify-center">Loading interface...</div>}>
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
    { name: 'AI Copilot', href: '/dashboard/copilot', icon: Sparkles },
    { name: 'Module', href: '/dashboard/module', icon: LayoutGrid },
    { name: 'App Gallery', href: '/dashboard/app-gallery', icon: AppWindow },
    { name: 'Task List', href: '/dashboard/tasks', icon: ListTodo },
    { name: 'Database', href: '/dashboard/database', icon: Database },
  ], [])

  const handleSignOut = async () => {
    try {
      await logout()
    } finally {
      router.replace('/login')
    }
  }

  if (authLoading) {
    return <div className="min-h-screen bg-background flex items-center justify-center">Checking authentication...</div>
  }

  const isAppContextTaskDetails =
    pathname.startsWith('/dashboard/tasks/') && searchParams.get('src') === 'apps'

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="flex h-16 items-center gap-4 px-6">
          {!isAppContextTaskDetails ? (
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
          <div className="ml-auto flex items-center gap-4">
            {isMounted ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-10 w-10 rounded-full hover:bg-transparent">
                    <Avatar className="h-10 w-10 border border-border/50">
                      <AvatarFallback className="bg-primary/10 text-primary">US</AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-[280px] p-0 font-sans shadow-2xl bg-background/80 backdrop-blur-xl border-border/40">
                  <div className="p-3.5 bg-gradient-to-b from-muted/30 to-transparent border-b border-border/40">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9 ring-2 ring-background shadow-sm">
                        <AvatarFallback className="bg-gradient-to-br from-primary/10 to-primary/5 text-primary text-xs font-semibold">US</AvatarFallback>
                      </Avatar>
                      <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm leading-none tracking-tight">
                            {currentUser?.username || 'User'}
                          </span>
                          <Badge variant="secondary" className="px-1.5 py-0 h-4 text-[9px] uppercase font-bold tracking-wider bg-gradient-to-r from-blue-600/10 to-indigo-600/10 text-blue-600 border-blue-200/20 shadow-[0_0_10px_-4px_rgba(37,99,235,0.3)]">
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
                        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-semibold">Organization</span>
                        <div className="flex items-center gap-1.5 text-foreground/90">
                          <Building className="w-3.5 h-3.5 text-primary/60 group-hover:text-primary transition-colors" />
                          <span className="text-xs font-medium">DP Team</span>
                        </div>
                      </div>
                      <div className="flex flex-col space-y-1 p-2 rounded-lg bg-muted/40 hover:bg-muted/60 transition-colors border border-border/20 group">
                        <span className="text-[10px] text-muted-foreground/70 uppercase tracking-wider font-semibold">Valid Until</span>
                        <div className="flex items-center gap-1.5 text-foreground/90">
                          <Calendar className="w-3.5 h-3.5 text-primary/60 group-hover:text-primary transition-colors" />
                          <span className="text-xs font-medium">2026/01/01</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2 p-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground font-medium">Usage Credits</span>
                        <div className="font-mono font-medium text-foreground">$100 <span className="text-muted-foreground/50">/ 1000</span></div>
                      </div>
                      <Progress value={10} className="h-1.5 bg-muted/80" />
                    </div>
                  </div>

                  <div className="p-3 pt-2">
                    <Button
                      variant="outline"
                      className="w-full h-9 text-xs font-medium border-destructive/30 text-destructive hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-all group"
                      onClick={() => void handleSignOut()}
                    >
                      <LogOut className="mr-2 h-3.5 w-3.5 group-hover:rotate-12 transition-transform" />
                      Sign out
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
        {!isAppContextTaskDetails ? (
          <aside
            className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} fixed inset-y-0 left-0 top-16 z-40 w-64 border-r border-border bg-background transition-transform duration-300 ease-in-out md:translate-x-0 flex flex-col`}
          >
            <nav className="p-3 space-y-1">
              {navigation.map((item) => {
                const isActive = pathname === item.href

                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`}
                    onClick={() => setSidebarOpen(false)}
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

            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <div className="flex items-center justify-between mb-2 mt-2">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Recent Activity
                </h3>
              </div>
              <div className="space-y-1">
                {recents.length === 0 ? (
                  <p className="text-xs text-muted-foreground px-3 py-2">No recent sessions yet.</p>
                ) : recents.map((item) => (
                  <Link
                    key={item.id}
                    href={`/dashboard/copilot?conversation=${item.id}`}
                    className="w-full flex items-center gap-3 px-3 py-2 text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 rounded-lg transition-colors group text-left"
                    onClick={() => setSidebarOpen(false)}
                  >
                    <MessageSquare className="h-4 w-4 opacity-50 group-hover:text-primary transition-colors shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate">{item.title}</p>
                      <p className="text-[11px] opacity-70">{formatRecentTime(item.updatedAt)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        ) : null}

        <main className={`flex-1 ${isAppContextTaskDetails ? '' : 'md:ml-64'}`}>
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>

      {sidebarOpen && !isAppContextTaskDetails && (
        <div
          className="fixed inset-0 top-16 z-30 bg-background/80 backdrop-blur-sm md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}
