'use client'

import type { ReactNode } from 'react'
import { useMemo, useState } from 'react'
import { BrainCircuit, GitBranchPlus, Info, Sparkles, Target } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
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

type TaskDraft = {
  id: string
  name: string
  wdir: string
}

const QSAR_SUB_MODELS: Array<{
  id: QsarSubModel
  label: string
  hint: string
  icon: typeof Sparkles
}> = [
    { id: 'finetune', label: 'Finetune', hint: 'Upload data and launch supervised training.', icon: BrainCircuit },
    { id: 'inference', label: 'Inference', hint: 'Run trained artifacts against fresh formulation data.', icon: Target },
    { id: 'recommend', label: 'Recommend', hint: 'Score single-target or multi-target candidates.', icon: Sparkles },
    { id: 'unielf-aided-design', label: 'Aided Design', hint: 'Chain finetune and inference into one workflow.', icon: GitBranchPlus },
  ]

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
  if (!files.length) {
    return <p className="text-xs text-slate-500">No files selected.</p>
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

function parseTaskDrafts(tasks: TaskDraft[]): Array<{ name: string; wdir: string }> {
  return tasks
    .map((item) => ({
      name: item.name.trim(),
      wdir: item.wdir.trim(),
    }))
    .filter((item) => item.name && item.wdir)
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
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '2.3',
    successTitle: 'QSAR task submitted',
    successDescription: 'UniELF-QSAR workflow has been queued.',
  })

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
  const [inferenceReturnFormulationReprs, setInferenceReturnFormulationReprs] = useState(true)
  const [inferenceIncludeEveryModelRepr, setInferenceIncludeEveryModelRepr] = useState(false)
  const [inferenceKeepEveryModelResults, setInferenceKeepEveryModelResults] = useState(true)
  const [inferenceGroupSize, setInferenceGroupSize] = useState('2')
  const [inferenceTasks, setInferenceTasks] = useState<TaskDraft[]>([
    { id: 'task-1', name: 'seed-1', wdir: 'tasks/seed-1' },
  ])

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
    [activeTab],
  )

  const validate = () => {
    if (activeTab === 'finetune') {
      if (!finetuneDatasetFiles.length) return 'Finetune requires at least one training dataset.'
      if (!finetuneTargetColumn.trim()) return 'Target column is required for finetune.'
      if (!finetuneModel.trim()) return 'Pretrained model is required for finetune.'
      if (finetuneUseCustomYaml && !finetuneCustomYamlFiles.length) return 'Enable custom YAML only when a YAML file is selected.'
      return null
    }

    if (activeTab === 'inference') {
      if (!inferenceDatasetFile) return 'Inference requires one input dataset.'
      if (!inferenceModelFile) return 'Inference requires one trained model artifact.'
      if (!parseTaskDrafts(inferenceTasks).length) return 'Add at least one task entry for inference.'
      if (inferenceUseCustomYaml && !inferenceCustomYamlFiles.length) return 'Enable custom YAML only when a YAML file is selected.'
      return null
    }

    if (activeTab === 'recommend') {
      if (recommendMode === 'single' && !recommendSingleInferenceFiles.length) {
        return 'Single-target recommendation requires one inference CSV.'
      }
      if (recommendMode === 'multi') {
        if (!recommendMultiInferenceFiles.length || !recommendMultiTrainingFiles.length) {
          return 'Multi-target recommendation requires both inference and training CSV uploads.'
        }
        if (!recommendTargetNames.trim()) return 'Target names are required for multi-target recommendation.'
      }
      return null
    }

    if (!aidedFinetuneFiles.length) return 'Aided design requires at least one finetune dataset.'
    if (!aidedInferenceFile) return 'Aided design requires one inference dataset.'
    if (!aidedTargetColumn.trim()) return 'Target column is required for aided design.'
    if (aidedUseCustomYaml && !aidedCustomYamlFiles.length) return 'Enable custom YAML only when a YAML file is selected.'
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
          useCustomYaml: inferenceUseCustomYaml,
          customYamlFiles: inferenceCustomYamlFiles,
          returnFormulationReprs: inferenceReturnFormulationReprs,
          includingEveryModelFormulationRepr: inferenceIncludeEveryModelRepr,
          keepEveryModelResults: inferenceKeepEveryModelResults,
          groupSize: Number(inferenceGroupSize || 2),
          tasks: parseTaskDrafts(inferenceTasks),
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

    // Always show dialog, even if taskId is null (button will be disabled)
    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
  }

  return (
    <UniElfPanelShell
      title="UniELF-QSAR"
      description="Choose a sub-workflow, configure formulation modeling parameters, and submit everything through the shared Uni-ELF gateway."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      submitLabel={`Run ${activeMeta.label}`}
      summary={
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-900">{activeMeta.label}</p>
          <p className="text-xs leading-5 text-slate-500">{activeMeta.hint}</p>
          {submitError ? <p className="text-xs text-red-600">{submitError}</p> : null}
        </div>
      }
    >
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as QsarSubModel)} className="gap-5">
        <WorkbenchSection
          title="Choose a sub-workflow"
          description="All four QSAR sub-models live under the same public module 2.3. The selected tab controls the submitted `input.sub_model`."
        >
          <TabsList className="grid h-auto w-full auto-rows-fr grid-cols-1 items-stretch gap-2 rounded-2xl bg-slate-100/80 p-2 sm:grid-cols-2 xl:grid-cols-4">
            {QSAR_SUB_MODELS.map((item) => {
              const Icon = item.icon
              return (
                <TabsTrigger
                  key={item.id}
                  value={item.id}
                  className="h-auto w-full min-w-0 items-start justify-start whitespace-normal rounded-xl border border-transparent px-3 py-3 text-left data-[state=active]:border-slate-200 data-[state=active]:bg-white"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="rounded-lg bg-blue-50 p-2 text-blue-600">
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
          <WorkbenchSection title="Task Configuration" bodyClassName="grid max-w-3xl gap-4">
              <div className="space-y-2">
                <InlineInfoLabel label="Training Dataset" required />
                <Input
                  type="file"
                  accept=".csv"
                  multiple
                  onChange={(event) => setFinetuneDatasetFiles(fileListToArray(event.target.files))}
                />
                <p className="text-xs text-slate-500">Upload one or more CSV files for finetune.</p>
                <FileListPreview files={finetuneDatasetFiles} />
              </div>
              <div className="space-y-2">
                <InlineInfoLabel label="Target Column Name" required />
                <PanelTextInput
                  value={finetuneTargetColumn}
                  onChange={(event) => setFinetuneTargetColumn(event.target.value)}
                  placeholder="Enter the target column name"
                />
              </div>
              <div className="space-y-2">
                <InlineInfoLabel label="Pretrained Model" required />
                <Select value={finetuneModel} onValueChange={setFinetuneModel}>
                  <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
                    <SelectValue placeholder="Select a pretrained model" />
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
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
                <label className="flex items-center gap-3 text-sm">
                  <Checkbox
                    checked={finetuneIncludeTemperature}
                    onCheckedChange={(checked) => setFinetuneIncludeTemperature(Boolean(checked))}
                  />
                  <InlineInfoLabel
                    label="Enable temperature encoding"
                    tooltip="Enable temperature encoding. Make sure both your training set and inference dataset contain the same temperature column, and that the temperature values are complete."
                  />
                </label>
              </div>
              {finetuneIncludeTemperature ? (
                <div className="space-y-2">
                  <InlineInfoLabel label="Temperature Column" required />
                  <Select value={finetuneTemperatureColumn} onValueChange={setFinetuneTemperatureColumn}>
                    <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
                      <SelectValue placeholder="Select a temperature column" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="temperature[C]">temperature[C]</SelectItem>
                      <SelectItem value="temperature[K]">temperature[K]</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
                <label className="flex items-center gap-3 text-sm">
                  <Checkbox
                    checked={finetuneUseCustomYaml}
                    onCheckedChange={(checked) => setFinetuneUseCustomYaml(Boolean(checked))}
                  />
                  <InlineInfoLabel
                    label="Use custom YAML overrides"
                    tooltip="[Developer Feature] Use settings from a custom YAML file when enabled."
                  />
                </label>
              </div>
              {finetuneUseCustomYaml ? (
                <div className="space-y-2">
                  <InlineInfoLabel label="Upload Custom Task YAML File" />
                  <Input type="file" accept=".yaml,.yml" multiple onChange={(event) => setFinetuneCustomYamlFiles(fileListToArray(event.target.files))} />
                  <FileListPreview files={finetuneCustomYamlFiles} />
                </div>
              ) : null}
              <div className="space-y-2">
                <InlineInfoLabel
                  label="Compute Node Type"
                  tooltip={(
                    <>
                      <p>The compute node type used to run your task. This Job Machine is the node that executes the compute workload.</p>
                      <p>
                        For machine details and pricing, see{' '}
                        <a
                          href="https://bohrium.dp.tech/profiler"
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 underline"
                        >
                          https://bohrium.dp.tech/profiler
                        </a>
                        .
                      </p>
                      <p>Please note that you may also see machine options in Bohrium Options. Those are management nodes for orchestrating the workflow, and a smaller node is usually sufficient there.</p>
                    </>
                  )}
                />
                <Select value={finetuneJobMachine} onValueChange={setFinetuneJobMachine}>
                  <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
                    <SelectValue placeholder="Select a compute node type" />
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
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <WorkbenchSection title="Task Configuration" bodyClassName="grid gap-4">
              <PanelField label="Inference Dataset">
                <Input type="file" accept=".csv" onChange={(event) => setInferenceDatasetFile(fileListToArray(event.target.files)[0] ?? null)} />
                <FileListPreview files={inferenceDatasetFile ? [inferenceDatasetFile] : []} />
              </PanelField>
              <PanelField label="Model Artifact">
                <Input type="file" accept=".unielf" onChange={(event) => setInferenceModelFile(fileListToArray(event.target.files)[0] ?? null)} />
                <FileListPreview files={inferenceModelFile ? [inferenceModelFile] : []} />
              </PanelField>
              {inferenceUseCustomYaml ? (
                <PanelField label="Custom YAML">
                  <Input type="file" accept=".yaml,.yml" multiple onChange={(event) => setInferenceCustomYamlFiles(fileListToArray(event.target.files))} />
                  <FileListPreview files={inferenceCustomYamlFiles} />
                </PanelField>
              ) : null}
            </WorkbenchSection>
            <WorkbenchSection title="Execution Options" bodyClassName="space-y-3">
              <PanelTextInput value={inferenceOutputDir} onChange={(event) => setInferenceOutputDir(event.target.value)} placeholder="./outputs" />
              <PanelTextInput value={inferenceGroupSize} onChange={(event) => setInferenceGroupSize(event.target.value)} placeholder="2" />
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Use custom YAML overrides</span>
                <Switch checked={inferenceUseCustomYaml} onCheckedChange={setInferenceUseCustomYaml} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Return formulation representations</span>
                <Switch checked={inferenceReturnFormulationReprs} onCheckedChange={setInferenceReturnFormulationReprs} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Include representations from every model</span>
                <Switch checked={inferenceIncludeEveryModelRepr} onCheckedChange={setInferenceIncludeEveryModelRepr} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Keep every model result file</span>
                <Switch checked={inferenceKeepEveryModelResults} onCheckedChange={setInferenceKeepEveryModelResults} />
              </label>
            </WorkbenchSection>
          </div>
          <WorkbenchSection
            title="Task List"
            description="Map each inference run to a model work directory. These entries are serialized into `input.tasks`."
            actions={
              <Button
                type="button"
                variant="outline"
                onClick={() => setInferenceTasks((prev) => [...prev, { id: `task-${Date.now()}`, name: '', wdir: '' }])}
              >
                Add task
              </Button>
            }
          >
            <div className="space-y-3">
              {inferenceTasks.map((task) => (
                <div key={task.id} className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 md:grid-cols-[180px_minmax(0,1fr)_auto]">
                  <PanelTextInput
                    value={task.name}
                    onChange={(event) => setInferenceTasks((prev) => prev.map((item) => item.id === task.id ? { ...item, name: event.target.value } : item))}
                    placeholder="seed-1"
                  />
                  <PanelTextInput
                    value={task.wdir}
                    onChange={(event) => setInferenceTasks((prev) => prev.map((item) => item.id === task.id ? { ...item, wdir: event.target.value } : item))}
                    placeholder="tasks/seed-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setInferenceTasks((prev) => prev.length > 1 ? prev.filter((item) => item.id !== task.id) : prev)}
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
          </WorkbenchSection>
        </TabsContent>

        <TabsContent value="recommend">
          <WorkbenchSection title="Task Configuration" bodyClassName="grid max-w-3xl gap-4">
            <div className="space-y-2">
              <InlineInfoLabel
                label="Recommendation Mode"
                tooltip="Choose single-target EI or multi-target MEI recommendation."
              />
              <Select value={recommendMode} onValueChange={(value: 'single' | 'multi') => setRecommendMode(value)}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">Single target EI</SelectItem>
                  <SelectItem value="multi">Multi target MEI</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {recommendMode === 'single' ? (
              <div className="space-y-2">
                <InlineInfoLabel
                  label="Target Column Name (Optional Auto Detect)"
                  tooltip="If left empty and the file contains only one *_pred column, that column prefix will be used as the target name automatically."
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
                  label="Number of Targets"
                  tooltip="Optional. Leave empty to infer from the uploaded files or target list. At least 2 targets are required."
                />
                <PanelTextInput
                  value={recommendNumTargets}
                  onChange={(event) => setRecommendNumTargets(event.target.value)}
                />
              </div>
            )}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
              <label className="flex items-center gap-3 text-sm">
                <Checkbox
                  checked={recommendEnableCluster}
                  onCheckedChange={(checked) => setRecommendEnableCluster(Boolean(checked))}
                />
                <InlineInfoLabel
                  label="Enable DBSCAN clustering"
                  tooltip="Disable this to output scoring results only, without clustering or cluster-based selection."
                />
              </label>
            </div>
            <div className="space-y-2">
              <InlineInfoLabel
                label="Selected Count Per Cluster"
                tooltip="Number of formulations selected from each cluster. This only applies when clustering is enabled."
              />
              <PanelTextInput
                value={recommendTopK}
                onChange={(event) => setRecommendTopK(event.target.value)}
                placeholder="1"
              />
            </div>
            {recommendMode === 'single' ? (
              <>
                <div className="space-y-2">
                  <InlineInfoLabel label="Inference Result CSV" required />
                  <Input
                    type="file"
                    accept=".csv"
                    onChange={(event) => setRecommendSingleInferenceFiles(fileListToArray(event.target.files))}
                  />
                  <FileListPreview files={recommendSingleInferenceFiles} />
                </div>
              </>
            ) : (
              <>
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
                  <InlineInfoLabel
                    label="Multi-Target Parameter Configuration"
                    tooltip="Target names, weights, and flexibility values correspond one-to-one by order, using comma-separated values."
                  />
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label="Target Names"
                      required
                      tooltip="Comma-separated, for example: t1,t2,t3"
                    />
                    <PanelTextInput
                      value={recommendTargetNames}
                      onChange={(event) => setRecommendTargetNames(event.target.value)}
                      placeholder="t1,t2,t3"
                    />
                  </div>
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label="Weights"
                      tooltip="Comma-separated, for example: 1.0,2.0,3.0 in target order. Leave empty to default all values to 1.0."
                    />
                    <PanelTextInput
                      value={recommendWeightList}
                      onChange={(event) => setRecommendWeightList(event.target.value)}
                      placeholder="1.0,2.0,3.0"
                    />
                  </div>
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label="Flexibility"
                      tooltip="Comma-separated, for example: 0.1,0.2,0.3 in target order. Leave empty to default all values to 0.0."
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
                    label="Multi-Target Data Uploads"
                    tooltip="Upload all target inference and training data at once following the naming convention."
                  />
                  <div className="space-y-2">
                    <InlineInfoLabel
                      label="Inference Result CSVs (Multiple Files)"
                      required
                      tooltip="Upload inference results for all targets together. Filenames must match {target}_inference.csv, for example t1_inference.csv. Custom suffixes are also supported: {target}_inference_*.csv, for example t1_inference_v1.csv."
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
                      label="Training CSVs (Multiple Files)"
                      required
                      tooltip="Upload training datasets for all targets together. Filenames must match {target}_training.csv, for example t1_training.csv. Custom suffixes are also supported: {target}_training_*.csv, for example t1_training_v1.csv."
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
              </>
            )}
          </WorkbenchSection>
        </TabsContent>

        <TabsContent value="unielf-aided-design">
          <WorkbenchSection title="Task Configuration" bodyClassName="grid max-w-3xl gap-4">
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-5">
              <InlineInfoLabel label="Upload Dataset" required />
              <div className="space-y-2">
                <InlineInfoLabel
                  label="Finetune Dataset"
                  required
                  tooltip="Dataset used for finetuning. Multiple files are supported."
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
                  label="Inference Dataset"
                  required
                  tooltip="Dataset used for inference. Do not upload multiple files. Only a single file is effective."
                />
                <Input
                  type="file"
                  accept=".csv"
                  onChange={(event) => setAidedInferenceFile(fileListToArray(event.target.files)[0] ?? null)}
                />
                <FileListPreview files={aidedInferenceFile ? [aidedInferenceFile] : []} />
              </div>
            </div>
            <div className="space-y-2">
              <InlineInfoLabel label="Target Column Name" required />
              <PanelTextInput
                value={aidedTargetColumn}
                onChange={(event) => setAidedTargetColumn(event.target.value)}
                placeholder="Enter the target column name"
              />
            </div>
            <div className="space-y-2">
              <InlineInfoLabel label="Pretrained Model" required />
              <Select value={aidedFinetuneModel} onValueChange={setAidedFinetuneModel}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
                  <SelectValue placeholder="Select a pretrained model" />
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
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
              <label className="flex items-center gap-3 text-sm">
                <Checkbox
                  checked={aidedSaveFinetuneModel}
                  onCheckedChange={(checked) => setAidedSaveFinetuneModel(Boolean(checked))}
                />
                <InlineInfoLabel
                  label="Save finetuned model file"
                  tooltip="When enabled, the model artifact produced by finetuning will be saved to the output directory and can be used for subsequent inference tasks."
                />
              </label>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
              <label className="flex items-center gap-3 text-sm">
                <Checkbox
                  checked={aidedIncludeTemperature}
                  onCheckedChange={(checked) => setAidedIncludeTemperature(Boolean(checked))}
                />
                <InlineInfoLabel
                  label="Enable temperature encoding"
                  tooltip="Enable temperature encoding. Make sure both your training set and inference dataset contain the same temperature column, and that the temperature values are complete."
                />
              </label>
            </div>
            {aidedIncludeTemperature ? (
              <div className="space-y-2">
                <InlineInfoLabel label="Temperature Column" required />
                <Select value={aidedTemperatureColumn} onValueChange={setAidedTemperatureColumn}>
                  <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
                    <SelectValue placeholder="Select a temperature column" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="temperature[C]">temperature[C]</SelectItem>
                    <SelectItem value="temperature[K]">temperature[K]</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5">
              <label className="flex items-center gap-3 text-sm">
                <Checkbox
                  checked={aidedUseCustomYaml}
                  onCheckedChange={(checked) => setAidedUseCustomYaml(Boolean(checked))}
                />
                <InlineInfoLabel
                  label="Use custom YAML overrides"
                  tooltip="[Developer Feature] Use settings from a custom YAML file when enabled."
                />
              </label>
            </div>
            {aidedUseCustomYaml ? (
              <div className="space-y-2">
                <InlineInfoLabel label="Upload Custom Task YAML File" />
                <Input
                  type="file"
                  accept=".yaml,.yml"
                  multiple
                  onChange={(event) => setAidedCustomYamlFiles(fileListToArray(event.target.files))}
                />
                <FileListPreview files={aidedCustomYamlFiles} />
              </div>
            ) : null}
            <div className="space-y-2">
              <InlineInfoLabel
                label="Compute Node Type"
                tooltip={(
                  <>
                    <p>The compute node type used to run your task. This Job Machine is the node that executes the compute workload.</p>
                    <p>
                      For machine details and pricing, see{' '}
                      <a
                        href="https://bohrium.dp.tech/profiler"
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 underline"
                      >
                        https://bohrium.dp.tech/profiler
                      </a>
                      .
                    </p>
                    <p>Please note that you may also see machine options in Bohrium Options. Those are management nodes for orchestrating the workflow, and a smaller node is usually sufficient there.</p>
                  </>
                )}
              />
              <Select value={aidedJobMachine} onValueChange={setAidedJobMachine}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
                  <SelectValue placeholder="Select a compute node type" />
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
