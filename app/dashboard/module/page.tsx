'use client'

import Link from 'next/link'
import {
    Atom,
    Zap,
    Network,
    ArrowRight,
    Sparkles,
    Microscope,
    Layers,
    Cpu
} from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'

const APPS = [
    {
        id: 'uni-elf',
        name: 'Uni-ELF',
        label: 'Universal Electrolyte Framework',
        description: 'Precision electrolyte design engine. Predict ionic conductivity, stability windows, and solvation structures with state-of-the-art GNNs.',
        icon: Atom,
        href: '/apps/uni-elf',
        image: '/uni_elf_card_bg.png',
        color: 'text-blue-600',
    },
    {
        id: 'eta',
        name: 'ETA',
        label: 'Electrochemical Test Analysis',
        description: 'Automated interpretation of CV, EIS, and cycle life data. Turn raw electrochemical curves into actionable degradation insights instantly.',
        icon: Zap,
        href: '/apps/eta',
        image: '/eta_card_bg.png',
        color: 'text-amber-600',
    },
    {
        id: 'uni-aims',
        name: 'Uni-AIMS',
        label: 'AI Molecular Screening',
        description: 'High-throughput virtual screening for novel additives and solvents. Explore millions of candidates in seconds using generative AI.',
        icon: Network,
        href: '/apps/uni-aims',
        image: '/uni_aims_card_bg.png',
        color: 'text-purple-600',
    },
]

export default function ModulePage() {
    return (
        <div className="max-w-7xl mx-auto space-y-12 animate-in fade-in duration-500">

            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-border/40 pb-8">
                <div className="space-y-2">
                    <h1 className="text-4xl font-bold tracking-tight text-foreground flex items-center gap-3">
                        <Layers className="h-8 w-8 text-foreground/50" />
                        Module Library
                    </h1>
                    <p className="text-lg text-muted-foreground max-w-2xl">
                        Access specialized analysis and simulation modules. Select a tool below to configure a new task workspace.
                    </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/30 px-4 py-2 rounded-full border border-border/50">
                    <Sparkles className="h-4 w-4 text-primary" />
                    <span>AI Copilot is available in all modules</span>
                </div>
            </div>

            {/* App Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {APPS.map((app, index) => (
                    <Link
                        key={app.id}
                        href={app.href}
                        className="group relative w-full animate-in fade-in slide-in-from-bottom-8 duration-700 fill-mode-both"
                        style={{ animationDelay: `${index * 150}ms` }}
                    >
                        <div className={`
                            relative h-[500px] w-full overflow-hidden rounded-[2rem]
                            border border-border/40 shadow-xl transition-all duration-500
                            group-hover:-translate-y-2 group-hover:shadow-[0_20px_60px_-15px_rgba(0,0,0,0.1)]
                            bg-white isolate [mask-image:linear-gradient(white,white)]
                        `}>
                            {/* Background Image Layer */}
                            <div className="absolute inset-0 transition-transform duration-700 ease-out group-hover:scale-105 -z-10">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={app.image}
                                    alt={app.name}
                                    className="h-full w-full object-cover opacity-90"
                                />
                            </div>

                            {/* Subtle Gradient Overlay for Text Readability at Bottom */}
                            <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/40 to-transparent" />

                            {/* Content Container */}
                            <div className="absolute inset-0 p-8 flex flex-col justify-between">

                                {/* Top Section: Tags & Icon */}
                                <div className="flex justify-between items-center">
                                    <div className="flex flex-wrap gap-2">
                                        <Badge variant="secondary" className="bg-white/30 hover:bg-white/50 text-foreground/90 border-white/50 backdrop-blur-xl shadow-[0_4px_12px_rgba(0,0,0,0.05)] rounded-full px-3 py-1">
                                            v2.4.0
                                        </Badge>
                                        <Badge variant="secondary" className="bg-white/30 hover:bg-white/50 text-foreground/90 border-white/50 backdrop-blur-xl shadow-[0_4px_12px_rgba(0,0,0,0.05)] rounded-full px-3 py-1">
                                            {app.label}
                                        </Badge>
                                    </div>
                                    <div className={`
                                        p-3 rounded-2xl bg-white/30 backdrop-blur-xl border border-white/50 text-foreground shadow-[0_4px_12px_rgba(0,0,0,0.05)]
                                        group-hover:bg-white/50 transition-colors
                                    `}>
                                        <app.icon className={`h-6 w-6 ${app.color}`} />
                                    </div>
                                </div>

                                {/* Bottom Section: Titles & Description */}
                                <div className="space-y-4 translate-y-2 group-hover:translate-y-0 transition-transform duration-500">
                                    <div>
                                        <h2 className="text-4xl font-bold text-gray-900 tracking-tight leading-tight mb-2">
                                            {app.name}
                                        </h2>
                                        <p className={`text-sm font-bold uppercase tracking-widest opacity-80 ${app.color}`}>
                                            {app.label}
                                        </p>
                                    </div>

                                    <p className="text-gray-600 leading-relaxed text-sm line-clamp-3 group-hover:text-gray-900 transition-colors duration-300">
                                        {app.description}
                                    </p>

                                    <div className={`pt-4 flex items-center gap-2 ${app.color} opacity-80 group-hover:opacity-100 transition-opacity text-sm font-bold`}>
                                        <span>Launch Module</span>
                                        <ArrowRight className="h-4 w-4 transform group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Link>
                ))}
            </div>

        </div>
    )
}
