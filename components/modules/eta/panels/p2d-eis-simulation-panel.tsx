'use client'

import { useEffect, useMemo, useState, useCallback } from 'react'
import { useTranslations } from 'next-intl'
import {
  ChevronDown,
  ChevronUp,
  FileUp,
  FlaskConical,
  Plus,
  Settings,
  Trash2,
  Waves,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { toast } from '@/hooks/use-toast'

import { UniElfPanelShell } from '@/components/modules/uni-elf/components/panel-shell'
import { TaskSuccessDialog } from '@/components/modules/uni-elf/components/task-success-dialog'
import {
  UNI_ELF_INPUT_CLASS,
  WorkbenchNotice,
  WorkbenchOptionGroup,
  WorkbenchSection,
} from '@/components/modules/uni-elf/components/workbench'
import { listAppProjects, submitAppTask, type AppProjectItem, type AppTaskUploadFile } from '@/lib/app-tasks'
import { cn } from '@/lib/utils'

type MainMode = 'P2D' | 'EIS'
type EISMode = 'optim' | 'optim+exp'
type EstOption = 'OCV' | 'isothermal' | 'thermal'
type OcpDataSource = 'half cell' | 'reference electrode'
type ShortTermMode = 'customize' | 'rate_capacity' | 'high_low_temp' | 'alp' | 'dcr_mapping' | 'test_cw'
type ChargeStepKind = 'const_current_charge' | 'const_voltage_charge' | 'discharge' | 'idle'
type CathodeType =
  | 'LCO'
  | 'LFP'
  | 'NCA'
  | 'NCM811'
  | 'LNMO'
  | 'NCM523'
  | 'NCM622'
  | 'NCM70'
  | 'NCM111'
  | 'NCM90'
  | 'NCM955'
type AnodeType = 'Graphite' | 'Si'
type GraphOption = '电芯内部实时数据' | '电芯性能' | '电芯极化分解'
type ActiveTab = 'test-data' | 'material' | 'cell' | 'predict' | 'other'
type JobMachine = string

interface ChargeStep {
  id: string
  type: ChargeStepKind
  desc: string
}

interface ChargeFlow {
  id: string
  name: string
  steps: ChargeStep[]
  files: File[]
}

interface UploadState {
  posOcpDischarge: File[]
  posOcpCharge: File[]
  negOcpDischarge: File[]
  negOcpCharge: File[]
  posDudt: File[]
  negDudt: File[]
  experimentResult: File[]
  optimizedParams: File[]
}

interface MaterialState {
  cathodeType: CathodeType
  anodeType: AnodeType
  maximumVoltage: number
  minimumVoltage: number
  initialElectrolyteLiConcentration: number
  positiveMaterialLoading: number
  negativeMaterialLoading: number
  positiveParticleRadius: number
  negativeParticleRadius: number
  positiveMaterialDensity: number
  negativeMaterialDensity: number
  additiveMaterialDensityPositive: number
  additiveMaterialDensityNegative: number
  optimPositiveMaterialLoading: number
  optimNegativeMaterialLoading: number
  optimPositiveParticleRadius: number
  optimNegativeParticleRadius: number
  optimPositiveMaterialDensity: number
  optimNegativeMaterialDensity: number
  optimAdditiveMaterialDensityPositive: number
  optimAdditiveMaterialDensityNegative: number
  optimPositiveCompactionDensity: number
  optimNegativeCompactionDensity: number
  optimPositiveArealDensity: number
  optimNegativeArealDensity: number
}

interface CellState {
  capacity: number
  cellVolume: number
  coolingSurface: number
  positiveCurrentCollectorThickness: number
  negativeCurrentCollectorThickness: number
  separatorThickness: number
  separatorPorosity: number
  electrodeLength: number
  electrodeWidth: number
  positiveArealDensity: number
  negativeArealDensity: number
  positiveCompactionDensity: number
  negativeCompactionDensity: number
  optimCapacity: number
  optimCellVolume: number
  optimCoolingSurface: number
  optimPositiveCurrentCollectorThickness: number
  optimNegativeCurrentCollectorThickness: number
  optimSeparatorThickness: number
  optimSeparatorPorosity: number
  optimElectrodeLength: number
  optimElectrodeWidth: number
}

interface PredictState {
  eisMode: EISMode
  optimPositiveSto: number
  optimNegativeSto: number
  expPositiveSto: number
  expNegativeSto: number
  lowerFreq: number
  upperFreq: number
  nPoints: number
  shortTermMode: ShortTermMode
  initialTemperature: string
  roomTemperature: string
  initialSoc: string
  timeInterval: number
  rateCapacityRateC: string
  alpRateRange: string
  alpChargeInterval: number
  alpAnodeLiplatingPotential: number
  dcrRateC: string
  dcrTimeDc: string
  dcrSocList: string
  testCwDirection: 'charge' | 'discharge'
  testCwMeasure: 'current_a' | 'current_c' | 'power_w'
  testCwRateRange: string
  testCwTimeDc: string
}

interface OtherState {
  graphOptions: GraphOption[]
  thermal: boolean
  jobMachine: JobMachine
  ocpDataSource: OcpDataSource
}

const ETA_APP_KEY = 'p2d-with-opt'
const ETA_SUB_MODEL_NAME = 'electrochem_p2d_with_opt'
const ETA_SYSTEM_SETTINGS = {
  __SYSTEM_SUBMIT_BOHRIUM_PLATFORM__: 'ali',
  __SYSTEM_SUBMIT_BOHRIUM_ON_DEMAND__: '1',
  __SYSTEM_SUBMIT_BOHRIUM_MACHINE_TYPE__: 'c2_m4_cpu',
  __SYSTEM_SUBMIT_BOHRIUM_JOB_TYPE__: 'container',
  __SYSTEM_SUBMIT_BOHRIUM_JOB_LINK_LEVEL__: 'PROTECTED',
} as const

const EST_OPTION_LABELS: Record<EstOption, string> = {
  OCV: 'OCV',
  isothermal: 'isothermal',
  thermal: 'thermal',
}

const JOB_MACHINE_OPTIONS: JobMachine[] = [
  'c16_m16_cpu',
  'c2_m2_cpu',
  'c2_m4_cpu',
  'c2_m8_cpu',
  'c32_m256_cpu',
  'c32_m32_cpu',
  'c32_m64_cpu',
  'c64_m64_cpu',
  'c8_m8_cpu',
]

const MODE_DEFAULTS: Record<MainMode, Pick<MaterialState, 'cathodeType' | 'maximumVoltage' | 'minimumVoltage' | 'initialElectrolyteLiConcentration'> & Pick<MaterialState, 'optimPositiveArealDensity' | 'optimNegativeArealDensity' | 'optimPositiveCompactionDensity' | 'optimNegativeCompactionDensity' | 'optimPositiveParticleRadius' | 'optimNegativeParticleRadius'> & Pick<CellState, 'optimSeparatorThickness' | 'optimSeparatorPorosity' | 'optimElectrodeLength' | 'optimElectrodeWidth'> & { jobMachine: JobMachine }> = {
  P2D: {
    cathodeType: 'LCO',
    maximumVoltage: 4.45,
    minimumVoltage: 3,
    initialElectrolyteLiConcentration: 1150,
    optimPositiveArealDensity: 102.5,
    optimNegativeArealDensity: 57,
    optimPositiveCompactionDensity: 3.923,
    optimNegativeCompactionDensity: 1.552,
    optimPositiveParticleRadius: 15,
    optimNegativeParticleRadius: 20,
    optimSeparatorThickness: 5.4,
    optimSeparatorPorosity: 0.4,
    optimElectrodeLength: 750,
    optimElectrodeWidth: 148.55,
    jobMachine: 'c16_m16_cpu',
  },
  EIS: {
    cathodeType: 'NCM811',
    maximumVoltage: 4.45,
    minimumVoltage: 3,
    initialElectrolyteLiConcentration: 1000,
    optimPositiveArealDensity: 246.6072,
    optimNegativeArealDensity: 141.1764,
    optimPositiveCompactionDensity: 3.262,
    optimNegativeCompactionDensity: 1.657,
    optimPositiveParticleRadius: 10.44,
    optimNegativeParticleRadius: 11.72,
    optimSeparatorThickness: 12,
    optimSeparatorPorosity: 0.47,
    optimElectrodeLength: 65,
    optimElectrodeWidth: 1580,
    jobMachine: 'c32_m32_cpu',
  },
}

function createId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function createStep(type: ChargeStepKind, desc = ''): ChargeStep {
  return { id: createId(), type, desc }
}

function getExperimentalFlowDefault(option: EstOption): ChargeFlow {
  const descMap: Record<EstOption, string> = {
    OCV: 'Charge at 0.2C until 4.45V',
    isothermal: 'Charge at 1C until 4.45V',
    thermal: 'Charge at 4C until 4.45V',
  }

  return {
    id: createId(),
    name: EST_OPTION_LABELS[option],
    files: [],
    steps: [createStep('const_current_charge', descMap[option])],
  }
}

function createCustomizeFlows(): ChargeFlow[] {
  return [
    {
      id: createId(),
      name: 'Flow 1',
      files: [],
      steps: [
        createStep('const_current_charge', 'Charge at 3C until 4.45V'),
        createStep('const_voltage_charge', 'Hold at 4.45V until 0.1C'),
      ],
    },
    {
      id: createId(),
      name: 'Flow 2',
      files: [],
      steps: [
        createStep('const_current_charge', 'Charge at 2.5C until 4.45V'),
        createStep('const_voltage_charge', 'Hold at 4.45V until 0.1C'),
      ],
    },
  ]
}

function getDefaultUploads(): UploadState {
  return {
    posOcpDischarge: [],
    posOcpCharge: [],
    negOcpDischarge: [],
    negOcpCharge: [],
    posDudt: [],
    negDudt: [],
    experimentResult: [],
    optimizedParams: [],
  }
}

function getDefaultMaterialState(): MaterialState {
  return {
    cathodeType: 'LCO',
    anodeType: 'Graphite',
    maximumVoltage: 4.45,
    minimumVoltage: 3,
    initialElectrolyteLiConcentration: 1150,
    positiveMaterialLoading: 0.97,
    negativeMaterialLoading: 0.95,
    positiveParticleRadius: 15,
    negativeParticleRadius: 20,
    positiveMaterialDensity: 5.05,
    negativeMaterialDensity: 2.26,
    additiveMaterialDensityPositive: 0,
    additiveMaterialDensityNegative: 0,
    optimPositiveMaterialLoading: 0.97,
    optimNegativeMaterialLoading: 0.95,
    optimPositiveParticleRadius: 15,
    optimNegativeParticleRadius: 20,
    optimPositiveMaterialDensity: 0,
    optimNegativeMaterialDensity: 0,
    optimAdditiveMaterialDensityPositive: 0,
    optimAdditiveMaterialDensityNegative: 0,
    optimPositiveCompactionDensity: 3.923,
    optimNegativeCompactionDensity: 1.552,
    optimPositiveArealDensity: 102.5,
    optimNegativeArealDensity: 57,
  }
}

function getDefaultCellState(): CellState {
  return {
    capacity: 1.6,
    cellVolume: 0.11141451,
    coolingSurface: 0.006536,
    positiveCurrentCollectorThickness: 9,
    negativeCurrentCollectorThickness: 8,
    separatorThickness: 5.4,
    separatorPorosity: 0.4,
    electrodeLength: 750,
    electrodeWidth: 148.55,
    positiveArealDensity: 102.5,
    negativeArealDensity: 57,
    positiveCompactionDensity: 3.923,
    negativeCompactionDensity: 1.552,
    optimCapacity: 1.6,
    optimCellVolume: 0.11141451,
    optimCoolingSurface: 0.006536,
    optimPositiveCurrentCollectorThickness: 9,
    optimNegativeCurrentCollectorThickness: 8,
    optimSeparatorThickness: 5.4,
    optimSeparatorPorosity: 0.4,
    optimElectrodeLength: 750,
    optimElectrodeWidth: 148.55,
  }
}

function getDefaultPredictState(): PredictState {
  return {
    eisMode: 'optim',
    optimPositiveSto: 0.558911423098704,
    optimNegativeSto: 0.46847971053143334,
    expPositiveSto: 0.558911423098704,
    expNegativeSto: 0.46847971053143334,
    lowerFreq: 1e-4,
    upperFreq: 1e3,
    nPoints: 50,
    shortTermMode: 'customize',
    initialTemperature: '25',
    roomTemperature: '25',
    initialSoc: '0',
    timeInterval: 10,
    rateCapacityRateC: '0.5,1,1.5',
    alpRateRange: '3,6;2,5',
    alpChargeInterval: 0.1,
    alpAnodeLiplatingPotential: -40,
    dcrRateC: '1,1.5',
    dcrTimeDc: '10,15',
    dcrSocList: '0.1,0.2,0.3,0.4,0.5,0.6,0.7,0.8,0.9',
    testCwDirection: 'discharge',
    testCwMeasure: 'current_a',
    testCwRateRange: '10,20,0.5',
    testCwTimeDc: '5,10',
  }
}

function getDefaultOtherState(): OtherState {
  return {
    graphOptions: ['电芯性能'],
    thermal: false,
    jobMachine: 'c16_m16_cpu',
    ocpDataSource: 'reference electrode',
  }
}

function serializeFlows(flows: ChargeFlow[]) {
  return flows.map((flow) => flow.steps.map((step) => step.desc.trim()).filter(Boolean).join(',')).join(';')
}

function getFileNames(files: File[]) {
  return files.map((file) => file.name)
}

function toInputPath(file: File) {
  return `inputs/${file.name}`
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefined(item)) as T
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .filter(([, item]) => item !== undefined)
        .map(([key, item]) => [key, stripUndefined(item)]),
    ) as T
  }
  return value
}

