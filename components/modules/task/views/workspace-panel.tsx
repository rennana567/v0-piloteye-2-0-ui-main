import { useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { ChevronRight } from 'lucide-react'

import { TaskFilePreview, TaskFileTable } from '../file-browser/file-browser-content'
import { toRemoteTarget, type TaskFileItem } from '../file-browser/shared'
import { useTaskFileBrowser } from '../file-browser/use-task-file-browser'

interface WorkspacePanelProps {
  appKey?: string
  taskId?: string
  workspacePath?: string
  initialFiles?: TaskFileItem[]
}

export function WorkspacePanel({ appKey, taskId, workspacePath, initialFiles = [] }: WorkspacePanelProps) {
  const {
    remoteTarget,
    setRemoteTarget,
    files,
    loadingFiles,
    activeFilePath,
    setActiveFilePath,
    activeFile,
    previewText,
    previewImageUrl,
    previewLoading,
    previewError,
    canLoadRemote,
    openDownload,
  } = useTaskFileBrowser({
    appKey,
    taskId,
    workspacePath,
    initialFiles,
  })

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

  const enterDir = (file: TaskFileItem) => {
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
          <div className="overflow-x-auto">
            <div className="min-w-[620px]">
              <TaskFileTable
                variant="workspace"
                files={files}
                activeFilePath={activeFilePath}
                loadingFiles={loadingFiles}
                canLoadRemote={canLoadRemote}
                onOpenPath={(file) => (file.is_dir ? enterDir(file) : setActiveFilePath(file.path))}
                onDownload={(file) => (file.is_dir ? enterDir(file) : openDownload(file))}
                onPreview={(file) => setActiveFilePath(file.path)}
              />
            </div>
          </div>
        </div>
        <div className="border rounded-xl bg-background/60 p-4 min-h-[280px]">
          <div className="font-display font-semibold text-xl mb-3">Preview</div>
          <TaskFilePreview
            activeFile={activeFile}
            previewLoading={previewLoading}
            previewError={previewError}
            previewImageUrl={previewImageUrl}
            previewText={previewText}
            emptyText="Select a file from the left panel to preview."
            className="h-[300px] rounded-lg bg-muted/40 p-0"
          />
        </div>
      </div>
    </Card>
  )
}
