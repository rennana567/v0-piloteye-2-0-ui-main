'use client'

import { useEffect, useRef, useState } from 'react'
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

interface SessionListItemProps {
  id: string
  href: string
  title: string
  updatedAtLabel: string
  isActive: boolean
  onNavigate: (href: string) => void
  onRename: (id: string, title: string) => Promise<void>
  onDelete: (id: string) => Promise<void>
}

export function SessionListItem({
  id,
  href,
  title,
  updatedAtLabel,
  isActive,
  onNavigate,
  onRename,
  onDelete,
}: SessionListItemProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [draftTitle, setDraftTitle] = useState(title)
  const [isRenaming, setIsRenaming] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  const showActions = !isRenaming && !isDeleteOpen

  useEffect(() => {
    setDraftTitle(title)
  }, [title])

  useEffect(() => {
    if (!isRenaming) return
    inputRef.current?.focus()
    inputRef.current?.select()
  }, [isRenaming])

  const submitRename = async () => {
    const nextTitle = draftTitle.trim()
    if (!nextTitle) {
      setDraftTitle(title)
      setIsRenaming(false)
      return
    }
    if (nextTitle === title) {
      setIsRenaming(false)
      return
    }

    setIsPending(true)
    try {
      await onRename(id, nextTitle)
      setIsRenaming(false)
    } finally {
      setIsPending(false)
    }
  }

  const cancelRename = () => {
    setDraftTitle(title)
    setIsRenaming(false)
  }

  const confirmDelete = async () => {
    setIsPending(true)
    try {
      await onDelete(id)
      setIsDeleteOpen(false)
    } finally {
      setIsPending(false)
    }
  }

  const startRename = () => {
    setDraftTitle(title)
    setIsRenaming(true)
  }

  const openDeleteDialog = () => {
    setIsDeleteOpen(true)
  }

  return (
    <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
      <div
        className={cn(
          'group flex items-center gap-2 rounded-lg px-2 py-1 text-left text-sm transition-colors',
          isActive
            ? 'bg-muted/70 text-foreground'
            : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
        )}
      >
        <div
          role="button"
          tabIndex={isPending || isRenaming ? -1 : 0}
          className="flex min-w-0 flex-1 items-center gap-3 rounded-md px-1 py-1 text-left outline-none"
          onClick={() => {
            if (!isRenaming && !isPending) {
              onNavigate(href)
            }
          }}
          onKeyDown={(event) => {
            if (isRenaming || isPending) return
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault()
              onNavigate(href)
            }
          }}
        >
          <div className="min-w-0 flex-1">
            {isRenaming ? (
              <input
                ref={inputRef}
                type="text"
                aria-label="Rename conversation"
                className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-8 w-full rounded-md border border-border/60 bg-background/80 px-2 text-sm outline-none focus-visible:ring-[3px]"
                value={draftTitle}
                disabled={isPending}
                onChange={(event) => setDraftTitle(event.target.value)}
                onBlur={() => {
                  void submitRename()
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    void submitRename()
                  }
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    cancelRename()
                  }
                }}
                onClick={(event) => event.stopPropagation()}
              />
            ) : (
              <>
                <p className="truncate">{title}</p>
                <p className="text-[11px] opacity-70">{updatedAtLabel}</p>
              </>
            )}
          </div>
        </div>

        {showActions ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Conversation actions"
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center text-muted-foreground transition-opacity transition-colors',
                  'opacity-0 group-hover:opacity-100 focus-visible:opacity-100',
                  'hover:text-foreground',
                )}
                disabled={isPending}
                onClick={(event) => event.stopPropagation()}
              >
                <MoreHorizontal className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-auto min-w-0 p-0 overflow-hidden">
              <DropdownMenuItem
                className="rounded-none cursor-pointer py-2"
                onSelect={(event) => {
                  event.preventDefault()
                  startRename()
                }}
                onClick={(event) => {
                  event.preventDefault()
                  startRename()
                }}
              >
                <Pencil className="h-4 w-4" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem
                variant="destructive"
                className="rounded-none cursor-pointer py-2"
                onSelect={(event) => {
                  event.preventDefault()
                  openDeleteDialog()
                }}
                onClick={(event) => {
                  event.preventDefault()
                  openDeleteDialog()
                }}
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete conversation?</AlertDialogTitle>
          <AlertDialogDescription>
            This will permanently remove &quot;{title}&quot; from your sessions list.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault()
              void confirmDelete()
            }}
          >
            Delete conversation
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
