'use client'

import React from 'react'
import { useTranslations } from 'next-intl'
import { FlaskConical, Sparkles } from 'lucide-react'

export default function UniLabPage() {
  const t = useTranslations('uniLab')

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          {t('mockPreview')}
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Uni-Lab
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          {t('description')}
        </p>
      </div>

      <section className="rounded-2xl border border-dashed border-border/70 bg-muted/20 p-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full bg-background px-3 py-1 text-xs font-medium text-muted-foreground shadow-sm">
              <FlaskConical className="h-3.5 w-3.5 text-primary" />
              {t('mockWorkspace')}
            </div>
            <h2 className="text-xl font-semibold text-foreground">{t('comingSoon')}</h2>
            <p className="max-w-xl text-sm text-muted-foreground">
              {t('placeholder')}
            </p>
          </div>
          <div className="rounded-2xl border border-border/60 bg-background/80 px-5 py-4 text-sm text-muted-foreground shadow-sm">
            {t('placeholderOnly')}
          </div>
        </div>
      </section>
    </div>
  )
}
