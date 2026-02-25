'use client'

import { useState, useEffect } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { BookOpen, Lightbulb, Bot, Sparkles, ArrowRight } from 'lucide-react'
import Link from 'next/link'

const conversationSteps = [
    {
        role: 'user',
        content: "Help me predict the properties of a new electrolyte: 1.2M LiFSI in EC/EMC (3:7)"
    },
    {
        role: 'thinking',
        content: 'Analyzing request: This requires Uni-ELF property prediction. Creating task first...'
    },
    {
        role: 'task',
        content: 'Task created: Electrolyte Property Prediction #MT-2024-0156',
        taskLink: '/dashboard/tasks?id=MT-2024-0156'
    },
    {
        role: 'tool',
        toolName: 'Uni-ELF Property Prediction',
        content: 'Running molecular structure analysis and thermodynamic calculations...',
        result: 'Prediction complete'
    },
    {
        role: 'assistant',
        content: "Analysis complete! Here are the predicted properties for 1.2M LiFSI in EC/EMC (3:7):\n\n📊 Ionic Conductivity: 12.3 mS/cm at 25°C\n🌡️ Thermal Stability: Up to 4.8V\n💧 Viscosity: 3.2 mPa·s\n\nThis formulation shows 15% higher conductivity compared to standard LiPF6 solutions. Recommended for high-power battery applications.\n\nView full report in Task #MT-2024-0156"
    }
]

interface Ability {
    icon: typeof BookOpen
    title: string
    description: string
    color: string
}

const abilities: Ability[] = [
    {
        icon: BookOpen,
        title: 'Literature Retrieval',
        description: 'Quickly search scientific literature, extract key findings, and summarize research trends',
        color: 'from-blue-500/10 to-cyan-500/10'
    },
    {
        icon: Lightbulb,
        title: 'Intelligent Q&A',
        description: 'Combine domain knowledge with latest research to answer complex electrochemistry questions',
        color: 'from-amber-500/10 to-orange-500/10'
    },
    {
        icon: Bot,
        title: 'Automated Task Execution',
        description: 'Auto-configure prediction tasks, run analysis, and generate downloadable reports',
        color: 'from-purple-500/10 to-pink-500/10'
    }
]

