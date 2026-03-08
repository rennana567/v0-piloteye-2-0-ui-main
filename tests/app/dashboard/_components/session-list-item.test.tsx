import React from 'react'
import { act } from 'react'
import { createRoot, Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/components/ui/dropdown-menu', async () => {
  const React = await import('react')

  return {
    DropdownMenu: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DropdownMenuTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    DropdownMenuContent: ({ children }: { children: React.ReactNode }) => <div role="menu">{children}</div>,
    DropdownMenuItem: ({
      children,
      onClick,
      onSelect,
    }: {
      children: React.ReactNode
      onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
      onSelect?: (event: Event) => void
    }) => (
      <button
        type="button"
        role="menuitem"
        onClick={(event) => {
          onClick?.(event)
          onSelect?.(event.nativeEvent)
        }}
      >
        {children}
      </button>
    ),
  }
})

vi.mock('@/components/ui/alert-dialog', async () => {
  const React = await import('react')

  const passthrough = ({ children }: { children: React.ReactNode }) => <div>{children}</div>

  return {
    AlertDialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    AlertDialogContent: passthrough,
    AlertDialogHeader: passthrough,
    AlertDialogFooter: passthrough,
    AlertDialogTitle: passthrough,
    AlertDialogDescription: passthrough,
    AlertDialogCancel: ({ children }: { children: React.ReactNode }) => <button type="button">{children}</button>,
    AlertDialogAction: ({
      children,
      onClick,
    }: {
      children: React.ReactNode
      onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void
    }) => (
      <button type="button" onClick={onClick}>
        {children}
      </button>
    ),
  }
})

import { SessionListItem } from '@/app/dashboard/_components/session-list-item'

describe('SessionListItem', () => {
  let container: HTMLDivElement
  let root: Root

  beforeEach(() => {
    ;(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true
  })

  beforeEach(() => {
    container = document.createElement('div')
    document.body.appendChild(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => {
      root.unmount()
    })
    container.remove()
  })

  it('renames with a trimmed title and confirms deletion through callbacks', async () => {
    const onRename = vi.fn(async () => {})
    const onDelete = vi.fn(async () => {})

    await act(async () => {
      root.render(
        <SessionListItem
          id="conv-1"
          href="/dashboard/copilot?conversation=conv-1"
          title="Original title"
          updatedAtLabel="1m ago"
          isActive={true}
          onNavigate={vi.fn()}
          onRename={onRename}
          onDelete={onDelete}
        />,
      )
    })

    const trigger = container.querySelector<HTMLButtonElement>('button[aria-label="Conversation actions"]')
    expect(trigger).not.toBeNull()

    await act(async () => {
      trigger?.click()
    })

    const renameItem = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((item) =>
      item.textContent?.includes('Rename'),
    )
    expect(renameItem).not.toBeNull()

    await act(async () => {
      renameItem?.click()
    })

    const input = container.querySelector<HTMLInputElement>('input[aria-label="Rename conversation"]')
    expect(input).not.toBeNull()
    expect(container.querySelector('button[aria-label="Conversation actions"]')).toBeNull()

    await act(async () => {
      if (!input) return
      const valueSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set
      valueSetter?.call(input, '  Renamed conversation  ')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })

    await act(async () => {
      if (!input) return
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })

    expect(onRename).toHaveBeenCalledWith('conv-1', 'Renamed conversation')

    await act(async () => {
      trigger?.click()
    })

    const deleteItem = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find((item) =>
      item.textContent?.includes('Delete'),
    )
    expect(deleteItem).not.toBeNull()

    await act(async () => {
      deleteItem?.click()
    })

    const confirmButton = Array.from(document.querySelectorAll<HTMLButtonElement>('button')).find((item) =>
      item.textContent?.includes('Delete conversation'),
    )
    expect(confirmButton).not.toBeNull()
    expect(container.querySelector('button[aria-label="Conversation actions"]')).toBeNull()

    await act(async () => {
      confirmButton?.click()
    })

    expect(onDelete).toHaveBeenCalledWith('conv-1')
  })
})
