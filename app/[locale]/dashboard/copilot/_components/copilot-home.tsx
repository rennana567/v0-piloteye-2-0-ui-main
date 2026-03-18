'use client'

import { FormEvent } from 'react'
import { useTranslations } from 'next-intl'
import { Link } from '@/i18n/navigation'
import { ArrowRight, Search, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { SCENARIOS } from '../copilot-data'

interface CopilotHomeProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  isSubmitting: boolean
  contextHint?: string
}

export function CopilotHome({
  value,
  onChange,
  onSubmit,
  isSubmitting,
  contextHint,
}: CopilotHomeProps) {
  const t = useTranslations('copilot')
  const tc = useTranslations('common')
  const scenarioLabels: Record<string, { title: string; description: string }> = {
    literature: { title: t('scenarioLiterature'), description: t('scenarioLiteratureDesc') },
    qa: { title: t('scenarioQA'), description: t('scenarioQADesc') },
    agent: { title: t('scenarioAgent'), description: t('scenarioAgentDesc') },
  }
  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-10rem)] items-center justify-center p-4 md:p-8 relative">
      <div className="absolute inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[10%] left-[15%] w-[500px] h-[500px] bg-primary/5 rounded-full blur-[120px] animate-float" />
        <div
          className="absolute bottom-[10%] right-[15%] w-[400px] h-[400px] bg-sky-500/5 rounded-full blur-[100px] animate-float"
          style={{ animationDelay: '-3s' }}
        />
      </div>

      <div className="text-center space-y-5 mb-12">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-gradient-to-br from-primary/10 to-primary/5 rounded-full mb-2 ring-1 ring-primary/20 shadow-lg shadow-primary/5 backdrop-blur-sm">
          <Sparkles className="h-8 w-8 text-primary" />
        </div>
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight text-foreground bg-clip-text text-transparent bg-gradient-to-br from-foreground via-foreground/90 to-foreground/50 pb-2">
          {t('greeting')}
        </h1>
        <p className="text-xl text-muted-foreground/80">
          {t('readyPrompt')}
        </p>
        {contextHint ? <p className="text-xs text-muted-foreground">{contextHint}</p> : null}
      </div>

      <div className="w-full max-w-3xl relative mb-14 group z-10">
        <div className="absolute inset-x-4 -inset-y-2 bg-gradient-to-r from-blue-500/20 via-cyan-500/15 to-emerald-500/15 rounded-3xl blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        <form onSubmit={handleSubmit} className="relative">
          <div className="relative flex items-center bg-background/75 backdrop-blur-2xl border border-white/10 dark:border-white/5 shadow-2xl rounded-2xl overflow-hidden focus-within:ring-2 focus-within:ring-primary/20 focus-within:border-primary/30 transition-all duration-500">
            <Search className="absolute left-6 w-6 h-6 text-muted-foreground" />
            <input
              type="text"
              value={value}
              onChange={(event) => onChange(event.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full h-20 pl-16 pr-20 bg-transparent text-base md:text-lg border-none focus:outline-none placeholder:text-muted-foreground/40 font-medium text-foreground"
            />
            <div className="absolute right-4 flex items-center gap-2">
              <Button
                type="submit"
                size="icon"
                disabled={!value.trim() || isSubmitting}
                className={cn(
                  'h-12 w-12 rounded-xl transition-all duration-300 shadow-lg',
                  value.trim()
                    ? 'bg-primary text-primary-foreground shadow-primary/25 hover:scale-105'
                    : 'bg-muted/50 text-muted-foreground/50',
                )}
              >
                <ArrowRight className="h-6 w-6" />
              </Button>
            </div>
          </div>
        </form>
      </div>

      <div className="w-full max-w-4xl px-4">
        <div className="flex items-center justify-center mb-6">
          <h3 className="text-sm font-mono font-bold text-muted-foreground uppercase tracking-[0.2em]">
            {t('capabilitiesExplorer')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SCENARIOS.map((scenario) => (
            <Link
              key={scenario.id}
              href={`/dashboard/copilot?scenario=${scenario.id}`}
              className="relative group flex flex-col h-full overflow-hidden rounded-3xl border border-white/10 bg-white/5 dark:bg-black/5 p-6 md:p-7 text-left transition-all duration-300 hover:border-primary/20 hover:shadow-2xl hover:shadow-primary/5 hover:-translate-y-1"
            >
              <div
                className={cn(
                  'absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-br pointer-events-none rounded-3xl',
                  scenario.gradient,
                )}
              />

              <div className="relative z-10 flex flex-col h-full">
                <div className={cn('inline-flex self-start p-3 rounded-2xl mb-4 bg-background/50 backdrop-blur-sm', scenario.color)}>
                  <scenario.icon className="h-6 w-6" />
                </div>

                <h3 className="text-xl font-bold text-foreground mb-2">
                  {scenarioLabels[scenario.id]?.title ?? scenario.title}
                </h3>

                <p className="text-sm text-muted-foreground leading-relaxed flex-grow">
                  {scenarioLabels[scenario.id]?.description ?? scenario.description}
                </p>

                <div className="mt-6 flex items-center gap-2 text-xs font-bold text-primary opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300">
                  <span>{tc('viewExample')}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
