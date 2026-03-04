'use client'

import React, { Suspense } from 'react'

import { ModuleShell } from '@/components/modules/module-shell'
import { ModuleMonitor } from '@/components/modules/module-monitor'
import { ModuleStudio } from '@/components/modules/module-studio'
import { ModuleAssets } from '@/components/modules/module-assets'
import { ModuleAssetDetails } from '@/components/modules/module-asset-details'
import { getModuleDefinition } from '@/components/modules/module-registry'
import type { ModuleId } from '@/lib/tasks/types'

export function ModuleAppPage({ moduleId }: { moduleId: ModuleId }) {
  const moduleDef = getModuleDefinition(moduleId)

  return (
    <ModuleShell
      config={moduleDef.config}
      tabs={moduleDef.tabs}
      renderMonitor={({ navigate, onViewTask }) => (
        <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
          <ModuleMonitor moduleId={moduleId} navigate={navigate} onViewTask={onViewTask} />
        </Suspense>
      )}
      renderStudio={({ navigate, activeGroupId }) => (
        <ModuleStudio navigate={navigate} categories={moduleDef.categories} activeGroupId={activeGroupId} />
      )}
      renderAssets={({ onViewAsset }) => <ModuleAssets onViewAsset={onViewAsset} />}
      renderAssetDetails={({ assetId }) => <ModuleAssetDetails assetId={assetId} />}
    />
  )
}
