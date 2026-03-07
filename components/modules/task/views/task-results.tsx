'use client'

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

import { TaskFilePreview, TaskFileTable } from '../file-browser/file-browser-content'
import { toRemoteTarget, type TaskFileItem } from '../file-browser/shared'
import { useTaskFileBrowser } from '../file-browser/use-task-file-browser'

interface TaskResultsProps {
  taskId: string
  appKey?: string
  files: TaskFileItem[]
  workspacePath?: string
}

export function TaskResults({ taskId, appKey, files, workspacePath }: TaskResultsProps) {
  const {
    remoteTarget,
    setRemoteTarget,
    files: resultFiles,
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
    initialFiles: files,
  })

  const breadcrumb = useMemo(() => {
    const parts = remoteTarget.split('/').filter(Boolean)
    return ['results', ...parts]
  }, [remoteTarget])

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  }

  const item = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 },
  }

  const previewableCount = useMemo(
    () => resultFiles.filter((file) => !file.is_dir).length,
    [resultFiles],
  )

  return (
    <motion.div className="space-y-4 pb-10" variants={container} initial="hidden" animate="show">
      <motion.div variants={item}>
        <Card className="overflow-hidden border-border/60 bg-background/70 shadow-[0_18px_45px_-30px_rgba(15,23,42,0.28)] backdrop-blur-sm">
          <div className="space-y-4 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="rounded-full border border-blue-200/80 bg-blue-50/90 px-4 py-2 shadow-[0_10px_24px_-22px_rgba(37,99,235,0.65)]">
                <div className="flex flex-wrap items-center gap-1 text-sm font-mono text-blue-700">
                  {breadcrumb.map((part, idx) => (
                    <button
                      key={`${part}-${idx}`}
                      className="inline-flex cursor-pointer items-center gap-1 transition-colors hover:text-blue-900"
                      onClick={() => setRemoteTarget(breadcrumb.slice(1, idx + 1).join('/'))}
                      type="button"
                      disabled={!canLoadRemote}
                    >
                      {idx > 0 ? <ChevronRight className="h-3 w-3" /> : null}
                      <span>{part}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 px-1 text-[11px] font-medium uppercase tracking-[0.18em] text-blue-700/85">
              <span>{resultFiles.length} entries</span>
              <span className="h-1 w-1 rounded-full bg-blue-300" />
              <span>{previewableCount} previewable</span>
            </div>

            <div className="overflow-hidden rounded-2xl border border-border/60 bg-background/90">
              <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
                <div className="min-w-[620px]">
                  <TaskFileTable
                    variant="results"
                    files={resultFiles}
                    activeFilePath={activeFilePath}
                    loadingFiles={loadingFiles}
                    canLoadRemote={canLoadRemote}
                    onOpenPath={(file) => (file.is_dir ? setRemoteTarget(toRemoteTarget(file.path, workspacePath)) : setActiveFilePath(file.path))}
                    onDownload={(file) => (file.is_dir ? setRemoteTarget(toRemoteTarget(file.path, workspacePath)) : openDownload(file))}
                    onPreview={(file) => setActiveFilePath(file.path)}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="px-1">
                <div className="inline-flex rounded-full border border-blue-200/80 bg-blue-50/90 px-4 py-2 shadow-[0_10px_24px_-22px_rgba(37,99,235,0.65)]">
                  <h4 className="text-sm font-medium tracking-[0.08em] text-blue-700">preview</h4>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border/60 bg-background/90">
                <TaskFilePreview
                  activeFile={activeFile}
                  previewLoading={previewLoading}
                  previewError={previewError}
                  previewImageUrl={previewImageUrl}
                  previewText={previewText}
                  emptyText="Select a file to preview."
                  className="h-[340px]"
                />
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  )
}
