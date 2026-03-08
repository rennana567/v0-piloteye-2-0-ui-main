import { Conversation } from '@/lib/copilot/types'

export const ACTIVE_CONVERSATION_KEY = 'copilot.activeConversationId'
const DRAFT_KEY_PREFIX = 'copilot.draft.'
const RECENT_CONVERSATIONS_KEY = 'copilot.recentConversations'
const PENDING_PROMPT_KEY_PREFIX = 'copilot.pendingPrompt.'

export interface RecentConversationItem {
  id: string
  title: string
  updatedAt: string
}

export function persistRecentConversations(recents: RecentConversationItem[]): RecentConversationItem[] {
  localStorage.setItem(RECENT_CONVERSATIONS_KEY, JSON.stringify(recents))
  window.dispatchEvent(new Event('copilot-recents-updated'))
  return recents
}

export function getDraftStorageKey(conversationId: string): string {
  return `${DRAFT_KEY_PREFIX}${conversationId}`
}

function getPendingPromptStorageKey(conversationId: string): string {
  return `${PENDING_PROMPT_KEY_PREFIX}${conversationId}`
}

export function saveRecentConversations(conversations: Conversation[]): RecentConversationItem[] {
  const recents = conversations.map((item) => ({
    id: item.id,
    title: item.title,
    updatedAt: item.updated_at,
  }))
  return persistRecentConversations(recents)
}

export function loadRecentConversations(): RecentConversationItem[] {
  const raw = localStorage.getItem(RECENT_CONVERSATIONS_KEY)
  if (!raw) return []

  try {
    const parsed = JSON.parse(raw) as RecentConversationItem[]
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item) => item?.id && item?.title)
  } catch {
    return []
  }
}

export function savePendingPrompt(conversationId: string, prompt: string): void {
  sessionStorage.setItem(getPendingPromptStorageKey(conversationId), prompt)
}

export function takePendingPrompt(conversationId: string): string | null {
  const key = getPendingPromptStorageKey(conversationId)
  const prompt = sessionStorage.getItem(key)
  if (!prompt) return null
  sessionStorage.removeItem(key)
  return prompt
}
