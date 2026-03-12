import type { UniElfTaskUploadFile } from '@/lib/uni-elf/types'

type SubmissionWithFiles = {
  input: Record<string, unknown>
  files: UniElfTaskUploadFile[]
}

type TaskDraft = {
  name: string
  wdir: string
}

const DEFAULT_BOHRIUM_SYSTEM_FIELDS = {
  __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
  __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
  __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m2_cpu',
  __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
  __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
} as const

async function toBase64(file: File): Promise<string> {
  const buffer = await file.arrayBuffer()
  let binary = ''
  const bytes = new Uint8Array(buffer)
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return globalThis.btoa(binary)
}

async function buildUploadFiles(
  files: File[],
  inputField: string,
): Promise<UniElfTaskUploadFile[]> {
  return Promise.all(
    files.map(async (file) => ({
      input_field: inputField,
      filename: file.name,
      content_base64: await toBase64(file),
    })),
  )
}

export async function buildQsarFinetuneSubmission(args: {
  datasetFiles: File[]
  targetColumn: string
  finetuneModel: string
  finetuneJobMachine: string
  includeTemperature: boolean
  temperatureColumn: string
  outputDir: string
  useCustomYaml: boolean
  customYamlFiles: File[]
}): Promise<SubmissionWithFiles> {
  const files = [
    ...(await buildUploadFiles(args.datasetFiles, 'input_csv')),
    ...(args.useCustomYaml ? await buildUploadFiles(args.customYamlFiles, 'input_custom_yaml') : []),
  ]

  const input: Record<string, unknown> = {
    sub_model: 'finetune',
    csv_file: {
      input_csv: args.datasetFiles.map((file) => `inputs/input_csv/${file.name}`),
    },
    target_column: args.targetColumn,
    finetune_model: args.finetuneModel,
    job_machine: args.finetuneJobMachine,
    include_temperature: args.includeTemperature,
    temperature_column: args.temperatureColumn,
    output_dir: args.outputDir,
    use_custom_yaml: args.useCustomYaml,
    ...DEFAULT_BOHRIUM_SYSTEM_FIELDS,
  }

  if (args.useCustomYaml) {
    input.custom_yaml = {
      input_custom_yaml: args.customYamlFiles.map((file) => `inputs/input_custom_yaml/${file.name}`),
    }
  }

  return { input, files }
}

export async function buildQsarInferenceSubmission(args: {
  datasetFile: File
  modelFile: File
  outputDir: string
  useCustomYaml: boolean
  customYamlFiles: File[]
  returnFormulationReprs: boolean
  includingEveryModelFormulationRepr: boolean
  keepEveryModelResults: boolean
  groupSize: number
  tasks: TaskDraft[]
}): Promise<SubmissionWithFiles> {
  const files = [
    ...(await buildUploadFiles([args.datasetFile], 'input_csv')),
    ...(await buildUploadFiles([args.modelFile], 'input_model')),
    ...(args.useCustomYaml ? await buildUploadFiles(args.customYamlFiles, 'input_custom_yaml') : []),
  ]

  const input: Record<string, unknown> = {
    sub_model: 'inference',
    input_csv: args.datasetFile.name,
    input_model: args.modelFile.name,
    output_dir: args.outputDir,
    use_custom_yaml: args.useCustomYaml,
    return_formulation_reprs: args.returnFormulationReprs,
    including_every_model_formulation_repr: args.includingEveryModelFormulationRepr,
    keep_every_model_results: args.keepEveryModelResults,
    group_size: args.groupSize,
    tasks: args.tasks,
  }

  if (args.useCustomYaml) {
    input.custom_yaml = {
      input_custom_yaml: args.customYamlFiles.map((file) => file.name),
    }
  }

  return { input, files }
}

