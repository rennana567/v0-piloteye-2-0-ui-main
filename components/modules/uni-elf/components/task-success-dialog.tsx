'use client'

import { useTranslations } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

interface TaskSuccessDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  taskId: number | null
  moduleId?: string
}

export function TaskSuccessDialog({ open, onOpenChange, taskId, moduleId = 'uni-elf' }: TaskSuccessDialogProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const tab = searchParams.get('tab') || 'group-1'
  const view = searchParams.get('view') || 'monitor'
  const t = useTranslations('panelShared')

  const handleViewDetails = () => {
    if (!taskId) return
    const query = new URLSearchParams({ src: 'apps', m: moduleId, t: tab })
    if (view) {
      query.set('v', view)
    }
    router.push(`/dashboard/tasks/${encodeURIComponent(taskId)}?${query.toString()}`)
    onOpenChange(false)
  }

  const handleReturn = () => {
    onOpenChange(false)
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="top-[38%] max-w-[560px] translate-y-[-38%] rounded-[28px] border border-slate-200 bg-white p-0 shadow-[0_24px_80px_rgba(15,23,42,0.18)]">
        <AlertDialogHeader className="px-7 pt-7 pb-5">
          <div className="flex items-start gap-4">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-green-100">
              <CheckCircle2 className="h-4.5 w-4.5 text-green-600" />
            </div>
            <div className="flex-1 space-y-3">
              <AlertDialogTitle className="text-[20px] font-semibold leading-8 text-slate-950">
                {t('taskSubmitSuccess')}
              </AlertDialogTitle>
              <AlertDialogDescription className="max-w-[440px] text-[15px] leading-8 text-slate-600">
                {t('taskSubmitSuccessDesc')}
              </AlertDialogDescription>
            </div>
          </div>
        </AlertDialogHeader>
        <AlertDialogFooter className="px-7 pb-7 pt-2 sm:justify-end">
          <AlertDialogCancel
            onClick={handleReturn}
            className="h-12 rounded-full border-transparent bg-transparent px-5 text-[15px] font-medium text-slate-800 shadow-none hover:bg-slate-100"
          >
            {t('returnToWorkspace')}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleViewDetails}
            disabled={!taskId}
            className="h-12 rounded-full bg-blue-600 px-6 text-[15px] font-medium text-white hover:bg-blue-700"
          >
            {t('viewDetails')}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

