'use client'

import type { ReactNode } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Check, ChevronDown, Cpu, FileUp, Info, Loader2, Settings2, Upload } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { toast } from '@/hooks/use-toast'

import { TaskSuccessDialog } from '@/components/modules/uni-elf/components/task-success-dialog'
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

function FieldLabel({
  label,
  tooltip,
  required = false,
}: {
  label: string
  tooltip?: ReactNode
  required?: boolean
}) {
  return (
    <div className="flex items-center gap-1.5">
      <Label className="text-sm font-medium text-foreground">
        {required && <span className="mr-0.5 text-destructive">*</span>}
        {label}
      </Label>
      {tooltip && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="cursor-pointer text-muted-foreground transition hover:text-foreground"
                aria-label={`Help for ${label}`}
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs leading-relaxed">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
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
      <FieldLabel label={label} tooltip={tooltip} required={required} />

      {files.length === 0 ? (
        <label
          htmlFor={inputId}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            'flex cursor-pointer items-center gap-3 rounded-lg border-2 border-dashed px-4 py-3 transition-all',
            isDragOver
              ? 'border-primary bg-primary/5'
              : 'border-border bg-background hover:border-primary/50 hover:bg-accent/50',
          )}
        >
          <div
            className={cn(
              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all',
              isDragOver
                ? 'scale-105 bg-primary/10 text-primary'
                : 'bg-muted text-muted-foreground',
            )}
          >
            <Upload className="h-4 w-4" />
          </div>
          <div className="text-xs text-muted-foreground">
            <span className="font-medium text-primary">{t('localUpload')}</span>
            <span className="ml-2 text-muted-foreground/70">{accept}</span>
          </div>
        </label>
      ) : (
        <div className="space-y-2">
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-2">
            {files.map((file) => (
              <div
                key={`${file.name}-${file.size}`}
                className="flex items-center gap-2 text-xs text-primary"
              >
                <Check className="h-3 w-3 shrink-0" />
                <span className="truncate">{file.name}</span>
                <span className="ml-auto shrink-0 text-primary/70">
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
              className="cursor-pointer text-muted-foreground hover:text-destructive"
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
      <div className="mx-auto max-w-4xl space-y-6 p-4">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('description')}</p>
        </div>

        {/* Main Form Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Cpu className="h-4 w-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base">{t('taskConfig')}</CardTitle>
                <CardDescription className="text-xs">{t('description')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* File Upload Grid */}
            <div className="grid gap-4 sm:grid-cols-2">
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

            {/* Optional Fields & Settings */}
            <div className="grid gap-4 sm:grid-cols-3">
              <FieldFilePicker
                label={t('labelFile')}
                tooltip={t('labelFileTip')}
                accept=".csv"
                files={labelFiles}
                onChange={setLabelFiles}
              />

              <div className="space-y-2">
                <FieldLabel
                  label={t('jobMachine')}
                  tooltip={
                    <span>
                      {t('jobMachineTip')}{' '}
                      <a
                        href="https://bohrium.dp.tech/profiler"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline"
                      >
                        bohrium.dp.tech/profiler
                      </a>
                    </span>
                  }
                  required
                />
                <Select value={jobMachine} onValueChange={setJobMachine}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_MACHINE_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <FieldLabel label={t('hasGroundTruth')} tooltip={t('hasGroundTruthTip')} />
                <label
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2.5 transition-all',
                    hasGroundTruth
                      ? 'border-primary bg-primary/5'
                      : 'border-border bg-background hover:border-primary/50',
                  )}
                >
                  <Checkbox
                    checked={hasGroundTruth}
                    onCheckedChange={(v) => setHasGroundTruth(Boolean(v))}
                  />
                  <span className="text-sm text-foreground">{t('hasGroundTruthLabel')}</span>
                </label>
              </div>
            </div>

            {/* Footer: Project Selector + Submit */}
            <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2 sm:min-w-[280px]">
                <FieldLabel label={t('bohriumProject') || 'Bohrium Project'} required />
                <Select
                  value={projectId ? String(projectId) : undefined}
                  onValueChange={(value) => setProjectId(Number(value))}
                  disabled={projectLoading || projects.length === 0}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={projectLoading ? t('loadingProjects') : t('selectProject')} />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((item) => (
                      <SelectItem key={item.project_id} value={String(item.project_id)}>
                        {item.project_id} · {item.project_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {projectError && <p className="text-xs text-destructive">{projectError}</p>}
              </div>
              <Button
                onClick={handleSubmit}
                disabled={submitLoading || !projectId}
                className="sm:self-end"
              >
                {submitLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('submitTask')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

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
  const [advancedOpen, setAdvancedOpen] = useState(false)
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
        advanced_settings_enabled: advancedOpen,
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
      <div className="mx-auto max-w-4xl space-y-6 p-4">
        {/* Header */}
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">{t('title')}</h1>
          <p className="text-sm text-muted-foreground">{t('description')}</p>
        </div>

        {/* Main Form Card */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
                <Settings2 className="h-4 w-4 text-primary" />
              </div>
              <div>
                <CardTitle className="text-base">{t('taskConfig')}</CardTitle>
                <CardDescription className="text-xs">{t('description')}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Basic Fields */}
            <div className="grid gap-4 sm:grid-cols-2">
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
                <FieldLabel
                  label={t('jobMachine')}
                  tooltip={
                    <span>
                      {t('jobMachineTip')}{' '}
                      <a
                        href="https://bohrium.dp.tech/profiler"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary underline"
                      >
                        bohrium.dp.tech/profiler
                      </a>
                    </span>
                  }
                  required
                />
                <Select value={jobMachine} onValueChange={setJobMachine}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TRAIN_JOB_MACHINE_OPTIONS.map((opt) => (
                      <SelectItem key={opt} value={opt}>
                        {opt}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Advanced Settings Collapsible */}
            <Collapsible open={advancedOpen} onOpenChange={setAdvancedOpen}>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-2 text-muted-foreground">
                  <ChevronDown
                    className={cn('h-4 w-4 transition-transform', advancedOpen && 'rotate-180')}
                  />
                  {t('advancedSettings')}
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-4">
                <div className="grid gap-4 rounded-lg border border-border bg-muted/30 p-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-2">
                    <FieldLabel label={t('maxRuntime')} tooltip={t('maxRuntimeTip')} />
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        step="any"
                        value={maxRuntime}
                        onChange={(e) => setMaxRuntime(e.target.value)}
                        className="flex-1"
                      />
                      <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                        h
                      </span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <FieldLabel label={t('valRatio')} tooltip={t('valRatioTip')} />
                    <Input
                      type="number"
                      step="any"
                      value={valRatio}
                      onChange={(e) => setValRatio(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel label={t('cycleCount')} tooltip={t('cycleCountTip')} />
                    <Input
                      type="number"
                      step="any"
                      value={cycleCount}
                      onChange={(e) => setCycleCount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel label={t('sohThreshold')} tooltip={t('sohThresholdTip')} />
                    <Input
                      type="number"
                      step="any"
                      value={sohThreshold}
                      onChange={(e) => setSohThreshold(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <FieldLabel label={t('initialCapacity')} tooltip={t('initialCapacityTip')} />
                    <Input
                      type="number"
                      step="any"
                      value={initialCapacity}
                      onChange={(e) => setInitialCapacity(e.target.value)}
                      placeholder={t('initialCapacityPlaceholder')}
                    />
                  </div>
                </div>
              </CollapsibleContent>
            </Collapsible>

            {/* Footer: Project Selector + Submit */}
            <div className="flex flex-col gap-4 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-2 sm:min-w-[280px]">
                <FieldLabel label={t('bohriumProject') || 'Bohrium Project'} required />
                <Select
                  value={projectId ? String(projectId) : undefined}
                  onValueChange={(value) => setProjectId(Number(value))}
                  disabled={projectLoading || projects.length === 0}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder={projectLoading ? t('loadingProjects') : t('selectProject')} />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((item) => (
                      <SelectItem key={item.project_id} value={String(item.project_id)}>
                        {item.project_id} · {item.project_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {projectError && <p className="text-xs text-destructive">{projectError}</p>}
              </div>
              <Button
                onClick={handleSubmit}
                disabled={submitLoading || !projectId}
                className="sm:self-end"
              >
                {submitLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('submitTask')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <TaskSuccessDialog
        open={successOpen}
        onOpenChange={setSuccessOpen}
        taskId={submittedTaskId}
        moduleId="eta"
      />
    </>
  )
}
