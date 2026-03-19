'use client'

import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { BrainCircuit, Check, GitBranchPlus, Info, Sparkles, Target } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useTranslations } from 'next-intl'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { UniElfPanelShell, PanelField, PanelTextInput } from '../components/panel-shell'
import { UNI_ELF_INPUT_CLASS, WorkbenchOptionGroup, WorkbenchSection } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import {
  buildQsarAidedDesignSubmission,
  buildQsarFinetuneSubmission,
  buildQsarInferenceSubmission,
  buildQsarRecommendSubmission,
} from '../qsar-payloads'

type QsarSubModel = 'finetune' | 'inference' | 'recommend' | 'unielf-aided-design'

const PRETRAINED_MODEL_OPTIONS = [
  '/app/models/20250605.pretrain.pt',
  '/app/models/250513.pretrain.pt',
  'no_pretrain_model',
]

const JOB_MACHINE_OPTIONS = [
  '1 * NVIDIA V100_32g',
  '1 * NVIDIA L20_48g',
  '1 * NVIDIA T4_16g',
  'c12_m64_1 * NVIDIA L4',
  'c16_m32_cpu',
  'c32_m32_cpu',
  'c8_m16_cpu',
]

function fileListToArray(files: FileList | null): File[] {
  return files ? Array.from(files) : []
}

