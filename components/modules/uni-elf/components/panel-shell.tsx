'use client'

import type { ReactNode } from 'react'
import { Loader2, Sparkles } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import {
  UNI_ELF_INPUT_CLASS,
  WorkbenchSection,
} from './workbench'

export { UNI_ELF_INPUT_CLASS, UNI_ELF_MUTED_SECTION, UNI_ELF_WORKBENCH_SECTION } from './workbench'

interface UniElfPanelShellProps {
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
      <div className="space-y-1 px-1 pt-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="max-w-4xl text-lg leading-relaxed text-slate-600">{description}</p>
      </div>

      <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/40 p-5 shadow-sm">
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_380px]">
          <WorkbenchSection>
            <div className="mb-2 flex items-center gap-2 text-sm font-medium text-slate-900">
              <Sparkles className="h-4 w-4 text-blue-600" />
              Submission Workspace
            </div>
            <p className="text-sm leading-6 text-slate-600">
              Configure the task payload and submit it through the shared Uni-ELF gateway.
            </p>
          </WorkbenchSection>
          <WorkbenchSection title="Bohrium Project">
            <Select
              value={projectId ? String(projectId) : undefined}
              onValueChange={(value) => onProjectChange(Number(value))}
              disabled={projectLoading || projects.length === 0}
            >
              <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'w-full')}>
                <SelectValue placeholder={projectLoading ? 'Loading projects...' : 'Select a project'} />
              </SelectTrigger>
              <SelectContent className="rounded-xl border-slate-200">
                {projects.map((item) => (
                  <SelectItem key={item.project_id} value={String(item.project_id)}>
                    {item.project_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {projectError ? <p className="mt-2 text-xs text-red-600">{projectError}</p> : null}
          </WorkbenchSection>
        </div>

        <div className="space-y-6">{children}</div>

        <div className="rounded-2xl border border-slate-200/80 bg-white/95 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="min-h-10 flex-1">{summary}</div>
            <Button
              onClick={onSubmit}
              disabled={submitDisabled || submitLoading || !projectId}
              className={cn(
                'h-10 rounded-lg bg-slate-900 px-5 text-white hover:bg-slate-800',
                submitDisabled || !projectId ? 'opacity-60' : '',
              )}
            >
              {submitLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {submitLabel}
            </Button>
          </div>
        </div>
      </section>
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
    <WorkbenchSection title={label} description={description} bodyClassName="space-y-2">
      <textarea
        className="min-h-[148px] w-full rounded-lg border border-slate-300/90 bg-white px-3 py-2.5 font-mono text-sm outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-200"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </WorkbenchSection>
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
    <WorkbenchSection title={label} description={description} bodyClassName="space-y-2">
      <textarea
        className="min-h-[124px] w-full rounded-lg border border-slate-300/90 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-200"
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </WorkbenchSection>
  )
}

interface PanelFieldProps {
  label: string
  children: ReactNode
  description?: string
}

export function PanelField({ label, children, description }: PanelFieldProps) {
  return (
    <WorkbenchSection title={label} description={description} bodyClassName="space-y-2">
      {children}
    </WorkbenchSection>
  )
}

export function PanelTextInput(props: React.ComponentProps<typeof Input>) {
  return <Input {...props} className={cn(UNI_ELF_INPUT_CLASS, props.className)} />
}
