'use client'

import React from 'react'
import { Suspense } from 'react'
import { Network, Microscope, Key, ScanSearch } from 'lucide-react'
import { ModuleShell } from '@/components/modules/module-shell'
import { ModuleMonitor } from '@/components/modules/module-monitor'
import { ModuleStudio } from '@/components/modules/module-studio'
import { ModuleAssets } from '@/components/modules/module-assets'
import { ModuleTaskDetails } from '@/components/modules/module-task-details'
import { ModuleAssetDetails } from '@/components/modules/module-asset-details'

const UNI_AIMS_CONFIG = {
    id: 'uni-aims',
    name: 'Uni-AIMS',
    description: 'AI Molecular Screening',
    icon: Network,
    themeColor: 'text-purple-500',
    stats: {
        running: 0,
        completed: 12
    }
}

const UNI_AIMS_CATEGORIES = [
    {
        id: 'em-image-analysis',
        title: 'EM Image Analysis',
        description: 'Electronic Microscopy Image Analysis',
        icon: Microscope,
        items: [
            { id: 'image-analysis', name: 'Image Analysis', description: 'Intelligent analysis of EM images.', icon: ScanSearch },
        ]
    }
]

export default function UniAimsPage() {
    return (
        <ModuleShell
            config={UNI_AIMS_CONFIG}
            renderMonitor={({ navigate, onViewTask }) => (
                <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
                    <ModuleMonitor moduleId="uni-aims" navigate={navigate} onViewTask={onViewTask} />
                </Suspense>
            )}
            renderStudio={({ navigate, activeGroupId }) => (
                <ModuleStudio navigate={navigate} categories={UNI_AIMS_CATEGORIES} activeGroupId={activeGroupId} />
            )}
            renderAssets={({ navigate, onViewAsset }) => (
                <ModuleAssets navigate={navigate} onViewAsset={onViewAsset} />
            )}
            renderDetails={({ taskId, onBack }) => (
                <ModuleTaskDetails moduleId="uni-aims" taskId={taskId} onBack={onBack} />
            )}
            renderAssetDetails={({ assetId, onBack }) => (
                <ModuleAssetDetails assetId={assetId} onBack={onBack} />
            )}
        />
    )
}
