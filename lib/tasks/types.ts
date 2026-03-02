export type TaskStatus = 'Running' | 'Completed' | 'Failed' | 'Waiting'
export type ModuleType = 'Uni-ELF' | 'ETA' | 'Uni-AIMS'
export type ModuleId = 'uni-elf' | 'eta' | 'uni-aims'
export type TaskCategory = string

export type TaskCreator = 'Agent' | 'User'

export interface UnifiedTask {
  id: string
  name: string
  module: ModuleType
  moduleId: ModuleId
  taskCategory: TaskCategory
  appKey?: string
  status: TaskStatus
  createdAt: string
  creator: TaskCreator
  creatorName: string
  source: 'demo' | 'doe'
  raw?: Record<string, unknown>
}

export interface UnifiedTaskDetail extends UnifiedTask {
  duration?: string
  startedAt?: string
  progress?: number
  type?: string
  params?: Array<{ label: string; value: string }>
}
