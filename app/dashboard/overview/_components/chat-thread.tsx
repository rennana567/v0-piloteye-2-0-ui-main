'use client'

import { useEffect, useMemo, useRef } from 'react'
import { Copy, Pencil } from 'lucide-react'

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
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!conversationId || !containerRef.current) return
    const savedTop = sessionStorage.getItem(getScrollStorageKey(conversationId))
    if (!savedTop) return
    containerRef.current.scrollTop = Number(savedTop)
  }, [conversationId])

  useEffect(() => {
    if (!isStreaming || !containerRef.current) return
    containerRef.current.scrollTop = containerRef.current.scrollHeight
  }, [messages, isStreaming])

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
    <div
      ref={containerRef}
      onScroll={() => {
        if (!conversationId || !containerRef.current) return
        sessionStorage.setItem(getScrollStorageKey(conversationId), String(containerRef.current.scrollTop))
      }}
      className={cn('px-4 py-4 overflow-y-auto space-y-4', className)}
    >
      {messages.length === 0 ? (
        <p className="text-sm text-muted-foreground">Start by asking a question about your task, data, or module.</p>
      ) : null}

      {messages.map((message) => {
        const isLatestUserMessage = message.role === 'user' && message.id === latestUserMessageId

        return (
          <div key={message.id} className={cn('flex', message.role === 'user' ? 'justify-end' : 'justify-start')}>
            <div className={cn('flex flex-col gap-2 max-w-[82%] w-fit', message.role === 'user' ? 'items-end' : 'items-start')}>
              <div className="group/bubble w-fit max-w-full">
                <div
                  className={cn(
                    'w-fit max-w-full rounded-2xl px-3 py-2.5 border text-sm whitespace-pre-wrap',
                    message.role === 'user'
                      ? 'bg-blue-50 text-foreground border-blue-200 dark:bg-blue-500/10 dark:border-blue-400/30'
                      : 'bg-card border-border/50',
                  )}
                >
                  <p className={cn(message.role === 'user' ? 'text-right' : 'text-left')}>{message.content || (message.status === 'streaming' ? 'Thinking' : '')}</p>

                  {message.status === 'streaming' || message.error_detail ? (
                    <div className="mt-1.5 flex items-center justify-end gap-2">
                      <MessageStatusInline status={message.status} />
                      {message.error_detail ? <span className="text-[11px] text-red-500">{message.error_detail}</span> : null}
                    </div>
                  ) : null}

                  {message.role === 'assistant' && retryableStatuses.has(message.status) ? (
                    <div className="mt-2.5">
                      <Button type="button" size="sm" variant="outline" onClick={() => onRetry(message.id)}>
                        Retry
                      </Button>
                    </div>
                  ) : null}
                </div>

                {message.role === 'user' ? (
                  <div className="pt-1 opacity-0 group-hover/bubble:opacity-100 transition-opacity flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1 rounded-md border border-border/50 bg-background/90 p-1">
                      <div className="relative group/icon">
                        <button
                          type="button"
                          className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-muted"
                          onClick={() => {
                            void copyMessage(message.content)
                          }}
                          aria-label="Copy message"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black text-white text-[11px] px-2 py-0.5 opacity-0 group-hover/icon:opacity-100 transition-opacity">
                          复制
                        </span>
                      </div>

                      {isLatestUserMessage ? (
                        <div className="relative group/icon">
                          <button
                            type="button"
                            className="h-6 w-6 inline-flex items-center justify-center rounded hover:bg-muted"
                            onClick={() => {
                              const edited = window.prompt('Edit and resend', message.content)
                              if (edited && edited.trim()) {
                                onEditResend(message.id, edited.trim())
                              }
                            }}
                            aria-label="Edit message"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <span className="pointer-events-none absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black text-white text-[11px] px-2 py-0.5 opacity-0 group-hover/icon:opacity-100 transition-opacity">
                            编辑消息
                          </span>
                        </div>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
