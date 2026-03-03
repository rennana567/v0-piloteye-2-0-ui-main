import React from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Download, FileText, Folder } from 'lucide-react'
import { motion } from 'framer-motion'
import { getDoeTaskFileDownloadUrl } from '@/lib/doe/api'

function humanSize(size?: number): string {
  if (!size || !Number.isFinite(size)) return '-'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  if (size < 1024 * 1024 * 1024) return `${(size / 1024 / 1024).toFixed(1)} MB`
  return `${(size / 1024 / 1024 / 1024).toFixed(1)} GB`
}

interface TaskResultsProps {
  taskId: string
  appKey?: string
  files: Array<{ path: string; name: string; is_dir?: boolean; size?: number; updated_at?: string; file_type?: string }>
}

export function TaskResults({ taskId, appKey, files }: TaskResultsProps) {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  }

  const item = {
    hidden: { opacity: 0, y: 15 },
    show: { opacity: 1, y: 0 },
  }

  const openDownload = (path: string, isDir?: boolean) => {
    if (isDir) return
    if (!appKey) return
    const url = getDoeTaskFileDownloadUrl(appKey, Number(taskId), path)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <motion.div className="space-y-8 pb-12" variants={container} initial="hidden" animate="show">
      <motion.div variants={item}>
        <Card className="bg-white border-zinc-200 flex flex-col overflow-hidden">
          <div className="p-6 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/50">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600">
                <FileText className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-display font-bold text-lg">Generated Output Files</h3>
                <p className="text-xs text-muted-foreground mt-0.5">{files.length} files</p>
              </div>
            </div>
          </div>

          <div className="divide-y divide-zinc-100">
            {files.length === 0 ? (
              <div className="p-6 text-sm text-muted-foreground">No output files available.</div>
            ) : (
              files.map((file, i) => (
                <div key={`${file.path}-${i}`} className="flex items-center justify-between p-5 hover:bg-zinc-50 transition-colors group border-l-2 border-transparent hover:border-primary/50">
                  <div className="min-w-0">
                    <div className="font-semibold text-sm text-foreground/90 group-hover:text-primary transition-colors truncate flex items-center gap-2">
                      {file.is_dir ? <Folder className="h-4 w-4 text-amber-400 shrink-0" /> : <FileText className="h-4 w-4 text-primary/70 shrink-0" />}
                      <span className="truncate">{file.name}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5">
                      <span className="font-mono">{humanSize(file.size)}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-200" />
                      <span>{file.file_type || 'unknown'}</span>
                      <span className="w-1 h-1 rounded-full bg-zinc-200" />
                      <span>{file.updated_at || '-'}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-9 w-9 border-zinc-200 hover:bg-zinc-100"
                      onClick={() => openDownload(file.path, file.is_dir)}
                      disabled={Boolean(file.is_dir)}
                    >
                      <Download className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </motion.div>
    </motion.div>
  )
}
