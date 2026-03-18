'use client'

import { useTranslations } from 'next-intl'
import { Card } from '@/components/ui/card'
import {
    FlaskConical,
    BarChart3,
    Database,
    Cpu,
    Network,
    Zap,
    ListTodo,
    Boxes,
    type LucideIcon
} from 'lucide-react'

interface Feature {
    icon: LucideIcon
    title: string
    description: string
    category: 'primary' | 'platform'
}

export function FeaturesGrid() {
    const t = useTranslations('landingFeatures')
    const features: Feature[] = [
        // Primary Research Features
        {
            icon: FlaskConical,
            title: t('propertyPrediction'),
            description: t('propertyPredictionDesc'),
            category: 'primary'
        },
        {
            icon: BarChart3,
            title: t('autoAnalysis'),
            description: t('autoAnalysisDesc'),
            category: 'primary'
        },
        {
            icon: Network,
            title: t('molecularDesign'),
            description: t('molecularDesignDesc'),
            category: 'primary'
        },
        {
            icon: Zap,
            title: t('doeOptimization'),
            description: t('doeOptimizationDesc'),
            category: 'primary'
        },
        // Platform Features
        {
            icon: ListTodo,
            title: t('taskManagement'),
            description: t('taskManagementDesc'),
            category: 'platform'
        },
        {
            icon: Database,
            title: t('databaseManagement'),
            description: t('databaseManagementDesc'),
            category: 'platform'
        },
        {
            icon: Boxes,
            title: t('appGalleryFeature'),
            description: t('appGalleryFeatureDesc'),
            category: 'platform'
        },
        {
            icon: Cpu,
            title: t('teamCollaboration'),
            description: t('teamCollaborationDesc'),
            category: 'platform'
        }
    ]
    return (
        <section id="features" className="py-24 bg-background">
            <div className="container mx-auto px-6">
                {/* Section Header */}
                <div className="mb-16 text-center">
                    <h2 className="mb-4 text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl">
                        {t('title')}
                    </h2>
                    <p className="mx-auto max-w-3xl text-pretty text-lg text-muted-foreground">
                        {t('description')}
                    </p>
                </div>

                {/* Features Grid */}
                <div className="mx-auto max-w-7xl">
                    {/* Primary Features */}
                    <div className="mb-8 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {features
                            .filter((f) => f.category === 'primary')
                            .map((feature, index) => {
                                const Icon = feature.icon
                                return (
                                    <Card
                                        key={index}
                                        className="group cursor-pointer border-border bg-card p-6 transition-all duration-300 hover:border-primary/50 hover:shadow-lg"
                                    >
                                        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 transition-transform duration-300 group-hover:scale-110">
                                            <Icon className="h-6 w-6 text-primary" />
                                        </div>
                                        <h3 className="mb-2 text-lg font-semibold text-foreground">
                                            {feature.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-muted-foreground">
                                            {feature.description}
                                        </p>
                                    </Card>
                                )
                            })}
                    </div>

                    {/* Platform Features */}
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                        {features
                            .filter((f) => f.category === 'platform')
                            .map((feature, index) => {
                                const Icon = feature.icon
                                return (
                                    <Card
                                        key={index}
                                        className="group cursor-pointer border-border bg-card/50 p-6 transition-all duration-300 hover:border-primary/30 hover:bg-card hover:shadow-md"
                                    >
                                        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-muted transition-transform duration-300 group-hover:scale-110">
                                            <Icon className="h-6 w-6 text-muted-foreground" />
                                        </div>
                                        <h3 className="mb-2 text-lg font-semibold text-foreground">
                                            {feature.title}
                                        </h3>
                                        <p className="text-sm leading-relaxed text-muted-foreground">
                                            {feature.description}
                                        </p>
                                    </Card>
                                )
                            })}
                    </div>
                </div>
            </div>
        </section>
    )
}
