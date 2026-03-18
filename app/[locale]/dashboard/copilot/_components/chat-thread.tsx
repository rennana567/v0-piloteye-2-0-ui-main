'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { Copy, Pencil, User, Sparkles } from 'lucide-react'

import { Message } from '@/lib/copilot/types'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChatThreadProps {
  conversationId: string | null
  messages: Message[]
  isStreaming: boolean
  onRetry: (messageId: string) => void
  onEditResend: (messageId: string, content: string) => void
  className?: string
}

function getScrollStorageKey(conversationId: string): string {
  return `copilot.scroll.${conversationId}`
}

function MessageStatusInline({ status }: { status: Message['status'] }) {
  if (status === 'streaming') {
    return (
      <div className="inline-flex items-center gap-1" aria-label="streaming">
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:0ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:120ms]" />
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70 animate-bounce [animation-delay:240ms]" />
      </div>
    )
  }

  return null
}

export function ChatThread({
  conversationId,
  messages,
  isStreaming,
  onRetry,
  onEditResend,
  className,
}: ChatThreadProps) {
  const t = useTranslations('common')
  const tc = useTranslations('copilot')
  useEffect(() => {
    if (!conversationId) return
    const savedTop = sessionStorage.getItem(getScrollStorageKey(conversationId))
    if (!savedTop) return
    window.scrollTo(0, Number(savedTop))
  }, [conversationId])

  useEffect(() => {
    if (!isStreaming) return
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })
  }, [messages, isStreaming])

  useEffect(() => {
    const handleScroll = () => {
      if (!conversationId) return
      sessionStorage.setItem(getScrollStorageKey(conversationId), String(window.scrollY))
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [conversationId])

  const retryableStatuses = useMemo(() => new Set(['failed', 'timeout', 'cancelled']), [])

  const latestUserMessageId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') return messages[i].id
    }
    return null
  }, [messages])

  const copyMessage = async (content: string) => {
    try {
      await navigator.clipboard.writeText(content)
    } catch {
      // Ignore clipboard errors silently for now.
    }
  }

  return (
    <div className={cn('w-full', className)}>
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        {messages.length === 0 ? (
          <p className="text-sm text-muted-foreground">{tc('startPrompt')}</p>
        ) : null}

        {messages.map((message) => {
          const isLatestUserMessage = message.role === 'user' && message.id === latestUserMessageId

          return (
            <div key={message.id} className="group/message flex gap-4 py-4 md:py-6 border-b border-border/10 last:border-0 hover:bg-muted/20 transition-colors rounded-xl px-2">
              <div className="mt-0.5 flex-shrink-0">
                {message.role === 'user' ? (
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-border/50 bg-secondary shadow-sm">
                    <User className="h-4 w-4 text-foreground/80" />
                  </div>
                ) : (
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/20 bg-gradient-to-br from-primary/10 to-indigo-500/10 shadow-[0_0_15px_-3px_rgba(59,130,246,0.15)] ring-1 ring-primary/20">
                    <Sparkles className="h-4 w-4 text-primary" />
                  </div>
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[13px] font-bold tracking-wide uppercase text-foreground/70">
                    {message.role === 'user' ? t('you') : t('piloteyeCopilot')}
                  </span>

                  <div className="opacity-0 transition-opacity group-hover/message:opacity-100 flex items-center gap-1">
                    <button
                      type="button"
                      className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                      onClick={() => { void copyMessage(message.content) }}
                      title={t('copyMessage')}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    {isLatestUserMessage ? (
                      <button
                        type="button"
                        className="flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                        onClick={() => {
                          const edited = window.prompt(t('editAndResend'), message.content)
                          if (edited && edited.trim()) {
                            onEditResend(message.id, edited.trim())
                          }
                        }}
                        title={t('editMessage')}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    ) : null}
                  </div>
                </div>

                <div className="whitespace-pre-wrap text-[15px] leading-7 text-foreground/90">
                  {message.content || (message.status === 'streaming' ? t('thinking') : '')}
                </div>

                {message.status === 'streaming' || message.error_detail ? (
                  <div className="mt-2 flex items-center gap-2">
                    <MessageStatusInline status={message.status} />
                    {message.error_detail ? <span className="text-[11px] text-red-500">{message.error_detail}</span> : null}
                  </div>
                ) : null}

                {message.role === 'assistant' && retryableStatuses.has(message.status) ? (
                  <div className="mt-3">
                    <Button type="button" size="sm" variant="outline" onClick={() => onRetry(message.id)}>
                      {t('retry')}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
