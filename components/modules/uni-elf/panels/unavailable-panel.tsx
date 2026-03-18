'use client'

import { useTranslations } from 'next-intl'
import { FlaskConical } from 'lucide-react'

import { Card, CardContent } from '@/components/ui/card'

export function UniElfUnavailablePanel() {
  const t = useTranslations('panelShared')
  return (
    <Card className="border-dashed border-white/10 bg-background/40">
      <CardContent className="flex min-h-[320px] flex-col items-center justify-center gap-4 text-center">
        <div className="rounded-2xl border border-primary/20 bg-primary/10 p-4 text-primary">
          <FlaskConical className="h-8 w-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-lg font-semibold">{t('unavailableTitle')}</h3>
          <p className="max-w-xl text-sm leading-6 text-muted-foreground">
            {t('unavailableDesc')}
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
