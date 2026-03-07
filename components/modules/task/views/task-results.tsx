'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Download, Eye, FileText, Folder, ChevronRight, FolderOpen } from 'lucide-react'

import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { getUniElfTaskFileContent, getUniElfTaskFiles, getUniElfTaskFileDownloadUrl } from '@/lib/uni-elf/api'

interface TaskResultFile {
  path: string
  name: string
  is_dir?: boolean
  size?: number
  updated_at?: string
  file_type?: string
}

interface TaskResultsProps {
  taskId: string
  appKey?: string
  files: TaskResultFile[]
  workspacePath?: string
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

function filesSignature(items: TaskResultFile[]): string {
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

export function TaskResults({ taskId, appKey, files, workspacePath }: TaskResultsProps) {
  const [remoteTarget, setRemoteTarget] = useState('')
  const [resultFiles, setResultFiles] = useState<TaskResultFile[]>(files)
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null)
  const [previewText, setPreviewText] = useState('')
  const [previewImageUrl, setPreviewImageUrl] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const lastPreviewedPathRef = useRef<string | null>(null)
  const filesSignatureRef = useRef<string>(filesSignature(files))

  const numericTaskId = useMemo(() => Number(taskId), [taskId])
  const canLoadRemote = Boolean(appKey) && Number.isFinite(numericTaskId) && numericTaskId > 0
  const activeFile = useMemo(
    () => resultFiles.find((item) => item.path === activeFilePath) ?? null,
    [activeFilePath, resultFiles],
  )

  useEffect(() => {
    if (!canLoadRemote) {
      const nextSignature = filesSignature(files)
      if (filesSignatureRef.current !== nextSignature) {
        filesSignatureRef.current = nextSignature
        setResultFiles(files)
      }
      return
    }

    setLoadingFiles(true)
    void getUniElfTaskFiles(numericTaskId, remoteTarget)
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
        const nextSignature = filesSignature(items)
        if (filesSignatureRef.current !== nextSignature) {
          filesSignatureRef.current = nextSignature
          setResultFiles(items)
        }
      })
      .catch(() => {
        if (filesSignatureRef.current !== '[]') {
          filesSignatureRef.current = '[]'
          setResultFiles([])
        }
      })
      .finally(() => setLoadingFiles(false))
  }, [appKey, canLoadRemote, files, numericTaskId, remoteTarget])

  useEffect(() => {
    const hasCurrentSelection = activeFilePath && resultFiles.some((item) => item.path === activeFilePath)
    if (hasCurrentSelection) return
    const next = resultFiles.find((item) => !item.is_dir) ?? null
    setActiveFilePath(next?.path ?? null)
  }, [activeFilePath, resultFiles])

  useEffect(() => {
    if (!canLoadRemote || !activeFile || activeFile.is_dir) return
    if (lastPreviewedPathRef.current === activeFile.path) return

    lastPreviewedPathRef.current = activeFile.path
    setPreviewLoading(true)
    setPreviewError(null)
    setPreviewText('')
    setPreviewImageUrl('')
    const ext = activeFile.name.split('.').pop()?.toLowerCase() ?? ''

    if (IMAGE_EXTENSIONS.has(ext)) {
      setPreviewImageUrl(getUniElfTaskFileDownloadUrl(numericTaskId, activeFile.path))
      setPreviewLoading(false)
      return
    }

    void getUniElfTaskFileContent(numericTaskId, activeFile.path)
      .then((res) => {
        const text = String(((res.data as { text?: unknown } | undefined)?.text ?? ''))
        setPreviewText(text)
      })
      .catch((err) => {
        setPreviewError(err instanceof Error ? err.message : 'Preview unavailable')
      })
      .finally(() => setPreviewLoading(false))
  }, [activeFile, appKey, canLoadRemote, numericTaskId])

  const breadcrumb = useMemo(() => {
    const parts = remoteTarget.split('/').filter(Boolean)
    return ['results', ...parts]
  }, [remoteTarget])

  const openDownload = (file: TaskResultFile) => {
    if (file.is_dir || !canLoadRemote) return
    const url = getUniElfTaskFileDownloadUrl(numericTaskId, file.path)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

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
              <div className="grid [grid-template-columns:minmax(220px,1fr)_84px_128px_88px] gap-3 border-b border-border/50 px-4 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground/80">
                <div>Name</div>
                <div>Size</div>
                <div>Modified</div>
                <div>Actions</div>
              </div>

              <div className="max-h-[420px] overflow-x-auto overflow-y-auto">
                <div className="min-w-[620px]">
                  {loadingFiles ? (
                    <div className="p-4 text-sm text-muted-foreground">Loading files...</div>
                  ) : resultFiles.length === 0 ? (
                    <div className="p-4 text-sm text-muted-foreground">No result files available.</div>
                  ) : (
                    resultFiles.map((file) => (
                      <div
                        key={file.path}
                        className={`grid [grid-template-columns:minmax(220px,1fr)_84px_128px_88px] items-center gap-3 border-b border-border/40 px-4 py-2.5 text-sm transition-colors last:border-b-0 ${
                          activeFilePath === file.path
                            ? 'bg-blue-50/85 ring-1 ring-inset ring-blue-200/80'
                            : 'hover:bg-blue-50/55'
                        }`}
                      >
                        <button
                          className="flex min-h-[26px] cursor-pointer items-center gap-2 truncate text-left"
                          onClick={() => (file.is_dir ? setRemoteTarget(toRemoteTarget(file.path, workspacePath)) : setActiveFilePath(file.path))}
                          type="button"
                          title={file.name}
                        >
                          {file.is_dir ? (
                            <Folder className="h-4 w-4 text-amber-500/90" />
                          ) : (
                            <FileText className="h-4 w-4 text-blue-500/80" />
                          )}
                          <span className="truncate">{file.name}</span>
                        </button>
                        <div className="font-mono tabular-nums text-muted-foreground">{humanSize(file.size)}</div>
                        <div className="truncate font-mono tabular-nums text-muted-foreground">{file.updated_at || '-'}</div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 cursor-pointer rounded-full text-muted-foreground hover:bg-blue-100/80 hover:text-blue-800 focus-visible:border-border"
                            onClick={() => (file.is_dir ? setRemoteTarget(toRemoteTarget(file.path, workspacePath)) : openDownload(file))}
                          >
                            {file.is_dir ? <FolderOpen className="h-4 w-4" /> : <Download className="h-4 w-4" />}
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 cursor-pointer rounded-full text-muted-foreground hover:bg-blue-100/80 hover:text-blue-800 focus-visible:border-border"
                            onClick={() => setActiveFilePath(file.path)}
                            disabled={Boolean(file.is_dir) || !canLoadRemote}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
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
              <ScrollArea className="h-[340px]">
                <div className="p-4 pt-3">
                  {previewLoading ? <div className="text-sm text-muted-foreground">Loading preview...</div> : null}
                  {!previewLoading && previewError ? <div className="text-sm text-red-500">{previewError}</div> : null}
                  {!previewLoading && !previewError && !activeFile ? (
                    <div className="text-sm text-muted-foreground">Select a file to preview.</div>
                  ) : null}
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
              </div>
            </div>
          </div>
        </Card>
      </motion.div>
    </motion.div>
  )
}
