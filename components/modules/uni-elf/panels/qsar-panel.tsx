'use client'

import { useMemo, useState } from 'react'
import { BrainCircuit, GitBranchPlus, Sparkles, Target } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { UniElfPanelShell, PanelField, PanelTextInput } from '../components/panel-shell'
import { UNI_ELF_INPUT_CLASS, WorkbenchNotice, WorkbenchOptionGroup, WorkbenchSection } from '../components/workbench'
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
  const [finetuneTargetColumn, setFinetuneTargetColumn] = useState('S(mol/mol)')
  const [finetuneModel, setFinetuneModel] = useState(PRETRAINED_MODEL_OPTIONS[0])
  const [finetuneIncludeTemperature, setFinetuneIncludeTemperature] = useState(false)
  const [finetuneTemperatureColumn, setFinetuneTemperatureColumn] = useState('temperature[C]')
  const [finetuneOutputDir, setFinetuneOutputDir] = useState('./outputs')
  const [finetuneUseCustomYaml, setFinetuneUseCustomYaml] = useState(false)
  const [finetuneCustomYamlFiles, setFinetuneCustomYamlFiles] = useState<File[]>([])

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
  const [recommendEnableCluster, setRecommendEnableCluster] = useState(true)
  const [recommendTopK, setRecommendTopK] = useState('1')
  const [recommendTargetColumn, setRecommendTargetColumn] = useState('')
  const [recommendSingleInferenceFiles, setRecommendSingleInferenceFiles] = useState<File[]>([])
  const [recommendMultiInferenceFiles, setRecommendMultiInferenceFiles] = useState<File[]>([])
  const [recommendMultiTrainingFiles, setRecommendMultiTrainingFiles] = useState<File[]>([])
  const [recommendTargetNames, setRecommendTargetNames] = useState('conductivity,stability')
  const [recommendWeightList, setRecommendWeightList] = useState('1.0,0.5')
  const [recommendFlexibilityList, setRecommendFlexibilityList] = useState('0.1,0.0')
  const [recommendNumTargets, setRecommendNumTargets] = useState('2')

  const [aidedFinetuneFiles, setAidedFinetuneFiles] = useState<File[]>([])
  const [aidedInferenceFile, setAidedInferenceFile] = useState<File | null>(null)
  const [aidedTargetColumn, setAidedTargetColumn] = useState('S(mol/mol)')
  const [aidedFinetuneModel, setAidedFinetuneModel] = useState(PRETRAINED_MODEL_OPTIONS[0])
  const [aidedIncludeTemperature, setAidedIncludeTemperature] = useState(false)
  const [aidedTemperatureColumn, setAidedTemperatureColumn] = useState('temperature[C]')
  const [aidedJobMachine, setAidedJobMachine] = useState('c12_m64_1 * NVIDIA L4')
  const [aidedSaveFinetuneModel, setAidedSaveFinetuneModel] = useState(true)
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
                      <span className="block whitespace-normal break-words text-xs leading-5 text-slate-500">{item.hint}</span>
                    </span>
                  </div>
                </TabsTrigger>
              )
            })}
          </TabsList>
        </WorkbenchSection>

        <TabsContent value="finetune">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <PanelField label="Training Dataset" description="Upload one or more CSV files for finetune.">
              <Input type="file" accept=".csv" multiple onChange={(event) => setFinetuneDatasetFiles(fileListToArray(event.target.files))} />
              <FileListPreview files={finetuneDatasetFiles} />
            </PanelField>
            <WorkbenchSection title="Training Configuration" bodyClassName="grid gap-3">
              <PanelTextInput value={finetuneTargetColumn} onChange={(event) => setFinetuneTargetColumn(event.target.value)} placeholder="S(mol/mol)" />
              <Select value={finetuneModel} onValueChange={setFinetuneModel}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}><SelectValue placeholder="Select a pretrained model" /></SelectTrigger>
                <SelectContent>{PRETRAINED_MODEL_OPTIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
              </Select>
              <PanelTextInput value={finetuneTemperatureColumn} onChange={(event) => setFinetuneTemperatureColumn(event.target.value)} placeholder="temperature[C]" />
              <PanelTextInput value={finetuneOutputDir} onChange={(event) => setFinetuneOutputDir(event.target.value)} placeholder="./outputs" />
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Enable temperature encoding</span>
                <Switch checked={finetuneIncludeTemperature} onCheckedChange={setFinetuneIncludeTemperature} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Use custom YAML overrides</span>
                <Switch checked={finetuneUseCustomYaml} onCheckedChange={setFinetuneUseCustomYaml} />
              </label>
              {finetuneUseCustomYaml ? (
                <>
                  <Input type="file" accept=".yaml,.yml" multiple onChange={(event) => setFinetuneCustomYamlFiles(fileListToArray(event.target.files))} />
                  <FileListPreview files={finetuneCustomYamlFiles} />
                </>
              ) : null}
            </WorkbenchSection>
          </div>
        </TabsContent>

        <TabsContent value="inference">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]">
            <WorkbenchSection title="Inputs" bodyClassName="grid gap-4">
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
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)]">
            <WorkbenchSection title="Recommendation Mode" bodyClassName="space-y-4">
              <Select value={recommendMode} onValueChange={(value: 'single' | 'multi') => setRecommendMode(value)}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="single">Single target EI</SelectItem>
                  <SelectItem value="multi">Multi target MEI</SelectItem>
                </SelectContent>
              </Select>
              <PanelTextInput value={recommendOutputDir} onChange={(event) => setRecommendOutputDir(event.target.value)} placeholder="./outputs" />
              <PanelTextInput value={recommendTopK} onChange={(event) => setRecommendTopK(event.target.value)} placeholder="1" />
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Enable DBSCAN clustering</span>
                <Switch checked={recommendEnableCluster} onCheckedChange={setRecommendEnableCluster} />
              </label>
              {recommendMode === 'single' ? (
                <>
                  <PanelTextInput value={recommendTargetColumn} onChange={(event) => setRecommendTargetColumn(event.target.value)} placeholder="conductivity" />
                  <PanelField label="Inference Result CSV">
                    <Input type="file" accept=".csv" onChange={(event) => setRecommendSingleInferenceFiles(fileListToArray(event.target.files))} />
                    <FileListPreview files={recommendSingleInferenceFiles} />
                  </PanelField>
                </>
              ) : (
                <div className="space-y-3">
                  <PanelTextInput value={recommendNumTargets} onChange={(event) => setRecommendNumTargets(event.target.value)} placeholder="2" />
                  <PanelTextInput value={recommendTargetNames} onChange={(event) => setRecommendTargetNames(event.target.value)} placeholder="conductivity,stability" />
                  <PanelTextInput value={recommendWeightList} onChange={(event) => setRecommendWeightList(event.target.value)} placeholder="1.0,0.5" />
                  <PanelTextInput value={recommendFlexibilityList} onChange={(event) => setRecommendFlexibilityList(event.target.value)} placeholder="0.1,0.0" />
                </div>
              )}
            </WorkbenchSection>
            <WorkbenchSection title="Data Uploads" bodyClassName="space-y-4">
              {recommendMode === 'single' ? (
                <WorkbenchNotice>Upload one inference result CSV containing `*_pred`, `*_pred_std`, and formulation representations for clustering.</WorkbenchNotice>
              ) : (
                <>
                  <PanelField label="Inference CSVs">
                    <Input type="file" accept=".csv" multiple onChange={(event) => setRecommendMultiInferenceFiles(fileListToArray(event.target.files))} />
                    <FileListPreview files={recommendMultiInferenceFiles} />
                  </PanelField>
                  <PanelField label="Training CSVs">
                    <Input type="file" accept=".csv" multiple onChange={(event) => setRecommendMultiTrainingFiles(fileListToArray(event.target.files))} />
                    <FileListPreview files={recommendMultiTrainingFiles} />
                  </PanelField>
                </>
              )}
            </WorkbenchSection>
          </div>
        </TabsContent>

        <TabsContent value="unielf-aided-design">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]">
            <WorkbenchSection title="Workflow Datasets" bodyClassName="space-y-4">
              <PanelField label="Finetune CSVs">
                <Input type="file" accept=".csv" multiple onChange={(event) => setAidedFinetuneFiles(fileListToArray(event.target.files))} />
                <FileListPreview files={aidedFinetuneFiles} />
              </PanelField>
              <PanelField label="Inference CSV">
                <Input type="file" accept=".csv" onChange={(event) => setAidedInferenceFile(fileListToArray(event.target.files)[0] ?? null)} />
                <FileListPreview files={aidedInferenceFile ? [aidedInferenceFile] : []} />
              </PanelField>
              {aidedUseCustomYaml ? (
                <PanelField label="Custom YAML">
                  <Input type="file" accept=".yaml,.yml" multiple onChange={(event) => setAidedCustomYamlFiles(fileListToArray(event.target.files))} />
                  <FileListPreview files={aidedCustomYamlFiles} />
                </PanelField>
              ) : null}
            </WorkbenchSection>
            <WorkbenchSection title="Aided Design Options" bodyClassName="space-y-3">
              <PanelTextInput value={aidedTargetColumn} onChange={(event) => setAidedTargetColumn(event.target.value)} placeholder="S(mol/mol)" />
              <Select value={aidedFinetuneModel} onValueChange={setAidedFinetuneModel}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}><SelectValue /></SelectTrigger>
                <SelectContent>{PRETRAINED_MODEL_OPTIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
              </Select>
              <Select value={aidedJobMachine} onValueChange={setAidedJobMachine}>
                <SelectTrigger className={UNI_ELF_INPUT_CLASS}><SelectValue /></SelectTrigger>
                <SelectContent>{JOB_MACHINE_OPTIONS.map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}</SelectContent>
              </Select>
              <PanelTextInput value={aidedTemperatureColumn} onChange={(event) => setAidedTemperatureColumn(event.target.value)} placeholder="temperature[C]" />
              <PanelTextInput value={aidedOutputDir} onChange={(event) => setAidedOutputDir(event.target.value)} placeholder="./outputs" />
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Enable temperature encoding</span>
                <Switch checked={aidedIncludeTemperature} onCheckedChange={setAidedIncludeTemperature} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Save finetuned model artifact</span>
                <Switch checked={aidedSaveFinetuneModel} onCheckedChange={setAidedSaveFinetuneModel} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Return formulation representations</span>
                <Switch checked={aidedReturnFormulationReprs} onCheckedChange={setAidedReturnFormulationReprs} />
              </label>
              <label className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-sm">
                <span>Use custom YAML overrides</span>
                <Switch checked={aidedUseCustomYaml} onCheckedChange={setAidedUseCustomYaml} />
              </label>
            </WorkbenchSection>
          </div>
        </TabsContent>
      </Tabs>

      <WorkbenchOptionGroup title="Submission Notes">
        <p className="text-sm leading-6 text-slate-600">
          Frontend validation only checks the presence of key parameters and files. The final `input` payload is still forwarded directly by the backend QSAR gateway.
        </p>
      </WorkbenchOptionGroup>

      <TaskSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        taskId={submittedTaskId}
        moduleId="uni-elf"
      />
    </UniElfPanelShell>
  )
}
