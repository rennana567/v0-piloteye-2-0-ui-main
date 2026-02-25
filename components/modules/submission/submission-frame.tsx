'use client'

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
    Database,
    ArrowRight,
    Play,
    CheckCircle2,
    AlertCircle,
    LayoutTemplate,
    FolderOpen,
    Eye,
    X
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
    SubmissionSchema,
    AppContext,
    SubmissionField,
    GroupField
} from './schema-types'
import { SmartFileInput } from './smart-file-input'
import { SmartParamInput } from './smart-param-input'
import { SmartGroup } from './smart-group'

// Mock Data for Context Simulation
const MOCK_CONTEXTS: AppContext[] = [
    {
        id: 'ctx-001',
        name: 'Protein_Binding_Project_Alpha',
        type: 'project',
        files: [
            { id: 'f-1', name: 'structure_v2.pdb', type: 'structure', size: '2.4 MB', url: '#' },
            { id: 'f-2', name: 'ligand_5.sdf', type: 'ligand', size: '45 KB', url: '#' },
            { id: 'f-3', name: 'params_amber.prmtop', type: 'topology', size: '1.2 MB', url: '#' },
        ]
    },
    {
        id: 'ctx-002',
        name: 'Material_Diffusion_Dataset_2024',
        type: 'dataset',
        files: [
            { id: 'f-4', name: 'trajectory_100ns.xtc', type: 'trajectory', size: '4.5 GB', url: '#' },
            { id: 'f-5', name: 'reference.gro', type: 'structure', size: '1.8 MB', url: '#' },
        ]
    }
]

interface ModuleSubmissionFrameProps {
    schema: SubmissionSchema
    onSubmit: (values: any) => void
    onPreview?: (values: any) => void
}

import { DatabaseSelectorModal } from './database-selector-modal'

