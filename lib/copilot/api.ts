import { Conversation, Message, StreamEvent } from '@/lib/copilot/types'

const API_BASE = process.env.NEXT_PUBLIC_COPILOT_API_BASE ?? 'http://127.0.0.1:8000'

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const text = await res.text()
    throw new ApiError(res.status, text || `Request failed: ${res.status}`)
  }
  return res.json() as Promise<T>
}

export async function listConversations(): Promise<Conversation[]> {
  const res = await fetch(`${API_BASE}/api/conversations`, { cache: 'no-store', credentials: 'include' })
  return handleJson<Conversation[]>(res)
}

export async function createConversation(title?: string): Promise<Conversation> {
  const res = await fetch(`${API_BASE}/api/conversations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ title }),
  })
  return handleJson<Conversation>(res)
}

export async function renameConversation(id: string, title: string): Promise<Conversation> {
  const res = await fetch(`${API_BASE}/api/conversations/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ title }),
  })
  return handleJson<Conversation>(res)
}

export async function deleteConversation(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/conversations/${id}`, { method: 'DELETE', credentials: 'include' })
  if (!res.ok) throw new Error('Delete conversation failed')
}

export async function listMessages(conversationId: string): Promise<Message[]> {
  const res = await fetch(`${API_BASE}/api/conversations/${conversationId}/messages`, { cache: 'no-store', credentials: 'include' })
  return handleJson<Message[]>(res)
}

export async function getRetryPayload(messageId: string): Promise<{ conversation_id: string; content: string }> {
  const res = await fetch(`${API_BASE}/api/messages/${messageId}/retry`, { method: 'POST', credentials: 'include' })
  return handleJson<{ conversation_id: string; content: string }>(res)
}

export async function getEditResendPayload(messageId: string, content: string): Promise<{ conversation_id: string; content: string; parent_message_id: string }> {
  const res = await fetch(`${API_BASE}/api/messages/${messageId}/edit-resend`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ content }),
  })
  return handleJson<{ conversation_id: string; content: string; parent_message_id: string }>(res)
}

export async function streamChat(
  conversationId: string,
  content: string,
  parentMessageId: string | null,
  signal: AbortSignal,
  onEvent: (event: StreamEvent) => void,
): Promise<void> {
  const res = await fetch(`${API_BASE}/api/chat/stream`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      conversation_id: conversationId,
      content,
      parent_message_id: parentMessageId,
    }),
    credentials: 'include',
    signal,
  })

  if (!res.ok || !res.body) {
    throw new ApiError(res.status, await res.text() || 'Stream request failed')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  const takeNextEvent = (): string | null => {
    const normalized = buffer.replace(/\r\n/g, '\n')
    const separatorIndex = normalized.indexOf('\n\n')
    if (separatorIndex === -1) {
      buffer = normalized
      return null
    }

    const rawEvent = normalized.slice(0, separatorIndex)
    buffer = normalized.slice(separatorIndex + 2)
    return rawEvent
  }

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })

    let rawEvent = takeNextEvent()
    while (rawEvent !== null) {
      const line = rawEvent
        .split('\n')
        .find((item) => item.startsWith('data: '))

      if (line && line !== 'data: [DONE]') {
        const payload = line.slice(6)
        try {
          const parsed = JSON.parse(payload) as StreamEvent
          onEvent(parsed)
        } catch {
          // Ignore malformed events.
        }
      }

      rawEvent = takeNextEvent()
    }
  }
}