function extractSubmittedTaskId(result: Record<string, unknown>): number | null {
  const directTaskId =
    (typeof result.task_id === 'number' ? result.task_id : null) ??
    (typeof result.id === 'number' ? result.id : null) ??
    (typeof result.taskId === 'number' ? result.taskId : null) ??
    (typeof result.jobId === 'number' ? result.jobId : null)

  if (directTaskId) return directTaskId

  const data = typeof result.data === 'object' && result.data !== null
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

interface PendingUploadFile {
  input_field: string
  filename: string
  file: File
}

interface PreparedEtaPayload {
  app_key: string
  sub_model_name: string
  project_id: number
  input: Record<string, unknown>
  files: PendingUploadFile[]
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

function applyModeDefaults(
  mode: MainMode,
  material: MaterialState,
  cell: CellState,
  other: OtherState,
) {
  const defaults = MODE_DEFAULTS[mode]
  return {
    material: {
      ...material,
      cathodeType: defaults.cathodeType,
      maximumVoltage: defaults.maximumVoltage,
      minimumVoltage: defaults.minimumVoltage,
      initialElectrolyteLiConcentration: defaults.initialElectrolyteLiConcentration,
      optimPositiveArealDensity: defaults.optimPositiveArealDensity,
      optimNegativeArealDensity: defaults.optimNegativeArealDensity,
      optimPositiveCompactionDensity: defaults.optimPositiveCompactionDensity,
      optimNegativeCompactionDensity: defaults.optimNegativeCompactionDensity,
      optimPositiveParticleRadius: defaults.optimPositiveParticleRadius,
      optimNegativeParticleRadius: defaults.optimNegativeParticleRadius,
    },
    cell: {
      ...cell,
      optimSeparatorThickness: defaults.optimSeparatorThickness,
      optimSeparatorPorosity: defaults.optimSeparatorPorosity,
      optimElectrodeLength: defaults.optimElectrodeLength,
      optimElectrodeWidth: defaults.optimElectrodeWidth,
    },
    other: {
      ...other,
      jobMachine: defaults.jobMachine,
    },
  }
}

function buildPreparedPayload(args: {
  mainMode: MainMode
  projectId: number | null
  uploads: UploadState
  estOptions: EstOption[]
  material: MaterialState
  cell: CellState
  predict: PredictState
  experimentalFlows: ChargeFlow[]
  customizeFlows: ChargeFlow[]
  other: OtherState
}): PreparedEtaPayload {
  const {
    mainMode,
    projectId,
    uploads,
    estOptions,
    material,
    cell,
    predict,
    experimentalFlows,
    customizeFlows,
    other,
  } = args

  const uploadEntries: PendingUploadFile[] = []
  const addUpload = (inputField: string, file: File) => {
    uploadEntries.push({
      input_field: inputField,
      filename: file.name,
      file,
    })
    return toInputPath(file)
  }

  const singleFileValue = (inputField: string, files: File[]) => {
    const file = files[0]
    return file ? addUpload(inputField, file) : undefined
  }

  const multiFileValue = (inputField: string, files: File[]) => {
    const uploaded = files.map((file) => addUpload(inputField, file))
    return uploaded.length > 0 ? uploaded : undefined
  }

  const experimentalFlowFiles = experimentalFlows
    .flatMap((flow) => flow.files.map((file) => addUpload('working_condition_opt_file', file)))
  const customizeFlowFiles = customizeFlows
    .flatMap((flow) => flow.files.map((file) => addUpload('working_condition_file', file)))

  const baseInput: Record<string, unknown> = {
    input_pos_ocp_discharge: singleFileValue('input_pos_ocp_discharge', uploads.posOcpDischarge),
    input_pos_ocp_charge: singleFileValue('input_pos_ocp_charge', uploads.posOcpCharge),
    input_neg_ocp_discharge: singleFileValue('input_neg_ocp_discharge', uploads.negOcpDischarge),
    input_neg_ocp_charge: singleFileValue('input_neg_ocp_charge', uploads.negOcpCharge),
    input_pos_dudt: singleFileValue('input_pos_dudt', uploads.posDudt),
    input_neg_dudt: singleFileValue('input_neg_dudt', uploads.negDudt),
    input_experiment_result: multiFileValue('input_experiment_result', uploads.experimentResult),
    input_optimized_params: singleFileValue('input_optimized_params', uploads.optimizedParams),
    ocp_data_source: other.ocpDataSource,
    cathode_material: {
      cathode_material: {
        type: material.cathodeType,
        maximum_voltage: material.maximumVoltage,
        minimum_voltage: material.minimumVoltage,
      },
    },
    anode_material: material.anodeType,
    initial_electrolyte_Li_concentration: material.initialElectrolyteLiConcentration,
    positive_material_loading: material.positiveMaterialLoading,
    negative_material_loading: material.negativeMaterialLoading,
    positive_particle_radius: material.positiveParticleRadius,
    negative_particle_radius: material.negativeParticleRadius,
    positive_material_density: material.positiveMaterialDensity,
    negative_material_density: material.negativeMaterialDensity,
    additive_material_positive: [
      { type: 'default', fraction: 0.01, density: material.additiveMaterialDensityPositive },
    ],
    additive_material_negative: [
      { type: 'default', fraction: 0.01, density: material.additiveMaterialDensityNegative },
    ],
    positive_compaction_density: cell.positiveCompactionDensity,
    negative_compaction_density: cell.negativeCompactionDensity,
    positive_areal_density: cell.positiveArealDensity,
    negative_areal_density: cell.negativeArealDensity,
    optim_positive_material_loading: material.optimPositiveMaterialLoading,
    optim_negative_material_loading: material.optimNegativeMaterialLoading,
    optim_positive_particle_radius: material.optimPositiveParticleRadius,
    optim_negative_particle_radius: material.optimNegativeParticleRadius,
    optim_positive_material_density: material.optimPositiveMaterialDensity,
    optim_negative_material_density: material.optimNegativeMaterialDensity,
    optim_additive_material_positive: [
      { type: 'default', fraction: 0.01, density: material.optimAdditiveMaterialDensityPositive },
    ],
    optim_additive_material_negative: [
      { type: 'default', fraction: 0.01, density: material.optimAdditiveMaterialDensityNegative },
    ],
    optim_positive_compaction_density: material.optimPositiveCompactionDensity,
    optim_negative_compaction_density: material.optimNegativeCompactionDensity,
    optim_positive_areal_density: material.optimPositiveArealDensity,
    optim_negative_areal_density: material.optimNegativeArealDensity,
    capacity: cell.capacity,
    cell_volume: cell.cellVolume,
    cooling_surface: cell.coolingSurface,
    positive_current_collector_thickness: cell.positiveCurrentCollectorThickness,
    negative_current_collector_thickness: cell.negativeCurrentCollectorThickness,
    separator_thickness: cell.separatorThickness,
    separator_porosity: cell.separatorPorosity,
    electrode_length: cell.electrodeLength,
    electrode_width: cell.electrodeWidth,
    optim_capacity: cell.optimCapacity,
    optim_cell_volume: cell.optimCellVolume,
    optim_cooling_surface: cell.optimCoolingSurface,
    optim_positive_current_collector_thickness: cell.optimPositiveCurrentCollectorThickness,
    optim_negative_current_collector_thickness: cell.optimNegativeCurrentCollectorThickness,
    optim_separator_thickness: cell.optimSeparatorThickness,
    optim_separator_porosity: cell.optimSeparatorPorosity,
    optim_electrode_length: cell.optimElectrodeLength,
    optim_electrode_width: cell.optimElectrodeWidth,
    graph_option: { options: other.graphOptions },
    thermal: other.thermal,
    job_machine: other.jobMachine,
    output_dir: './outputs',
    output_directory: './outputs',
    runtime: 24,
    ...ETA_SYSTEM_SETTINGS,
  }

  const input =
    mainMode === 'P2D'
      ? {
          ...baseInput,
          working_condition_opt_part: serializeFlows(experimentalFlows),
          working_condition_opt_file: experimentalFlowFiles.length > 0 ? experimentalFlowFiles : [],
          est_option_opt_part: {
            options: estOptions.length > 0 ? estOptions : ['OCV'],
          },
          short_termP: {
            short_termP: stripUndefined({
              type: predict.shortTermMode,
              initial_temperature: predict.initialTemperature,
              room_temperature: predict.roomTemperature,
              initial_soc: predict.initialSoc,
              time_interval: predict.timeInterval,
              rateC:
                predict.shortTermMode === 'rate_capacity'
                  ? predict.rateCapacityRateC
                  : predict.shortTermMode === 'dcr_mapping'
                    ? predict.dcrRateC
                    : undefined,
              rateRange:
                predict.shortTermMode === 'alp'
                  ? predict.alpRateRange
                  : predict.shortTermMode === 'test_cw'
                    ? predict.testCwRateRange
                    : undefined,
              chargeInterval: predict.shortTermMode === 'alp' ? predict.alpChargeInterval : undefined,
              anodeLiplatingPotential:
                predict.shortTermMode === 'alp' ? predict.alpAnodeLiplatingPotential : undefined,
              timeDc:
                predict.shortTermMode === 'dcr_mapping'
                  ? predict.dcrTimeDc
                  : predict.shortTermMode === 'test_cw'
                    ? predict.testCwTimeDc
                    : undefined,
              socList: predict.shortTermMode === 'dcr_mapping' ? predict.dcrSocList : undefined,
              optioncc: predict.shortTermMode === 'test_cw' ? predict.testCwDirection : undefined,
              options: predict.shortTermMode === 'test_cw' ? predict.testCwMeasure : undefined,
              working_condition:
                predict.shortTermMode === 'customize' ? serializeFlows(customizeFlows) : undefined,
              working_condition_file:
                predict.shortTermMode === 'customize' && customizeFlowFiles.length > 0
                  ? customizeFlowFiles
                  : undefined,
            }),
          },
        }
      : {
          ...baseInput,
          working_condition_opt_part: '',
          working_condition_opt_file: [],
          optimization_target: 'eis',
          eis_option_mode: predict.eisMode === 'optim+exp' ? 'optim_exp' : 'optim',
          optim_eis_pos_sto: predict.optimPositiveSto,
          optim_eis_neg_sto: predict.optimNegativeSto,
          exp_eis_pos_sto: predict.eisMode === 'optim+exp' ? predict.expPositiveSto : undefined,
          exp_eis_neg_sto: predict.eisMode === 'optim+exp' ? predict.expNegativeSto : undefined,
          exp_eis_frequency_point_low: predict.eisMode === 'optim+exp' ? predict.lowerFreq : undefined,
          exp_eis_frequency_point_high: predict.eisMode === 'optim+exp' ? predict.upperFreq : undefined,
          exp_eis_frequency_point_count: predict.eisMode === 'optim+exp' ? predict.nPoints : undefined,
          initial_temperature_opt_part: predict.initialTemperature,
          room_temperature_opt_part: predict.roomTemperature,
          optimized_step: estOptions.length > 0 ? estOptions.join(',') : 'OCV',
          dudt_data_source: 'reference electrode',
          theoretical_capacity_neg_OCP: 372,
          theoretical_capacity_neg_dUdT: 372,
          theoretical_capacity_pos_OCP: 274,
          theoretical_capacity_pos_dUdT: 274,
          real_capacity_neg_OCP: 372,
          real_capacity_neg_dUdT: 372,
          real_capacity_pos_OCP: 274,
          real_capacity_pos_dUdT: 274,
        }

  return {
    app_key: ETA_APP_KEY,
    sub_model_name: ETA_SUB_MODEL_NAME,
    project_id: projectId ?? 0,
    input: stripUndefined(input),
    files: uploadEntries,
  }
}

export function EtaP2dEisSimulationPanel() {
  const t = useTranslations('panelP2dEis')

  const TAB_ITEMS: Array<{ id: ActiveTab; label: string }> = [
    { id: 'test-data', label: t('tabTestData') },
    { id: 'material', label: t('tabMaterial') },
    { id: 'cell', label: t('tabCell') },
    { id: 'predict', label: t('tabPredict') },
    { id: 'other', label: t('tabOther') },
  ]

  const GRAPH_OPTIONS: Array<{ value: GraphOption; label: string; hint: string }> = [
    {
      value: '电芯内部实时数据',
      label: t('graphInternalData'),
      hint: t('graphInternalDataHint'),
    },
    {
      value: '电芯性能',
      label: t('graphPerf'),
      hint: t('graphPerfHint'),
    },
    {
      value: '电芯极化分解',
      label: t('graphPolar'),
      hint: t('graphPolarHint'),
    },
  ]

  const STEP_TYPE_OPTIONS: Array<{ value: ChargeStepKind; label: string }> = [
    { value: 'const_current_charge', label: t('constCurrentCharge') },
    { value: 'const_voltage_charge', label: t('constVoltageCharge') },
    { value: 'discharge', label: t('discharge') },
    { value: 'idle', label: t('rest') },
  ]

  const SHORT_TERM_MODE_OPTIONS: Array<{ value: ShortTermMode; label: string }> = [
    { value: 'customize', label: t('modeCustomize') },
    { value: 'rate_capacity', label: t('modeRateCapability') },
    { value: 'high_low_temp', label: t('modeHighLowTemp') },
    { value: 'alp', label: t('modeAnodeLithiumPlating') },
    { value: 'dcr_mapping', label: t('modeDcrMapping') },
    { value: 'test_cw', label: t('modeTestCurrentPower') },
  ]

  const TEMPERATURE_HINTS: Record<ShortTermMode, { initial: string; room: string }> = {
    customize: { initial: '', room: '' },
    rate_capacity: { initial: '', room: '' },
    high_low_temp: {
      initial: t('tempHintHighLowInitial'),
      room: t('tempHintHighLowRoom'),
    },
    alp: {
      initial: t('tempHintAlpInitial'),
      room: t('tempHintAlpRoom'),
    },
    dcr_mapping: {
      initial: t('tempHintDcrInitial'),
      room: t('tempHintDcrRoom'),
    },
    test_cw: {
      initial: t('tempHintTestCwInitial'),
      room: t('tempHintTestCwRoom'),
    },
  }

  const getStepPlaceholder = useCallback((type: ChargeStepKind) => {
    if (type === 'const_current_charge') return t('placeholderCC')
    if (type === 'const_voltage_charge') return t('placeholderCV')
    if (type === 'discharge') return t('placeholderDC')
    return t('placeholderRest')
  }, [t])

  const [projects, setProjects] = useState<AppProjectItem[]>([])
  const [projectId, setProjectId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [submitLoading, setSubmitLoading] = useState(false)
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  const [activeTab, setActiveTab] = useState<ActiveTab>('test-data')
  const [mainMode, setMainMode] = useState<MainMode>('P2D')
  const [estOptions, setEstOptions] = useState<EstOption[]>(['OCV'])
  const [uploads, setUploads] = useState<UploadState>(getDefaultUploads)
  const [material, setMaterial] = useState<MaterialState>(getDefaultMaterialState)
  const [cell, setCell] = useState<CellState>(getDefaultCellState)
  const [predict, setPredict] = useState<PredictState>(getDefaultPredictState)
  const [other, setOther] = useState<OtherState>(getDefaultOtherState)
  const [experimentalFlows, setExperimentalFlows] = useState<ChargeFlow[]>([getExperimentalFlowDefault('OCV')])
  const [customizeFlows, setCustomizeFlows] = useState<ChargeFlow[]>(createCustomizeFlows)
  const [testDataExpanded, setTestDataExpanded] = useState(false)
  const [materialExpanded, setMaterialExpanded] = useState(false)
  const [materialIdentifyExpanded, setMaterialIdentifyExpanded] = useState(false)
  const [cellExpanded, setCellExpanded] = useState(false)
  const [cellIdentifyExpanded, setCellIdentifyExpanded] = useState(false)
  const [predictExpanded, setPredictExpanded] = useState(true)
  const [submitError, setSubmitError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const loadProjects = async () => {
      setIsLoading(true)
      try {
        const items = await listAppProjects(ETA_APP_KEY)
        if (!active) return
        setProjects(items)
        setProjectId((prev) => (prev && items.some((item) => item.project_id === prev) ? prev : (items[0]?.project_id ?? null)))
        setError(null)
      } catch (err) {
        if (!active) return
        setProjects([])
        setError(err instanceof Error ? err.message : t('loadProjectsFailed'))
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadProjects()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (mainMode !== 'P2D') return
    setExperimentalFlows((prev) => {
      const next = estOptions.map((option) => {
        const existing = prev.find((item) => item.name === EST_OPTION_LABELS[option])
        return existing ?? getExperimentalFlowDefault(option)
      })
      return next
    })
  }, [estOptions, mainMode])

  useEffect(() => {
    const next = applyModeDefaults(mainMode, material, cell, other)
    setMaterial(next.material)
    setCell(next.cell)
    setOther(next.other)
  }, [mainMode])

  const summary = useMemo(() => {
    const flowCount = mainMode === 'P2D' ? experimentalFlows.length + customizeFlows.length : experimentalFlows.length
    return {
      flowCount,
      modeText: mainMode === 'P2D' ? t('p2dModeText') : t('eisModeText'),
      detailText:
        mainMode === 'P2D'
          ? t('identFeaturesText', { features: estOptions.length > 0 ? estOptions.join(', ') : t('noneSelected') })
          : t('eisModeDetail', { mode: predict.eisMode === 'optim' ? t('optimOnly') : t('optimExp') }),
    }
  }, [customizeFlows.length, estOptions, experimentalFlows.length, mainMode, predict.eisMode, t])

  const setUploadField = (field: keyof UploadState, files: File[]) => {
    setUploads((prev) => ({ ...prev, [field]: files }))
  }

  const updateExperimentalFlow = (flowId: string, updater: (flow: ChargeFlow) => ChargeFlow) => {
    setExperimentalFlows((prev) => prev.map((flow) => (flow.id === flowId ? updater(flow) : flow)))
  }

  const updateCustomizeFlow = (flowId: string, updater: (flow: ChargeFlow) => ChargeFlow) => {
    setCustomizeFlows((prev) => prev.map((flow) => (flow.id === flowId ? updater(flow) : flow)))
  }

  const toggleEstOption = (value: EstOption, checked: boolean) => {
    setEstOptions((prev) => (checked ? [...prev, value] : prev.filter((item) => item !== value)))
  }

  const toggleGraphOption = (value: GraphOption, checked: boolean) => {
    setOther((prev) => ({
      ...prev,
      graphOptions: checked ? [...prev.graphOptions, value] : prev.graphOptions.filter((item) => item !== value),
    }))
  }

  const addCustomizeFlow = () => {
    setCustomizeFlows((prev) => [
      ...prev,
      {
        id: createId(),
        name: t('flowN', { n: prev.length + 1 }),
        files: [],
        steps: [createStep('const_current_charge', '')],
      },
    ])
  }

  const validate = () => {
    if (!projectId) return t('errSelectProject')
    if (uploads.posOcpDischarge.length === 0 && uploads.posOcpCharge.length === 0) {
      return t('errCathodeOcp')
    }
    if (uploads.negOcpDischarge.length === 0 && uploads.negOcpCharge.length === 0) {
      return t('errAnodeOcp')
    }
    if (uploads.experimentResult.length === 0) {
      return t('errExpResult')
    }
    if (mainMode === 'P2D' && estOptions.length === 0) {
      return t('errIdentFeature')
    }
    if (mainMode === 'P2D' && experimentalFlows.some((flow) => flow.steps.some((step) => !step.desc.trim()))) {
      return t('errExpStepDesc')
    }
    if (mainMode === 'P2D' && predict.shortTermMode === 'customize') {
      if (customizeFlows.length === 0) {
        return t('errPredWorkflow')
      }
      if (customizeFlows.some((flow) => flow.steps.length === 0 || flow.steps.some((step) => !step.desc.trim()))) {
        return t('errPredStepDesc')
      }
    }
    if (mainMode === 'EIS' && predict.eisMode === 'optim+exp' && (predict.lowerFreq <= 0 || predict.upperFreq <= 0 || predict.nPoints < 1)) {
      return t('errEisFreq')
    }
    if (material.minimumVoltage > material.maximumVoltage) {
      return t('errVoltageRange')
    }
    return null
  }

  const handleSubmit = async () => {
    const errorMessage = validate()
    setSubmitError(errorMessage)
    if (errorMessage) {
      toast({ title: t('formIncomplete'), description: errorMessage })
      return
    }

    const payload = buildPreparedPayload({
      mainMode,
      projectId,
      uploads,
      estOptions,
      material,
      cell,
      predict,
      experimentalFlows,
      customizeFlows,
      other,
    })

    setSubmitLoading(true)
    try {
      const files: AppTaskUploadFile[] = await Promise.all(
        payload.files.map(async (item) => ({
          input_field: item.input_field,
          filename: item.filename,
          content_base64: await readFileAsBase64(item.file),
        })),
      )

      const result = await submitAppTask(ETA_APP_KEY, {
        project_id: payload.project_id,
        sub_model_name: payload.sub_model_name,
        input: payload.input,
        files,
      })

      const taskId = extractSubmittedTaskId(result)
      setSubmittedTaskId(taskId)
      setSuccessDialogOpen(true)
      setSubmitError(null)
      toast({
        title: t('taskSubmitted'),
        description: t('taskSubmittedDesc'),
      })
    } catch (err) {
      const message = err instanceof Error ? err.message : t('submitFailed')
      setSubmitError(message)
      toast({
        title: t('taskSubmitFailed'),
        description: message,
      })
    } finally {
      setSubmitLoading(false)
    }
  }

  const activeIndex = TAB_ITEMS.findIndex((item) => item.id === activeTab)
  const isFinalStep = activeTab === 'other'
  const canGoBack = activeIndex > 0

  const goToStep = (index: number) => {
    const next = TAB_ITEMS[index]
    if (next) setActiveTab(next.id)
  }

  const handlePrimaryAction = () => {
    if (isFinalStep) {
      void handleSubmit()
      return
    }
    goToStep(activeIndex + 1)
  }

  return (
    <>
      <UniElfPanelShell
        title={t('title')}
        description={t('description')}
        projectId={projectId}
        projects={projects}
        projectLoading={isLoading}
        projectError={error}
        onProjectChange={setProjectId}
        submitLabel={isFinalStep ? t('submitTask') : t('goTo', { label: TAB_ITEMS[activeIndex + 1]?.label ?? t('done') })}
        submitLoading={submitLoading}
        onSubmit={handlePrimaryAction}
        summary={
          <div className="space-y-1">
            <p className="text-sm font-medium text-slate-900">{summary.modeText}</p>
            <p className="text-xs text-slate-500">{summary.detailText}</p>
            <p className="text-xs text-slate-500">{t('workflowsConfigured', { count: summary.flowCount })}</p>
            {submitError ? <p className="text-xs text-red-600">{submitError}</p> : null}
          </div>
        }
      >
        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as ActiveTab)} className="gap-5">
          <TabsList className="grid h-auto w-full grid-cols-2 gap-2 rounded-2xl bg-slate-100/80 p-2 md:grid-cols-5">
            {TAB_ITEMS.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="min-h-11 rounded-xl text-sm">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="test-data" className="space-y-5">
            <WorkbenchSection
              title={
                <span className="flex items-center gap-2">
                  <FileUp className="h-4 w-4" />
                  {t('testDataInput')}
                </span>
              }
              description={t('testDataDesc')}
            >
              <div className="grid gap-4 xl:grid-cols-2">
                <FilePickerField
                  label={t('cathodeOcpDischarge')}
                  description={t('cathodeOcpDischargeDesc')}
                  accept=".csv"
                  files={uploads.posOcpDischarge}
                  onChange={(files) => setUploadField('posOcpDischarge', files)}
                />
                <FilePickerField
                  label={t('cathodeOcpCharge')}
                  description={t('cathodeOcpChargeDesc')}
                  accept=".csv"
                  files={uploads.posOcpCharge}
                  onChange={(files) => setUploadField('posOcpCharge', files)}
                />
                <FilePickerField
                  label={t('anodeOcpDischarge')}
                  description={t('anodeOcpDischargeDesc')}
                  accept=".csv"
                  files={uploads.negOcpDischarge}
                  onChange={(files) => setUploadField('negOcpDischarge', files)}
                />
                <FilePickerField
                  label={t('anodeOcpCharge')}
                  description={t('anodeOcpChargeDesc')}
                  accept=".csv"
                  files={uploads.negOcpCharge}
                  onChange={(files) => setUploadField('negOcpCharge', files)}
                />
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <SelectField
                  label={t('anodeTestDataSource')}
                  value={other.ocpDataSource}
                  onValueChange={(value) => setOther((prev) => ({ ...prev, ocpDataSource: value as OcpDataSource }))}
                  options={[
                    { label: 'half cell', value: 'half cell' },
                    { label: 'reference electrode', value: 'reference electrode' },
                  ]}
                />
                <FilePickerField
                  label={t('expResultComparison')}
                  description={t('expResultComparisonDesc')}
                  accept=".csv"
                  multiple
                  files={uploads.experimentResult}
                  onChange={(files) => setUploadField('experimentResult', files)}
                />
              </div>

              <div hidden={!testDataExpanded} className="grid gap-4 xl:grid-cols-2">
                <FilePickerField
                  label={t('cathodeDudt')}
                  accept=".csv"
                  files={uploads.posDudt}
                  onChange={(files) => setUploadField('posDudt', files)}
                />
                <FilePickerField
                  label={t('anodeDudt')}
                  accept=".csv"
                  files={uploads.negDudt}
                  onChange={(files) => setUploadField('negDudt', files)}
                />
                <FilePickerField
                  label={t('optimizedParamFile')}
                  accept=".json"
                  multiple
                  files={uploads.optimizedParams}
                  onChange={(files) => setUploadField('optimizedParams', files)}
                />
              </div>

              <ToggleButton
                expanded={testDataExpanded}
                onToggle={() => setTestDataExpanded((prev) => !prev)}
                collapsedText={t('moreFields')}
                expandedText={t('collapse')}
              />
            </WorkbenchSection>

            <WorkbenchSection
              title={
                <span className="flex items-center gap-2">
                  <Waves className="h-4 w-4" />
                  {t('p2dEisMode')}
                </span>
              }
            >
              <RadioGroup value={mainMode} onValueChange={(value) => setMainMode(value as MainMode)} className="gap-4">
                <label className="flex items-center gap-3 text-sm font-medium">
                  <RadioGroupItem value="P2D" />
                  <span>P2D</span>
                </label>
                <label className="flex items-center gap-3 text-sm font-medium">
                  <RadioGroupItem value="EIS" />
                  <span>EIS</span>
                </label>
              </RadioGroup>

              {mainMode === 'P2D' ? (
                <WorkbenchOptionGroup title={t('identificationFeatures')} className="mt-4">
                  <div className="flex flex-wrap gap-5">
                    {(['OCV', 'isothermal', 'thermal'] as EstOption[]).map((item) => (
                      <label key={item} className="flex items-center gap-2 text-sm">
                        <Checkbox
                          checked={estOptions.includes(item)}
                          onCheckedChange={(checked) => toggleEstOption(item, Boolean(checked))}
                        />
                        <span>{EST_OPTION_LABELS[item]}</span>
                      </label>
                    ))}
                  </div>
                </WorkbenchOptionGroup>
              ) : (
                <WorkbenchOptionGroup title={t('eisModeTitle')} className="mt-4">
                  <RadioGroup
                    value={predict.eisMode}
                    onValueChange={(value) => setPredict((prev) => ({ ...prev, eisMode: value as EISMode }))}
                    className="gap-3"
                  >
                    <label className="flex items-center gap-3 text-sm">
                      <RadioGroupItem value="optim" />
                      <span>{t('optimOnly')}</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm">
                      <RadioGroupItem value="optim+exp" />
                      <span>{t('optimExp')}</span>
                    </label>
                  </RadioGroup>
                </WorkbenchOptionGroup>
              )}
            </WorkbenchSection>
          </TabsContent>

          <TabsContent value="material" className="space-y-5">
            <WorkbenchSection
              title={
                <span className="flex items-center gap-2">
                  <FlaskConical className="h-4 w-4" />
                  {t('materialParams')}
                </span>
              }
            >
              <div className="grid gap-4 md:grid-cols-2">
                <SelectField
                  label={t('cathodeChemistry')}
                  value={material.cathodeType}
                  onValueChange={(value) => setMaterial((prev) => ({ ...prev, cathodeType: value as CathodeType }))}
                  options={[
                    'LCO',
                    'LFP',
                    'NCA',
                    'NCM811',
                    'LNMO',
                    'NCM523',
                    'NCM622',
                    'NCM70',
                    'NCM111',
                    'NCM90',
                    'NCM955',
                  ].map((item) => ({ label: item, value: item }))}
                />
                <SelectField
                  label={t('anodeChemistry')}
                  value={material.anodeType}
                  onValueChange={(value) => setMaterial((prev) => ({ ...prev, anodeType: value as AnodeType }))}
                  options={[
                    { label: 'Graphite', value: 'Graphite' },
                    { label: 'Si', value: 'Si' },
                  ]}
                />
                <NumberField
                  label={t('maxVoltage')}
                  value={material.maximumVoltage}
                  unit="V"
                  step={0.001}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, maximumVoltage: value }))}
                />
                <NumberField
                  label={t('minVoltage')}
                  value={material.minimumVoltage}
                  unit="V"
                  step={0.001}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, minimumVoltage: value }))}
                />
              </div>

              <div hidden={!materialExpanded} className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('electrolyteConc')}
                  value={material.initialElectrolyteLiConcentration}
                  unit="mol/m³"
                  step={0.1}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, initialElectrolyteLiConcentration: value }))}
                />
                <div />
                <NumberField
                  label={t('cathodeActiveMatFrac')}
                  value={material.positiveMaterialLoading}
                  step={0.001}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, positiveMaterialLoading: value }))}
                />
                <NumberField
                  label={t('anodeActiveMatFrac')}
                  value={material.negativeMaterialLoading}
                  step={0.001}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, negativeMaterialLoading: value }))}
                />
                <NumberField
                  label={t('cathodeD50')}
                  value={material.positiveParticleRadius}
                  unit="µm"
                  step={0.1}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, positiveParticleRadius: value }))}
                />
                <NumberField
                  label={t('anodeD50')}
                  value={material.negativeParticleRadius}
                  unit="µm"
                  step={0.1}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, negativeParticleRadius: value }))}
                />
                <NumberField
                  label={t('cathodeTrueDensity')}
                  value={material.positiveMaterialDensity}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, positiveMaterialDensity: value }))}
                />
                <NumberField
                  label={t('anodeTrueDensity')}
                  value={material.negativeMaterialDensity}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, negativeMaterialDensity: value }))}
                />
                <NumberField
                  label={t('cathodeAdditDensity')}
                  value={material.additiveMaterialDensityPositive}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, additiveMaterialDensityPositive: value }))}
                />
                <NumberField
                  label={t('anodeAdditDensity')}
                  value={material.additiveMaterialDensityNegative}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, additiveMaterialDensityNegative: value }))}
                />
              </div>

              <ToggleButton
                expanded={materialExpanded}
                onToggle={() => setMaterialExpanded((prev) => !prev)}
                collapsedText={t('expand')}
                expandedText={t('collapse')}
              />
            </WorkbenchSection>

            <WorkbenchSection title={t('materialIdentParams')}>
              <div className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('cathodeActiveMatFrac')}
                  value={material.optimPositiveMaterialLoading}
                  step={0.001}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimPositiveMaterialLoading: value }))}
                />
                <NumberField
                  label={t('anodeActiveMatFrac')}
                  value={material.optimNegativeMaterialLoading}
                  step={0.001}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimNegativeMaterialLoading: value }))}
                />
                <NumberField
                  label={t('cathodeD50')}
                  value={material.optimPositiveParticleRadius}
                  unit="µm"
                  step={0.1}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimPositiveParticleRadius: value }))}
                />
                <NumberField
                  label={t('anodeD50')}
                  value={material.optimNegativeParticleRadius}
                  unit="µm"
                  step={0.1}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimNegativeParticleRadius: value }))}
                />
              </div>

              <div hidden={!materialIdentifyExpanded} className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('cathodeTrueDensity')}
                  value={material.optimPositiveMaterialDensity}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimPositiveMaterialDensity: value }))}
                />
                <NumberField
                  label={t('anodeTrueDensity')}
                  value={material.optimNegativeMaterialDensity}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimNegativeMaterialDensity: value }))}
                />
                <NumberField
                  label={t('cathodeAdditDensity')}
                  value={material.optimAdditiveMaterialDensityPositive}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimAdditiveMaterialDensityPositive: value }))}
                />
                <NumberField
                  label={t('anodeAdditDensity')}
                  value={material.optimAdditiveMaterialDensityNegative}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimAdditiveMaterialDensityNegative: value }))}
                />
                <NumberField
                  label={t('cathodeCompactionDensity')}
                  value={material.optimPositiveCompactionDensity}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimPositiveCompactionDensity: value }))}
                />
                <NumberField
                  label={t('anodeCompactionDensity')}
                  value={material.optimNegativeCompactionDensity}
                  unit="g/cm³"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimNegativeCompactionDensity: value }))}
                />
                <NumberField
                  label={t('cathodeArealDensity')}
                  value={material.optimPositiveArealDensity}
                  unit="cm²"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimPositiveArealDensity: value }))}
                />
                <NumberField
                  label={t('anodeArealDensity')}
                  value={material.optimNegativeArealDensity}
                  unit="cm²"
                  step={0.01}
                  onChange={(value) => setMaterial((prev) => ({ ...prev, optimNegativeArealDensity: value }))}
                />
              </div>

              <ToggleButton
                expanded={materialIdentifyExpanded}
                onToggle={() => setMaterialIdentifyExpanded((prev) => !prev)}
                collapsedText={t('expand')}
                expandedText={t('collapse')}
              />
            </WorkbenchSection>
          </TabsContent>

          <TabsContent value="cell" className="space-y-5">
            <WorkbenchSection title={t('cellDesign')}>
              <div className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('cellCapacity')}
                  value={cell.capacity}
                  unit="Ah"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, capacity: value }))}
                />
                <NumberField
                  label={t('cellVolume')}
                  value={cell.cellVolume}
                  unit="m³"
                  step={0.00000001}
                  onChange={(value) => setCell((prev) => ({ ...prev, cellVolume: value }))}
                />
                <NumberField
                  label={t('cellCoolingSurface')}
                  value={cell.coolingSurface}
                  unit="m²"
                  step={0.000001}
                  onChange={(value) => setCell((prev) => ({ ...prev, coolingSurface: value }))}
                />
              </div>

              <div hidden={!cellExpanded} className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('cathodeCollectorThick')}
                  value={cell.positiveCurrentCollectorThickness}
                  unit="µm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, positiveCurrentCollectorThickness: value }))}
                />
                <NumberField
                  label={t('anodeCollectorThick')}
                  value={cell.negativeCurrentCollectorThickness}
                  unit="µm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, negativeCurrentCollectorThickness: value }))}
                />
                <NumberField
                  label={t('separatorThick')}
                  value={cell.separatorThickness}
                  unit="µm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, separatorThickness: value }))}
                />
                <NumberField
                  label={t('separatorPorosity')}
                  value={cell.separatorPorosity}
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, separatorPorosity: value }))}
                />
                <NumberField
                  label={t('electrodeLength')}
                  value={cell.electrodeLength}
                  unit="mm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, electrodeLength: value }))}
                />
                <NumberField
                  label={t('electrodeWidth')}
                  value={cell.electrodeWidth}
                  unit="mm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, electrodeWidth: value }))}
                />
              </div>

              <ToggleButton
                expanded={cellExpanded}
                onToggle={() => setCellExpanded((prev) => !prev)}
                collapsedText={t('expand')}
                expandedText={t('collapse')}
              />
            </WorkbenchSection>

            <WorkbenchSection title={t('cellIdentDesign')}>
              <div className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('cellCapacity')}
                  value={cell.optimCapacity}
                  unit="Ah"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimCapacity: value }))}
                />
                <NumberField
                  label={t('cellVolume')}
                  value={cell.optimCellVolume}
                  unit="m³"
                  step={0.00000001}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimCellVolume: value }))}
                />
                <NumberField
                  label={t('cellCoolingSurface')}
                  value={cell.optimCoolingSurface}
                  unit="m²"
                  step={0.000001}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimCoolingSurface: value }))}
                />
              </div>

              <div hidden={!cellIdentifyExpanded} className="grid gap-4 md:grid-cols-2">
                <NumberField
                  label={t('cathodeCollectorThick')}
                  value={cell.optimPositiveCurrentCollectorThickness}
                  unit="µm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimPositiveCurrentCollectorThickness: value }))}
                />
                <NumberField
                  label={t('anodeCollectorThick')}
                  value={cell.optimNegativeCurrentCollectorThickness}
                  unit="µm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimNegativeCurrentCollectorThickness: value }))}
                />
                <NumberField
                  label={t('separatorThick')}
                  value={cell.optimSeparatorThickness}
                  unit="µm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimSeparatorThickness: value }))}
                />
                <NumberField
                  label={t('separatorPorosity')}
                  value={cell.optimSeparatorPorosity}
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimSeparatorPorosity: value }))}
                />
                <NumberField
                  label={t('electrodeLength')}
                  value={cell.optimElectrodeLength}
                  unit="mm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimElectrodeLength: value }))}
                />
                <NumberField
                  label={t('electrodeWidth')}
                  value={cell.optimElectrodeWidth}
                  unit="mm"
                  step={0.01}
                  onChange={(value) => setCell((prev) => ({ ...prev, optimElectrodeWidth: value }))}
                />
              </div>

              <ToggleButton
                expanded={cellIdentifyExpanded}
                onToggle={() => setCellIdentifyExpanded((prev) => !prev)}
                collapsedText={t('expand')}
                expandedText={t('collapse')}
              />
            </WorkbenchSection>
          </TabsContent>

          <TabsContent value="predict" className="space-y-5">
            {mainMode === 'EIS' ? (
              <WorkbenchSection
                title={
                  <span className="flex items-center gap-2">
                    <Settings className="h-4 w-4" />
                    {t('predModule')}
                  </span>
                }
              >
                <WorkbenchOptionGroup title={t('expCondOpt')}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <NumberField
                      label={t('initCathodeSoc')}
                      value={predict.optimPositiveSto}
                      step={0.000001}
                      onChange={(value) => setPredict((prev) => ({ ...prev, optimPositiveSto: value }))}
                    />
                    <NumberField
                      label={t('initAnodeSoc')}
                      value={predict.optimNegativeSto}
                      step={0.000001}
                      onChange={(value) => setPredict((prev) => ({ ...prev, optimNegativeSto: value }))}
                    />
                  </div>
                </WorkbenchOptionGroup>

                {predict.eisMode !== 'optim' ? (
                  <WorkbenchOptionGroup title={t('predCondEis')} className="mt-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <NumberField
                        label={t('initCathodeSoc')}
                        value={predict.expPositiveSto}
                        step={0.000001}
                        onChange={(value) => setPredict((prev) => ({ ...prev, expPositiveSto: value }))}
                      />
                      <NumberField
                        label={t('initAnodeSoc')}
                        value={predict.expNegativeSto}
                        step={0.000001}
                        onChange={(value) => setPredict((prev) => ({ ...prev, expNegativeSto: value }))}
                      />
                    </div>

                    <div hidden={!predictExpanded} className="mt-4 grid gap-4 md:grid-cols-3">
                      <NumberField
                        label={t('minFreq')}
                        value={predict.lowerFreq}
                        unit="Hz"
                        step={0.01}
                        onChange={(value) => setPredict((prev) => ({ ...prev, lowerFreq: value }))}
                      />
                      <NumberField
                        label={t('maxFreq')}
                        value={predict.upperFreq}
                        unit="Hz"
                        step={0.01}
                        onChange={(value) => setPredict((prev) => ({ ...prev, upperFreq: value }))}
                      />
                      <NumberField
                        label={t('pointCount')}
                        value={predict.nPoints}
                        step={1}
                        onChange={(value) => setPredict((prev) => ({ ...prev, nPoints: Math.max(1, Math.round(value)) }))}
                      />
                    </div>

                    <ToggleButton
                      expanded={predictExpanded}
                      onToggle={() => setPredictExpanded((prev) => !prev)}
                      collapsedText={t('expand')}
                      expandedText={t('collapse')}
                    />
                  </WorkbenchOptionGroup>
                ) : null}
              </WorkbenchSection>
            ) : (
              <>
                <WorkbenchSection title={t('expCond')}>
                  {estOptions.length === 0 ? (
                    <WorkbenchNotice>{t('selectIdentFeatFirst')}</WorkbenchNotice>
                  ) : (
                    <div className="space-y-4">
                      {experimentalFlows.map((flow) => (
                        <ChargeFlowEditor
                          key={flow.id}
                          flow={flow}
                          showFlowFiles
                          allowDeleteFlow={false}
                          onChange={(next) => updateExperimentalFlow(flow.id, () => next)}
                          stepTypeOptions={STEP_TYPE_OPTIONS}
                          getStepPlaceholder={getStepPlaceholder}
                        />
                      ))}
                    </div>
                  )}
                </WorkbenchSection>

                <WorkbenchSection title={t('predCond')}>
                  <div className="grid gap-4 md:grid-cols-2">
                    <SelectField
                      label={t('shortTermPredModule')}
                      value={predict.shortTermMode}
                      onValueChange={(value) => setPredict((prev) => ({ ...prev, shortTermMode: value as ShortTermMode }))}
                      options={SHORT_TERM_MODE_OPTIONS.map((item) => ({ label: item.label, value: item.value }))}
                    />
                  </div>

                  {predict.shortTermMode === 'alp' ? (
                    <WorkbenchNotice className="mt-4">
                      {t('alpNotice')}
                    </WorkbenchNotice>
                  ) : null}

                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    <TextField
                      label={t('initTemp')}
                      value={predict.initialTemperature}
                      unit="°C"
                      description={TEMPERATURE_HINTS[predict.shortTermMode].initial}
                      onChange={(value) => setPredict((prev) => ({ ...prev, initialTemperature: value }))}
                    />
                    <TextField
                      label={t('ambientTemp')}
                      value={predict.roomTemperature}
                      unit="°C"
                      description={TEMPERATURE_HINTS[predict.shortTermMode].room}
                      onChange={(value) => setPredict((prev) => ({ ...prev, roomTemperature: value }))}
                    />
                    <TextField
                      label={t('initCellSoc')}
                      value={predict.initialSoc}
                      description={predict.shortTermMode === 'test_cw' ? t('socMultiDesc') : undefined}
                      onChange={(value) => setPredict((prev) => ({ ...prev, initialSoc: value }))}
                    />
                    <NumberField
                      label={t('dataLogInterval')}
                      value={predict.timeInterval}
                      unit="s"
                      step={1}
                      onChange={(value) => setPredict((prev) => ({ ...prev, timeInterval: Math.max(1, Math.round(value)) }))}
                    />
                  </div>

                  <div className="mt-4 space-y-4">
                    {predict.shortTermMode === 'customize' ? (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <p className="text-sm font-medium text-slate-700">{t('customConditions')}</p>
                          <Button variant="outline" size="sm" onClick={addCustomizeFlow}>
                            <Plus className="mr-1 h-3.5 w-3.5" />
                            {t('addFlow')}
                          </Button>
                        </div>
                        {customizeFlows.map((flow) => (
                          <ChargeFlowEditor
                            key={flow.id}
                            flow={flow}
                            showFlowFiles
                            allowDeleteFlow={customizeFlows.length > 1}
                            onChange={(next) => updateCustomizeFlow(flow.id, () => next)}
                            onDelete={() => setCustomizeFlows((prev) => prev.filter((item) => item.id !== flow.id))}
                            stepTypeOptions={STEP_TYPE_OPTIONS}
                            getStepPlaceholder={getStepPlaceholder}
                          />
                        ))}
                      </div>
                    ) : null}

                    {predict.shortTermMode === 'rate_capacity' ? (
                      <TextField
                        label={t('dischargeRate')}
                        value={predict.rateCapacityRateC}
                        description={t('dischargeRateDesc')}
                        onChange={(value) => setPredict((prev) => ({ ...prev, rateCapacityRateC: value }))}
                      />
                    ) : null}

                    {predict.shortTermMode === 'high_low_temp' ? (
                      <WorkbenchNotice>{t('highLowTempNotice')}</WorkbenchNotice>
                    ) : null}

                    {predict.shortTermMode === 'alp' ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                          label={t('chargeRateRange')}
                          value={predict.alpRateRange}
                          description={t('chargeRateRangeDesc')}
                          onChange={(value) => setPredict((prev) => ({ ...prev, alpRateRange: value }))}
                        />
                        <NumberField
                          label={t('chargeRateInterval')}
                          value={predict.alpChargeInterval}
                          unit="C"
                          step={0.01}
                          onChange={(value) => setPredict((prev) => ({ ...prev, alpChargeInterval: value }))}
                        />
                        <NumberField
                          label={t('anodeLiplatingPot')}
                          value={predict.alpAnodeLiplatingPotential}
                          unit="mV"
                          step={1}
                          onChange={(value) => setPredict((prev) => ({ ...prev, alpAnodeLiplatingPotential: value }))}
                        />
                      </div>
                    ) : null}

                    {predict.shortTermMode === 'dcr_mapping' ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        <TextField
                          label={t('cdRate')}
                          value={predict.dcrRateC}
                          description={t('cdRateDesc')}
                          onChange={(value) => setPredict((prev) => ({ ...prev, dcrRateC: value }))}
                        />
                        <TextField
                          label={t('cdTime')}
                          value={predict.dcrTimeDc}
                          unit="s"
                          description={t('cdTimeDesc')}
                          onChange={(value) => setPredict((prev) => ({ ...prev, dcrTimeDc: value }))}
                        />
                        <TextField
                          label={t('dischargeCutoffSoc')}
                          value={predict.dcrSocList}
                          description={t('dischargeCutoffSocDesc')}
                          onChange={(value) => setPredict((prev) => ({ ...prev, dcrSocList: value }))}
                        />
                      </div>
                    ) : null}

                    {predict.shortTermMode === 'test_cw' ? (
                      <div className="grid gap-4 md:grid-cols-2">
                        <SelectField
                          label={t('cdTest')}
                          value={predict.testCwDirection}
                          onValueChange={(value) => setPredict((prev) => ({ ...prev, testCwDirection: value as 'charge' | 'discharge' }))}
                          options={[
                            { label: t('dischargeTest'), value: 'discharge' },
                            { label: t('chargeTest'), value: 'charge' },
                          ]}
                        />
                        <SelectField
                          label={t('testMode')}
                          value={predict.testCwMeasure}
                          onValueChange={(value) =>
                            setPredict((prev) => ({ ...prev, testCwMeasure: value as 'current_a' | 'current_c' | 'power_w' }))
                          }
                          options={[
                            { label: t('testCurrentA'), value: 'current_a' },
                            { label: t('testCurrentC'), value: 'current_c' },
                            { label: t('testPowerW'), value: 'power_w' },
                          ]}
                        />
                        <TextField
                          label={t('cdRange')}
                          value={predict.testCwRateRange}
                          description={t('cdRangeDesc')}
                          onChange={(value) => setPredict((prev) => ({ ...prev, testCwRateRange: value }))}
                        />
                        <TextField
                          label={t('dischargeTime')}
                          value={predict.testCwTimeDc}
                          unit="s"
                          description={t('dischargeTimeDesc')}
                          onChange={(value) => setPredict((prev) => ({ ...prev, testCwTimeDc: value }))}
                        />
                      </div>
                    ) : null}
                  </div>
                </WorkbenchSection>
              </>
            )}
          </TabsContent>

          <TabsContent value="other" className="space-y-5">
            <WorkbenchSection title={t('otherSettings')}>
              {mainMode !== 'EIS' ? (
                <WorkbenchOptionGroup title={t('additionalFigures')}>
                  <div className="space-y-3">
                    {GRAPH_OPTIONS.map((item) => (
                      <label key={item.value} className="flex items-start gap-3 text-sm">
                        <Checkbox
                          checked={other.graphOptions.includes(item.value)}
                          onCheckedChange={(checked) => toggleGraphOption(item.value, Boolean(checked))}
                        />
                        <span className="space-y-1">
                          <span className="block font-medium text-slate-700">{item.label}</span>
                          <span className="block text-xs text-slate-500">{item.hint}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </WorkbenchOptionGroup>
              ) : null}

              {mainMode !== 'EIS' ? (
                <WorkbenchOptionGroup title={t('thermalCoupling')} className="mt-4">
                  <RadioGroup
                    value={other.thermal ? 'true' : 'false'}
                    onValueChange={(value) => setOther((prev) => ({ ...prev, thermal: value === 'true' }))}
                    className="gap-3"
                  >
                    <label className="flex items-center gap-3 text-sm">
                      <RadioGroupItem value="true" />
                      <span>{t('yes')}</span>
                    </label>
                    <label className="flex items-center gap-3 text-sm">
                      <RadioGroupItem value="false" />
                      <span>{t('no')}</span>
                    </label>
                  </RadioGroup>
                </WorkbenchOptionGroup>
              ) : null}

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <SelectField
                  label={t('computeResource')}
                  value={other.jobMachine}
                  onValueChange={(value) => setOther((prev) => ({ ...prev, jobMachine: value as JobMachine }))}
                  options={JOB_MACHINE_OPTIONS.map((item) => ({ label: item, value: item }))}
                />
              </div>
            </WorkbenchSection>
          </TabsContent>
        </Tabs>
      </UniElfPanelShell>

      <TaskSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        taskId={submittedTaskId}
        moduleId="eta"
      />
    </>
  )
}

interface FilePickerFieldProps {
  label: string
  files: File[]
  onChange: (files: File[]) => void
  accept?: string
  multiple?: boolean
  description?: string
}

function FilePickerField({ label, files, onChange, accept, multiple = false, description }: FilePickerFieldProps) {
  const t = useTranslations('panelP2dEis')
  const inputId = useMemo(() => createId(), [])

  return (
    <div className="space-y-2 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3">
      <div className="space-y-1">
        <p className="text-sm font-medium text-slate-700">{label}</p>
        {description ? <p className="text-xs text-slate-500">{description}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={inputId}>
          <Button type="button" variant="outline" size="sm" asChild>
            <span>
              <FileUp className="mr-1.5 h-3.5 w-3.5" />
              {t('chooseFile')}
            </span>
          </Button>
        </label>
        <input
          id={inputId}
          type="file"
          accept={accept}
          multiple={multiple}
          className="hidden"
          onChange={(event) => onChange(Array.from(event.target.files ?? []))}
        />
        {files.length > 0 ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])}>
            {t('clear')}
          </Button>
        ) : null}
      </div>
      {files.length > 0 ? (
        <div className="space-y-1 rounded-lg border border-slate-200 bg-white p-2">
          {files.map((file) => (
            <div key={`${file.name}-${file.size}`} className="truncate text-xs text-slate-600">
              {file.name}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-slate-400">{t('noFileSelected')}</p>
      )}
    </div>
  )
}

interface SelectFieldProps {
  label: string
  value: string
  onValueChange: (value: string) => void
  options: Array<{ label: string; value: string }>
}

function SelectField({ label, value, onValueChange, options }: SelectFieldProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className={cn(UNI_ELF_INPUT_CLASS, 'w-full')}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((item) => (
            <SelectItem key={item.value} value={item.value}>
              {item.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  )
}

interface NumberFieldProps {
  label: string
  value: number
  onChange: (value: number) => void
  unit?: string
  step?: number
  description?: string
}

function NumberField({ label, value, onChange, unit, step = 0.01, description }: NumberFieldProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        <Input
          type="number"
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className={UNI_ELF_INPUT_CLASS}
        />
        {unit ? <span className="shrink-0 text-xs text-slate-500">{unit}</span> : null}
      </div>
      {description ? <p className="text-xs text-slate-500">{description}</p> : null}
    </label>
  )
}

interface TextFieldProps {
  label: string
  value: string
  onChange: (value: string) => void
  unit?: string
  description?: string
}

function TextField({ label, value, onChange, unit, description }: TextFieldProps) {
  return (
    <label className="block space-y-2">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        <Input value={value} onChange={(event) => onChange(event.target.value)} className={UNI_ELF_INPUT_CLASS} />
        {unit ? <span className="shrink-0 text-xs text-slate-500">{unit}</span> : null}
      </div>
      {description ? <p className="text-xs text-slate-500">{description}</p> : null}
    </label>
  )
}

interface ToggleButtonProps {
  expanded: boolean
  onToggle: () => void
  collapsedText: string
  expandedText: string
}

function ToggleButton({ expanded, onToggle, collapsedText, expandedText }: ToggleButtonProps) {
  return (
    <Button type="button" variant="outline" size="sm" onClick={onToggle}>
      {expanded ? <ChevronUp className="mr-1.5 h-3.5 w-3.5" /> : <ChevronDown className="mr-1.5 h-3.5 w-3.5" />}
      {expanded ? expandedText : collapsedText}
    </Button>
  )
}

interface ChargeFlowEditorProps {
  flow: ChargeFlow
  onChange: (flow: ChargeFlow) => void
  onDelete?: () => void
  allowDeleteFlow?: boolean
  showFlowFiles?: boolean
  stepTypeOptions: Array<{ value: ChargeStepKind; label: string }>
  getStepPlaceholder: (type: ChargeStepKind) => string
}

function ChargeFlowEditor({
  flow,
  onChange,
  onDelete,
  allowDeleteFlow = false,
  showFlowFiles = false,
  stepTypeOptions,
  getStepPlaceholder,
}: ChargeFlowEditorProps) {
  const t = useTranslations('panelP2dEis')

  const addStep = () => {
    onChange({
      ...flow,
      steps: [...flow.steps, createStep('const_current_charge', '')],
    })
  }

  const updateStep = (stepId: string, updater: (step: ChargeStep) => ChargeStep) => {
    onChange({
      ...flow,
      steps: flow.steps.map((step) => (step.id === stepId ? updater(step) : step)),
    })
  }

  const deleteStep = (stepId: string) => {
    onChange({
      ...flow,
      steps: flow.steps.filter((step) => step.id !== stepId),
    })
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <p className="text-sm font-semibold text-slate-800">{flow.name}</p>
        <div className="ml-auto flex flex-wrap gap-2">
          {showFlowFiles ? (
            <FilePickerButton
              files={flow.files}
              onChange={(files) => onChange({ ...flow, files })}
              accept=".csv"
              label={t('uploadCsv')}
            />
          ) : null}
          <Button type="button" variant="outline" size="sm" onClick={addStep}>
            <Plus className="mr-1 h-3.5 w-3.5" />
            {t('addStep')}
          </Button>
          {allowDeleteFlow && onDelete ? (
            <Button type="button" variant="ghost" size="sm" onClick={onDelete} className="text-red-600 hover:text-red-700">
              <Trash2 className="mr-1 h-3.5 w-3.5" />
              {t('deleteFlow')}
            </Button>
          ) : null}
        </div>
      </div>

      {flow.files.length > 0 ? (
        <div className="mb-3 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-xs text-green-700">
          {t('uploaded', { files: flow.files.map((file) => file.name).join(', ') })}
        </div>
      ) : null}

      <div className="space-y-3">
        {flow.steps.map((step, index) => (
          <div key={step.id} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 lg:grid-cols-[120px_1fr_88px]">
            <Select
              value={step.type}
              onValueChange={(value) => updateStep(step.id, (current) => ({ ...current, type: value as ChargeStepKind }))}
            >
              <SelectTrigger className="h-9 w-full rounded-lg border-slate-300/90 bg-white px-3 text-xs shadow-none">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {stepTypeOptions.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={step.desc}
              placeholder={getStepPlaceholder(step.type)}
              onChange={(event) => updateStep(step.id, (current) => ({ ...current, desc: event.target.value }))}
              className="h-9 rounded-lg border-slate-300/90 bg-white"
            />
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>{t('step', { index: index + 1 })}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => deleteStep(step.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

interface FilePickerButtonProps {
  files: File[]
  onChange: (files: File[]) => void
  accept?: string
  label: string
}

function FilePickerButton({ files, onChange, accept, label }: FilePickerButtonProps) {
  const t = useTranslations('panelP2dEis')
  const inputId = useMemo(() => createId(), [])

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={inputId}>
        <Button type="button" variant="ghost" size="sm" asChild>
          <span>
            <FileUp className="mr-1 h-3.5 w-3.5" />
            {label}
          </span>
        </Button>
      </label>
      <input
        id={inputId}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => onChange(Array.from(event.target.files ?? []))}
      />
      {files.length > 0 ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => onChange([])}>
          {t('clear')}
        </Button>
      ) : null}
    </div>
  )
}

