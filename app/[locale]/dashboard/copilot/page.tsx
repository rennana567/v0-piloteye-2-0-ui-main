'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { usePathname, useRouter } from '@/i18n/navigation'

import { ChatInput } from './_components/chat-input'
import { ChatThread } from './_components/chat-thread'
import { CopilotHome } from './_components/copilot-home'
import { ExampleViewer } from './example-viewer'
import { SCENARIOS } from './copilot-data'
import { useCopilot } from '@/hooks/use-copilot'
import { takePendingPrompt } from '@/lib/copilot/storage'

export default function OverviewPage() {
  const t = useTranslations('copilot')
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const activeScenarioId = searchParams.get('scenario')
  const preferredConversationId = searchParams.get('conversation')
  const activeScenario = SCENARIOS.find((scenario) => scenario.id === activeScenarioId)
  const consumedPendingPromptRef = useRef<string | null>(null)

  const {
    conversations,
    activeConversation,
    activeConversationId,
    messages,
    isBootstrapping,
    isStreaming,
    error,
    sendMessage,
    stopStreaming,
    retryMessage,
    editAndResend,
    getDraft,
    setDraft,
  } = useCopilot({ preferredConversationId })

  const [input, setInput] = useState('')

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
    if (isBootstrapping) return
    if (activeConversationId) return
    router.replace('/dashboard')
  }, [activeConversationId, isBootstrapping, router])

  useEffect(() => {
    if (!activeConversationId) return
    setInput(getDraft(activeConversationId))
  }, [activeConversationId, getDraft])

  useEffect(() => {
    if (!activeConversationId || isBootstrapping || isStreaming) return
    const pendingPrompt = takePendingPrompt(activeConversationId)
    if (!pendingPrompt) return
    const promptToken = `${activeConversationId}:${pendingPrompt}`
    if (consumedPendingPromptRef.current === promptToken) return
    consumedPendingPromptRef.current = promptToken
    setInput('')
    void sendMessage(pendingPrompt)
  }, [activeConversationId, isBootstrapping, isStreaming, sendMessage])

  useEffect(() => {
    if (!activeConversationId) return
    const currentConversation = searchParams.get('conversation')
    const hasScenario = searchParams.has('scenario')
    if (hasScenario) return
    if (currentConversation) {
      const conversationExists = conversations.some((item) => item.id === currentConversation)
      if (!conversationExists) {
        updateConversationInUrl(activeConversationId, 'replace')
        return
      }
      // URL is source-of-truth during an in-flight conversation switch.
      if (currentConversation !== activeConversationId) return
      return
    }
    updateConversationInUrl(activeConversationId, 'replace')
  }, [activeConversationId, conversations, searchParams, updateConversationInUrl])

  const hasMessages = messages.length > 0

  const contextHint = useMemo(() => {
    const conversationLabel = activeConversation ? activeConversation.title : t('newConversation')
    return t('contextHint', { conversation: conversationLabel })
  }, [activeConversation, t])

  const handleSend = async () => {
    const text = input.trim()
    if (!text || !activeConversationId) return
    setDraft(activeConversationId, '')
    setInput('')
    await sendMessage(text)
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
    return <div className="min-h-[60vh] flex items-center justify-center text-muted-foreground">{t('loadingCopilot')}</div>
  }

  return (
    <div className="animate-in fade-in duration-300">
      {error ? (
        <div className="mb-4 rounded-lg border border-red-300 bg-red-50 text-red-700 px-3 py-2 text-sm">
          {error}
        </div>
      ) : null}

      <div className="min-w-0">
        {!hasMessages ? (
          <CopilotHome
            value={input}
            onChange={(value) => {
              setInput(value)
              setDraft(activeConversationId, value)
            }}
            onSubmit={() => {
              void handleSend()
            }}
            isSubmitting={isStreaming}
            contextHint={contextHint}
          />
        ) : (
          <div className="relative mx-auto flex min-h-[calc(100vh-5.75rem)] w-full max-w-5xl flex-col">
            <div className="pointer-events-none absolute inset-x-10 top-8 -z-10 h-72 rounded-full bg-primary/6 blur-[120px]" />
            <div className="pointer-events-none absolute bottom-28 right-12 -z-10 h-56 w-56 rounded-full bg-sky-500/8 blur-[110px]" />

            <div className="flex flex-1 flex-col">
              <ChatThread
                className="pb-60 pt-2"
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

              {/* Gradient & Input Sticky Footer */}
              <div className="sticky bottom-0 z-20 mt-auto w-full bg-gradient-to-t from-background via-background/95 to-transparent pb-6 pt-12 px-2 md:px-0 pointer-events-none">
                <div className="mx-auto max-w-4xl w-full pointer-events-auto">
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
          </div>
        )}
      </div>
    </div>
  )
}
