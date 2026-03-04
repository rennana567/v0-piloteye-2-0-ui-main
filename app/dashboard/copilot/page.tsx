'use client'

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ArrowRight, Search, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ChatInput } from './_components/chat-input'
import { ChatThread } from './_components/chat-thread'
import { SessionList } from './_components/session-list'
import { ExampleViewer } from './example-viewer'
import { SCENARIOS } from './copilot-data'
import { useCopilot } from '@/hooks/use-copilot'
import { cn } from '@/lib/utils'

export default function OverviewPage() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const activeScenarioId = searchParams.get('scenario')
  const preferredConversationId = searchParams.get('conversation')
  const activeScenario = SCENARIOS.find((scenario) => scenario.id === activeScenarioId)

  const {
    conversations,
    activeConversation,
    activeConversationId,
    messages,
    isBootstrapping,
    isStreaming,
    error,
    createNewConversation,
    renameConversationById,
    deleteConversationById,
    selectConversation,
    sendMessage,
    stopStreaming,
    retryMessage,
    editAndResend,
    getDraft,
    setDraft,
  } = useCopilot({ preferredConversationId })

  const [input, setInput] = useState('')
  const [sessionCollapsed, setSessionCollapsed] = useState(false)

  const updateConversationInUrl = useCallback(
    (conversationId: string, mode: 'push' | 'replace' = 'replace') => {
      const next = new URLSearchParams(searchParams.toString())
      next.set('conversation', conversationId)
      next.delete('scenario')
      const query = next.toString()
      const url = query ? `${pathname}?${query}` : pathname
      if (mode === 'push') {
        router.push(url)
        return
      }
      router.replace(url)
    },
    [pathname, router, searchParams],
  )

  useEffect(() => {
    if (error === 'AUTH_REQUIRED') {
      router.replace('/login')
    }
  }, [error, router])

  useEffect(() => {
    if (!activeConversationId) return
    setInput(getDraft(activeConversationId))
  }, [activeConversationId, getDraft])

  useEffect(() => {
    if (!activeConversationId) return
    const currentConversation = searchParams.get('conversation')
    const hasScenario = searchParams.has('scenario')
    if (currentConversation) {
      const conversationExists = conversations.some((item) => item.id === currentConversation)
      if (!conversationExists) {
        updateConversationInUrl(activeConversationId, 'replace')
        return
      }
      // URL is source-of-truth during an in-flight conversation switch.
      if (currentConversation !== activeConversationId) return
      if (!hasScenario) return
    }
    updateConversationInUrl(activeConversationId, 'replace')
  }, [activeConversationId, conversations, searchParams, updateConversationInUrl])

  const hasMessages = messages.length > 0

  const contextHint = useMemo(() => {
    const conversationLabel = activeConversation ? activeConversation.title : 'New conversation'
    return `Current page: Dashboard / AI Copilot | Conversation: ${conversationLabel}`
  }, [activeConversation])

  const handleSend = async () => {
    const text = input.trim()
    if (!text) return
    setDraft(activeConversationId, '')
    setInput('')
    await sendMessage(text)
  }

  const handleHeroSubmit = (event: FormEvent) => {
    event.preventDefault()
    void handleSend()
  }

  if (activeScenario) {
    return (
      <ExampleViewer
        scenario={activeScenario}
        onBack={() => router.push('/dashboard/copilot')}
      />
    )
  }

  if (isBootstrapping) {
    return <div className="min-h-[60vh] flex items-center justify-center text-muted-foreground">Loading copilot...</div>
  }

  return (
    <div className="animate-in fade-in duration-300">
      {error ? (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 text-red-700 px-3 py-2 text-sm">
          {error}
        </div>
      ) : null}

      <div className="flex gap-4">
        <div className={cn('hidden lg:block shrink-0 transition-all duration-300', sessionCollapsed ? 'w-14' : 'w-[240px] xl:w-[260px]')}>
          <SessionList
            conversations={conversations}
            activeConversationId={activeConversationId}
            onCreate={() => {
              void createNewConversation()
            }}
            onSelect={(id) => {
              updateConversationInUrl(id, 'push')
            }}
            onRenameConversation={(conversationId) => {
              const target = conversations.find((item) => item.id === conversationId)
              const title = window.prompt('Rename conversation', target?.title ?? '')
              if (title && title.trim()) {
                void renameConversationById(conversationId, title.trim())
              }
            }}
            onDeleteConversation={(conversationId) => {
              const confirmed = window.confirm('Delete this conversation?')
              if (confirmed) {
                void deleteConversationById(conversationId)
              }
            }}
            collapsed={sessionCollapsed}
            onToggleCollapsed={() => setSessionCollapsed((prev) => !prev)}
          />
        </div>

        <div className="flex-1 min-w-0">
          {!hasMessages ? (
            <div className="flex flex-col h-full min-h-[calc(100vh-10rem)] items-center justify-center p-4 md:p-8 relative">
              <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
                <div className="absolute top-[10%] left-[15%] w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] animate-float" />
                <div className="absolute bottom-[10%] right-[15%] w-[400px] h-[400px] bg-purple-500/5 rounded-full blur-[100px] animate-float" style={{ animationDelay: '-3s' }} />
              </div>

              <div className="text-center space-y-5 mb-12">
                <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full mb-2 ring-1 ring-primary/20 shadow-lg shadow-primary/5 backdrop-blur-sm">
                  <Sparkles className="h-8 w-8 text-primary" />
                </div>
                <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-br from-foreground via-foreground/90 to-foreground/50 pb-2">
                  Good Afternoon, Dr. Chen
                </h1>
                <p className="text-xl text-muted-foreground/80">
                  Your AI Copilot is ready. What would you like to research today?
                </p>
                <p className="text-xs text-muted-foreground">{contextHint}</p>
              </div>

              <div className="w-full max-w-3xl relative mb-14 group z-10">
                <div className="absolute inset-x-4 -inset-y-2 bg-gradient-to-r from-blue-500/20 via-purple-500/20 to-pink-500/20 rounded-3xl blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                <form onSubmit={handleHeroSubmit} className="relative">
                  <div className="relative flex items-center bg-background/60 backdrop-blur-2xl border border-white/10 dark:border-white/5 shadow-2xl rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/30 transition-all duration-500">
                    <Search className="absolute left-6 w-6 h-6 text-muted-foreground" />
                    <input
                      type="text"
                      value={input}
                      onChange={(event) => {
                        const value = event.target.value
                        setInput(value)
                        setDraft(activeConversationId, value)
                      }}
                      placeholder="Ask Piloteye about simulations, retrieval, or analysis..."
                      className="w-full h-20 pl-16 pr-20 bg-transparent text-base md:text-lg border-none focus:outline-none placeholder:text-muted-foreground/40 font-medium text-foreground"
                    />
                    <div className="absolute right-4 flex items-center gap-2">
                      <Button
                        type="submit"
                        size="icon"
                        disabled={!input.trim() || isStreaming}
                        className={cn(
                          'h-12 w-12 rounded-xl transition-all duration-300 shadow-lg',
                          input.trim()
                            ? 'bg-primary text-primary-foreground shadow-primary/25 hover:scale-105'
                            : 'bg-muted/50 text-muted-foreground/50',
                        )}
                      >
                        <ArrowRight className="h-6 w-6" />
                      </Button>
                    </div>
                  </div>
                </form>
              </div>

              <div className="w-full max-w-4xl px-4">
                <div className="flex items-center justify-center mb-6">
                  <h3 className="text-sm font-mono font-bold text-muted-foreground uppercase tracking-[0.2em]">
                    Capabilities Explorer
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {SCENARIOS.map((scenario) => (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => router.push(`/dashboard/copilot?scenario=${scenario.id}`)}
                      className="relative group flex flex-col h-full overflow-hidden rounded-3xl border border-white/10 bg-white/5 dark:bg-black/5 p-6 md:p-7 text-left transition-all duration-300 hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1"
                    >
                      <div
                        className={cn(
                          'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br pointer-events-none rounded-3xl',
                          scenario.gradient,
                        )}
                      />

                      <div className="relative z-10 flex flex-col h-full">
                        <div className={cn('inline-flex self-start p-3 rounded-2xl mb-4 bg-background/50 backdrop-blur-sm', scenario.color)}>
                          <scenario.icon className="h-6 w-6" />
                        </div>

                        <h3 className="text-xl font-bold text-foreground mb-2">
                          {scenario.title}
                        </h3>

                        <p className="text-sm text-muted-foreground leading-relaxed flex-grow">
                          {scenario.description}
                        </p>

                        <div className="mt-6 flex items-center gap-2 text-xs font-bold text-primary opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                          <span>View Example</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1">
                <h1 className="text-2xl font-bold tracking-tight">AI Copilot</h1>
                <p className="text-xs text-muted-foreground">{contextHint}</p>
              </div>

              <div className="relative h-[calc(100vh-9.5rem)] flex flex-col rounded-2xl border border-border/50 bg-background/50 overflow-hidden">
                <ChatThread
                  className="flex-1 min-h-0 pb-0"
                  conversationId={activeConversationId}
                  messages={messages}
                  isStreaming={isStreaming}
                  onRetry={(id) => {
                    void retryMessage(id)
                  }}
                  onEditResend={(id, content) => {
                    void editAndResend(id, content)
                  }}
                />

                <div className="sticky bottom-0 border-t border-border/50 p-3 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
                  <ChatInput
                    value={input}
                    isStreaming={isStreaming}
                    onChange={(value) => {
                      setInput(value)
                      setDraft(activeConversationId, value)
                    }}
                    onSend={() => {
                      void handleSend()
                    }}
                    onStop={stopStreaming}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
