'use client'

import { FormEvent, useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { loginWithAccessKey } from '@/lib/auth/api'

export default function LoginPage() {
  const t = useTranslations('login')
  const router = useRouter()
  const [accessKey, setAccessKey] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    const value = accessKey.trim()
    if (!value || loading) return

    setLoading(true)
    setError(null)
    try {
      await loginWithAccessKey(value)
      router.replace('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : t('loginFailed'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 bg-muted/20">
      <div className="w-full max-w-md rounded-xl border bg-background p-6 shadow-sm">
        <h1 className="text-xl font-semibold">{t('title')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('description')}
        </p>
        {process.env.NODE_ENV === 'development' || process.env.NEXT_PUBLIC_ENABLE_PREVIEW_BYPASS === 'true' ? (
          <p className="mt-1 text-xs text-muted-foreground">
            {t('devBypass')}
          </p>
        ) : null}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <Input
            value={accessKey}
            onChange={(e) => setAccessKey(e.target.value)}
            type="password"
            placeholder={t('placeholder')}
          />
          {error ? <p className="text-sm text-red-600">{error}</p> : null}
          <Button className="w-full" disabled={loading || !accessKey.trim()} type="submit">
            {loading ? t('submitting') : t('submit')}
          </Button>
        </form>
      </div>
    </div>
  )
}
