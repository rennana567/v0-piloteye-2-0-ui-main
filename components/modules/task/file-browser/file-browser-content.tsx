'use client'

import { Download, Eye, FileText, Folder, FolderOpen } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'

import { humanSize, type TaskFileItem } from './shared'

interface TaskFileTableProps {
  variant: 'workspace' | 'results'
  files: TaskFileItem[]
  activeFilePath: string | null
  loadingFiles: boolean
  canLoadRemote: boolean
  onOpenPath: (file: TaskFileItem) => void
  onDownload: (file: TaskFileItem) => void
  onPreview: (file: TaskFileItem) => void
}

export function TaskFileTable({
  variant,
  files,
  activeFilePath,
  loadingFiles,
  canLoadRemote,
  onOpenPath,
  onDownload,
  onPreview,
}: TaskFileTableProps) {
  const tableClass =
    variant === 'workspace'
      ? '[grid-template-columns:minmax(220px,1fr)_96px_128px_96px]'
      : '[grid-template-columns:minmax(220px,1fr)_84px_128px_88px]'
  const rowBaseClass =
    variant === 'workspace'
      ? 'gap-3 items-center px-4 py-2.5 text-sm border-b last:border-b-0 transition-colors'
      : 'items-center gap-3 border-b border-border/40 px-4 py-2.5 text-sm transition-colors last:border-b-0'
  const activeClass = variant === 'workspace' ? 'bg-muted/50' : 'bg-blue-50/85 ring-1 ring-inset ring-blue-200/80'
  const hoverClass = variant === 'workspace' ? 'hover:bg-muted/35' : 'hover:bg-blue-50/55'
  const buttonClass =
    variant === 'workspace'
      ? 'h-7 w-7 cursor-pointer border border-transparent hover:border-border focus-visible:border-border'
      : 'h-7 w-7 cursor-pointer rounded-full text-muted-foreground hover:bg-blue-100/80 hover:text-blue-800 focus-visible:border-border'
  const fileIconClass = variant === 'workspace' ? 'text-primary/80' : 'text-blue-500/80'
  const dirIconClass = variant === 'workspace' ? 'text-amber-400' : 'text-amber-500/90'
  const emptyText = variant === 'workspace' ? 'No files found in this directory.' : 'No result files available.'

  return (
    <>
      <div className={`grid ${tableClass} gap-3 border-b px-4 py-3 text-sm font-semibold text-muted-foreground ${variant === 'workspace' ? 'bg-muted/30' : 'border-border/50 bg-background/90 text-[11px] uppercase tracking-[0.18em] text-muted-foreground/80'}`}>
        <div>Name</div>
        <div>Size</div>
        <div>Modified</div>
        <div>Actions</div>
      </div>
      {loadingFiles ? (
        <div className="p-4 text-sm text-muted-foreground">Loading files...</div>
      ) : files.length === 0 ? (
        <div className="p-4 text-sm text-muted-foreground">{emptyText}</div>
      ) : (
        files.map((file) => (
          <div
            key={file.path}
            className={`grid ${tableClass} ${rowBaseClass} ${activeFilePath === file.path ? activeClass : hoverClass}`}
          >
            <button
              className="flex min-h-[26px] items-center gap-2 truncate text-left cursor-pointer"
              onClick={() => onOpenPath(file)}
              type="button"
              title={file.name}
            >
              {file.is_dir ? <Folder className={`h-4 w-4 ${dirIconClass}`} /> : <FileText className={`h-4 w-4 ${fileIconClass}`} />}
              <span className="truncate">{file.name}</span>
            </button>
            <div className="truncate font-mono tabular-nums text-muted-foreground">{humanSize(file.size)}</div>
            <div className="truncate font-mono tabular-nums text-muted-foreground">{file.updated_at || '-'}</div>
            <div className="flex gap-1">
              <Button variant="ghost" size="icon" className={buttonClass} onClick={() => onDownload(file)}>
                {file.is_dir ? <FolderOpen className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={buttonClass}
                onClick={() => onPreview(file)}
                disabled={Boolean(file.is_dir) || !canLoadRemote}
              >
                <Eye className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))
      )}
    </>
  )
}

interface TaskFilePreviewProps {
  activeFile: TaskFileItem | null
  previewLoading: boolean
  previewError: string | null
  previewImageUrl: string
  previewText: string
  emptyText: string
  className?: string
}

export function TaskFilePreview({
  activeFile,
  previewLoading,
  previewError,
  previewImageUrl,
  previewText,
  emptyText,
  className,
}: TaskFilePreviewProps) {
  return (
    <ScrollArea className={className}>
      <div className="p-4 pt-3">
        {previewLoading ? <div className="text-sm text-muted-foreground">Loading preview...</div> : null}
        {!previewLoading && previewError ? <div className="text-sm text-red-500">{previewError}</div> : null}
        {!previewLoading && !previewError && !activeFile ? <div className="text-sm text-muted-foreground">{emptyText}</div> : null}
        {!previewLoading && !previewError && Boolean(previewImageUrl) ? (
          <img
            src={previewImageUrl}
            alt={activeFile?.name ?? 'preview'}
            className="h-auto max-w-full rounded-md border border-border/60"
          />
        ) : null}
        {!previewLoading && !previewError && activeFile && !previewImageUrl ? (
          <pre className="whitespace-pre-wrap break-words text-sm leading-6">{previewText || 'No preview content.'}</pre>
        ) : null}
      </div>
    </ScrollArea>
  )
}
