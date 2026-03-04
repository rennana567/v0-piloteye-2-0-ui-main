import React, { useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Button } from '@/components/ui/button'
import { Terminal, Download, FileText, CheckCircle2, Clock, Play, Box, User, Calendar, HardDrive, Folder } from 'lucide-react'
import { motion } from 'framer-motion'
import { WorkspacePanel } from './workspace-panel'

function humanSize(size?: number): string {
  if (!size || !Number.isFinite(size)) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(1)} GB`
}

export function TaskOverview({ details }: { details: any }) {
  const steps = Array.isArray(details.steps) && details.steps.length > 0
    ? details.steps
    : [
      { key: 'submitted', label: 'Submitted', status: 'completed' },
      { key: 'running', label: 'Running', status: 'pending' },
      { key: 'completed', label: 'Completed', status: 'pending' },
    ]

  const logLines = useMemo(() => {
    const text = typeof details.logs === 'string' ? details.logs : ''
    return text
      .split(/\r?\n/)
      .map((line: string) => line.trimEnd())
      .filter((line: string) => line.length > 0)
      .slice(-300)
  }, [details.logs])

  const files = Array.isArray(details.files) ? details.files : []
  const isRealDoeTask = Boolean(details?.appKey) && Number(details?.id) > 0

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
        <Card className="bg-background/20 backdrop-blur-md border-white/5 p-6 overflow-hidden relative">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />

          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <Box className="h-5 w-5" />
            </div>
            <h3 className="font-display font-bold text-lg">Task Information</h3>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                <FileText className="h-3.5 w-3.5" /> Task Name
              </div>
              <div className="font-medium text-base truncate">{details.name}</div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                <User className="h-3.5 w-3.5" /> Creator
              </div>
              <div className="font-medium text-base">{details.author}</div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                <Calendar className="h-3.5 w-3.5" /> Created At
              </div>
              <div className="font-mono text-base">{details.startedAt}</div>
            </div>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs text-muted-foreground uppercase tracking-wider">
                <Clock className="h-3.5 w-3.5" /> Duration
              </div>
              <div className="font-mono text-base">{details.duration}</div>
            </div>
          </div>
        </Card>
      </motion.div>

      <motion.div variants={item}>
        <Card className="bg-background/20 backdrop-blur-md border-white/5 p-8 relative overflow-hidden">
          <div className="flex items-center gap-3 mb-10">
            <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
              <Play className="h-5 w-5" />
            </div>
            <h3 className="font-display font-bold text-lg">Task Progress</h3>
          </div>

          <div className="relative flex items-center justify-between w-full px-8">
            <div className="absolute left-0 top-[15px] w-full h-0.5 bg-white/10 z-0" />

            {steps.map((step: any, i: number) => {
              const isCompleted = step.status === 'completed'
              const isRunning = step.status === 'running'
              const isFailed = step.status === 'failed'
              return (
                <div key={step.key || i} className="relative z-10 flex flex-col items-center gap-4 min-w-[80px]">
                  <div
                    className={`
                      w-8 h-8 rounded-full flex items-center justify-center border transition-all duration-300 relative
                      ${isCompleted ? 'bg-primary border-primary text-primary-foreground' : ''}
                      ${isRunning ? 'bg-background border-primary text-primary ring-4 ring-primary/10' : ''}
                      ${isFailed ? 'bg-red-500/10 border-red-500 text-red-500' : ''}
                      ${!isCompleted && !isRunning && !isFailed ? 'bg-background border-white/10 text-muted-foreground' : ''}
                    `}
                  >
                    {isCompleted ? <CheckCircle2 className="h-4 w-4" /> : <span className="text-xs font-mono">{i + 1}</span>}
                  </div>
                  <span className={`text-xs font-medium text-center ${isCompleted || isRunning ? 'text-foreground' : 'text-muted-foreground'}`}>
                    {step.label}
                  </span>
                </div>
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

      <motion.div variants={item}>
        {isRealDoeTask ? (
          <WorkspacePanel
            appKey={details.appKey}
            taskId={String(details.id)}
            workspacePath={details.workspacePath}
            initialFiles={files}
          />
        ) : (
          <Card className="bg-background/20 backdrop-blur-md border-white/5 flex flex-col overflow-hidden">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-500/10 text-orange-500">
                  <HardDrive className="h-5 w-5" />
                </div>
                <h3 className="font-display font-bold text-lg">Workspace Files</h3>
              </div>
            </div>

            <div className="divide-y divide-white/5">
              <div className="grid grid-cols-[2fr_1fr_1fr_100px] gap-4 px-6 py-3 bg-white/5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <div>File Name</div>
                <div>Size</div>
                <div>Modified</div>
                <div className="text-right">Actions</div>
              </div>
              {files.length === 0 ? (
                <div className="px-6 py-5 text-sm text-muted-foreground">No files available yet.</div>
              ) : (
                files.slice(0, 50).map((file: any, i: number) => (
                  <div key={`${file.path}-${i}`} className="grid grid-cols-[2fr_1fr_1fr_100px] items-center gap-4 px-6 py-4 hover:bg-white/5 transition-colors">
                    <div className="font-medium text-sm text-foreground/90 truncate flex items-center gap-2">
                      {file.is_dir ? <Folder className="h-4 w-4 text-amber-400" /> : <FileText className="h-4 w-4 text-primary/70" />}
                      <span>{file.name}</span>
                    </div>
                    <div className="text-sm font-mono text-muted-foreground">{humanSize(file.size)}</div>
                    <div className="text-sm font-mono text-muted-foreground">{file.updated_at || '-'}</div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        disabled
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </Card>
        )}
      </motion.div>
    </motion.div>
  )
}
