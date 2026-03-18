'use client'

import { useState, useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import { ExampleScenario, Step } from './copilot-data'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Bot, User, Terminal, Loader2, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface ExampleViewerProps {
    scenario: ExampleScenario
    onBack: () => void
}

export function ExampleViewer({ scenario, onBack }: ExampleViewerProps) {
    const t = useTranslations('common')
    const tc = useTranslations('copilot')
    const [displayedSteps, setDisplayedSteps] = useState<Step[]>([])
    const [currentStepIndex, setCurrentStepIndex] = useState(0)
    const scrollRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        let timeoutId: NodeJS.Timeout

        const playNextStep = () => {
            if (currentStepIndex >= scenario.steps.length) return

            const step = scenario.steps[currentStepIndex]

            timeoutId = setTimeout(() => {
                setDisplayedSteps(prev => [...prev, step])
                setCurrentStepIndex(prev => prev + 1)

                // Auto scroll
                if (scrollRef.current) {
                    setTimeout(() => {
                        scrollRef.current?.scrollTo({
                            top: scrollRef.current.scrollHeight,
                            behavior: 'smooth'
                        })
                    }, 100)
                }

            }, step.delay)
        }

        playNextStep()

        return () => clearTimeout(timeoutId)
    }, [currentStepIndex, scenario.steps])

    return (
        <div className="flex flex-col h-full bg-background/50 backdrop-blur-xl animate-in slide-in-from-right-10 duration-500">
            {/* Header Removed as per user request */}

            {/* Chat Area */}
            <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6" ref={scrollRef}>
                <AnimatePresence mode='popLayout'>
                    {displayedSteps.map((step, index) => (
                        <motion.div
                            key={index}
                            initial={{ opacity: 0, y: 20, scale: 0.95 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{ duration: 0.4, ease: "easeOut" }}
                            className={cn(
                                "flex w-full",
                                step.type === 'message' && step.data.role === 'user' ? "justify-end" : "justify-start"
                            )}
                        >
                            {step.type === 'message' ? (
                                <div className={cn(
                                    "flex gap-4 max-w-[85%] md:max-w-[75%]",
                                    step.data.role === 'user' ? "flex-row-reverse" : "flex-row"
                                )}>
                                    <Avatar className="w-8 h-8 md:w-10 md:h-10 border border-border">
                                        <AvatarImage src={step.data.role === 'ai' ? "/pilot-logo.png" : "/user-avatar.png"} />
                                        <AvatarFallback className={step.data.role === 'ai' ? "bg-primary text-primary-foreground" : "bg-muted"}>
                                            {step.data.role === 'ai' ? <Bot className="w-5 h-5" /> : <User className="w-5 h-5" />}
                                        </AvatarFallback>
                                    </Avatar>

                                    <div className={cn(
                                        "p-4 rounded-2xl shadow-sm text-sm md:text-base leading-relaxed",
                                        step.data.role === 'user'
                                            ? "bg-primary text-primary-foreground rounded-tr-none"
                                            : "bg-card border border-border/50 rounded-tl-none"
                                    )}>
                                        {step.data.content}
                                    </div>
                                </div>
                            ) : (
                                <ToolCallBlock tool={step.data as any} />
                            )}
                        </motion.div>
                    ))}

                    {currentStepIndex < scenario.steps.length && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="flex items-center gap-2 text-xs text-muted-foreground ml-14"
                        >
                            <Loader2 className="w-3 h-3 animate-spin" />
                            {t('processing')}
                        </motion.div>
                    )}

                </AnimatePresence>
                <div className="h-20" /> {/* Spacer */}
            </div>

            {/* Input Placeholder */}
            <div className="p-4 border-t border-border/50 bg-background/50 backdrop-blur-md">
                <div className="max-w-4xl mx-auto h-12 rounded-xl border border-border/50 bg-muted/20 flex items-center px-4 text-muted-foreground text-sm italic">
                    {tc('interactionSimulated')}
                </div>
            </div>
        </div>
    )
}

function ToolCallBlock({ tool }: { tool: { name: string, status: string, args?: string, result?: string } }) {
    const t = useTranslations('common')
    const isCompleted = tool.status === 'completed'

    return (
        <div className="ml-14 flex flex-col gap-2 max-w-md">
            <div className={cn(
                "flex items-center gap-2 px-3 py-2 rounded-md border text-xs font-mono transition-colors",
                isCompleted
                    ? "bg-green-500/5 border-green-500/20 text-green-700 dark:text-green-400"
                    : "bg-blue-500/5 border-blue-500/20 text-blue-700 dark:text-blue-400"
            )}>
                <Terminal className="w-3 h-3" />
                <span className="font-bold">{tool.name}</span>
                {isCompleted ? (
                    <span className="flex items-center gap-1 ml-auto">
                        <CheckCircle2 className="w-3 h-3" />
                        {t('completed')}
                    </span>
                ) : (
                    <span className="flex items-center gap-1 ml-auto">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        {t('running')}
                    </span>
                )}
            </div>

            {tool.args && (
                <div className="px-3 py-2 bg-muted/30 rounded border border-border/30 text-[10px] font-mono text-muted-foreground break-all">
                    Input: {tool.args}
                </div>
            )}

            {tool.result && (
                <div className="px-3 py-2 bg-muted/30 rounded border border-border/30 text-[10px] font-mono text-muted-foreground break-all">
                    Output: {tool.result}
                </div>
            )}
        </div>
    )
}
