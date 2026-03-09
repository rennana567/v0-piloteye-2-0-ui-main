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
          input_csv: ['train.csv'],
        },
        target_column: 'target',
        finetune_model: '/app/models/20250605.pretrain.pt',
        include_temperature: true,
        temperature_column: 'temperature[C]',
        output_dir: './outputs',
        use_custom_yaml: true,
        custom_yaml: {
          input_custom_yaml: ['custom.yaml'],
        },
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

  it('builds the inference payload with dataset, model, and task list', async () => {
    const payload = await buildQsarInferenceSubmission({
      datasetFile: createTestFile('feature,value\nA,0.1', 'inference.csv', 'text/csv'),
      modelFile: createTestFile('model', 'seed-1.unielf', 'application/octet-stream'),
      outputDir: './outputs',
      useCustomYaml: false,
      customYamlFiles: [],
      returnFormulationReprs: true,
      includingEveryModelFormulationRepr: false,
      keepEveryModelResults: true,
      groupSize: 2,
      tasks: [
        { name: 'seed-1', wdir: 'tasks/seed-1' },
        { name: 'seed-2', wdir: 'tasks/seed-2' },
      ],
    })

    expect(payload).toEqual({
      input: {
        sub_model: 'inference',
        input_csv: 'inference.csv',
        input_model: 'seed-1.unielf',
        output_dir: './outputs',
        use_custom_yaml: false,
        return_formulation_reprs: true,
        including_every_model_formulation_repr: false,
        keep_every_model_results: true,
        group_size: 2,
        tasks: [
          { name: 'seed-1', wdir: 'tasks/seed-1' },
          { name: 'seed-2', wdir: 'tasks/seed-2' },
        ],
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
          inference_csvs: ['conductivity_inference.csv'],
          training_csvs: ['conductivity_training.csv'],
        },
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
          finetune_csv: ['finetune.csv'],
          inference_csv: ['design.csv'],
        },
        target_column: 'target',
        finetune_model: '/app/models/250513.pretrain.pt',
        include_temperature: false,
        temperature_column: 'temperature[C]',
        finetune_job_machine: 'c12_m64_1 * NVIDIA L4',
        save_finetune_model: true,
        output_dir: './outputs',
        use_custom_yaml: false,
        return_formulation_reprs: true,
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
