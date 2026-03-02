import type { ModuleId, UnifiedTask } from './types'

type DemoSeedTask = Omit<UnifiedTask, 'source' | 'moduleId' | 'taskCategory' | 'appKey' | 'raw'>

const RAW_DEMO_TASKS: DemoSeedTask[] = [
  { id: 'TASK-2024-001', name: 'Electrolyte Optimization Batch #1', module: 'Uni-ELF', status: 'Running', createdAt: '2025-01-28 14:30', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-002', name: 'Cycle Life Analysis - Cell 402', module: 'ETA', status: 'Completed', createdAt: '2025-01-28 10:15', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-003', name: 'SEM Image Segmentation - Anode', module: 'Uni-AIMS', status: 'Waiting', createdAt: '2025-01-28 09:00', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-004', name: 'High Voltage Additive Screening', module: 'Uni-ELF', status: 'Failed', createdAt: '2025-01-27 16:45', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-005', name: 'P2D Simulation - Thermal Runaway', module: 'ETA', status: 'Completed', createdAt: '2025-01-27 14:20', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-006', name: 'Molecular Property Prediction (Batch 12)', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-27 09:30', creator: 'User', creatorName: 'Research Assistant' },
  { id: 'TASK-2024-007', name: 'Full Cell Diagnostics', module: 'ETA', status: 'Running', createdAt: '2025-01-26 15:10', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-008', name: 'Surface Reconstruction Analysis', module: 'Uni-AIMS', status: 'Completed', createdAt: '2025-01-26 11:20', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-009', name: 'Solvent Diffusion Simulation', module: 'Uni-ELF', status: 'Completed', createdAt: '2025-01-25 16:40', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-010', name: 'Impedance Spectroscopy Fitting', module: 'ETA', status: 'Waiting', createdAt: '2025-01-25 13:15', creator: 'User', creatorName: 'Research Assistant' },
  { id: 'TASK-2024-011', name: 'Novel Cathode Material Screening', module: 'Uni-ELF', status: 'Running', createdAt: '2025-01-25 09:00', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-012', name: 'Battery Safety Stress Test', module: 'ETA', status: 'Failed', createdAt: '2025-01-24 18:20', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-013', name: 'Graphene Anode Coating Analysis', module: 'Uni-AIMS', status: 'Completed', createdAt: '2025-01-24 14:10', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-014', name: 'Electrolyte Viscosity Prediction', module: 'Uni-ELF', status: 'Completed', createdAt: '2025-01-24 11:05', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-015', name: 'Charge/Discharge Rate Capability', module: 'ETA', status: 'Completed', createdAt: '2025-01-23 17:30', creator: 'User', creatorName: 'Research Assistant' },
  { id: 'TASK-2024-016', name: 'Transition Metal Dissolution', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-23 15:45', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-017', name: 'Solid Electrolyte Interface Formation', module: 'Uni-AIMS', status: 'Running', createdAt: '2025-01-23 12:20', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-018', name: 'Calendar Aging Prediction', module: 'ETA', status: 'Completed', createdAt: '2025-01-23 09:10', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-019', name: 'Binding Energy Calculation', module: 'Uni-ELF', status: 'Failed', createdAt: '2025-01-22 16:55', creator: 'User', creatorName: 'Research Assistant' },
  { id: 'TASK-2024-020', name: 'Lithium Plating Detection', module: 'ETA', status: 'Completed', createdAt: '2025-01-22 14:30', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-021', name: 'Redox Potential Simulation', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-22 10:15', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-022', name: 'CT Scan Defect Analysis', module: 'Uni-AIMS', status: 'Completed', createdAt: '2025-01-21 17:00', creator: 'User', creatorName: 'Dr. Chen' },
  { id: 'TASK-2024-023', name: 'Ionic Transport Mechanism', module: 'Uni-ELF', status: 'Running', createdAt: '2025-01-21 11:45', creator: 'Agent', creatorName: 'AI Copilot' },
  { id: 'TASK-2024-024', name: 'Thermal Stability Assessment', module: 'ETA', status: 'Completed', createdAt: '2025-01-20 15:30', creator: 'User', creatorName: 'Research Assistant' },
  { id: 'TASK-2024-025', name: 'Recycling Efficiency Model', module: 'Uni-ELF', status: 'Waiting', createdAt: '2025-01-20 09:20', creator: 'Agent', creatorName: 'AI Copilot' },
]

const MODULE_LABEL_TO_ID: Record<UnifiedTask['module'], ModuleId> = {
  'Uni-ELF': 'uni-elf',
  'ETA': 'eta',
  'Uni-AIMS': 'uni-aims',
}

export function getDemoTasks(moduleId: ModuleId | 'all'): UnifiedTask[] {
  return RAW_DEMO_TASKS
    .map((item) => ({
      ...item,
      id: `demo-${item.id}`,
      name: `Demo ${item.name}`,
      moduleId: MODULE_LABEL_TO_ID[item.module],
      taskCategory: 'demo',
      source: 'demo' as const,
    }))
    .filter((item) => moduleId === 'all' || MODULE_LABEL_TO_ID[item.module] === moduleId)
}
