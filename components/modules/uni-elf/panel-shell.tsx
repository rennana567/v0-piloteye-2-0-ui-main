'use client'

import type { ReactNode } from 'react'
import { Loader2, Sparkles } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

interface UniElfPanelShellProps {
  moduleLabel: string
  title: string
  description: string
  projectId: number | null
  projects: Array<{ project_id: number; project_name: string }>
  projectLoading?: boolean
  projectError?: string | null
  onProjectChange: (value: number) => void
  summary?: ReactNode
  children: ReactNode
  submitLabel?: string
  submitLoading?: boolean
  submitDisabled?: boolean
  onSubmit: () => void
}

export function UniElfPanelShell({
  moduleLabel,
  title,
  description,
  projectId,
  projects,
  projectLoading = false,
  projectError,
  onProjectChange,
  summary,
  children,
  submitLabel = 'Create Task',
  submitLoading = false,
  submitDisabled = false,
  onSubmit,
}: UniElfPanelShellProps) {
  return (
    <div className="space-y-6">
      <Card className="overflow-hidden border-white/10 bg-[radial-gradient(circle_at_top_left,_rgba(59,130,246,0.12),_transparent_45%),linear-gradient(180deg,rgba(255,255,255,0.03),rgba(255,255,255,0.01))] shadow-[0_18px_60px_-36px_rgba(59,130,246,0.6)]">
        <CardHeader className="gap-4 border-b border-white/5 pb-5">
          <div className="flex flex-wrap items-center gap-3">
            <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
              {moduleLabel}
            </Badge>
            <Badge variant="outline" className="border-white/10 bg-white/5 text-muted-foreground">
              Uni-ELF
            </Badge>
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-semibold tracking-tight">{title}</CardTitle>
            <CardDescription className="max-w-3xl text-sm leading-6 text-muted-foreground">
              {description}
            </CardDescription>
          </div>
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="rounded-2xl border border-white/8 bg-black/10 p-4">
              <div className="mb-2 flex items-center gap-2 text-sm font-medium text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                Submission Workspace
              </div>
              <p className="text-sm leading-6 text-muted-foreground">
                Configure the module-specific payload below. Piloteye will hide the underlying Bohrium routing and dispatch this task internally.
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-black/10 p-4">
              <div className="mb-2 text-sm font-medium text-foreground">Bohrium Project</div>
              <Select
                value={projectId ? String(projectId) : undefined}
                onValueChange={(value) => onProjectChange(Number(value))}
                disabled={projectLoading || projects.length === 0}
              >
                <SelectTrigger className="h-11 rounded-xl border-white/10 bg-background/60">
                  <SelectValue placeholder={projectLoading ? 'Loading projects…' : 'Select a project'} />
                </SelectTrigger>
                <SelectContent>
                  {projects.map((item) => (
                    <SelectItem key={item.project_id} value={String(item.project_id)}>
                      {item.project_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {projectError ? <p className="mt-2 text-xs text-red-400">{projectError}</p> : null}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">{children}</CardContent>
        <CardFooter className="items-center justify-between gap-4 border-t border-white/5 pt-5">
          <div className="min-h-10 flex-1">{summary}</div>
          <Button
            onClick={onSubmit}
            disabled={submitDisabled || submitLoading || !projectId}
            className={cn(
              'min-w-36 rounded-xl px-5 shadow-lg shadow-primary/20',
              submitDisabled || !projectId ? 'opacity-60' : '',
            )}
          >
            {submitLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
            {submitLabel}
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}

interface JsonEditorProps {
  label: string
  value: string
  onChange: (value: string) => void
  description?: string
}

export function JsonEditor({ label, value, onChange, description }: JsonEditorProps) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-foreground">{label}</div>
      {description ? <p className="text-xs leading-5 text-muted-foreground">{description}</p> : null}
      <textarea
        className="min-h-[148px] w-full rounded-2xl border border-white/10 bg-background/60 px-4 py-3 font-mono text-sm outline-none ring-0 transition focus:border-primary/40"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

interface TagTextareaProps {
  label: string
  value: string
  onChange: (value: string) => void
  description?: string
  placeholder?: string
}

export function TagTextarea({ label, value, onChange, description, placeholder }: TagTextareaProps) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-foreground">{label}</div>
      {description ? <p className="text-xs leading-5 text-muted-foreground">{description}</p> : null}
      <textarea
        className="min-h-[124px] w-full rounded-2xl border border-white/10 bg-background/60 px-4 py-3 text-sm outline-none ring-0 transition focus:border-primary/40"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}

interface PanelFieldProps {
  label: string
  children: ReactNode
  description?: string
}

export function PanelField({ label, children, description }: PanelFieldProps) {
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium text-foreground">{label}</div>
      {description ? <p className="text-xs leading-5 text-muted-foreground">{description}</p> : null}
      {children}
    </div>
  )
}

export function PanelTextInput(props: React.ComponentProps<typeof Input>) {
  return <Input {...props} className={cn('h-11 rounded-xl border-white/10 bg-background/60', props.className)} />
}
