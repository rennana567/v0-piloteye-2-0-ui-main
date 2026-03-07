import {
  Atom,
  Zap,
  Network,
  Microscope,
  FlaskConical,
  Table,
  Wand2,
  BrainCircuit,
  Calculator,
  ScanSearch,
  Activity,
  Waves,
  Timer,
  Equal,
  Grid,
  Layers,
  Database,
} from 'lucide-react'

import type { ModuleId } from '@/lib/tasks/types'
import type { ModuleConfig, ModuleTabItem } from './module-shell'
import type { StudioCategory } from './module-studio'

export interface ModuleDefinition {
  id: ModuleId
  config: ModuleConfig
  tabs: ModuleTabItem[]
  categories: StudioCategory[]
}

const UNI_ELF: ModuleDefinition = {
  id: 'uni-elf',
  config: {
    name: 'Uni-ELF',
    description: 'Universal Electrolyte Framework',
    icon: Atom,
    themeColor: 'text-blue-500',
    stats: {
      running: 3,
      total: 124,
    },
  },
  tabs: [
    { id: 'group-1', label: 'Electrolyte Calc.', type: 'group', icon: Grid },
    { id: 'group-2', label: 'Uni-ELF Model', type: 'group', icon: Layers },
    { id: 'database', label: 'Database', type: 'database', icon: Database },
  ],
  categories: [
    {
      id: 'electrolyte-calc',
      title: 'Electrolyte Calculation',
      description: 'Comprehensive electrolyte design and simulation tools.',
      icon: FlaskConical,
      items: [
        { id: 'mol-gen', name: 'Group1.1 · Molecular Generation', description: 'Generate novel candidate molecules.', icon: Wand2, isNew: true },
        { id: 'doe-mod', name: 'Group1.2 · DoE Module', description: 'Design of Experiments for electrolyte optimization.', icon: Table },
        { id: 'redox', name: 'Group1.3 · Molecular Redox Calculation', description: 'Calculate HOMO/LUMO and oxidation potentials.', icon: Zap },
        { id: 'elec-sim', name: 'Group1.4 · Electrolyte Simulation', description: 'Simulate bulk electrolyte behavior.', icon: Atom },
      ],
    },
    {
      id: 'uni-elf-model',
      title: 'Uni-ELF Model',
      description: 'Advanced property prediction and modeling.',
      icon: BrainCircuit,
      items: [
        { id: 'mol-prop', name: 'Group2.1 · Molecular Property Prediction', description: 'Predict physiochemical properties.', icon: Microscope },
        { id: 'form-prop', name: 'Group2.2 · Formulation Property Prediction', description: 'Predict complex formulation outcomes.', icon: Layers },
        { id: 'qsar', name: 'Group2.3 · UniELF-QSAR', description: 'DoE, Finetune, Inference, & Scoring.', icon: Calculator },
      ],
    },
  ],
}

const UNI_AIMS: ModuleDefinition = {
  id: 'uni-aims',
  config: {
    name: 'Uni-AIMS',
    description: 'AI Molecular Screening',
    icon: Network,
    themeColor: 'text-purple-500',
    stats: {
      running: 0,
      total: 12,
    },
  },
  tabs: [
    { id: 'group-1', label: 'EM Image Analysis', type: 'group', icon: Grid },
    { id: 'database', label: 'Database', type: 'database', icon: Database },
  ],
  categories: [
    {
      id: 'em-image-analysis',
      title: 'EM Image Analysis',
      description: 'Electronic Microscopy Image Analysis',
      icon: Microscope,
      items: [{ id: 'image-analysis', name: 'Image Analysis', description: 'Intelligent analysis of EM images.', icon: ScanSearch }],
    },
  ],
}

const ETA: ModuleDefinition = {
  id: 'eta',
  config: {
    name: 'ETA',
    description: 'Electrochemical Test Analysis',
    icon: Zap,
    themeColor: 'text-amber-500',
    stats: {
      running: 1,
      total: 450,
    },
  },
  tabs: [
    { id: 'group-1', label: 'Exp. Data Analysis', type: 'group', icon: Grid },
    { id: 'database', label: 'Database', type: 'database', icon: Database },
  ],
  categories: [
    {
      id: 'exp-data-analysis',
      title: 'Experimental Data Analysis',
      description: 'Automated interpretation and processing of test data.',
      icon: Activity,
      items: [
        { id: 'cycle', name: 'Cycle Analysis', description: 'Capacity retention and efficiency over cycles.', icon: Zap },
        { id: 'steady', name: 'Steady State Analysis', description: 'Equilibrium condition assessment.', icon: Equal },
        { id: 'transient', name: 'Transient Analysis', description: 'Pulse and step response analysis.', icon: Waves },
        { id: 'quasi', name: 'Quasi-steady State Analysis', description: 'Slow sweep voltammetry.', icon: Timer },
      ],
    },
  ],
}

const MODULE_REGISTRY: Record<ModuleId, ModuleDefinition> = {
  'uni-elf': UNI_ELF,
  'uni-aims': UNI_AIMS,
  eta: ETA,
}

export function isModuleId(value: string): value is ModuleId {
  return value === 'uni-elf' || value === 'uni-aims' || value === 'eta'
}

export function getModuleDefinition(moduleId: ModuleId): ModuleDefinition {
  return MODULE_REGISTRY[moduleId]
}
