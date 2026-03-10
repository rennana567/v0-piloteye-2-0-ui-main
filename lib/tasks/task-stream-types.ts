export interface TaskSnapshotTask {
  id: number | string
  appKey?: string
  moduleId?: string
  name?: string
  status?: string
  creatorName?: string
  createdAt?: string
  startedAt?: string
  duration?: string
  progress?: number
  workspacePath?: string
}

export interface TaskSnapshotStep {
  key: string
  label: string
  status: 'completed' | 'running' | 'pending' | 'failed'
}

export interface TaskSnapshotLogState {
  text: string
  cursor?: string
  truncated?: boolean
}

export interface TaskSnapshotFile {
  path: string
  name: string
  is_dir?: boolean
  size?: number
  updated_at?: string
  file_type?: string
}

export interface TaskSnapshotData {
  task: TaskSnapshotTask
  steps: TaskSnapshotStep[]
  logs: TaskSnapshotLogState
  files: TaskSnapshotFile[]
}

export interface TaskSnapshotResponse {
  code: number
  data: TaskSnapshotData
}

export type TaskStreamEvent =
  | { type: 'task.snapshot'; data: TaskSnapshotData }
  | { type: 'task.status.changed'; data: TaskSnapshotTask }
  | { type: 'task.steps.changed'; data: { items: TaskSnapshotStep[] } }
  | { type: 'task.logs.delta'; data: { append: string; cursor?: string; truncated?: boolean } }
  | { type: 'task.files.changed'; data: { items: TaskSnapshotFile[] } }
  | { type: 'task.keepalive'; data: { ts: string } }
  | { type: 'task.error'; data: { message: string; failures?: number } }
