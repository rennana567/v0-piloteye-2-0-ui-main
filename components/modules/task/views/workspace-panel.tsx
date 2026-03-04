import { useEffect, useMemo, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Download, Eye, FileText, Folder, ChevronRight, FolderOpen } from 'lucide-react'
import { getDoeTaskFileContent, getDoeTaskFiles, getDoeTaskFileDownloadUrl } from '@/lib/doe/api'

interface WorkspaceFileItem {
  path: string
  name: string
  is_dir?: boolean
  size?: number
  updated_at?: string
  file_type?: string
}

interface WorkspacePanelProps {
  appKey?: string
  taskId?: string
  workspacePath?: string
  initialFiles?: WorkspaceFileItem[]
}

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp', 'svg'])

function humanSize(size?: number): string {
  if (!size || !Number.isFinite(size)) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(1)} GB`
}

function normalizePath(path: string): string {
  return path.replace(/^\/+|\/+$/g, '')
}

function toRemoteTarget(path: string, workspacePath?: string): string {
  const abs = normalizePath(path)
  const work = normalizePath(String(workspacePath ?? ''))
  if (!work) return abs
  if (abs === work) return ''
  if (abs.startsWith(`${work}/`)) return abs.slice(work.length + 1)
  return abs
}

export function WorkspacePanel({ appKey, taskId, workspacePath, initialFiles = [] }: WorkspacePanelProps) {
  const [remoteTarget, setRemoteTarget] = useState('')
  const [files, setFiles] = useState<WorkspaceFileItem[]>(initialFiles)
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [activeFile, setActiveFile] = useState<WorkspaceFileItem | null>(null)
  const [previewText, setPreviewText] = useState('')
  const [previewImageUrl, setPreviewImageUrl] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)

  const numericTaskId = useMemo(() => Number(taskId), [taskId])
  const canLoad = Boolean(appKey) && Number.isFinite(numericTaskId) && numericTaskId > 0
  const activePath = activeFile?.path ?? ''

  useEffect(() => {
    if (!canLoad) return
    setLoadingFiles(true)
    void getDoeTaskFiles(String(appKey), numericTaskId, remoteTarget)
      .then((res) => {
        const items = ((res.data as { items?: Array<Record<string, unknown>> } | undefined)?.items ?? [])
          .map((item) => ({
            path: String(item.path ?? ''),
            name: String(item.name ?? ''),
            is_dir: typeof item.is_dir === 'boolean' ? item.is_dir : false,
            size: typeof item.size === 'number' ? item.size : undefined,
            updated_at: typeof item.updated_at === 'string' ? item.updated_at : undefined,
            file_type: typeof item.file_type === 'string' ? item.file_type : undefined,
          }))
          .filter((item) => item.path.length > 0)
        setFiles(items)
      })
      .catch(() => {
        setFiles([])
      })
      .finally(() => setLoadingFiles(false))
  }, [appKey, canLoad, numericTaskId, remoteTarget])

  useEffect(() => {
    const next = files.find((item) => !item.is_dir) ?? null
    setActiveFile(next)
    setPreviewText('')
    setPreviewError(null)
  }, [files])

  useEffect(() => {
    if (!canLoad || !activeFile || activeFile.is_dir) return
    setPreviewLoading(true)
    setPreviewError(null)
    setPreviewText('')
    setPreviewImageUrl('')
    const ext = activeFile.name.split('.').pop()?.toLowerCase() ?? ''
    if (IMAGE_EXTENSIONS.has(ext)) {
      setPreviewImageUrl(getDoeTaskFileDownloadUrl(String(appKey), numericTaskId, activeFile.path))
      setPreviewLoading(false)
      return
    }
    void getDoeTaskFileContent(String(appKey), numericTaskId, activeFile.path)
      .then((res) => {
        const text = String(((res.data as { text?: unknown } | undefined)?.text ?? ''))
        setPreviewText(text)
      })
      .catch((err) => {
        setPreviewError(err instanceof Error ? err.message : 'Preview unavailable')
      })
      .finally(() => setPreviewLoading(false))
  }, [activeFile, appKey, canLoad, numericTaskId])

  const breadcrumb = useMemo(() => {
    const parts = remoteTarget.split('/').filter(Boolean)
    return ['/data', ...parts]
  }, [remoteTarget])

  const goBreadcrumb = (index: number) => {
    if (index <= 0) {
      setRemoteTarget('')
      return
    }
    const parts = remoteTarget.split('/').filter(Boolean)
    setRemoteTarget(parts.slice(0, index).join('/'))
  }

  const openDownload = (file: WorkspaceFileItem) => {
    if (file.is_dir || !canLoad) return
    const url = getDoeTaskFileDownloadUrl(String(appKey), numericTaskId, file.path)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const enterDir = (file: WorkspaceFileItem) => {
    if (!file.is_dir) return
    setRemoteTarget(toRemoteTarget(file.path, workspacePath))
  }

  const openProjectDisk = () => {
    if (typeof window === 'undefined' || !workspacePath) return
    window.open(`https://bohrium.dp.tech/files?path=${encodeURIComponent(workspacePath)}`, '_blank', 'noopener,noreferrer')
  }

  return (
    <Card className="bg-background/20 backdrop-blur-md border-white/10 overflow-hidden">
      <div className="px-6 pt-5 pb-3 border-b border-white/10">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-bold text-2xl tracking-tight">Workspace</h3>
          <button
            type="button"
            onClick={openProjectDisk}
            className="text-sm text-primary hover:underline disabled:text-muted-foreground disabled:no-underline cursor-pointer"
            disabled={!workspacePath}
          >
            View in Project Disk
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1 text-sm text-muted-foreground font-mono">
          {breadcrumb.map((part, idx) => (
            <button
              key={`${part}-${idx}`}
              className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer"
              onClick={() => goBreadcrumb(idx)}
              type="button"
            >
              {idx > 0 ? <ChevronRight className="h-3 w-3" /> : null}
              <span>{part}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-4 p-4">
        <div className="border rounded-xl bg-background/60 overflow-hidden min-h-[420px]">
          <div className="grid [grid-template-columns:minmax(220px,1fr)_96px_128px_96px] gap-3 px-4 py-3 text-sm font-semibold text-muted-foreground border-b bg-muted/30">
            <div>Name</div>
            <div>Size</div>
            <div>Modified</div>
            <div>Actions</div>
          </div>
          <div className="overflow-x-auto">
            <div className="min-w-[620px]">
              <ScrollArea className="h-[380px]" style={{ scrollbarGutter: 'stable' }}>
                {loadingFiles ? (
                  <div className="p-4 text-sm text-muted-foreground">Loading files...</div>
                ) : files.length === 0 ? (
                  <div className="p-4 text-sm text-muted-foreground">No files found in this directory.</div>
                ) : (
                  files.map((file) => (
                    <div
                      key={file.path}
                      className={`grid [grid-template-columns:minmax(220px,1fr)_96px_128px_96px] gap-3 items-center px-4 py-2.5 text-sm border-b last:border-b-0 transition-colors ${
                        activePath === file.path ? 'bg-muted/50' : 'hover:bg-muted/35'
                      }`}
                    >
                      <button
                        className="flex items-center gap-2 text-left truncate cursor-pointer min-h-[26px]"
                        onClick={() => (file.is_dir ? enterDir(file) : setActiveFile(file))}
                        type="button"
                        title={file.name}
                      >
                        {file.is_dir ? <Folder className="h-4 w-4 text-amber-400" /> : <FileText className="h-4 w-4 text-primary/80" />}
                        <span className="truncate">{file.name}</span>
                      </button>
                      <div className="text-muted-foreground font-mono tabular-nums">{humanSize(file.size)}</div>
                      <div className="text-muted-foreground truncate font-mono tabular-nums">{file.updated_at || '-'}</div>
                      <div className="flex justify-start gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 cursor-pointer border border-transparent hover:border-border focus-visible:border-border"
                          onClick={() => (file.is_dir ? enterDir(file) : openDownload(file))}
                        >
                          {file.is_dir ? <FolderOpen className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 cursor-pointer border border-transparent hover:border-border focus-visible:border-border"
                          onClick={() => setActiveFile(file)}
                          disabled={Boolean(file.is_dir)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </ScrollArea>
            </div>
          </div>
        </div>
        <div className="border rounded-xl bg-background/60 p-4 min-h-[280px]">
          <div className="font-display font-semibold text-xl mb-3">Preview</div>
          <ScrollArea className="h-[300px] rounded-lg bg-muted/40 p-4" style={{ scrollbarGutter: 'stable' }}>
            {previewLoading ? <div className="text-sm text-muted-foreground">Loading preview...</div> : null}
            {!previewLoading && previewError ? <div className="text-sm text-red-500">{previewError}</div> : null}
            {!previewLoading && !previewError && !activeFile ? (
              <div className="text-sm text-muted-foreground">Select a file from the left panel to preview.</div>
            ) : null}
            {!previewLoading && !previewError && Boolean(previewImageUrl) ? (
              <img
                src={previewImageUrl}
                alt={activeFile?.name ?? 'preview'}
                className="max-w-full h-auto rounded-md border border-white/10"
              />
            ) : null}
            {!previewLoading && !previewError && activeFile && (
              !previewImageUrl ? <pre className="text-sm whitespace-pre-wrap break-words">{previewText || 'No preview content.'}</pre> : null
            )}
          </ScrollArea>
        </div>
      </div>
    </Card>
  )
}
