'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import {
  getUniElfTaskArtifactContent,
  getUniElfTaskArtifactDownloadUrl,
  getUniElfTaskArtifacts,
} from '@/lib/uni-elf'

import { filesSignature, IMAGE_EXTENSIONS, mapTaskFileItems, type TaskFileItem } from './shared'

interface UseTaskFileBrowserOptions {
  appKey?: string
  taskId?: string
  workspacePath?: string
  initialFiles?: TaskFileItem[]
}

export function useTaskFileBrowser({
  appKey,
  taskId,
  workspacePath,
  initialFiles = [],
}: UseTaskFileBrowserOptions) {
  const [remoteTarget, setRemoteTarget] = useState('')
  const [files, setFiles] = useState<TaskFileItem[]>(initialFiles)
  const [loadingFiles, setLoadingFiles] = useState(false)
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null)
  const [previewText, setPreviewText] = useState('')
  const [previewImageUrl, setPreviewImageUrl] = useState('')
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const filesSignatureRef = useRef<string>(filesSignature(initialFiles))
  const lastPreviewedPathRef = useRef<string | null>(null)

  const numericTaskId = useMemo(() => Number(taskId), [taskId])
  const canLoadRemote = Boolean(appKey) && Number.isFinite(numericTaskId) && numericTaskId > 0
  const activeFile = useMemo(
    () => files.find((item) => item.path === activeFilePath) ?? null,
    [activeFilePath, files],
  )

  useEffect(() => {
    if (!canLoadRemote) {
      const nextSignature = filesSignature(initialFiles)
      if (filesSignatureRef.current !== nextSignature) {
        filesSignatureRef.current = nextSignature
        setFiles(initialFiles)
      }
      return
    }

    setLoadingFiles(true)
    void getUniElfTaskArtifacts(numericTaskId, remoteTarget)
      .then((res) => {
        const items = mapTaskFileItems(((res.data as { items?: Array<Record<string, unknown>> } | undefined)?.items ?? []))
        const nextSignature = filesSignature(items)
        if (filesSignatureRef.current !== nextSignature) {
          filesSignatureRef.current = nextSignature
          setFiles(items)
        }
      })
      .catch(() => {
        if (filesSignatureRef.current !== '[]') {
          filesSignatureRef.current = '[]'
          setFiles([])
        }
      })
      .finally(() => setLoadingFiles(false))
  }, [appKey, canLoadRemote, initialFiles, numericTaskId, remoteTarget])

  useEffect(() => {
    const hasCurrentSelection = activeFilePath && files.some((item) => item.path === activeFilePath)
    if (hasCurrentSelection) return
    const next = files.find((item) => !item.is_dir) ?? null
    setActiveFilePath(next?.path ?? null)
  }, [activeFilePath, files])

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
      setPreviewImageUrl(getUniElfTaskArtifactDownloadUrl(numericTaskId, activeFile.path))
      setPreviewLoading(false)
      return
    }

    void getUniElfTaskArtifactContent(numericTaskId, activeFile.path)
      .then((res) => {
        const text = String(((res.data as { text?: unknown } | undefined)?.text ?? ''))
        setPreviewText(text)
      })
      .catch((err) => {
        setPreviewError(err instanceof Error ? err.message : 'Preview unavailable')
      })
      .finally(() => setPreviewLoading(false))
  }, [activeFile, canLoadRemote, numericTaskId])

  const openDownload = (file: TaskFileItem) => {
    if (file.is_dir || !canLoadRemote) return
    const url = getUniElfTaskArtifactDownloadUrl(numericTaskId, file.path)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return {
    remoteTarget,
    setRemoteTarget,
    workspacePath,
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
  }
}
