'use client'

import { FormEvent, useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { ArrowUp, Square } from 'lucide-react'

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
  const t = useTranslations('copilot')
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)

  useEffect(() => {
    if (!textareaRef.current) return
    textareaRef.current.style.height = '0px'
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 220)}px`
  }, [value])

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSend()
  }

  return (
    <form onSubmit={handleSubmit} className="w-full group">
      <div className="relative overflow-hidden rounded-[1.9rem] border border-border/55 bg-background/84 shadow-[0_24px_60px_-34px_rgba(15,23,42,0.38)] backdrop-blur-2xl transition-all duration-300 focus-within:border-primary/30 focus-within:shadow-[0_28px_72px_-38px_rgba(59,130,246,0.28)]">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={t('searchPlaceholder')}
          rows={1}
          className="min-h-[108px] w-full resize-none bg-transparent px-7 py-6 pr-32 text-[15px] leading-7 text-foreground outline-none placeholder:text-muted-foreground/55 md:min-h-[120px] md:text-base"
          onInput={(event) => {
            const target = event.currentTarget
            target.style.height = '0px'
            target.style.height = `${Math.min(target.scrollHeight, 220)}px`
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              onSend()
            }
          }}
        />

        <div className="absolute bottom-5 right-5 flex items-center gap-2">
          {isStreaming ? (
            <Button type="button" size="icon" variant="secondary" onClick={onStop} className="h-11 w-11 rounded-2xl border border-border/50 bg-background/80 shadow-sm">
              <Square className="h-4 w-4" />
            </Button>
          ) : null}

          <Button
            type="submit"
            size="icon"
            disabled={!value.trim() || isStreaming}
            className={cn(
              'h-11 w-11 rounded-2xl transition-all duration-200',
              value.trim()
                ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20'
                : 'bg-muted/60 text-muted-foreground/50 shadow-none',
            )}
          >
            <ArrowUp className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </form>
  )
}
