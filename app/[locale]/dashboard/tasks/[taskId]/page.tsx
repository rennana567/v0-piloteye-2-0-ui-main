import { Link } from '@/i18n/navigation'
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
    <div className="h-full min-h-0 min-w-0">
      <ModuleTaskDetails taskId={taskId} moduleId={moduleId} backMeta={backMeta} />
    </div>
  )
}
