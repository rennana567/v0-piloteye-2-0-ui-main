'use client'

import React from 'react'
import { Suspense } from 'react'
import { Zap, Activity, Waves, Timer, Cpu, TrendingUp, FileSpreadsheet, BrainCircuit, LineChart, RefreshCw, Equal, Fingerprint } from 'lucide-react'
import { ModuleShell } from '@/components/modules/module-shell'
import { ModuleMonitor } from '@/components/modules/module-monitor'
import { ModuleStudio } from '@/components/modules/module-studio'
import { ModuleAssets } from '@/components/modules/module-assets'
import { ModuleTaskDetails } from '@/components/modules/module-task-details'
import { ModuleAssetDetails } from '@/components/modules/module-asset-details'

const ETA_CONFIG = {
    id: 'eta',
    name: 'ETA',
    description: 'Electrochemical Test Analysis',
    icon: Zap,
    themeColor: 'text-amber-500',
    stats: {
        running: 1,
        completed: 450
    }
}

const ETA_CATEGORIES = [
    {
        id: 'exp-data-analysis',
        title: 'Experimental Data Analysis',
        description: 'Automated interpretation and processing of test data.',
        icon: Activity,
        items: [
            { id: 'cycle', name: 'Cycle Analysis', description: 'Capacity retention and efficiency over cycles.', icon: RefreshCw },
            { id: 'steady', name: 'Steady State Analysis', description: 'Equilibrium condition assessment.', icon: Equal },
            { id: 'transient', name: 'Transient Analysis', description: 'Pulse and step response analysis.', icon: Waves },
            { id: 'quasi', name: 'Quasi-steady State Analysis', description: 'Slow sweep voltammetry.', icon: Timer },
        ]
    }
]



export default function EtaPage() {
    return (
        <ModuleShell
            config={ETA_CONFIG}
            renderMonitor={({ navigate, onViewTask }) => (
                <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
                    <ModuleMonitor moduleId="eta" navigate={navigate} onViewTask={onViewTask} />
                </Suspense>
            )}
            renderStudio={({ navigate, activeGroupId }) => (
                <ModuleStudio navigate={navigate} categories={ETA_CATEGORIES} activeGroupId={activeGroupId} />
            )}
            renderAssets={({ navigate, onViewAsset }) => (
                <ModuleAssets navigate={navigate} onViewAsset={onViewAsset} />
            )}
            renderDetails={({ taskId, onBack }) => (
                <ModuleTaskDetails moduleId="eta" taskId={taskId} onBack={onBack} />
            )}
            renderAssetDetails={({ assetId, onBack }) => (
                <ModuleAssetDetails assetId={assetId} onBack={onBack} />
            )}
        />
    )
}
