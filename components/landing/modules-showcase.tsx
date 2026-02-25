'use client'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ArrowRight, Beaker, BarChart3, Network } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

interface Module {
    id: string
    name: string
    fullName: string
    description: string
    backgroundImage: string
    href: string
    accentColor: string
}

const modules: Module[] = [
    {
        id: 'uni-elf',
        name: 'Uni-ELF',
        fullName: 'Universal Electrolyte Framework',
        description: 'Precision electrolyte design engine. Predict ionic conductivity, stability windows, and solvation structures with state-of-the-art AI.',
        backgroundImage: '/uni_elf_card_bg.png',
        href: '/apps/uni-elf',
        accentColor: 'text-blue-600'
    },
    {
        id: 'eta',
        name: 'ETA',
        fullName: 'Electrochemical Test Analysis',
        description: 'Automated interpretation of CV, EIS, and cycle life data. Turn raw electrochemical curves into actionable degradation insights instantly.',
        backgroundImage: '/eta_card_bg.png',
        href: '/apps/eta',
        accentColor: 'text-orange-500'
    },
    {
        id: 'uni-aims',
        name: 'Uni-AIMS',
        fullName: 'AI Molecular Screening',
        description: 'High-throughput virtual screening for novel additives and solvents. Explore millions of candidates in seconds using generative AI.',
        backgroundImage: '/uni_aims_card_bg.png',
        href: '/apps/uni-aims',
        accentColor: 'text-purple-600'
    }
]

export function ModulesShowcase() {
    return (
        <section id="modules" className="py-24">
            <div className="container mx-auto px-6">
                <div className="mx-auto max-w-7xl">
                    {/* Section Header */}
                    <div className="mb-16 text-center">
                        <h2 className="mb-4 text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl">
                            Three Specialized Modules
                        </h2>
                        <p className="mx-auto max-w-3xl text-pretty text-lg text-muted-foreground">
                            Purpose-built for every stage of electrochemical research
                        </p>
                    </div>

                    {/* Module Cards */}
                    <div className="grid gap-8 lg:grid-cols-3">
                        {modules.map((module) => (
                            <Link key={module.id} href={module.href}>
                                <Card className="group relative h-[600px] cursor-pointer overflow-hidden rounded-[2.5rem] border-border bg-card transition-all duration-500 hover:shadow-2xl">
                                    {/* Background Image & Overlay */}
                                    <div className="absolute inset-0">
                                        <Image
                                            src={module.backgroundImage}
                                            alt={module.name}
                                            fill
                                            className="object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
                                            priority
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/10 to-background/90" />
                                    </div>

                                    {/* Content */}
                                    <div className="relative flex h-full flex-col justify-end px-8 pb-12">
                                        {/* Module Name */}
                                        <h3 className="mb-2 text-5xl font-bold tracking-tight text-foreground">
                                            {module.name}
                                        </h3>

                                        {/* Full Name in Accent Color */}
                                        <p className={`mb-6 text-sm font-bold uppercase tracking-wider ${module.accentColor}`}>
                                            {module.fullName}
                                        </p>

                                        {/* Description */}
                                        <p className="max-w-sm text-base leading-relaxed text-muted-foreground">
                                            {module.description}
                                        </p>
                                    </div>
                                </Card>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
