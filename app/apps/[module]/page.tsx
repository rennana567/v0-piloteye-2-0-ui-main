import { notFound } from 'next/navigation'

import { ModuleAppPage } from '@/components/modules/module-app-page'
import { isModuleId } from '@/components/modules/module-registry'

export default async function AppModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params
  if (!isModuleId(module)) {
    notFound()
  }

  return <ModuleAppPage moduleId={module} />
}
