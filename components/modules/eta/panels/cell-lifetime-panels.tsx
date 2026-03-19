'use client'

import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, Cog, Cpu, FileUp, Info, Upload } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { toast } from '@/hooks/use-toast'

import { UniElfPanelShell } from '@/components/modules/uni-elf/components/panel-shell'
import { TaskSuccessDialog } from '@/components/modules/uni-elf/components/task-success-dialog'
import {
  UNI_ELF_INPUT_CLASS,
  WorkbenchSection,
} from '@/components/modules/uni-elf/components/workbench'
import { listAppProjects, submitAppTask, type AppProjectItem, type AppTaskUploadFile } from '@/lib/app-tasks'
import { cn } from '@/lib/utils'

const APP_KEY = 'cell-lifetime-infer'
const SUB_MODEL_NAME = 'inference_and_postprocess'

const JOB_MACHINE_OPTIONS = [
  'c2_m4_cpu',
  'c2_m8_cpu',
  'c12_m96_cpu',
  'c16_m64_cpu',
  'c32_m128_cpu',
  'c64_m256_cpu',
  'c12_m64_1 * NVIDIA A30',
  'c12_m64_1 * NVIDIA L40',
]

const SYSTEM_SETTINGS = {
  __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
  __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
  __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
  __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
} as const

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result
      if (typeof result !== 'string') {
        reject(new Error(`Failed to read file ${file.name}`))
        return
      }
      const [, base64 = ''] = result.split(',', 2)
      resolve(base64)
    }
    reader.onerror = () => reject(reader.error ?? new Error(`Failed to read file ${file.name}`))
    reader.readAsDataURL(file)
  })
}

function extractTaskId(result: Record<string, unknown>): number | null {
  const direct =
    (typeof result.task_id === 'number' ? result.task_id : null) ??
    (typeof result.id === 'number' ? result.id : null) ??
    (typeof result.taskId === 'number' ? result.taskId : null) ??
    (typeof result.jobId === 'number' ? result.jobId : null)
  if (direct) return direct

  const data =
    typeof result.data === 'object' && result.data !== null
      ? (result.data as Record<string, unknown>)
      : null
  if (!data) return null

  return (
    (typeof data.task_id === 'number' ? data.task_id : null) ??
    (typeof data.id === 'number' ? data.id : null) ??
    (typeof data.taskId === 'number' ? data.taskId : null) ??
    (typeof data.jobId === 'number' ? data.jobId : null) ??
    (typeof data.launchingId === 'number' ? data.launchingId : null)
  )
}

// ---------------------------------------------------------------------------
// Shared sub-components
// ---------------------------------------------------------------------------