export async function buildQsarRecommendSubmission(args: {
  mode: 'single' | 'multi'
  outputDir: string
  enableCluster: boolean
  topK: number
  targetColumn: string
  singleInferenceFiles: File[]
  multiInferenceFiles: File[]
  multiTrainingFiles: File[]
  targetNamesText: string
  weightListText: string
  flexibilityListText: string
  numTargets: number | null
}): Promise<SubmissionWithFiles> {
  if (args.mode === 'single') {
    return {
      input: {
        sub_model: 'recommend',
        recommend_mode: 'single',
        output_dir: args.outputDir,
        enable_cluster: args.enableCluster,
        top_k: args.topK,
        target_column: args.targetColumn,
        multi_params: {},
        multi_uploads: {
          inference_csvs: 'inputs/inference_csvs/undefined',
          training_csvs: 'inputs/training_csvs/undefined',
        },
        single_inference: {
          inference_csv: args.singleInferenceFiles.map((file) => `inputs/inference_csv/${file.name}`),
        },
        ...DEFAULT_BOHRIUM_SYSTEM_FIELDS,
      },
      files: await buildUploadFiles(args.singleInferenceFiles, 'inference_csv'),
    }
  }

  return {
    input: {
      sub_model: 'recommend',
      recommend_mode: 'multi',
      output_dir: args.outputDir,
      enable_cluster: args.enableCluster,
      top_k: args.topK,
      ...(args.numTargets ? { num_targets: args.numTargets } : {}),
      multi_params: {
        a_target_list: args.targetNamesText,
        b_weight_list: args.weightListText,
        ...(args.flexibilityListText ? { c_flexibility_list: args.flexibilityListText } : {}),
      },
      multi_uploads: {
        inference_csvs: args.multiInferenceFiles.map((file) => `inputs/inference_csvs/${file.name}`),
        training_csvs: args.multiTrainingFiles.map((file) => `inputs/training_csvs/${file.name}`),
      },
      single_inference: {},
      ...DEFAULT_BOHRIUM_SYSTEM_FIELDS,
    },
    files: [
      ...(await buildUploadFiles(args.multiInferenceFiles, 'inference_csvs')),
      ...(await buildUploadFiles(args.multiTrainingFiles, 'training_csvs')),
    ],
  }
}

export async function buildQsarAidedDesignSubmission(args: {
  finetuneFiles: File[]
  inferenceFile: File
  targetColumn: string
  finetuneModel: string
  includeTemperature: boolean
  temperatureColumn: string
  finetuneJobMachine: string
  saveFinetuneModel: boolean
  outputDir: string
  useCustomYaml: boolean
  customYamlFiles: File[]
  returnFormulationReprs: boolean
}): Promise<SubmissionWithFiles> {
  const files = [
    ...(await buildUploadFiles(args.finetuneFiles, 'finetune_csv')),
    ...(await buildUploadFiles([args.inferenceFile], 'inference_csv')),
    ...(args.useCustomYaml ? await buildUploadFiles(args.customYamlFiles, 'input_custom_yaml') : []),
  ]

  const input: Record<string, unknown> = {
    sub_model: 'unielf-aided-design',
    input_csvs: {
      finetune_csv: args.finetuneFiles.map((file) => `inputs/finetune_csv/${file.name}`),
      inference_csv: [`inputs/inference_csv/${args.inferenceFile.name}`],
    },
    target_column: args.targetColumn,
    finetune_model: args.finetuneModel,
    include_temperature: args.includeTemperature,
    temperature_column: args.temperatureColumn,
    finetune_job_machine: args.finetuneJobMachine,
    save_finetune_model: args.saveFinetuneModel,
    output_dir: args.outputDir,
    use_custom_yaml: args.useCustomYaml,
    ...DEFAULT_BOHRIUM_SYSTEM_FIELDS,
  }

  if (args.useCustomYaml) {
    input.custom_yaml = {
      input_custom_yaml: args.customYamlFiles.map((file) => `inputs/input_custom_yaml/${file.name}`),
    }
  }

  return { input, files }
}
