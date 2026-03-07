'use client'

import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export const UNI_ELF_WORKBENCH_SECTION = 'rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
export const UNI_ELF_MUTED_SECTION = 'rounded-xl border border-slate-200/80 bg-slate-50/60 p-3'
export const UNI_ELF_INPUT_CLASS = 'h-10 rounded-lg border-slate-300/90 bg-white px-3 text-sm shadow-none focus-visible:ring-2 focus-visible:ring-blue-200'

interface WorkbenchSectionProps {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export function WorkbenchSection({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: WorkbenchSectionProps) {
  const hasHeader = title || description || actions

  return (
    <section className={cn(UNI_ELF_WORKBENCH_SECTION, className)}>
      {hasHeader ? (
        <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div className="space-y-1">
            {title ? <div className="text-sm font-semibold tracking-tight text-slate-900">{title}</div> : null}
            {description ? <p className="text-xs leading-5 text-slate-500">{description}</p> : null}
          </div>
          {actions ? <div className="shrink-0">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn(bodyClassName)}>{children}</div>
    </section>
  )
}

interface WorkbenchNoticeProps {
  children: ReactNode
  tone?: 'info' | 'danger'
  className?: string
}

export function WorkbenchNotice({ children, tone = 'info', className }: WorkbenchNoticeProps) {
  const toneClassName = tone === 'danger'
    ? 'border-red-200/90 bg-red-50/80 text-red-700'
    : 'border-blue-200/80 bg-blue-50/70 text-blue-900/90'

  return (
    <div className={cn('rounded-xl border px-3 py-2 text-xs shadow-sm', toneClassName, className)}>
      {children}
    </div>
  )
}

interface WorkbenchOptionGroupProps {
  title?: ReactNode
  children: ReactNode
  className?: string
}

export function WorkbenchOptionGroup({ title, children, className }: WorkbenchOptionGroupProps) {
  return (
    <div className={cn(UNI_ELF_MUTED_SECTION, 'grid gap-3', className)}>
      {title ? <p className="text-sm font-medium text-slate-700">{title}</p> : null}
      {children}
    </div>
  )
}

interface WorkbenchTableFrameProps {
  children: ReactNode
  className?: string
}

export function WorkbenchTableFrame({ children, className }: WorkbenchTableFrameProps) {
  return (
    <div className={cn('max-h-[440px] overflow-auto rounded-xl border border-slate-200/90 bg-white', className)}>
      {children}
    </div>
  )
}