function InlineInfoLabel({
  label,
  tooltip,
  required = false,
}: {
  label: string
  tooltip?: ReactNode
  required?: boolean
}) {
  return (
    <div className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
      <span>
        {required ? <span className="mr-0.5 text-red-500">*</span> : null}
        {label}
      </span>
      {tooltip ? (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="cursor-pointer text-slate-400 transition hover:text-slate-600"
                aria-label={`Help for ${label}`}
              >
                <Info className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-sm text-xs leading-5">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ) : null}
    </div>
  )
}

interface FieldFilePickerProps {
  label: string
  tooltip: string
  required?: boolean
  accept: string
  multiple?: boolean
  files: File[]
  onChange: (files: File[]) => void
}

function FieldFilePicker({
  label,
  tooltip,
  required = false,
  accept,
  multiple = false,
  files,
  onChange,
}: FieldFilePickerProps) {
  const t = useTranslations('cellLifetimeInfer')
  const inputId = useMemo(() => createId(), [])
  const [isDragOver, setIsDragOver] = useState(false)

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }, [])
  const handleDragLeave = useCallback(() => setIsDragOver(false), [])
  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragOver(false)
      const dropped = Array.from(e.dataTransfer.files)
      if (dropped.length > 0) onChange(multiple ? dropped : [dropped[0]])
    },
    [multiple, onChange],
  )

  return (
    <div className="space-y-2">
      <InlineInfoLabel label={label} tooltip={tooltip} required={required} />

      {files.length === 0 ? (
        <label
          htmlFor={inputId}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed px-4 py-4 transition-all duration-200',
            isDragOver
              ? 'border-blue-400 bg-blue-50/80'
              : 'border-slate-300/70 bg-white/60 hover:border-blue-300 hover:bg-blue-50/40',
          )}
        >
          <div
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-all duration-200',
              isDragOver
                ? 'scale-110 bg-blue-100 text-blue-600'
                : 'bg-slate-100 text-slate-400',
            )}
          >
            <Upload className="h-4 w-4" />
          </div>
          <div className="text-xs text-slate-500">
            <span className="font-medium text-blue-600">{t('localUpload')}</span>
            <span className="ml-2 text-slate-400">{accept}</span>
          </div>
        </label>
      ) : (
        <div className="space-y-2">
          <div className="space-y-1 rounded-lg border border-blue-200/80 bg-blue-50/40 p-2.5">
            {files.map((file) => (
              <div
                key={`${file.name}-${file.size}`}
                className="flex items-center gap-2 text-xs text-blue-700"
              >
                <Check className="h-3 w-3 shrink-0 text-blue-500" />
                <span className="truncate">{file.name}</span>
                <span className="ml-auto shrink-0 text-blue-400">
                  {Math.max(1, Math.round(file.size / 1024))} KB
                </span>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor={inputId}>
              <Button type="button" variant="outline" size="sm" asChild className="cursor-pointer">
                <span>
                  <FileUp className="mr-1.5 h-3.5 w-3.5" />
                  {t('reselect')}
                </span>
              </Button>
            </label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange([])}
              className="cursor-pointer text-slate-500 hover:text-red-500"
            >
              {t('clear')}
            </Button>
          </div>
        </div>
      )}

      <input
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => onChange(Array.from(e.target.files ?? []))}
      />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Inference & Post-process Panel
// ---------------------------------------------------------------------------

