'use client'

import { useTranslations, useLocale } from 'next-intl'
import { Link, useRouter, usePathname } from '@/i18n/navigation'
import { TranslationOutlined } from '@ant-design/icons'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { FluidBackground } from '@/components/visuals/fluid-background'
import { AICopilotShowcase } from '@/components/landing/ai-copilot-showcase'
import { ModulesShowcase } from '@/components/landing/modules-showcase'
import { FeaturesGrid } from '@/components/landing/features-grid'
import { SocialProof } from '@/components/landing/social-proof'
import { FinalCTA } from '@/components/landing/final-cta'
import {
  Sparkles,
  ArrowRight,
  Check,
  Atom
} from 'lucide-react'

export default function LandingPage() {
  const t = useTranslations('landing')
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto flex h-16 items-center justify-between px-6">
          <div className="flex items-center gap-2">
            <Atom className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold text-foreground">Piloteye 2.0</span>
          </div>
          <div className="hidden items-center gap-8 md:flex">
            <Link href="#features" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {t('features')}
            </Link>
            <Link href="#ai-copilot" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {t('aiCopilot')}
            </Link>
            <Link href="#modules" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {t('modules')}
            </Link>
            <Link href="#pricing" className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
              {t('pricing')}
            </Link>
            <button
              type="button"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-muted-foreground transition-colors duration-200 hover:text-primary hover:bg-accent"
              onClick={() => {
                const targetLocale = locale === 'zh' ? 'en' : 'zh'
                router.replace(pathname, { locale: targetLocale })
              }}
            >
              <TranslationOutlined className="text-[18px]" />
              <span className="text-xs font-medium">{locale === 'zh' ? 'EN' : '中文'}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        {/* Interactive 3D Fluid Background */}
        <FluidBackground />
        <div className="container relative mx-auto px-6 py-20 md:py-28">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="secondary" className="mb-6">
              <Sparkles className="mr-1 h-3 w-3" />
              {t('nextGenPlatform')}
            </Badge>
            <h1 className="mb-6 text-balance text-5xl font-bold tracking-tight text-foreground md:text-6xl lg:text-7xl">
              {t('heroTitle')}
            </h1>
            <p className="mb-8 text-pretty text-lg text-muted-foreground md:text-xl">
              {t('heroDescription')}
            </p>
            <div className="mt-8 flex w-full max-w-xs flex-col items-center justify-center gap-6 sm:max-w-none sm:flex-row">
              {/* Primary Button: Neon Glow */}
              <div className="group relative w-full sm:w-[220px]">
                <div className="absolute -inset-1 rounded-xl bg-gradient-to-r from-primary via-blue-500 to-indigo-500 opacity-40 blur-lg transition-all duration-500 group-hover:opacity-80 group-hover:duration-200" />
                <Link href="/dashboard" className="relative block w-full">
                  <Button
                    size="lg"
                    className="w-full h-14 gap-2 rounded-xl border border-white/10 bg-gradient-to-r from-primary to-blue-600 text-base font-semibold text-white shadow-2xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-primary/50 active:scale-95 md:h-[60px] md:text-lg"
                  >
                    {t('quickStart')}
                    <ArrowRight className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-1.5" />
                  </Button>
                </Link>
              </div>

              {/* Secondary Button: Gradient Border & Glassmorphism */}
              <div className="group relative w-full sm:w-[220px]">
                <div className="absolute -inset-[2px] rounded-xl bg-gradient-to-r from-primary/50 via-indigo-500/50 to-purple-500/50 opacity-0 blur-[2px] transition-all duration-300 group-hover:opacity-100" />
                <Link href="#ai-copilot" className="relative block w-full">
                  <Button
                    size="lg"
                    variant="outline"
                    className="relative w-full h-14 rounded-xl border border-border/50 bg-background/60 text-base font-medium backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-transparent hover:bg-background/80 active:scale-95 md:h-[60px] md:text-lg"
                  >
                    <span className="bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent transition-all duration-300 group-hover:from-primary group-hover:to-indigo-500">
                      {t('viewDocument')}
                    </span>
                  </Button>
                </Link>
              </div>
            </div>
            <div className="mt-12 flex flex-wrap items-center justify-center gap-6 text-sm text-muted-foreground">
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>{t('aiResearchCopilot')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>{t('collaborativeWorkflows')}</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="h-4 w-4 text-primary" />
                <span>{t('realTimeResults')}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Copilot Showcase - NEW! */}
      <div id="ai-copilot">
        <AICopilotShowcase />
      </div>

      {/* Core Modules Section - Enhanced */}
      <ModulesShowcase />

      {/* Features Section - Reorganized */}
      <FeaturesGrid />

      {/* Social Proof - NEW! */}
      <SocialProof />

      {/* Final CTA - Enhanced */}
      <FinalCTA />

      {/* Footer */}
      <footer className="border-t border-border bg-muted/30 py-12">
        <div className="container mx-auto px-6">
          <div className="grid gap-8 md:grid-cols-4">
            <div>
              <div className="mb-4 flex items-center gap-2">
                <Atom className="h-5 w-5 text-primary" />
                <span className="font-bold text-foreground">Piloteye 2.0</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {t('footerDescription')}
              </p>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">{t('product')}</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#features" className="text-muted-foreground hover:text-foreground">{t('features')}</Link></li>
                <li><Link href="#ai-copilot" className="text-muted-foreground hover:text-foreground">{t('aiCopilot')}</Link></li>
                <li><Link href="#modules" className="text-muted-foreground hover:text-foreground">{t('modules')}</Link></li>
                <li><Link href="#pricing" className="text-muted-foreground hover:text-foreground">{t('pricing')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">{t('resources')}</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">{t('documentation')}</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">{t('apiReference')}</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">{t('tutorials')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="mb-4 font-semibold text-foreground">{t('company')}</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">{t('about')}</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">{t('contact')}</Link></li>
                <li><Link href="#" className="text-muted-foreground hover:text-foreground">{t('careers')}</Link></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 border-t border-border pt-8 text-center text-sm text-muted-foreground">
            {t('copyright')}
          </div>
        </div>
      </footer>
    </div>
  )
}
