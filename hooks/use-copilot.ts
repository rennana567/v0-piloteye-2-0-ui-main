'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  ApiError,
  createConversation,
  deleteConversation,
  getEditResendPayload,
  getRetryPayload,
  listConversations,
  listMessages,
  renameConversation,
  streamChat,
} from '@/lib/copilot/api'
import {
  ACTIVE_CONVERSATION_KEY,
  getDraftStorageKey,
  saveRecentConversations,
} from '@/lib/copilot/storage'
import { Conversation, Message, StreamEvent } from '@/lib/copilot/types'

interface UseCopilotOptions {
  preferredConversationId?: string | null
  requestTimeoutMs?: number
}

export function useCopilot(options: UseCopilotOptions = {}) {
  const { preferredConversationId = null, requestTimeoutMs = 60_000 } = options

  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [isBootstrapping, setIsBootstrapping] = useState(true)
  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const abortControllerRef = useRef<AbortController | null>(null)
  const abortReasonRef = useRef<'cancelled' | 'timeout' | null>(null)
  const initialPreferredConversationIdRef = useRef(preferredConversationId)
  const lastAppliedPreferredConversationIdRef = useRef<string | null>(null)

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === activeConversationId) ?? null,
    [conversations, activeConversationId],
  )

  const refreshConversations = useCallback(async () => {
    const next = await listConversations()
    setConversations(next)
    saveRecentConversations(next)
    return next
  }, [])

  const loadMessages = useCallback(async (conversationId: string) => {
    const items = await listMessages(conversationId)
    setMessages(items)
  }, [])

  const selectConversation = useCallback(async (conversationId: string) => {
    setActiveConversationId(conversationId)
    localStorage.setItem(ACTIVE_CONVERSATION_KEY, conversationId)
    await loadMessages(conversationId)
  }, [loadMessages])

  const createNewConversation = useCallback(async () => {
    const conversation = await createConversation()
    await refreshConversations()
    await selectConversation(conversation.id)
  }, [refreshConversations, selectConversation])

  const renameConversationById = useCallback(async (conversationId: string, title: string) => {
    await renameConversation(conversationId, title)
    await refreshConversations()
  }, [refreshConversations])

  const deleteConversationById = useCallback(async (conversationId: string) => {
    await deleteConversation(conversationId)
    const next = await refreshConversations()

    if (next.length === 0) {
      const created = await createConversation()
      await refreshConversations()
      await selectConversation(created.id)
      return
    }

    if (activeConversationId === conversationId) {
      await selectConversation(next[0].id)
    }
  }, [activeConversationId, refreshConversations, selectConversation])

  const renameCurrentConversation = useCallback(async (title: string) => {
    if (!activeConversationId) return
    await renameConversationById(activeConversationId, title)
  }, [activeConversationId, renameConversationById])

  const deleteCurrentConversation = useCallback(async () => {
    if (!activeConversationId) return
    await deleteConversationById(activeConversationId)
  }, [activeConversationId, deleteConversationById])

  const applyStreamEvent = useCallback((event: StreamEvent, userContent: string, conversationId: string) => {
    if (event.type === 'start') {
      const now = new Date().toISOString()
      const userMessage: Message = {
        id: event.user_message_id,
        conversation_id: conversationId,
        role: 'user',
        content: userContent,
        status: 'completed',
        parent_message_id: null,
        error_detail: null,
        created_at: now,
        updated_at: now,
      }
      const assistantMessage: Message = {
        id: event.assistant_message_id,
        conversation_id: conversationId,
        role: 'assistant',
        content: '',
        status: 'streaming',
        parent_message_id: event.user_message_id,
        error_detail: null,
        created_at: now,
        updated_at: now,
      }

      setMessages((prev) => [...prev, userMessage, assistantMessage])
      return
    }

    if (event.type === 'delta') {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === event.assistant_message_id
            ? {
              ...message,
              content: `${message.content}${event.delta}`,
              status: 'streaming',
              updated_at: new Date().toISOString(),
            }
            : message,
        ),
      )
      return
    }

    if (event.type === 'done') {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === event.assistant_message_id
            ? { ...message, status: 'completed', updated_at: new Date().toISOString() }
            : message,
        ),
      )
      return
    }

    if (event.type === 'error') {
      setMessages((prev) =>
        prev.map((message) =>
          message.id === event.assistant_message_id
            ? {
              ...message,
              status: 'failed',
              error_detail: event.message,
              updated_at: new Date().toISOString(),
            }
            : message,
        ),
      )
    }
  }, [])

  const sendMessage = useCallback(async (content: string, parentMessageId: string | null = null) => {
    if (!activeConversationId || !content.trim() || isStreaming) return

    setError(null)
    setIsStreaming(true)
    abortReasonRef.current = null

    const controller = new AbortController()
    abortControllerRef.current = controller

    const timeoutId = window.setTimeout(() => {
      abortReasonRef.current = 'timeout'
      controller.abort()
    }, requestTimeoutMs)

    try {
      await streamChat(
        activeConversationId,
        content,
        parentMessageId,
        controller.signal,
        (event) => applyStreamEvent(event, content, activeConversationId),
      )
      await loadMessages(activeConversationId)
      await refreshConversations()
    } catch (err) {
      if ((err as DOMException).name === 'AbortError') {
        const reason: 'cancelled' | 'timeout' = abortReasonRef.current === 'timeout' ? 'timeout' : 'cancelled'
        const status = reason === 'timeout' ? 'timeout' : 'cancelled'
        const detail = reason === 'timeout' ? 'Request timed out. You can retry this message.' : 'Generation stopped by user.'

        setMessages((prev) =>
          prev.map((message) =>
            message.status === 'streaming'
              ? {
                ...message,
                status,
                error_detail: detail,
                updated_at: new Date().toISOString(),
              }
              : message,
          ),
        )
      } else {
        if (err instanceof ApiError && err.status === 401) {
          setError('AUTH_REQUIRED')
        } else {
          setError(err instanceof Error ? err.message : 'Send message failed')
        }
      }
    } finally {
      window.clearTimeout(timeoutId)
      setIsStreaming(false)
      abortControllerRef.current = null
      abortReasonRef.current = null
    }
  }, [activeConversationId, applyStreamEvent, isStreaming, loadMessages, refreshConversations, requestTimeoutMs])

  const stopStreaming = useCallback(() => {
    abortReasonRef.current = 'cancelled'
    abortControllerRef.current?.abort()
  }, [])

  const retryMessage = useCallback(async (messageId: string) => {
    const payload = await getRetryPayload(messageId)
    await selectConversation(payload.conversation_id)
    await sendMessage(payload.content, messageId)
  }, [selectConversation, sendMessage])

  const editAndResend = useCallback(async (messageId: string, content: string) => {
    const payload = await getEditResendPayload(messageId, content)
    await selectConversation(payload.conversation_id)
    await sendMessage(payload.content, payload.parent_message_id)
  }, [selectConversation, sendMessage])

  const getDraft = useCallback((conversationId: string | null) => {
    if (!conversationId) return ''
    return localStorage.getItem(getDraftStorageKey(conversationId)) ?? ''
  }, [])

  const setDraft = useCallback((conversationId: string | null, value: string) => {
    if (!conversationId) return
    localStorage.setItem(getDraftStorageKey(conversationId), value)
  }, [])

  useEffect(() => {
    let cancelled = false
    const bootstrap = async () => {
      try {
        const next = await refreshConversations()
        if (cancelled) return
        const cachedId = localStorage.getItem(ACTIVE_CONVERSATION_KEY)

        const firstPreferredConversationId = initialPreferredConversationIdRef.current
        const firstId =
          firstPreferredConversationId && next.some((item) => item.id === firstPreferredConversationId)
            ? firstPreferredConversationId
            : cachedId && next.some((item) => item.id === cachedId)
              ? cachedId
              : next[0]?.id

        if (firstId) {
          if (cancelled) return
          await selectConversation(firstId)
        }
      } catch (err) {
        if (cancelled) return
        if (err instanceof ApiError && err.status === 401) {
          setError('AUTH_REQUIRED')
        } else {
          setError(err instanceof Error ? err.message : 'Bootstrap failed')
        }
      } finally {
        if (!cancelled) {
          setIsBootstrapping(false)
        }
      }
    }

    void bootstrap()
    return () => {
      cancelled = true
    }
  }, [refreshConversations, selectConversation])

  useEffect(() => {
    const syncConversations = async () => {
      const next = await refreshConversations()

      if (activeConversationId && !next.some((item) => item.id === activeConversationId)) {
        if (next[0]) {
          await selectConversation(next[0].id)
          return
        }

        setActiveConversationId(null)
        setMessages([])
      }
    }

    const handleSync = () => {
      void syncConversations()
    }

    window.addEventListener('copilot-conversations-invalidated', handleSync)
    return () => {
      window.removeEventListener('copilot-conversations-invalidated', handleSync)
    }
  }, [activeConversationId, refreshConversations, selectConversation])

  useEffect(() => {
    if (isBootstrapping) return
    if (!preferredConversationId) {
      lastAppliedPreferredConversationIdRef.current = null
      return
    }
    if (lastAppliedPreferredConversationIdRef.current === preferredConversationId) return
    if (!conversations.some((item) => item.id === preferredConversationId)) return
    lastAppliedPreferredConversationIdRef.current = preferredConversationId
    if (preferredConversationId === activeConversationId) return
    void selectConversation(preferredConversationId)
  }, [activeConversationId, conversations, isBootstrapping, preferredConversationId, selectConversation])

  return {
    conversations,
    activeConversation,
    activeConversationId,
    messages,
    isBootstrapping,
    isStreaming,
    error,
    createNewConversation,
    renameCurrentConversation,
    deleteCurrentConversation,
    renameConversationById,
    deleteConversationById,
    selectConversation,
    sendMessage,
    stopStreaming,
    retryMessage,
    editAndResend,
    getDraft,
    setDraft,
  }
}
