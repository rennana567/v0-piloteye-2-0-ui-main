'use client'

import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ArrowRight, Calendar } from 'lucide-react'
import { Link } from '@/i18n/navigation'

export function FinalCTA() {
    const t = useTranslations('landingCTA')
    return (
        <section className="py-24">
            <div className="container mx-auto px-6">
                <div className="mx-auto max-w-7xl">
                    <Card className="relative overflow-hidden border-primary/20 bg-gradient-to-br from-primary/10 via-background to-primary/5 shadow-2xl shadow-primary/10 transition-all duration-500 hover:shadow-primary/20">
                        {/* Top Glow Effect */}
                        <div className="absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 bg-primary/20 blur-[80px]" />

                        <div className="relative px-8 py-16 text-center md:px-16 md:py-20">
                            <h2 className="mb-4 text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl">
                                {t('title')}
                            </h2>
                            <p className="mx-auto mb-10 max-w-2xl text-pretty text-lg text-muted-foreground">
                                {t('description')}
                            </p>

                            {/* CTA Button */}
                            <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                                <Link href="/dashboard">
                                    <Button size="lg" className="gap-2 shadow-lg shadow-primary/25">
                                        {t('startFreeTrial')}
                                        <ArrowRight className="h-4 w-4" />
                                    </Button>
                                </Link>
                            </div>

                            {/* Social Proof Footer */}
                            <p className="mt-8 text-sm text-muted-foreground">
                                {t('socialProof', { count: '50+' })}
                            </p>
                        </div>
                    </Card>
                </div>
            </div>
        </section>
    )
}
