'use client'

import React from 'react'
import { Suspense } from 'react'
import { Atom, Zap, Microscope, FlaskConical, BarChart3, Calculator, Boxes, BrainCircuit, Wand2, Database, Layers, Sparkles, Table } from 'lucide-react'
import { ModuleShell } from '@/components/modules/module-shell'
import { ModuleMonitor } from '@/components/modules/module-monitor'
import { ModuleStudio } from '@/components/modules/module-studio'
import { ModuleAssets } from '@/components/modules/module-assets'
import { ModuleTaskDetails } from '@/components/modules/module-task-details'
import { ModuleAssetDetails } from '@/components/modules/module-asset-details'

const UNI_ELF_CONFIG = {
    id: 'uni-elf',
    name: 'Uni-ELF',
    description: 'Universal Electrolyte Framework',
    icon: Atom,
    themeColor: 'text-blue-500',
    stats: {
        running: 3,
        completed: 124
    }
}

const UNI_ELF_CATEGORIES = [
    {
        id: 'electrolyte-calc',
        title: 'Electrolyte Calculation',
        description: 'Comprehensive electrolyte design and simulation tools.',
        icon: FlaskConical,
        items: [
            { id: 'mol-gen', name: 'Molecular Generation', description: 'Generate novel candidate molecules.', icon: Wand2, isNew: true },
            { id: 'doe-mod', name: 'DoE Module', description: 'Design of Experiments for electrolyte optimization.', icon: Table },
            { id: 'redox', name: 'Molecular Redox Calculation', description: 'Calculate HOMO/LUMO and oxidation potentials.', icon: Zap },
            { id: 'elec-sim', name: 'Electrolyte Simulation', description: 'Simulate bulk electrolyte behavior.', icon: Atom },
        ]
    },
    {
        id: 'uni-elf-model',
        title: 'Uni-ELF Model',
        description: 'Advanced property prediction and modeling.',
        icon: BrainCircuit,
        items: [
            { id: 'mol-prop', name: 'Molecular Property Prediction', description: 'Predict physiochemical properties.', icon: Microscope },
            { id: 'form-prop', name: 'Formulation Property Prediction', description: 'Predict complex formulation outcomes.', icon: Layers },
            { id: 'qsar', name: 'UniELF-QSAR', description: 'DoE, Finetune, Inference, & Scoring.', icon: Calculator },
        ]
    }
]



export default function UniElfPage() {
    return (
        <ModuleShell
            config={UNI_ELF_CONFIG}
            renderMonitor={({ navigate, onViewTask }) => (
                <Suspense fallback={<div className="flex items-center justify-center h-full">Loading...</div>}>
                    <ModuleMonitor moduleId="uni-elf" navigate={navigate} onViewTask={onViewTask} />
                </Suspense>
            )}
            renderStudio={({ navigate, activeGroupId }) => (
                <ModuleStudio navigate={navigate} categories={UNI_ELF_CATEGORIES} activeGroupId={activeGroupId} />
            )}
            renderAssets={({ navigate, onViewAsset }) => (
                <ModuleAssets navigate={navigate} onViewAsset={onViewAsset} />
            )}
            renderDetails={({ taskId, onBack }) => (
                <ModuleTaskDetails moduleId="uni-elf" taskId={taskId} onBack={onBack} />
            )}
            renderAssetDetails={({ assetId, onBack }) => (
                <ModuleAssetDetails assetId={assetId} onBack={onBack} />
            )}
        />
    )
}
