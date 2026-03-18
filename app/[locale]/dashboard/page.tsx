'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'

import { CopilotHome } from './copilot/_components/copilot-home'
import { createConversation } from '@/lib/copilot/api'
import { savePendingPrompt } from '@/lib/copilot/storage'

export default function DashboardPage() {
  const t = useTranslations('dashboard')
  const tc = useTranslations('copilot')
  const router = useRouter()
  const [input, setInput] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async () => {
    const text = input.trim()
    if (!text || isSubmitting) return

    setIsSubmitting(true)
    setError(null)

    try {
      const conversation = await createConversation()
      savePendingPrompt(conversation.id, text)
      router.push(`/dashboard/copilot?conversation=${conversation.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : t('failedNewConversation'))
      setIsSubmitting(false)
    }
  }

  return (
    <div className="animate-in fade-in duration-300">
      {error ? (
        <div className="mx-auto mb-4 max-w-3xl rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      <CopilotHome
        value={input}
        onChange={setInput}
        onSubmit={() => {
          void handleSubmit()
        }}
        isSubmitting={isSubmitting}
        contextHint={tc('contextHint', { conversation: tc('newConversation') })}
      />
    </div>
  )
}
