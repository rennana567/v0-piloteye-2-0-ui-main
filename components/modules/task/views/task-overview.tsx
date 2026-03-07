import React, { useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Terminal, CheckCircle2, Play } from 'lucide-react'
import { motion } from 'framer-motion'

export function TaskOverview({ details }: { details: any }) {
  const steps = useMemo(
    () =>
      Array.isArray(details.steps) && details.steps.length > 0
        ? details.steps
        : [
            { key: 'submitted', label: 'Submitted', status: 'completed' },
            { key: 'running', label: 'Running', status: 'pending' },
            { key: 'completed', label: 'Completed', status: 'pending' },
          ],
    [details.steps],
  )

  const logLines = useMemo(() => {
    const text = typeof details.logs === 'string' ? details.logs : ''
    return text
      .split(/\r?\n/)
      .map((line: string) => line.trimEnd())
      .filter((line: string) => line.length > 0)
      .slice(-300)
  }, [details.logs])

  const progressPercent = useMemo(() => {
    if (typeof details.progress === 'number' && Number.isFinite(details.progress)) {
      const normalized = details.progress <= 1 ? details.progress * 100 : details.progress
      return Math.max(0, Math.min(100, Math.round(normalized)))
    }
    const total = steps.length || 1
    const completed = steps.filter((step: any) => step.status === 'completed').length
    const running = steps.some((step: any) => step.status === 'running')
    const base = (completed / total) * 100
    const inferred = running ? Math.min(95, base + 15) : base
    return Math.max(0, Math.min(100, Math.round(inferred)))
  }, [details.progress, steps])

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 },
  }

  return (
    <motion.div className="space-y-10 pb-12" variants={container} initial="hidden" animate="show">
      <motion.div variants={item}>
        <Card className="bg-background/20 backdrop-blur-md border-white/5 p-8 relative overflow-hidden">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                <Play className="h-5 w-5" />
              </div>
              <h3 className="font-display font-bold text-lg">Task Progress</h3>
            </div>
            <Badge variant="outline" className="font-mono text-xs bg-background/70">
              {progressPercent}%
            </Badge>
          </div>

          <div className="flex flex-wrap items-center gap-2 md:gap-3">
            {steps.map((step: any, i: number) => {
              const isCompleted = step.status === 'completed'
              const isRunning = step.status === 'running'
              const isFailed = step.status === 'failed'

              return (
                <React.Fragment key={step.key || i}>
                  <div
                    className={`
                      inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium
                      ${isCompleted ? 'border-emerald-300 bg-emerald-50/60 text-emerald-700' : ''}
                      ${isRunning ? 'border-blue-300 bg-blue-50/70 text-blue-700' : ''}
                      ${isFailed ? 'border-red-300 bg-red-50/70 text-red-700' : ''}
                      ${!isCompleted && !isRunning && !isFailed ? 'border-border/60 bg-background/70 text-muted-foreground' : ''}
                    `}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <span className={`h-2 w-2 rounded-full ${isRunning ? 'bg-blue-500 animate-pulse' : isFailed ? 'bg-red-500' : 'bg-muted-foreground/50'}`} />
                    )}
                    <span className="whitespace-nowrap">{step.label}</span>
                  </div>
                  {i < steps.length - 1 ? <span className="text-muted-foreground/50 text-xs">→</span> : null}
                </React.Fragment>
              )
            })}
          </div>
        </Card>
      </motion.div>

      <motion.div variants={item}>
        <Card className="bg-background border-border flex flex-col font-mono text-sm overflow-hidden">
          <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
            <div className="flex items-center gap-3">
              <Terminal className="h-4 w-4 text-primary" />
              <span className="font-semibold tracking-wide text-foreground">Task Logs</span>
            </div>
            <Badge variant="outline" className="font-mono text-[10px] bg-background border-border text-muted-foreground">Live</Badge>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="p-6 space-y-2 text-foreground leading-relaxed font-mono text-xs md:text-sm bg-background">
              {logLines.length === 0 ? (
                <div className="text-muted-foreground italic">No logs available yet.</div>
              ) : (
                logLines.map((line: string, idx: number) => (
                  <div key={`${idx}-${line.slice(0, 16)}`} className="flex gap-4 border-l-2 border-transparent pl-3">
                    <span>{line}</span>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>
      </motion.div>
    </motion.div>
  )
}
