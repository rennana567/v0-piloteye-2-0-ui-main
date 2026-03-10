import type { TaskSnapshotData, TaskStreamEvent } from './task-stream-types'

export interface TaskStreamState {
  snapshot: TaskSnapshotData | null
  connected: boolean
  degraded: boolean
  lastError: string | null
}

export function createTaskStreamState(): TaskStreamState {
  return {
    snapshot: null,
    connected: false,
    degraded: false,
    lastError: null,
  }
}

export function applyTaskStreamEvent(state: TaskStreamState, event: TaskStreamEvent): TaskStreamState {
  if (event.type === 'task.snapshot') {
    return {
      ...state,
      connected: true,
      degraded: false,
      lastError: null,
      snapshot: event.data,
    }
  }

  if (event.type === 'task.keepalive') {
    return {
      ...state,
      connected: true,
    }
  }

  if (event.type === 'task.error') {
    return {
      ...state,
      connected: false,
      degraded: true,
      lastError: event.data.message,
    }
  }

  if (!state.snapshot) return state

  if (event.type === 'task.status.changed') {
    return {
      ...state,
      connected: true,
      snapshot: {
        ...state.snapshot,
        task: {
          ...state.snapshot.task,
          ...event.data,
        },
      },
    }
  }

  if (event.type === 'task.steps.changed') {
    return {
      ...state,
      connected: true,
      snapshot: {
        ...state.snapshot,
        steps: event.data.items,
      },
    }
  }

  if (event.type === 'task.logs.delta') {
    return {
      ...state,
      connected: true,
      snapshot: {
        ...state.snapshot,
        logs: {
          text: `${state.snapshot.logs.text}${event.data.append}`,
          cursor: event.data.cursor,
          truncated: event.data.truncated,
        },
      },
    }
  }

  if (event.type === 'task.files.changed') {
    return {
      ...state,
      connected: true,
      snapshot: {
        ...state.snapshot,
        files: event.data.items,
      },
    }
  }

  return state
}
