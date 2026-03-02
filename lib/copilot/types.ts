export type MessageRole = 'user' | 'assistant'
export type MessageStatus = 'pending' | 'streaming' | 'completed' | 'failed' | 'cancelled' | 'timeout'

export interface Conversation {
  id: string
  title: string
  created_at: string
  updated_at: string
}

export interface Message {
  id: string
  conversation_id: string
  role: MessageRole
  content: string
  status: MessageStatus
  parent_message_id: string | null
  error_detail: string | null
  created_at: string
  updated_at: string
}

export interface StreamEventStart {
  type: 'start'
  conversation_id: string
  user_message_id: string
  assistant_message_id: string
}

export interface StreamEventDelta {
  type: 'delta'
  assistant_message_id: string
  delta: string
}

export interface StreamEventDone {
  type: 'done'
  assistant_message_id: string
}

export interface StreamEventError {
  type: 'error'
  assistant_message_id: string
  message: string
}

export type StreamEvent = StreamEventStart | StreamEventDelta | StreamEventDone | StreamEventError