export function AICopilotShowcase() {
    const [currentStep, setCurrentStep] = useState(-1)
    const [isAnimating, setIsAnimating] = useState(true)

    useEffect(() => {
        if (!isAnimating) return

        const timer = setTimeout(() => {
            setCurrentStep((prev) => {
                if (prev < conversationSteps.length - 1) {
                    return prev + 1
                }
                // Reset animation after showing all steps
                setTimeout(() => {
                    setCurrentStep(-1)
                }, 3000)
                return prev
            })
        }, currentStep === -1 ? 500 : currentStep === 0 ? 1000 : currentStep === 1 ? 1200 : currentStep === 2 ? 1500 : currentStep === 3 ? 800 : 4000)

        return () => clearTimeout(timer)
    }, [currentStep, isAnimating])

    return (
        <section className="relative overflow-hidden py-24 bg-background">
            <div className="container mx-auto px-6">
                <div className="mx-auto max-w-7xl">
                    {/* Section Header */}
                    <div className="mb-12 text-center">
                        <h2 className="mb-4 text-balance text-4xl font-bold tracking-tight text-foreground md:text-5xl">
                            Meet Your AI Research Copilot
                        </h2>
                        <p className="mx-auto max-w-3xl text-pretty text-lg text-muted-foreground">
                            Ask anything about electrolytes, get instant insights from literature, and automate repetitive analysis. Your intelligent research partner is ready 24/7.
                        </p>
                    </div>

                    {/* AI Conversation Demo */}
                    <Card className="mb-10 min-h-[650px] overflow-hidden border-primary/20 bg-card p-8 shadow-lg">
                        <div className="flex min-h-[550px] flex-col space-y-4">
                            {conversationSteps.slice(0, currentStep + 1).map((step, index) => (
                                <div
                                    key={index}
                                    className={`animate-in fade-in slide-in-from-top-2 duration-500 ${step.role === 'user'
                                        ? 'flex justify-end'
                                        : 'flex justify-start'
                                        }`}
                                >
                                    {step.role === 'user' && (
                                        <div className="max-w-[85%] rounded-2xl bg-primary px-4 py-3 shadow-md">
                                            <p className="text-sm text-primary-foreground">{step.content}</p>
                                        </div>
                                    )}
                                    {step.role === 'thinking' && (
                                        <div className="flex max-w-[85%] items-center gap-2 rounded-2xl bg-muted px-4 py-2">
                                            <div className="flex gap-1">
                                                <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
                                                <div className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
                                                <div className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                                            </div>
                                            <span className="text-xs text-muted-foreground">{step.content}</span>
                                        </div>
                                    )}
                                    {step.role === 'tool' && (
                                        <div className="max-w-[85%]">
                                            <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
                                                <div className="mb-2 flex items-center gap-2">
                                                    <Bot className="h-4 w-4 text-primary" />
                                                    <span className="text-sm font-semibold text-primary">{step.toolName}</span>
                                                </div>
                                                <p className="mb-2 text-xs text-muted-foreground">{step.content}</p>
                                                {step.result && (
                                                    <div className="flex items-center gap-2 text-xs font-medium text-green-600 dark:text-green-500">
                                                        <div className="h-1.5 w-1.5 rounded-full bg-green-600 dark:bg-green-500" />
                                                        {step.result}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                    {step.role === 'task' && (
                                        <div className="max-w-[85%]">
                                            <Link href={step.taskLink || '#'} className="block">
                                                <div className="rounded-lg border border-blue-300 bg-blue-50 px-4 py-3 transition-all hover:border-blue-400 hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:hover:border-blue-700 dark:hover:bg-blue-900">
                                                    <div className="mb-1 flex items-center gap-2">
                                                        <svg className="h-4 w-4 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                                        </svg>
                                                        <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">Task Created</span>
                                                    </div>
                                                    <p className="text-xs text-blue-600 dark:text-blue-400">{step.content}</p>
                                                    <div className="mt-2 flex items-center gap-1 text-xs text-blue-500 dark:text-blue-400">
                                                        <span>View details</span>
                                                        <ArrowRight className="h-3 w-3" />
                                                    </div>
                                                </div>
                                            </Link>
                                        </div>
                                    )}
                                    {step.role === 'assistant' && (
                                        <div className="max-w-[85%] rounded-2xl border border-border bg-card px-5 py-4 shadow-md">
                                            <p className="whitespace-pre-line text-sm leading-relaxed text-foreground">{step.content}</p>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </Card>

                    {/* Three Key Abilities */}
                    <div className="grid gap-6 md:grid-cols-3">
                        {abilities.map((ability, index) => {
                            const Icon = ability.icon
                            return (
                                <Card
                                    key={index}
                                    className="group relative cursor-pointer overflow-hidden border-border bg-gradient-to-br from-card to-card/50 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5"
                                >
                                    <div className={`mb-6 inline-flex rounded-2xl bg-gradient-to-br ${ability.color} p-4 shadow-sm ring-1 ring-inset ring-black/5 transition-transform duration-500 group-hover:scale-110 group-hover:rotate-3`}>
                                        <Icon className="h-7 w-7 text-primary" />
                                    </div>
                                    <h3 className="mb-3 text-xl font-bold tracking-tight text-foreground group-hover:text-primary transition-colors">
                                        {ability.title}
                                    </h3>
                                    <p className="text-base leading-relaxed text-muted-foreground group-hover:text-foreground/80 transition-colors">
                                        {ability.description}
                                    </p>

                                    {/* Decorative Gradient Blob */}
                                    <div className={`absolute -right-4 -top-4 h-24 w-24 rounded-full bg-gradient-to-br ${ability.color} opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-20`} />
                                </Card>
                            )
                        })}
                    </div>

                </div>
            </div>
        </section>
    )
}
