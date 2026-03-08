import { parseJsonObject, parseLineList, parseMoleculeTable } from './utils'

type GenericUploadFile = {
  input_field: string
  filename: string
  content_base64: string
}

type SubmissionWithFiles = {
  input: Record<string, unknown>
  files?: GenericUploadFile[]
}

function encodeBase64Utf8(value: string): string {
  if (typeof globalThis.btoa === 'function') {
    const bytes = new TextEncoder().encode(value)
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return globalThis.btoa(binary)
  }
  return Buffer.from(value, 'utf-8').toString('base64')
}

export function buildMolecularGenerationSubmission(args: {
  smilesText: string
  chemicalTypesText: string
  functionalGroupsText: string
  genSkeletonCalc: boolean
  substituteCalc: boolean
  genSkeletonNumC: string
}): Record<string, unknown> {
  return {
    smiles_list: parseLineList(args.smilesText),
    gen_skeleton_calc: args.genSkeletonCalc,
    gen_skeleton_num_C: Number(args.genSkeletonNumC || 2),
    gen_skeleton_chemical_types: parseLineList(args.chemicalTypesText),
    substitute_calc: args.substituteCalc,
    substitute_functional_groups: parseJsonObject(args.functionalGroupsText, { Fluoro: 1 }),
  }
}

export function buildMolecularRedoxSubmission(args: {
  moleculeTable: string
  qmlevel: string
  qmlevelOpt: string
  solvationModel: string
  keywords: string
}): Record<string, unknown> {
  const molecules = parseMoleculeTable(args.moleculeTable, true)
  return {
    molecular_name: molecules.map((item, index) => item.name || `Molecule-${index + 1}`),
    molecular_smiles: molecules.map((item) => item.smiles || ''),
    charge: molecules.map((item) => Number(item.charge || 0)),
    multiplicity: molecules.map((item) => Number(item.multiplicity || 1)),
    input_arg: '',
    qmlevel: args.qmlevel,
    qmlevel_opt: args.qmlevelOpt,
    qm_solvation_model: args.solvationModel,
    qm_additional_keywords: args.keywords,
  }
}

export function buildElectrolyteSimulationSubmission(args: {
  temperature: string
  molecularTypeNumber: string
  recipeList: string
  solventsDefault: string
  solutesDefault: string
  diffusion: boolean
  rdf: boolean
  conductivityCalc: boolean
}): Record<string, unknown> {
  return {
    force_field_type: 'gaff',
    preset_mdsteps_type: 'beginner',
    recipe_type: '分子数量',
    temperature: Number(args.temperature || 300),
    molecular_type_number: parseJsonObject(args.molecularTypeNumber, []),
    cmm_recipe_list: parseJsonObject(args.recipeList, []),
    cmm_solvents_default: parseJsonObject(args.solventsDefault, {}),
    cmm_solutes_default: parseJsonObject(args.solutesDefault, {}),
    diffusion: args.diffusion,
    diffusion_sel: [],
    rdf: args.rdf,
    rdf_ref: '',
    rdf_sel: [],
    conductivity_calc: args.conductivityCalc,
    conductivity_nernst_einstein: args.conductivityCalc,
    conductivity_charge_diffusion: false,
    conductivity_cross_diffusion: false,
    binding_energy_calc: false,
    binding_energy_fragment_dict: {},
    binding_energy_fragment_cutoff: 0.28,
    desolvation_energy_calc: false,
    desolvation_energy_fragment_list: [],
    desolvation_energy_fragment_cutoff: 0.28,
    calc_structure_briefing: false,
  }
}

export function buildMolecularPropertySubmission(args: {
  moleculeTable: string
  selectedProperties: string[]
}): SubmissionWithFiles {
  const molecules = parseMoleculeTable(args.moleculeTable)
  const selectedProperties = new Set(args.selectedProperties)
  const rows = [
    'name,SMILES',
    ...molecules.map((item, index) => `${item.name || `Molecule-${index + 1}`},${item.smiles || ''}`),
  ]

  return {
    input: {
      display_example: false,
      boiling_point: selectedProperties.has('boiling_point'),
      density: selectedProperties.has('density'),
      dielectric_constant: selectedProperties.has('dielectric_constant'),
      melting_point: selectedProperties.has('melting_point'),
      refractive_index: selectedProperties.has('refractive_index'),
      viscosity: selectedProperties.has('viscosity'),
    },
    files: molecules.length
      ? [
          {
            input_field: 'test_dataset',
            filename: 'test_dataset.csv',
            content_base64: encodeBase64Utf8(rows.join('\n')),
          },
        ]
      : [],
  }
}

export function buildFormulationPropertySubmission(args: {
  recipeType: 'molality_mass_ratio' | 'mol_ratio' | 'mol_percent'
  temperature: string
  conductivity: boolean
  coulombEfficiency: boolean
  solutesTemplate: string
  solventsTemplate: string
  recipeJson: string
}): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    recipe_type: args.recipeType,
    temperature: Number(args.temperature || 25),
    conductivity: args.conductivity,
    coulomb_efficiency: args.coulombEfficiency,
    solutes_template: parseJsonObject(args.solutesTemplate, {}),
    solvents_template: parseJsonObject(args.solventsTemplate, {}),
  }

  payload[
    args.recipeType === 'mol_ratio'
      ? 'recipe_mol_ratio'
      : args.recipeType === 'mol_percent'
        ? 'recipe_mol_percent'
        : 'recipe_molality_mass_ratio'
  ] = parseJsonObject(args.recipeJson, [])

  return payload
}
