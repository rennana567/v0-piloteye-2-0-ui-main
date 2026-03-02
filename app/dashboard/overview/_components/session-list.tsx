'use client'

import { Conversation } from '@/lib/copilot/types'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { MessageSquarePlus, MoreHorizontal, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SessionListProps {
  conversations: Conversation[]
  activeConversationId: string | null
  onSelect: (id: string) => void
  onCreate: () => void
  onRenameConversation: (id: string) => void
  onDeleteConversation: (id: string) => void
  collapsed: boolean
  onToggleCollapsed: () => void
}

export function SessionList({
  conversations,
  activeConversationId,
  onSelect,
  onCreate,
  onRenameConversation,
  onDeleteConversation,
  collapsed,
  onToggleCollapsed,
}: SessionListProps) {
  if (collapsed) {
    return (
      <aside className="h-[calc(100vh-9rem)] border border-border/50 rounded-xl bg-card/20 p-2 flex flex-col">
        <div className="relative group/collapse mx-auto">
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-muted-foreground bg-muted/20 opacity-55 group-hover/top:opacity-100 group-hover/top:bg-muted/70 transition-all"
            aria-label="Expand session sidebar"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
          <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black text-white text-[11px] px-2 py-0.5 opacity-0 group-hover/collapse:opacity-100 transition-opacity">
            展开会话栏
          </span>
        </div>
      </aside>
    )
  }

  return (
    <aside className="h-[calc(100vh-9rem)] border border-border/50 rounded-xl bg-card/30 p-3 flex flex-col gap-3">
      <div className="group/top flex items-center justify-between">
        <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Sessions</h2>
        <div className="relative group/collapse">
          <button
            type="button"
            onClick={onToggleCollapsed}
            className="h-8 w-8 rounded-lg inline-flex items-center justify-center text-muted-foreground bg-muted/30 opacity-70 hover:opacity-100 hover:bg-muted/60 transition-all"
            aria-label="Collapse session sidebar"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
          <span className="pointer-events-none absolute -bottom-8 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-black text-white text-[11px] px-2 py-0.5 opacity-0 group-hover/collapse:opacity-100 transition-opacity">
            关闭会话栏
          </span>
        </div>
      </div>

      <Button type="button" variant="secondary" className="justify-start" onClick={onCreate}>
        <MessageSquarePlus className="h-4 w-4 mr-2" />
        新建对话
      </Button>

      <div className="space-y-0.5 overflow-y-auto pr-1">
        {conversations.map((item) => (
          <div
            key={item.id}
            className={cn(
              'group/session w-full text-left px-2.5 py-2 rounded-lg text-sm transition-colors',
              item.id === activeConversationId
                ? 'bg-muted text-foreground'
                : 'hover:bg-muted/50',
            )}
          >
            <div className="flex items-start gap-2">
              <button
                type="button"
                onClick={() => onSelect(item.id)}
                className="flex-1 min-w-0 text-left"
              >
                <p className="truncate font-medium">{item.title}</p>
                <p className="text-[11px] text-muted-foreground truncate">{new Date(item.updated_at).toLocaleString()}</p>
              </button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="h-6 w-6 rounded-md inline-flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 opacity-0 group-hover/session:opacity-100 group-focus-within/session:opacity-100 focus:opacity-100 transition-opacity"
                    onClick={(event) => event.stopPropagation()}
                    aria-label="Conversation actions"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem
                    onClick={(event) => {
                      event.stopPropagation()
                      onRenameConversation(item.id)
                    }}
                  >
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onClick={(event) => {
                      event.stopPropagation()
                      onDeleteConversation(item.id)
                    }}
                  >
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
      </div>
    </aside>
  )
}
