'use client'

import { FormEvent } from 'react'
import { ArrowRight, Search, Square } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ChatInputProps {
  value: string
  isStreaming: boolean
  onChange: (value: string) => void
  onSend: () => void
  onStop: () => void
}

export function ChatInput({ value, isStreaming, onChange, onSend, onStop }: ChatInputProps) {
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSend()
  }

  return (
    <form onSubmit={handleSubmit} className="w-full group">
      <div className="relative flex items-center bg-background/60 backdrop-blur-2xl border border-blue-300/70 dark:border-blue-400/30 shadow-xl rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-300/40 transition-all duration-300">
        <Search className="absolute left-6 w-6 h-6 text-muted-foreground" />

        <input
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Ask Piloteye about simulations, retrieval, or analysis..."
          className="w-full h-20 pl-16 pr-24 bg-transparent text-base md:text-lg border-none focus:outline-none placeholder:text-muted-foreground/50 font-medium text-foreground"
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              onSend()
            }
          }}
        />

        <div className="absolute right-4 flex items-center gap-2">
          {isStreaming ? (
            <Button type="button" size="icon" variant="secondary" onClick={onStop} className="h-12 w-12 rounded-xl">
              <Square className="h-5 w-5" />
            </Button>
          ) : null}

          <Button
            type="submit"
            size="icon"
            disabled={!value.trim() || isStreaming}
            className={cn(
              'h-12 w-12 rounded-xl transition-all duration-200',
              value.trim()
                ? 'bg-primary text-primary-foreground shadow-primary/25'
                : 'bg-muted/50 text-muted-foreground/50',
            )}
          >
            <ArrowRight className="h-6 w-6" />
          </Button>
        </div>
      </div>
    </form>
  )
}