export function ModuleSubmissionFrame({ schema, onSubmit, onPreview }: ModuleSubmissionFrameProps) {
    const [context, setContext] = useState<AppContext | null>(null)
    const [isDbModalOpen, setIsDbModalOpen] = useState(false)
    const [values, setValues] = useState<Record<string, any>>({})
    const [scrolled, setScrolled] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Handle form changes
    const handleChange = (id: string, value: any) => {
        setValues(prev => ({ ...prev, [id]: value }))
    }

    // Scroll listener for sticky header effect
    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20)
        }
        window.addEventListener('scroll', handleScroll)
        return () => window.removeEventListener('scroll', handleScroll)
    }, [])

    // Initialize defaults
    useEffect(() => {
        const defaults: Record<string, any> = {}
        const traverse = (fields: SubmissionField[]) => {
            fields.forEach(field => {
                if (field.type === 'group') {
                    traverse((field as GroupField).children)
                } else {
                    // @ts-ignore
                    if (field.defaultValue !== undefined) {
                        // @ts-ignore
                        defaults[field.id] = field.defaultValue
                    }
                }
            })
        }
        traverse(schema.fields)
        setValues(prev => ({ ...defaults, ...prev }))
    }, [schema])

    // Validation Check (Simple: Just check required fields)
    const isValid = () => {
        let valid = true
        const traverse = (fields: SubmissionField[]) => {
            fields.forEach(field => {
                if (field.type === 'group') {
                    traverse((field as GroupField).children)
                } else if (field.required && !field.hidden) {
                    const val = values[field.id]
                    if (val === undefined || val === null || val === '') {
                        valid = false
                    }
                }
            })
        }
        traverse(schema.fields)

        // Also check task_name as it's required
        if (!values['task_name'] || values['task_name'].trim() === '') valid = false

        return valid
    }

    const canSubmit = isValid()

    const handleSubmit = () => {
        if (!canSubmit) return
        setIsSubmitting(true)
        setTimeout(() => {
            setIsSubmitting(false)
            onSubmit(values)
        }, 1500)
    }

    return (
        <div className="relative w-full">

            {/* ZONE A: PAGE HEADER & CONTEXT CARD */}
            <div className="max-w-5xl mx-auto pb-4 space-y-6">
                {/* Header - Aligned with Sidebar */}
                <div className="pt-2 px-1">
                    <h1 className="text-3xl font-bold text-foreground tracking-tight">
                        {schema.title}
                    </h1>
                    <p className="text-muted-foreground leading-relaxed text-lg mt-1">
                        {schema.description}
                    </p>
                </div>

                {/* Main Content Card */}
                <div className="bg-background/40 backdrop-blur-md rounded-3xl border border-white/5 p-8 shadow-sm space-y-8">

                    {/* Data Source Card */}
                    {schema.contextType !== 'none' && (
                        <motion.div
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/10 to-transparent p-6 relative overflow-hidden"
                        >
                            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -mr-32 -mt-32 pointer-events-none" />

                            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                                <div className="space-y-1">
                                    <h3 className="text-lg font-semibold text-foreground flex items-center gap-2">
                                        <Database className="h-5 w-5 text-primary" />
                                        <span>Personal Database</span>
                                    </h3>
                                    <p className="text-sm text-muted-foreground max-w-md">
                                        Connect your cloud library to quickly load assets and parameters for this task.
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    {context ? (
                                        <div className="flex items-center gap-3 bg-background/80 backdrop-blur border border-primary/20 rounded-xl p-3 pr-4 shadow-sm">
                                            <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary">
                                                <Database className="h-4 w-4" />
                                            </div>
                                            <div className="flex flex-col">
                                                <span className="text-xs text-muted-foreground">Connected to</span>
                                                <span className="text-sm font-semibold text-foreground">{context.name}</span>
                                            </div>
                                            <button
                                                onClick={() => setContext(null)}
                                                className="ml-4 h-8 w-8 rounded-full hover:bg-destructive/10 hover:text-destructive flex items-center justify-center transition-colors"
                                                title="Disconnect Database"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        </div>
                                    ) : (
                                        <Button
                                            onClick={() => setIsDbModalOpen(true)}
                                            className="h-10 px-6 rounded-xl font-medium shadow-lg shadow-primary/10 bg-primary text-primary-foreground hover:bg-primary/90 transition-all"
                                        >
                                            <FolderOpen className="h-4 w-4 mr-2" />
                                            Connect Database
                                        </Button>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {/* ZONE B: DYNAMIC FORM ENGINE */}
                    <div className="space-y-8">
                        {/* Parameters Header */}
                        <h3 className="text-xl font-bold text-foreground">Parameter Configuration</h3>

                        {/* Form Fields Generator */}
                        <div className="space-y-6">
                            {schema.fields.map((field) => (
                                <div key={field.id} className={cn(field.hidden ? "hidden" : "space-y-4")}>
                                    {field.type === 'group' ? (
                                        <SmartGroup
                                            field={field as GroupField}
                                            context={context}
                                            values={values}
                                            onChange={handleChange}
                                        />
                                    ) : field.type === 'file' ? (
                                        <SmartFileInput
                                            field={field as any}
                                            context={context}
                                            value={values[field.id]}
                                            onChange={(val) => handleChange(field.id, val)}
                                        />
                                    ) : (
                                        <SmartParamInput
                                            field={field}
                                            value={values[field.id]}
                                            onChange={(val) => handleChange(field.id, val)}
                                        />
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* ZONE C: TASK METADATA & RESOURCES */}
                    <div className="space-y-6 pt-4 border-t border-white/5">
                        <h3 className="text-xl font-bold text-foreground">Task Configuration</h3>

                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {/* Task Name */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-foreground flex items-center gap-1">
                                        Task Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Molecular Docking run 001"
                                        className="flex h-11 w-full rounded-xl border border-input/60 bg-background/50 px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all shadow-sm"
                                        value={values['task_name'] || ''}
                                        onChange={(e) => handleChange('task_name', e.target.value)}
                                    />
                                </div>

                                {/* Compute Resource */}
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-foreground flex items-center gap-1">
                                        Compute Resource <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        className="flex h-11 w-full rounded-xl border border-input/60 bg-background/50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all shadow-sm cursor-pointer"
                                        value={values['compute_resource'] || 'cpu-standard'}
                                        onChange={(e) => handleChange('compute_resource', e.target.value)}
                                    >
                                        <option value="cpu-standard">Standard CPU (4 cores, 16GB)</option>
                                        <option value="cpu-highmem">High-Mem CPU (8 cores, 64GB)</option>
                                        <option value="gpu-t4">NVIDIA T4 (1 GPU)</option>
                                        <option value="gpu-a100">NVIDIA A100 (1 GPU)</option>
                                        <option value="gpu-cluster">Cluster (4x A100)</option>
                                    </select>
                                </div>

                                {/* Description */}
                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-sm font-medium text-foreground">
                                        Description <span className="text-muted-foreground text-xs">(Optional)</span>
                                    </label>
                                    <textarea
                                        placeholder="Add notes about this experiment..."
                                        className="flex min-h-[80px] w-full rounded-xl border border-input/60 bg-background/50 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all resize-y shadow-sm"
                                        value={values['task_description'] || ''}
                                        onChange={(e) => handleChange('task_description', e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* ZONE D: ACTION BUTTONS */}
                    <div className="pt-2 flex items-center justify-end gap-3">
                        {/* Visual Preview Button */}
                        {onPreview && (
                            <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => onPreview(values)}
                                className="bg-background/80 backdrop-blur-xl border border-input/50 text-foreground h-12 px-6 rounded-2xl font-medium shadow-lg hover:bg-background hover:shadow-xl transition-all flex items-center gap-2"
                            >
                                <Eye className="h-4 w-4" />
                                <span className="hidden sm:inline">Visualize</span>
                            </motion.button>
                        )}

                        {/* Submit Button */}
                        <Button
                            onClick={handleSubmit}
                            disabled={!canSubmit || isSubmitting}
                            className={cn(
                                "h-12 px-8 rounded-2xl text-base font-bold shadow-xl transition-all duration-300 relative overflow-hidden",
                                canSubmit
                                    ? "bg-primary text-primary-foreground hover:brightness-110 shadow-primary/20"
                                    : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
                            )}
                        >
                            <div className="relative z-10 flex items-center gap-2">
                                {isSubmitting ? (
                                    <>
                                        <div className="h-4 w-4 rounded-full border-2 border-current border-r-transparent animate-spin" />
                                        <span>Processing...</span>
                                    </>
                                ) : (
                                    <>
                                        <span>Submit Task</span>
                                        <ArrowRight className="h-4 w-4" />
                                    </>
                                )}
                            </div>

                            {/* Shimmer Effect */}
                            {canSubmit && !isSubmitting && (
                                <div className="absolute inset-0 -translate-x-full group-hover:animate-[shimmer_1.5s_infinite] bg-gradient-to-r from-transparent via-white/20 to-transparent z-0" />
                            )}
                        </Button>
                    </div>

                </div>
            </div>

            {/* Database Selector Modal */}
            <DatabaseSelectorModal
                isOpen={isDbModalOpen}
                onClose={() => setIsDbModalOpen(false)}
                onSelect={(db) => setContext(db)}
                availableDatabases={MOCK_CONTEXTS}
            />
        </div>
    )
}
