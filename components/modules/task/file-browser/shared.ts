export interface TaskFileItem {
  path: string
  name: string
  is_dir?: boolean
  size?: number
  updated_at?: string
  file_type?: string
}

export const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'])

export function humanSize(size?: number): string {
  if (!size || !Number.isFinite(size)) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(1)} GB`
}

export function normalizePath(path: string): string {
  return path.replace(/^\/+|\/+$/g, '')
}

export function toRemoteTarget(path: string, workspacePath?: string): string {
  const abs = normalizePath(path)
  const work = normalizePath(String(workspacePath ?? ''))
  if (!work) return abs
  if (abs === work) return ''
  if (abs.startsWith(`${work}/`)) return abs.slice(work.length + 1)
  return abs
}

export function filesSignature(items: TaskFileItem[]): string {
  return JSON.stringify(
    items.map((item) => ({
      path: item.path,
      name: item.name,
      is_dir: Boolean(item.is_dir),
      size: item.size ?? null,
      updated_at: item.updated_at ?? '',
      file_type: item.file_type ?? '',
    })),
  )
}

export function mapTaskFileItems(items: Array<Record<string, unknown>>): TaskFileItem[] {
  return items
    .map((item) => ({
      path: String(item.path ?? ''),
      name: String(item.name ?? ''),
      is_dir: typeof item.is_dir === 'boolean' ? item.is_dir : false,
      size: typeof item.size === 'number' ? item.size : undefined,
      updated_at: typeof item.updated_at === 'string' ? item.updated_at : undefined,
      file_type: typeof item.file_type === 'string' ? item.file_type : undefined,
    }))
    .filter((item) => item.path.length > 0)
}
