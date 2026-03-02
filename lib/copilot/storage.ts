import { Conversation } from '@/lib/copilot/types'

export const ACTIVE_CONVERSATION_KEY = 'copilot.activeConversationId'
const DRAFT_KEY_PREFIX = 'copilot.draft.'
const RECENT_CONVERSATIONS_KEY = 'copilot.recentConversations'
const MAX_RECENT = 8

export interface RecentConversationItem {
  id: string
  title: string
  updatedAt: string
}

export function getDraftStorageKey(conversationId: string): string {
  return `${DRAFT_KEY_PREFIX}${conversationId}`
}

export function saveRecentConversations(conversations: Conversation[]): RecentConversationItem[] {
  const recents = conversations.slice(0, MAX_RECENT).map((item) => ({
    id: item.id,
    title: item.title,
    updatedAt: item.updated_at,
  }))
  localStorage.setItem(RECENT_CONVERSATIONS_KEY, JSON.stringify(recents))
  window.dispatchEvent(new Event('copilot-recents-updated'))
  return recents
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