function FileListPreview({ files }: { files: File[] }) {
  const t = useTranslations('panelQsar')

  if (!files.length) {
    return <p className="text-xs text-slate-500">{t('noFilesSelected')}</p>
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2">
      <div className="space-y-1 text-xs text-slate-600">
        {files.map((file) => (
          <div key={`${file.name}-${file.size}`} className="flex items-center justify-between gap-3">
            <span className="truncate font-medium text-slate-700">{file.name}</span>
            <span>{Math.max(1, Math.round(file.size / 1024))} KB</span>
          </div>
        ))}
      </div>
    </div>
  )
}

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
        {required ? <span className="mr-1 text-red-500">*</span> : null}
        {label}
      </span>
      {tooltip ? (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                className="text-slate-400 transition hover:text-slate-600"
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

export function QsarPanel() {
  const t = useTranslations('panelQsar')
  const ts = useTranslations('panelShared')

  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '2.3',
    successTitle: 'QSAR task submitted',
    successDescription: 'UniELF-QSAR workflow has been queued.',
  })

  const QSAR_SUB_MODELS: Array<{
    id: QsarSubModel
    label: string
    hint: string
    icon: typeof Sparkles
    color: string
    activeColor: string
  }> = [
    { id: 'finetune', label: t('finetune'), hint: t('finetuneHint'), icon: BrainCircuit, color: 'bg-blue-50 text-blue-600', activeColor: 'bg-blue-500 text-white shadow-sm' },
    { id: 'inference', label: t('inference'), hint: t('inferenceHint'), icon: Target, color: 'bg-violet-50 text-violet-600', activeColor: 'bg-violet-500 text-white shadow-sm' },
    { id: 'recommend', label: t('recommend'), hint: t('recommendHint'), icon: Sparkles, color: 'bg-amber-50 text-amber-600', activeColor: 'bg-amber-500 text-white shadow-sm' },
    { id: 'unielf-aided-design', label: t('aidedDesign'), hint: t('aidedDesignHint'), icon: GitBranchPlus, color: 'bg-emerald-50 text-emerald-600', activeColor: 'bg-emerald-500 text-white shadow-sm' },
  ]

  const [activeTab, setActiveTab] = useState<QsarSubModel>('finetune')
  const [submitError, setSubmitError] = useState<string | null>(null)

  /* ---- success dialog state ---- */
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  const [finetuneDatasetFiles, setFinetuneDatasetFiles] = useState<File[]>([])
  const [finetuneTargetColumn, setFinetuneTargetColumn] = useState('')
  const [finetuneModel, setFinetuneModel] = useState('')
  const [finetuneIncludeTemperature, setFinetuneIncludeTemperature] = useState(false)
  const [finetuneTemperatureColumn, setFinetuneTemperatureColumn] = useState('temperature[C]')
  const [finetuneOutputDir, setFinetuneOutputDir] = useState('./outputs')
  const [finetuneUseCustomYaml, setFinetuneUseCustomYaml] = useState(false)
  const [finetuneCustomYamlFiles, setFinetuneCustomYamlFiles] = useState<File[]>([])
  const [finetuneJobMachine, setFinetuneJobMachine] = useState(JOB_MACHINE_OPTIONS[0])

  const [inferenceDatasetFile, setInferenceDatasetFile] = useState<File | null>(null)
  const [inferenceModelFile, setInferenceModelFile] = useState<File | null>(null)
  const [inferenceOutputDir, setInferenceOutputDir] = useState('./outputs')
  const [inferenceUseCustomYaml, setInferenceUseCustomYaml] = useState(false)
  const [inferenceCustomYamlFiles, setInferenceCustomYamlFiles] = useState<File[]>([])
  const [inferenceJobMachine, setInferenceJobMachine] = useState('c8_m16_cpu')

  const [recommendMode, setRecommendMode] = useState<'single' | 'multi'>('single')
  const [recommendOutputDir, setRecommendOutputDir] = useState('./outputs')
  const [recommendEnableCluster, setRecommendEnableCluster] = useState(false)
  const [recommendTopK, setRecommendTopK] = useState('1')
  const [recommendTargetColumn, setRecommendTargetColumn] = useState('')
  const [recommendSingleInferenceFiles, setRecommendSingleInferenceFiles] = useState<File[]>([])
  const [recommendMultiInferenceFiles, setRecommendMultiInferenceFiles] = useState<File[]>([])
  const [recommendMultiTrainingFiles, setRecommendMultiTrainingFiles] = useState<File[]>([])
  const [recommendTargetNames, setRecommendTargetNames] = useState('')
  const [recommendWeightList, setRecommendWeightList] = useState('')
  const [recommendFlexibilityList, setRecommendFlexibilityList] = useState('')
  const [recommendNumTargets, setRecommendNumTargets] = useState('')

  const [aidedFinetuneFiles, setAidedFinetuneFiles] = useState<File[]>([])
  const [aidedInferenceFile, setAidedInferenceFile] = useState<File | null>(null)
  const [aidedTargetColumn, setAidedTargetColumn] = useState('')
  const [aidedFinetuneModel, setAidedFinetuneModel] = useState(PRETRAINED_MODEL_OPTIONS[0])
  const [aidedIncludeTemperature, setAidedIncludeTemperature] = useState(false)
  const [aidedTemperatureColumn, setAidedTemperatureColumn] = useState('temperature[C]')
  const [aidedJobMachine, setAidedJobMachine] = useState('c12_m64_1 * NVIDIA L4')
  const [aidedSaveFinetuneModel, setAidedSaveFinetuneModel] = useState(false)
  const [aidedOutputDir, setAidedOutputDir] = useState('./outputs')
  const [aidedUseCustomYaml, setAidedUseCustomYaml] = useState(false)
  const [aidedCustomYamlFiles, setAidedCustomYamlFiles] = useState<File[]>([])
  const [aidedReturnFormulationReprs, setAidedReturnFormulationReprs] = useState(true)

  const activeMeta = useMemo(
    () => QSAR_SUB_MODELS.find((item) => item.id === activeTab) ?? QSAR_SUB_MODELS[0],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeTab, t],
  )

  const validate = () => {
    if (activeTab === 'finetune') {
      if (!finetuneDatasetFiles.length) return t('errFinetuneDataset')
      if (!finetuneTargetColumn.trim()) return t('errFinetuneTarget')
      if (!finetuneModel.trim()) return t('errFinetuneModel')
      if (finetuneUseCustomYaml && !finetuneCustomYamlFiles.length) return t('errFinetuneYaml')
      return null
    }

    if (activeTab === 'inference') {
      if (!inferenceDatasetFile) return t('errInferenceDataset')
      if (!inferenceModelFile) return t('errInferenceModel')
      if (inferenceUseCustomYaml && !inferenceCustomYamlFiles.length) return t('errInferenceYaml')
      return null
    }

    if (activeTab === 'recommend') {
      if (recommendMode === 'single' && !recommendSingleInferenceFiles.length) {
        return t('errRecommendSingleCsv')
      }
      if (recommendMode === 'multi') {
        if (!recommendMultiInferenceFiles.length || !recommendMultiTrainingFiles.length) {
          return t('errRecommendMultiFiles')
        }
        if (!recommendTargetNames.trim()) return t('errRecommendTargetNames')
      }
      return null
    }

    if (!aidedFinetuneFiles.length) return t('errAidedFinetuneFiles')
    if (!aidedInferenceFile) return t('errAidedInferenceFile')
    if (!aidedTargetColumn.trim()) return t('errAidedTargetColumn')
    if (aidedUseCustomYaml && !aidedCustomYamlFiles.length) return t('errAidedYaml')
    return null
  }

  const handleSubmit = async () => {
    const validationError = validate()
    setSubmitError(validationError)
    if (validationError) return

    let taskId: number | null = null

    if (activeTab === 'finetune') {
      taskId = await submit(
        await buildQsarFinetuneSubmission({
          datasetFiles: finetuneDatasetFiles,
          targetColumn: finetuneTargetColumn.trim(),
          finetuneModel,
          finetuneJobMachine,
          includeTemperature: finetuneIncludeTemperature,
          temperatureColumn: finetuneTemperatureColumn.trim(),
          outputDir: finetuneOutputDir.trim() || './outputs',
          useCustomYaml: finetuneUseCustomYaml,
          customYamlFiles: finetuneCustomYamlFiles,
        }),
      )
    } else if (activeTab === 'inference' && inferenceDatasetFile && inferenceModelFile) {
      taskId = await submit(
        await buildQsarInferenceSubmission({
          datasetFile: inferenceDatasetFile,
          modelFile: inferenceModelFile,
          outputDir: inferenceOutputDir.trim() || './outputs',
          jobMachine: inferenceJobMachine,
          useCustomYaml: inferenceUseCustomYaml,
          customYamlFiles: inferenceCustomYamlFiles,
        }),
      )
    } else if (activeTab === 'recommend') {
      taskId = await submit(
        await buildQsarRecommendSubmission({
          mode: recommendMode,
          outputDir: recommendOutputDir.trim() || './outputs',
          enableCluster: recommendEnableCluster,
          topK: Number(recommendTopK || 1),
          targetColumn: recommendTargetColumn.trim(),
          singleInferenceFiles: recommendSingleInferenceFiles,
          multiInferenceFiles: recommendMultiInferenceFiles,
          multiTrainingFiles: recommendMultiTrainingFiles,
          targetNamesText: recommendTargetNames.trim(),
          weightListText: recommendWeightList.trim(),
          flexibilityListText: recommendFlexibilityList.trim(),
          numTargets: recommendNumTargets.trim() ? Number(recommendNumTargets) : null,
        }),
      )
    } else if (activeTab === 'unielf-aided-design' && aidedInferenceFile) {
      taskId = await submit(
        await buildQsarAidedDesignSubmission({
          finetuneFiles: aidedFinetuneFiles,
          inferenceFile: aidedInferenceFile,
          targetColumn: aidedTargetColumn.trim(),
          finetuneModel: aidedFinetuneModel,
          includeTemperature: aidedIncludeTemperature,
          temperatureColumn: aidedTemperatureColumn.trim(),
          finetuneJobMachine: aidedJobMachine,
          saveFinetuneModel: aidedSaveFinetuneModel,
          outputDir: aidedOutputDir.trim() || './outputs',
          useCustomYaml: aidedUseCustomYaml,
          customYamlFiles: aidedCustomYamlFiles,
          returnFormulationReprs: aidedReturnFormulationReprs,
        }),
      )
    }

    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
  }

  const computeNodeTooltip = (
    <>
      <p>{t('computeNodeTooltip1')}</p>
      <p>
        {t('computeNodeTooltip2')}{' '}
        <a
          href="https://bohrium.dp.tech/profiler"
          target="_blank"
          rel="noreferrer"
          className="text-blue-600 underline"
        >
          https://bohrium.dp.tech/profiler
        </a>
      </p>
      <p>{t('computeNodeTooltip3')}</p>
    </>
  )

  return (
    <UniElfPanelShell
      title={t('title')}
      description={t('description')}
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      submitLabel={t('run', { label: activeMeta.label })}
      summary={
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            {(() => {
              const Icon = activeMeta.icon
              return (
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-blue-500/10 text-blue-600">
                  <Icon className="h-3.5 w-3.5" />
                </span>
              )
            })()}
            <p className="text-sm font-semibold text-slate-900">{activeMeta.label}</p>
          </div>
          <p className="text-xs leading-5 text-slate-500">{activeMeta.hint}</p>
          {submitError ? <p className="text-xs font-medium text-red-600">{submitError}</p> : null}
        </div>
      }
    >
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as QsarSubModel)} className="gap-5">
        <WorkbenchSection
          title={t('chooseSubWorkflow')}
          description={t('chooseSubWorkflowDesc')}
        >
          <TabsList className="grid h-auto w-full auto-rows-fr grid-cols-1 items-stretch gap-2 rounded-2xl bg-slate-100/80 p-2 sm:grid-cols-2 xl:grid-cols-4">
            {QSAR_SUB_MODELS.map((item) => {
              const Icon = item.icon
              const isActive = activeTab === item.id
              return (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="group relative h-auto w-full min-w-0 items-start justify-start whitespace-normal rounded-xl border border-transparent px-3 py-3 text-left transition-all data-[state=active]:border-blue-200/60 data-[state=active]:bg-white data-[state=active]:shadow-sm"
                >
                  {isActive && (
                    <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-blue-500">
                      <Check className="h-2.5 w-2.5 text-white" />
                    </span>
                  )}
                  <div className="flex min-w-0 items-start gap-3">
                    <span className={cn('shrink-0 rounded-lg p-2 transition-colors', isActive ? item.activeColor : item.color)}>
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 space-y-1">
                      <span className="block text-sm font-semibold">{item.label}</span>
                      <span className="block whitespace-normal wrap-break-word text-xs leading-5 text-slate-500">{item.hint}</span>
                    </span>
                  </div>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </WorkbenchSection>

        <TabsContent value="finetune">
          <WorkbenchSection title={ts('taskConfig')} bodyClassName="grid gap-4">
              <div className="space-y-2">
                <InlineInfoLabel label={t('trainingDataset')} required />
                <Input
                  type="file"
                  accept=".csv"
                  multiple
                  onChange={(event) => setFinetuneDatasetFiles(fileListToArray(event.target.files))}
                />
                <p className="text-xs text-slate-500">{t('uploadCsvHint')}</p>
                <FileListPreview files={finetuneDatasetFiles} />
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <InlineInfoLabel label={t('targetColumnName')} required />
                  <PanelTextInput
                    value={finetuneTargetColumn}
                    onChange={(event) => setFinetuneTargetColumn(event.target.value)}
                    placeholder={t('enterTargetColumn')}
                  />
                </div>
                <div className="space-y-2">
                  <InlineInfoLabel label={t('pretrainedModel')} required />
                  <Select value={finetuneModel} onValueChange={setFinetuneModel}>
                    <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                      <SelectValue placeholder={t('selectPretrainedModel')} />
                    </SelectTrigger>
                    <SelectContent>
                      {PRETRAINED_MODEL_OPTIONS.map((item) => (
                        <SelectItem key={item} value={item}>
                          {item}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
                  <label className="flex cursor-pointer items-center gap-3 text-sm">
                    <Checkbox
                      checked={finetuneIncludeTemperature}
                      onCheckedChange={(checked) => setFinetuneIncludeTemperature(Boolean(checked))}
                    />
                    <InlineInfoLabel
                      label={t('enableTempEncoding')}
                      tooltip={t('enableTempEncodingTooltip')}
                    />
                  </label>
                </div>
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
                  <label className="flex cursor-pointer items-center gap-3 text-sm">
                    <Checkbox
                      checked={finetuneUseCustomYaml}
                      onCheckedChange={(checked) => setFinetuneUseCustomYaml(Boolean(checked))}
                    />
                    <InlineInfoLabel
                      label={t('useCustomYaml')}
                      tooltip={t('useCustomYamlTooltip')}
                    />
                  </label>
                </div>
              </div>
              {(finetuneIncludeTemperature || finetuneUseCustomYaml) && (
                <div className="grid gap-4 md:grid-cols-2">
                  {finetuneIncludeTemperature ? (
                    <div className="space-y-2">
                      <InlineInfoLabel label={t('temperatureColumn')} required />
                      <Select value={finetuneTemperatureColumn} onValueChange={setFinetuneTemperatureColumn}>
                        <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                          <SelectValue placeholder={t('selectTempColumn')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="temperature[C]">temperature[C]</SelectItem>
                          <SelectItem value="temperature[K]">temperature[K]</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  ) : <div />}
                  {finetuneUseCustomYaml ? (
                    <div className="space-y-2">
                      <InlineInfoLabel label={t('uploadCustomYaml')} />
                      <Input type="file" accept=".yaml,.yml" multiple onChange={(event) => setFinetuneCustomYamlFiles(fileListToArray(event.target.files))} />
                      <FileListPreview files={finetuneCustomYamlFiles} />
                    </div>
                  ) : null}
                </div>
              )}
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('computeNodeType')}
                  tooltip={computeNodeTooltip}
                />
                <Select value={finetuneJobMachine} onValueChange={setFinetuneJobMachine}>
                  <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                    <SelectValue placeholder={t('selectComputeNode')} />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_MACHINE_OPTIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </WorkbenchSection>
        </TabsContent>

        <TabsContent value="inference">
          <WorkbenchSection title={ts('taskConfig')} bodyClassName="grid gap-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <InlineInfoLabel label={t('inferenceDataset')} required />
                <Input
                  type="file"
                  accept=".csv"
                  onChange={(event) => setInferenceDatasetFile(fileListToArray(event.target.files)[0] ?? null)}
                />
                <FileListPreview files={inferenceDatasetFile ? [inferenceDatasetFile] : []} />
              </div>
              <div className="space-y-2">
                <InlineInfoLabel label={t('modelArtifact')} required />
                <Input
                  type="file"
                  accept=".unielf"
                  onChange={(event) => setInferenceModelFile(fileListToArray(event.target.files)[0] ?? null)}
                />
                <FileListPreview files={inferenceModelFile ? [inferenceModelFile] : []} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={inferenceUseCustomYaml}
                    onCheckedChange={(checked) => setInferenceUseCustomYaml(Boolean(checked))}
                  />
                  <InlineInfoLabel
                    label={t('useCustomYaml')}
                    tooltip={t('useCustomYamlTooltip')}
                  />
                </label>
              </div>
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('computeNodeType')}
                  tooltip={computeNodeTooltip}
                />
                <Select value={inferenceJobMachine} onValueChange={setInferenceJobMachine}>
                  <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                    <SelectValue placeholder={t('selectComputeNode')} />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_MACHINE_OPTIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {inferenceUseCustomYaml ? (
              <div className="space-y-2">
                <InlineInfoLabel label={t('uploadCustomYaml')} />
                <Input
                  type="file"
                  accept=".yaml,.yml"
                  multiple
                  onChange={(event) => setInferenceCustomYamlFiles(fileListToArray(event.target.files))}
                />
                <FileListPreview files={inferenceCustomYamlFiles} />
              </div>
            ) : null}
          </WorkbenchSection>
        </TabsContent>

        <TabsContent value="recommend">
          <WorkbenchSection title={ts('taskConfig')} bodyClassName="grid gap-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('recommendMode')}
                  tooltip={t('recommendModeTooltip')}
                />
                <Select value={recommendMode} onValueChange={(value: 'single' | 'multi') => setRecommendMode(value)}>
                  <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="single">{t('singleTargetEI')}</SelectItem>
                    <SelectItem value="multi">{t('multiTargetMEI')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {recommendMode === 'single' ? (
                <div className="space-y-2">
                  <InlineInfoLabel
                    label={t('targetColumnOptional')}
                    tooltip={t('targetColumnOptionalTooltip')}
                  />
                  <PanelTextInput
                    value={recommendTargetColumn}
                    onChange={(event) => setRecommendTargetColumn(event.target.value)}
                    placeholder=""
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <InlineInfoLabel
                    label={t('numTargets')}
                    tooltip={t('numTargetsTooltip')}
                  />
                  <PanelTextInput
                    value={recommendNumTargets}
                    onChange={(event) => setRecommendNumTargets(event.target.value)}
                  />
                </div>
              )}
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('selectedPerCluster')}
                  tooltip={t('selectedPerClusterTooltip')}
                />
                <PanelTextInput
                  value={recommendTopK}
                  onChange={(event) => setRecommendTopK(event.target.value)}
                  placeholder="1"
                />
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
              <label className="flex cursor-pointer items-center gap-3 text-sm">
                <Checkbox
                  checked={recommendEnableCluster}
                  onCheckedChange={(checked) => setRecommendEnableCluster(Boolean(checked))}
                />
                <InlineInfoLabel
                  label={t('enableDbscan')}
                  tooltip={t('enableDbscanTooltip')}
                />
              </label>
            </div>
            {recommendMode === 'single' ? (
              <div className="space-y-2">
                <InlineInfoLabel label={t('inferenceResultCsv')} required />
                <Input
                  type="file"
                  accept=".csv"
                  onChange={(event) => setRecommendSingleInferenceFiles(fileListToArray(event.target.files))}
                />
                <FileListPreview files={recommendSingleInferenceFiles} />
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
                  <InlineInfoLabel
                    label={t('multiTargetConfig')}
                    tooltip={t('multiTargetConfigTooltip')}
                  />
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label={t('targetNames')}
                      required
                      tooltip={t('targetNamesTooltip')}
                    />
                    <PanelTextInput
                      value={recommendTargetNames}
                      onChange={(event) => setRecommendTargetNames(event.target.value)}
                      placeholder="t1,t2,t3"
                    />
                  </div>
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label={t('weights')}
                      tooltip={t('weightsTooltip')}
                    />
                    <PanelTextInput
                      value={recommendWeightList}
                      onChange={(event) => setRecommendWeightList(event.target.value)}
                      placeholder="1.0,2.0,3.0"
                    />
                  </div>
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label={t('flexibility')}
                      tooltip={t('flexibilityTooltip')}
                    />
                    <PanelTextInput
                      value={recommendFlexibilityList}
                      onChange={(event) => setRecommendFlexibilityList(event.target.value)}
                      placeholder="0.1,0.2,0.3"
                    />
                  </div>
                </div>
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
                  <InlineInfoLabel
                    label={t('multiTargetUploads')}
                    tooltip={t('multiTargetUploadsTooltip')}
                  />
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label={t('inferenceResultCsvs')}
                      required
                      tooltip={t('inferenceResultCsvsTooltip')}
                    />
                    <Input
                      type="file"
                      accept=".csv"
                      multiple
                      onChange={(event) => setRecommendMultiInferenceFiles(fileListToArray(event.target.files))}
                    />
                    <FileListPreview files={recommendMultiInferenceFiles} />
                  </div>
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label={t('trainingCsvs')}
                      required
                      tooltip={t('trainingCsvsTooltip')}
                    />
                    <Input
                      type="file"
                      accept=".csv"
                      multiple
                      onChange={(event) => setRecommendMultiTrainingFiles(fileListToArray(event.target.files))}
                    />
                    <FileListPreview files={recommendMultiTrainingFiles} />
                  </div>
                </div>
              </div>
            )}
          </WorkbenchSection>
        </TabsContent>

        <TabsContent value="unielf-aided-design">
          <WorkbenchSection title={ts('taskConfig')} bodyClassName="grid gap-4">
            <div className="grid gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5 md:grid-cols-2">
              <div className="space-y-2 md:col-span-2">
                <InlineInfoLabel label={t('uploadDataset')} required />
              </div>
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('finetuneDataset')}
                  required
                  tooltip={t('finetuneDatasetTooltip')}
                />
                <Input
                  type="file"
                  accept=".csv"
                  multiple
                  onChange={(event) => setAidedFinetuneFiles(fileListToArray(event.target.files))}
                />
                <FileListPreview files={aidedFinetuneFiles} />
              </div>
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('inferenceDataset')}
                  required
                  tooltip={t('inferenceDatasetTooltip')}
                />
                <Input
                  type="file"
                  accept=".csv"
                  onChange={(event) => setAidedInferenceFile(fileListToArray(event.target.files)[0] ?? null)}
                />
                <FileListPreview files={aidedInferenceFile ? [aidedInferenceFile] : []} />
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <InlineInfoLabel label={t('targetColumnName')} required />
                <PanelTextInput
                  value={aidedTargetColumn}
                  onChange={(event) => setAidedTargetColumn(event.target.value)}
                  placeholder={t('enterTargetColumn')}
                />
              </div>
              <div className="space-y-2">
                <InlineInfoLabel label={t('pretrainedModel')} required />
                <Select value={aidedFinetuneModel} onValueChange={setAidedFinetuneModel}>
                  <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                    <SelectValue placeholder={t('selectPretrainedModel')} />
                  </SelectTrigger>
                  <SelectContent>
                    {PRETRAINED_MODEL_OPTIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={aidedIncludeTemperature}
                    onCheckedChange={(checked) => setAidedIncludeTemperature(Boolean(checked))}
                  />
                  <InlineInfoLabel
                    label={t('enableTempEncoding')}
                    tooltip={t('enableTempEncodingTooltip')}
                  />
                </label>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={aidedUseCustomYaml}
                    onCheckedChange={(checked) => setAidedUseCustomYaml(Boolean(checked))}
                  />
                  <InlineInfoLabel
                    label={t('useCustomYaml')}
                    tooltip={t('useCustomYamlTooltip')}
                  />
                </label>
              </div>
            </div>
            {(aidedIncludeTemperature || aidedUseCustomYaml) && (
              <div className="grid gap-4 md:grid-cols-2">
                {aidedIncludeTemperature ? (
                  <div className="space-y-2">
                    <InlineInfoLabel label={t('temperatureColumn')} required />
                    <Select value={aidedTemperatureColumn} onValueChange={setAidedTemperatureColumn}>
                      <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                        <SelectValue placeholder={t('selectTempColumn')} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="temperature[C]">temperature[C]</SelectItem>
                        <SelectItem value="temperature[K]">temperature[K]</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                ) : <div />}
                {aidedUseCustomYaml ? (
                  <div className="space-y-2">
                    <InlineInfoLabel label={t('uploadCustomYaml')} />
                    <Input
                      type="file"
                      accept=".yaml,.yml"
                      multiple
                      onChange={(event) => setAidedCustomYamlFiles(fileListToArray(event.target.files))}
                    />
                    <FileListPreview files={aidedCustomYamlFiles} />
                  </div>
                ) : null}
              </div>
            )}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 transition-colors hover:bg-slate-100/70">
                <label className="flex cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={aidedSaveFinetuneModel}
                    onCheckedChange={(checked) => setAidedSaveFinetuneModel(Boolean(checked))}
                  />
                  <InlineInfoLabel
                    label={t('saveFinetuneModel')}
                    tooltip={t('saveFinetuneModelTooltip')}
                  />
                </label>
              </div>
              <div className="space-y-2">
                <InlineInfoLabel
                  label={t('computeNodeType')}
                  tooltip={computeNodeTooltip}
                />
                <Select value={aidedJobMachine} onValueChange={setAidedJobMachine}>
                  <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'cursor-pointer')}>
                    <SelectValue placeholder={t('selectComputeNode')} />
                  </SelectTrigger>
                  <SelectContent>
                    {JOB_MACHINE_OPTIONS.map((item) => (
                      <SelectItem key={item} value={item}>
                        {item}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </WorkbenchSection>
        </TabsContent>
      </Tabs>

      <TaskSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        taskId={submittedTaskId}
        moduleId="uni-elf"
      />
    </UniElfPanelShell>
  )
}
