'use client'

import React from 'react'
import { useTranslations } from 'next-intl'
import { EtaP2dEisSimulationPanel } from '@/components/modules/eta/panels/p2d-eis-simulation-panel'
import { CellLifetimeInferencePanel, CellLifetimeTrainingPanel } from '@/components/modules/eta/panels/cell-lifetime-panels'
import { SubmissionSchema } from './submission/schema-types'
import { ModuleSubmissionFrame } from './submission/submission-frame'
import { StudioFunction } from './module-studio'
import {
    DoePanel,
    ElectrolyteSimulationPanel,
    FormulationPropertyPanel,
    MolecularGenerationPanel,
    MolecularPropertyPanel,
    MolecularRedoxPanel,
    QsarPanel,
    UniElfUnavailablePanel,
} from './uni-elf'

// --- SAMPLE SCHEMA FRAMEWORK ---
// In a real app, this would be fetched based on the function ID
const DEFAULT_SCHEMA: SubmissionSchema = {
    title: "Parameter Configuration",
    description: "Configure simulation parameters for the selected task.",
    contextType: 'project',
    fields: [
        {
            id: 'input_section',
            type: 'group',
            label: 'Input Data',
            defaultOpen: true,
            children: [
                {
                    id: 'structure_file',
                    type: 'file',
                    label: 'Target Structure',
                    description: 'Upload the processed .pdb file.',
                    required: true,
                    accept: ['.pdb', '.cif']
                }
            ]
        },

        // GROUP 2: PARAMETERS
        {
            id: 'params_section',
            type: 'group',
            label: 'Simulation Parameters',
            defaultOpen: true,
            children: [
                {
                    id: 'temperature',
                    type: 'number',
                    label: 'Temperature (K)',
                    required: true,
                    defaultValue: 300,
                    min: 0,
                    max: 1000,
                    step: 10
                },
                {
                    id: 'iterations',
                    type: 'number',
                    label: 'Step Count',
                    required: true,
                    defaultValue: 50000,
                    step: 1000
                },
                {
                    id: 'grid_spacing',
                    type: 'number',
                    label: 'Grid Spacing (Å)',
                    defaultValue: 0.375,
                    step: 0.001
                }
            ]
        }
    ]
}

interface ModuleStudioSubmissionProps {
    targetFunction?: StudioFunction
    onBack?: () => void
}

export function ModuleStudioSubmission({ targetFunction, onBack }: ModuleStudioSubmissionProps) {
    const t = useTranslations('panelShared')
    const panelMap: Record<string, React.ReactNode> = {
        'mol-gen': <MolecularGenerationPanel />,
        'doe-mod': <DoePanel />,
        'p2d-eis-sim': <EtaP2dEisSimulationPanel />,
        redox: <MolecularRedoxPanel />,
        'elec-sim': <ElectrolyteSimulationPanel />,
        'mol-prop': <MolecularPropertyPanel />,
        'form-prop': <FormulationPropertyPanel />,
        qsar: <QsarPanel />,
        'cell-life-infer': <CellLifetimeInferencePanel />,
        'cell-life-train': <CellLifetimeTrainingPanel />,
    }

    if (targetFunction?.id && panelMap[targetFunction.id]) {
        return <div className="relative h-full">{panelMap[targetFunction.id]}</div>
    }

    // Construct a dynamic schema based on the selected function
    const activeSchema: SubmissionSchema = {
        ...DEFAULT_SCHEMA,
        title: targetFunction?.name || t('newTaskSubmission'),
        description: targetFunction?.description || DEFAULT_SCHEMA.description
    }

    const handleSubmission = (data: any) => {
        // Simulate API call
        setTimeout(() => {
            alert(t('taskSubmitted', { name: targetFunction?.name || 'Unknown', params: JSON.stringify(data, null, 2) }))
            if (onBack) onBack()
        }, 1000)
    }

    const handlePreview = (data: any) => {
        alert(t('vizModalPlaceholder'))
    }

    return (
        <div className="relative h-full">
            <ModuleSubmissionFrame
                schema={activeSchema}
                onSubmit={handleSubmission}
                onPreview={handlePreview}
            />
        </div>
    )
}
