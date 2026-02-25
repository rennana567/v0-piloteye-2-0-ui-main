'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Card } from '@/components/ui/card'

interface Stat {
    value: string
    label: string
    suffix?: string
}

const stats: Stat[] = [
    {
        value: '100',
        suffix: 'K+',
        label: 'Predictions Completed'
    },
    {
        value: '50',
        suffix: '+',
        label: 'Research Teams'
    },
    {
        value: '3',
        suffix: 'M+',
        label: 'Molecules Screened'
    },
    {
        value: '99.9',
        suffix: '%',
        label: 'Uptime'
    }
]

function CounterAnimation({ target, suffix = '' }: { target: string; suffix?: string }) {
    const [count, setCount] = useState(0)
    const targetNum = parseFloat(target)

    useEffect(() => {
        const duration = 2000 // 2 seconds
        const steps = 60
        const increment = targetNum / steps
        let current = 0

        const timer = setInterval(() => {
            current += increment
            if (current >= targetNum) {
                setCount(targetNum)
                clearInterval(timer)
            } else {
                setCount(current)
            }
        }, duration / steps)

        return () => clearInterval(timer)
    }, [targetNum])

    const displayValue = targetNum % 1 === 0 ? Math.floor(count) : count.toFixed(1)

    return (
        <span className="text-5xl font-bold tracking-tight text-foreground md:text-6xl">
            {displayValue}
            <span className="text-primary">{suffix}</span>
        </span>
    )
}

export function SocialProof() {
    return (
        <section className="py-24 bg-background">
            <div className="container mx-auto px-6">
                <div className="mx-auto max-w-7xl">
                    {/* Stats Counter */}
                    <div className="mb-16 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
                        {stats.map((stat, index) => (
                            <Card
                                key={index}
                                className="border-border bg-card p-8 text-center shadow-md transition-all duration-300 hover:border-primary/50 hover:shadow-lg"
                            >
                                <CounterAnimation target={stat.value} suffix={stat.suffix} />
                                <p className="mt-3 text-sm font-medium text-muted-foreground">
                                    {stat.label}
                                </p>
                            </Card>
                        ))}
                    </div>

                    {/* Trusted By Section */}
                    <div className="text-center">
                        <p className="mb-8 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                            Trusted by leading research institutions
                        </p>

                        {/* Logo Placeholder Grid */}
                        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
                            {[1, 2, 3, 4, 5, 6].map((logo) => (
                                <div
                                    key={logo}
                                    className="flex items-center justify-center rounded-lg border border-border bg-card p-6 opacity-60 transition-opacity duration-300 hover:opacity-100"
                                >
                                    <div className="relative h-12 w-32">
                                        <Image
                                            src="/dp_logo.png"
                                            alt="Partner Logo"
                                            fill
                                            className="object-contain grayscale transition-all duration-300 hover:grayscale-0"
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Optional: User Testimonial */}
                    <div className="mt-16">
                        <Card className="border-border bg-card p-10 shadow-md">
                            <div className="mx-auto max-w-3xl text-center">
                                <svg
                                    className="mx-auto mb-6 h-10 w-10 text-primary/40"
                                    fill="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                                </svg>
                                <p className="mb-6 text-lg italic leading-relaxed text-foreground">
                                    "Piloteye 2.0 reduced our electrolyte screening time from weeks to hours. The AI Copilot is like having a research assistant available 24/7."
                                </p>
                                <div className="flex items-center justify-center gap-3">
                                    <div className="h-12 w-12 rounded-full bg-gradient-to-br from-primary/30 to-primary/10" />
                                    <div className="text-left">
                                        <p className="font-semibold text-foreground">Dr. Chen</p>
                                        <p className="text-sm text-muted-foreground">Battery Research Lab</p>
                                    </div>
                                </div>
                            </div>
                        </Card>
                    </div>
                </div>
            </div>
        </section>
    )
}