export function CellLifetimeInferencePanel() {
  const t = useTranslations('cellLifetimeInfer')

  const [projects, setProjects] = useState<AppProjectItem[]>([])
  const [projectId, setProjectId] = useState<number | null>(null)
  const [projectLoading, setProjectLoading] = useState(true)
  const [projectError, setProjectError] = useState<string | null>(null)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  const [batteryDataFiles, setBatteryDataFiles] = useState<File[]>([])
  const [modelFiles, setModelFiles] = useState<File[]>([])
  const [configFiles, setConfigFiles] = useState<File[]>([])
  const [statsFiles, setStatsFiles] = useState<File[]>([])
  const [labelFiles, setLabelFiles] = useState<File[]>([])
  const [jobMachine, setJobMachine] = useState('c12_m96_cpu')
  const [hasGroundTruth, setHasGroundTruth] = useState(false)

  useEffect(() => {
    let active = true
    const load = async () => {
      setProjectLoading(true)
      try {
        const items = await listAppProjects(APP_KEY)
        if (!active) return
        setProjects(items)
        setProjectId((prev) =>
          prev && items.some((i) => i.project_id === prev) ? prev : (items[0]?.project_id ?? null),
        )
        setProjectError(null)
      } catch (err) {
        if (!active) return
        setProjects([])
        setProjectError(err instanceof Error ? err.message : t('loadProjectsFailed'))
      } finally {
        if (active) setProjectLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  const validate = (): string | null => {
    if (!projectId) return t('errProject')
    if (batteryDataFiles.length === 0) return t('errBatteryData')
    if (modelFiles.length === 0) return t('errModel')
    if (configFiles.length === 0) return t('errConfig')
    if (statsFiles.length === 0) return t('errStats')
    return null
  }

  const handleSubmit = async () => {
    const err = validate()
    if (err) {
      toast({ title: t('formIncomplete'), description: err })
      return
    }

    setSubmitLoading(true)
    try {
      const pending: { field: string; file: File }[] = []
      const addFile = (field: string, file: File) => {
        pending.push({ field, file })
        return `inputs/${file.name}`
      }

      const batteryPaths = batteryDataFiles.map((f) => addFile('input_battery_data', f))
      const modelPath = modelFiles[0] ? addFile('input_model_file', modelFiles[0]) : undefined
      const configPath = configFiles[0] ? addFile('input_config_file', configFiles[0]) : undefined
      const statsPath = statsFiles[0] ? addFile('input_stats_file', statsFiles[0]) : undefined
      const labelPath = labelFiles[0] ? addFile('input_label_file', labelFiles[0]) : undefined

      const input: Record<string, unknown> = {
        input_battery_data: batteryPaths,
        input_model_file: modelPath,
        input_config_file: configPath,
        input_stats_file: statsPath,
        input_label_file: labelPath,
        job_machine: jobMachine,
        has_ground_truth: hasGroundTruth,
        output_dir: './outputs',
        output_directory: './outputs',
        runtime: 24,
        ...SYSTEM_SETTINGS,
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: jobMachine,
      }

      const files: AppTaskUploadFile[] = await Promise.all(
        pending.map(async (item) => ({
          input_field: item.field,
          filename: item.file.name,
          content_base64: await readFileAsBase64(item.file),
        })),
      )

      const result = await submitAppTask(APP_KEY, {
        project_id: projectId!,
        sub_model_name: SUB_MODEL_NAME,
        input,
        files,
      })

      const taskId = extractTaskId(result)
      setSubmittedTaskId(taskId)
      setSuccessOpen(true)
      toast({ title: t('taskSubmitted'), description: t('taskSubmittedDesc') })
    } catch (err) {
      toast({
        title: t('taskSubmitFailed'),
        description: err instanceof Error ? err.message : t('submitFailed'),
      })
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <>
      <UniElfPanelShell
        title={t('title')}
        description={t('description')}
        projectId={projectId}
        projects={projects}
        projectLoading={projectLoading}
        projectError={projectError}
        onProjectChange={setProjectId}
        submitLabel={t('submitTask')}
        submitLoading={submitLoading}
        onSubmit={handleSubmit}
      >
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-100 text-blue-600">
                <Cpu className="h-3.5 w-3.5" />
              </span>
              {t('taskConfig')}
            </span>
          }
        >
          <div className="grid gap-4 xl:grid-cols-2">
            <FieldFilePicker
              label={t('batteryData')}
              tooltip={t('batteryDataTip')}
              required
              accept=".csv,.zip"
              multiple
              files={batteryDataFiles}
              onChange={setBatteryDataFiles}
            />
            <FieldFilePicker
              label={t('modelFile')}
              tooltip={t('modelFileTip')}
              required
              accept=".pth,.pt"
              files={modelFiles}
              onChange={setModelFiles}
            />
            <FieldFilePicker
              label={t('configFile')}
              tooltip={t('configFileTip')}
              required
              accept=".json"
              files={configFiles}
              onChange={setConfigFiles}
            />
            <FieldFilePicker
              label={t('statsFile')}
              tooltip={t('statsFileTip')}
              required
              accept=".yaml,.yml"
              files={statsFiles}
              onChange={setStatsFiles}
            />
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-3">
            <FieldFilePicker
              label={t('labelFile')}
              tooltip={t('labelFileTip')}
              accept=".csv"
              files={labelFiles}
              onChange={setLabelFiles}
            />

            <div className="space-y-2">
              <InlineInfoLabel
                label={t('jobMachine')}
                tooltip={
                  <span>
                    {t('jobMachineTip')}{' '}
                    <a
                      href="https://bohrium.dp.tech/profiler"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 underline"
                    >
                      bohrium.dp.tech/profiler
                    </a>
                  </span>
                }
                required
              />
              <Select value={jobMachine} onValueChange={setJobMachine}>
                <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'w-full cursor-pointer')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  {JOB_MACHINE_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt} className="cursor-pointer">
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <InlineInfoLabel label={t('hasGroundTruth')} tooltip={t('hasGroundTruthTip')} />
              <label className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-3 transition-all duration-200',
                hasGroundTruth
                  ? 'border-blue-400 bg-blue-50/50 shadow-sm shadow-blue-100/30'
                  : 'border-slate-200/80 bg-white hover:border-blue-200 hover:bg-blue-50/20',
              )}>
                <Checkbox
                  checked={hasGroundTruth}
                  onCheckedChange={(v) => setHasGroundTruth(Boolean(v))}
                />
                <span className="text-sm text-slate-600">{t('hasGroundTruthLabel')}</span>
              </label>
            </div>
          </div>
        </WorkbenchSection>
      </UniElfPanelShell>

      <TaskSuccessDialog
        open={successOpen}
        onOpenChange={setSuccessOpen}
        taskId={submittedTaskId}
        moduleId="eta"
      />
    </>
  )
}

// ---------------------------------------------------------------------------
// Preprocess & Train Panel
// ---------------------------------------------------------------------------

const TRAIN_APP_KEY = 'cell-lifetime-train'
const TRAIN_SUB_MODEL_NAME = 'preprocess_and_train'

const TRAIN_JOB_MACHINE_OPTIONS = [
  'c2_m4_cpu',
  'c2_m8_cpu',
  'c12_m96_cpu',
  'c16_m64_cpu',
  'c32_m128_cpu',
  'c64_m256_cpu',
  'c12_m64_1 * NVIDIA A30',
  'c12_m64_1 * NVIDIA L40',
]

export function CellLifetimeTrainingPanel() {
  const t = useTranslations('cellLifetimeTrain')

  const [projects, setProjects] = useState<AppProjectItem[]>([])
  const [projectId, setProjectId] = useState<number | null>(null)
  const [projectLoading, setProjectLoading] = useState(true)
  const [projectError, setProjectError] = useState<string | null>(null)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [successOpen, setSuccessOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  const [batteryDataFiles, setBatteryDataFiles] = useState<File[]>([])
  const [jobMachine, setJobMachine] = useState('c12_m96_cpu')
  const [advancedEnabled, setAdvancedEnabled] = useState(false)
  const [maxRuntime, setMaxRuntime] = useState('24.00')
  const [valRatio, setValRatio] = useState('0.20')
  const [cycleCount, setCycleCount] = useState('100')
  const [sohThreshold, setSohThreshold] = useState('0.80')
  const [initialCapacity, setInitialCapacity] = useState('')

  useEffect(() => {
    let active = true
    const load = async () => {
      setProjectLoading(true)
      try {
        const items = await listAppProjects(TRAIN_APP_KEY)
        if (!active) return
        setProjects(items)
        setProjectId((prev) =>
          prev && items.some((i) => i.project_id === prev) ? prev : (items[0]?.project_id ?? null),
        )
        setProjectError(null)
      } catch (err) {
        if (!active) return
        setProjects([])
        setProjectError(err instanceof Error ? err.message : t('loadProjectsFailed'))
      } finally {
        if (active) setProjectLoading(false)
      }
    }
    void load()
    return () => { active = false }
  }, [])

  const validate = (): string | null => {
    if (!projectId) return t('errProject')
    if (batteryDataFiles.length === 0) return t('errBatteryData')
    return null
  }

  const handleSubmit = async () => {
    const err = validate()
    if (err) {
      toast({ title: t('formIncomplete'), description: err })
      return
    }

    setSubmitLoading(true)
    try {
      const pending: { field: string; file: File }[] = []
      const addFile = (field: string, file: File) => {
        pending.push({ field, file })
        return `inputs/${file.name}`
      }

      const batteryPaths = batteryDataFiles.map((f) => addFile('input_battery_data', f))

      const input: Record<string, unknown> = {
        input_battery_data: batteryPaths,
        job_machine: jobMachine,
        advanced_settings_enabled: advancedEnabled,
        max_runtime: Number(maxRuntime) || 24,
        validation_ratio: Number(valRatio) || 0.2,
        cycle_count: Number(cycleCount) || 100,
        soh_threshold: Number(sohThreshold) || 0.8,
        initial_capacity: initialCapacity ? Number(initialCapacity) : null,
        output_dir: './outputs',
        output_directory: './outputs',
        runtime: Number(maxRuntime) || 24,
        ...SYSTEM_SETTINGS,
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: jobMachine,
      }

      const files: AppTaskUploadFile[] = await Promise.all(
        pending.map(async (item) => ({
          input_field: item.field,
          filename: item.file.name,
          content_base64: await readFileAsBase64(item.file),
        })),
      )

      const result = await submitAppTask(TRAIN_APP_KEY, {
        project_id: projectId!,
        sub_model_name: TRAIN_SUB_MODEL_NAME,
        input,
        files,
      })

      const taskId = extractTaskId(result)
      setSubmittedTaskId(taskId)
      setSuccessOpen(true)
      toast({ title: t('taskSubmitted'), description: t('taskSubmittedDesc') })
    } catch (err) {
      toast({
        title: t('taskSubmitFailed'),
        description: err instanceof Error ? err.message : t('submitFailed'),
      })
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <>
      <UniElfPanelShell
        title={t('title')}
        description={t('description')}
        projectId={projectId}
        projects={projects}
        projectLoading={projectLoading}
        projectError={projectError}
        onProjectChange={setProjectId}
        submitLabel={t('submitTask')}
        submitLoading={submitLoading}
        onSubmit={handleSubmit}
      >
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-violet-100 text-violet-600">
                <Cog className="h-3.5 w-3.5" />
              </span>
              {t('taskConfig')}
            </span>
          }
        >
          <div className="grid gap-4 xl:grid-cols-2">
            <FieldFilePicker
              label={t('batteryData')}
              tooltip={t('batteryDataTip')}
              required
              accept=".csv,.zip"
              multiple
              files={batteryDataFiles}
              onChange={setBatteryDataFiles}
            />

            <div className="space-y-2">
              <InlineInfoLabel
                label={t('jobMachine')}
                tooltip={
                  <span>
                    {t('jobMachineTip')}{' '}
                    <a
                      href="https://bohrium.dp.tech/profiler"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-500 underline"
                    >
                      bohrium.dp.tech/profiler
                    </a>
                  </span>
                }
                required
              />
              <Select value={jobMachine} onValueChange={setJobMachine}>
                <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'w-full cursor-pointer')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="rounded-xl border-slate-200">
                  {TRAIN_JOB_MACHINE_OPTIONS.map((opt) => (
                    <SelectItem key={opt} value={opt} className="cursor-pointer">
                      {opt}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <InlineInfoLabel label={t('advancedSettings')} />
            <label className={cn(
              'inline-flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-all duration-200',
              advancedEnabled
                ? 'border-violet-400 bg-violet-50/50 shadow-sm shadow-violet-100/30'
                : 'border-slate-200/80 bg-white hover:border-violet-200 hover:bg-violet-50/20',
            )}>
              <Checkbox
                checked={advancedEnabled}
                onCheckedChange={(v) => setAdvancedEnabled(Boolean(v))}
              />
              <span className="text-sm text-slate-600">{t('advancedSettingsLabel')}</span>
            </label>
          </div>

          <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <TrainNumberField
              label={t('maxRuntime')}
              tooltip={t('maxRuntimeTip')}
              value={maxRuntime}
              onChange={setMaxRuntime}
              unit="h"
            />
            <TrainNumberField
              label={t('valRatio')}
              tooltip={t('valRatioTip')}
              value={valRatio}
              onChange={setValRatio}
            />
            <TrainNumberField
              label={t('cycleCount')}
              tooltip={t('cycleCountTip')}
              value={cycleCount}
              onChange={setCycleCount}
            />
            <TrainNumberField
              label={t('sohThreshold')}
              tooltip={t('sohThresholdTip')}
              value={sohThreshold}
              onChange={setSohThreshold}
            />
            <TrainNumberField
              label={t('initialCapacity')}
              tooltip={t('initialCapacityTip')}
              value={initialCapacity}
              onChange={setInitialCapacity}
              placeholder={t('initialCapacityPlaceholder')}
            />
          </div>
        </WorkbenchSection>
      </UniElfPanelShell>

      <TaskSuccessDialog
        open={successOpen}
        onOpenChange={setSuccessOpen}
        taskId={submittedTaskId}
        moduleId="eta"
      />
    </>
  )
}

function TrainNumberField({
  label,
  tooltip,
  value,
  onChange,
  unit,
  placeholder,
}: {
  label: string
  tooltip: string
  value: string
  onChange: (v: string) => void
  unit?: string
  placeholder?: string
}) {
  return (
    <div className="group space-y-2 rounded-lg p-2 transition-colors duration-150 hover:bg-blue-50/40">
      <InlineInfoLabel label={label} tooltip={tooltip} />
      <div className="flex items-center gap-2">
        <input
          type="number"
          step="any"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cn(UNI_ELF_INPUT_CLASS, 'w-full transition-shadow duration-150 focus-visible:ring-blue-300')}
        />
        {unit ? (
          <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-500 transition-colors duration-150 group-hover:bg-blue-100 group-hover:text-blue-600">
            {unit}
          </span>
        ) : null}
      </div>
    </div>
  )
}
