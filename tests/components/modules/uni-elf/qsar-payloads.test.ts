import { describe, expect, it } from 'vitest'

import {
  buildQsarAidedDesignSubmission,
  buildQsarFinetuneSubmission,
  buildQsarInferenceSubmission,
  buildQsarRecommendSubmission,
} from '@/components/modules/uni-elf/qsar-payloads'

function createTestFile(contents: string, filename: string, type: string): File {
  const file = new File([contents], filename, { type })
  Object.defineProperty(file, 'arrayBuffer', {
    value: async () => new TextEncoder().encode(contents).buffer,
  })
  return file
}

describe('qsar payload serializers', () => {
  it('builds the finetune payload with uploaded dataset and optional yaml', async () => {
    const payload = await buildQsarFinetuneSubmission({
      datasetFiles: [createTestFile('smiles,target\nCC,1.2', 'train.csv', 'text/csv')],
      targetColumn: 'target',
      finetuneModel: '/app/models/20250605.pretrain.pt',
      finetuneJobMachine: '1 * NVIDIA V100_32g',
      includeTemperature: true,
      temperatureColumn: 'temperature[C]',
      outputDir: './outputs',
      useCustomYaml: true,
      customYamlFiles: [createTestFile('train:\n  group_size: 2', 'custom.yaml', 'text/yaml')],
    })

    expect(payload).toEqual({
      input: {
        sub_model: 'finetune',
        csv_file: {
          input_csv: ['inputs/input_csv/train.csv'],
        },
        target_column: 'target',
        finetune_model: '/app/models/20250605.pretrain.pt',
        job_machine: '1 * NVIDIA V100_32g',
        include_temperature: true,
        temperature_column: 'temperature[C]',
        output_dir: './outputs',
        use_custom_yaml: true,
        custom_yaml: {
          input_custom_yaml: ['inputs/input_custom_yaml/custom.yaml'],
        },
        __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
        __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m2_cpu',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
      },
      files: [
        {
          input_field: 'input_csv',
          filename: 'train.csv',
          content_base64: 'c21pbGVzLHRhcmdldApDQywxLjI=',
        },
        {
          input_field: 'input_custom_yaml',
          filename: 'custom.yaml',
          content_base64: 'dHJhaW46CiAgZ3JvdXBfc2l6ZTogMg==',
        },
      ],
    })
  })

  it('builds the inference payload with dataset, model, custom yaml, and job machine', async () => {
    const payload = await buildQsarInferenceSubmission({
      datasetFile: createTestFile('feature,value\nA,0.1', 'inference.csv', 'text/csv'),
      modelFile: createTestFile('model', 'seed-1.unielf', 'application/octet-stream'),
      outputDir: './outputs',
      jobMachine: 'c8_m16_cpu',
      useCustomYaml: true,
      customYamlFiles: [createTestFile('train:\n  group_size: 2', 'custom.yaml', 'text/yaml')],
    })

    expect(payload).toEqual({
      input: {
        sub_model: 'inference',
        input_csv: 'inputs/input_csv/inference.csv',
        input_model: 'inputs/input_model/seed-1.unielf',
        job_machine: 'c8_m16_cpu',
        output_dir: './outputs',
        use_custom_yaml: true,
        custom_yaml: {
          input_custom_yaml: ['inputs/input_custom_yaml/custom.yaml'],
        },
        __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
        __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m2_cpu',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
      },
      files: [
        {
          input_field: 'input_csv',
          filename: 'inference.csv',
          content_base64: 'ZmVhdHVyZSx2YWx1ZQpBLDAuMQ==',
        },
        {
          input_field: 'input_model',
          filename: 'seed-1.unielf',
          content_base64: 'bW9kZWw=',
        },
        {
          input_field: 'input_custom_yaml',
          filename: 'custom.yaml',
          content_base64: 'dHJhaW46CiAgZ3JvdXBfc2l6ZTogMg==',
        },
      ],
    })
  })

  it('builds the recommend payload for multi-target scoring', async () => {
    const payload = await buildQsarRecommendSubmission({
      mode: 'multi',
      outputDir: './outputs',
      enableCluster: true,
      topK: 3,
      targetColumn: '',
      singleInferenceFiles: [],
      multiInferenceFiles: [
        createTestFile('id,t1_pred\n1,0.2', 'conductivity_inference.csv', 'text/csv'),
      ],
      multiTrainingFiles: [
        createTestFile('id,t1\n1,0.1', 'conductivity_training.csv', 'text/csv'),
      ],
      targetNamesText: 'conductivity,stability',
      weightListText: '1.0,0.5',
      flexibilityListText: '0.1,0.0',
      numTargets: 2,
    })

    expect(payload).toEqual({
      input: {
        sub_model: 'recommend',
        recommend_mode: 'multi',
        output_dir: './outputs',
        enable_cluster: true,
        top_k: 3,
        num_targets: 2,
        multi_params: {
          a_target_list: 'conductivity,stability',
          b_weight_list: '1.0,0.5',
          c_flexibility_list: '0.1,0.0',
        },
        multi_uploads: {
          inference_csvs: ['inputs/inference_csvs/conductivity_inference.csv'],
          training_csvs: ['inputs/training_csvs/conductivity_training.csv'],
        },
        single_inference: {},
        __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
        __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m2_cpu',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
      },
      files: [
        {
          input_field: 'inference_csvs',
          filename: 'conductivity_inference.csv',
          content_base64: 'aWQsdDFfcHJlZAoxLDAuMg==',
        },
        {
          input_field: 'training_csvs',
          filename: 'conductivity_training.csv',
          content_base64: 'aWQsdDEKMSwwLjE=',
        },
      ],
    })
  })

  it('builds the recommend payload for single-target scoring', async () => {
    const payload = await buildQsarRecommendSubmission({
      mode: 'single',
      outputDir: './outputs',
      enableCluster: false,
      topK: 1,
      targetColumn: 'LFCE',
      singleInferenceFiles: [
        createTestFile('id,LFCE_pred\n1,0.2', 'LFCE_inference.csv', 'text/csv'),
      ],
      multiInferenceFiles: [],
      multiTrainingFiles: [],
      targetNamesText: '',
      weightListText: '',
      flexibilityListText: '',
      numTargets: null,
    })

    expect(payload).toEqual({
      input: {
        sub_model: 'recommend',
        recommend_mode: 'single',
        output_dir: './outputs',
        enable_cluster: false,
        top_k: 1,
        target_column: 'LFCE',
        multi_params: {},
        multi_uploads: {
          inference_csvs: 'inputs/inference_csvs/undefined',
          training_csvs: 'inputs/training_csvs/undefined',
        },
        single_inference: {
          inference_csv: ['inputs/inference_csv/LFCE_inference.csv'],
        },
        __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
        __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m2_cpu',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
      },
      files: [
        {
          input_field: 'inference_csv',
          filename: 'LFCE_inference.csv',
          content_base64: 'aWQsTEZDRV9wcmVkCjEsMC4y',
        },
      ],
    })
  })

  it('builds the aided design payload with finetune and inference datasets', async () => {
    const payload = await buildQsarAidedDesignSubmission({
      finetuneFiles: [createTestFile('smiles,target\nCC,1.2', 'finetune.csv', 'text/csv')],
      inferenceFile: createTestFile('smiles\nCC', 'design.csv', 'text/csv'),
      targetColumn: 'target',
      finetuneModel: '/app/models/250513.pretrain.pt',
      includeTemperature: false,
      temperatureColumn: 'temperature[C]',
      finetuneJobMachine: 'c12_m64_1 * NVIDIA L4',
      saveFinetuneModel: true,
      outputDir: './outputs',
      useCustomYaml: false,
      customYamlFiles: [],
      returnFormulationReprs: true,
    })

    expect(payload).toEqual({
      input: {
        sub_model: 'unielf-aided-design',
        input_csvs: {
          finetune_csv: ['inputs/finetune_csv/finetune.csv'],
          inference_csv: ['inputs/inference_csv/design.csv'],
        },
        target_column: 'target',
        finetune_model: '/app/models/250513.pretrain.pt',
        include_temperature: false,
        temperature_column: 'temperature[C]',
        finetune_job_machine: 'c12_m64_1 * NVIDIA L4',
        save_finetune_model: true,
        output_dir: './outputs',
        use_custom_yaml: false,
        __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
        __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
        __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m2_cpu',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
        __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
      },
      files: [
        {
          input_field: 'finetune_csv',
          filename: 'finetune.csv',
          content_base64: 'c21pbGVzLHRhcmdldApDQywxLjI=',
        },
        {
          input_field: 'inference_csv',
          filename: 'design.csv',
          content_base64: 'c21pbGVzCkND',
        },
      ],
    })
  })
})
