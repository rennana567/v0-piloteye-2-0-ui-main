import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

import { ModuleTaskDetails } from '@/components/modules/module-task-details'
import { isModuleId } from '@/components/modules/module-registry'
import { Button } from '@/components/ui/button'

export default async function TaskDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ taskId: string }>
  searchParams: Promise<{ src?: string; m?: string; t?: string; v?: string }>
}) {
  const { taskId } = await params
  const query = await searchParams
  const source = query.src
  const moduleParam = query.m
  const tabParam = query.t
  const viewParam = query.v

  const moduleId = moduleParam && isModuleId(moduleParam) ? moduleParam : 'all'
  const backMeta = (() => {
    if (source === 'apps' && moduleParam && isModuleId(moduleParam)) {
      const next = new URLSearchParams()
      if (tabParam) next.set('tab', tabParam)
      if (viewParam === 'studio' || viewParam === 'monitor') next.set('view', viewParam)
      const queryText = next.toString()
      return {
        href: queryText ? `/apps/${moduleParam}?${queryText}` : `/apps/${moduleParam}`,
        label: `Back to ${moduleParam} tasks`,
      }
    }
    return { href: '/dashboard/tasks', label: 'Back to all tasks' }
  })()

  return (
    <div className="space-y-6">
      <div>
        <Button asChild variant="ghost" className="group px-0 hover:bg-transparent">
          <Link href={backMeta.href}>
            <ArrowLeft className="h-4 w-4 mr-2 transition-transform group-hover:-translate-x-0.5" />
            {backMeta.label}
          </Link>
        </Button>
      </div>
      <ModuleTaskDetails taskId={taskId} moduleId={moduleId} />
    </div>
  )
}
