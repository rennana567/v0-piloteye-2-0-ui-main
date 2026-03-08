import { describe, expect, it } from 'vitest'

import {
  buildElectrolyteSimulationSubmission,
  buildFormulationPropertySubmission,
  buildMolecularGenerationSubmission,
  buildMolecularPropertySubmission,
  buildMolecularRedoxSubmission,
} from '@/components/modules/uni-elf/payloads'

describe('uni-elf payload serializers', () => {
  it('builds the final molecular generation payload on the frontend', () => {
    expect(
      buildMolecularGenerationSubmission({
        smilesText: 'CC\nCCO',
        chemicalTypesText: 'Alkane\nEther',
        functionalGroupsText: '{\n  "Fluoro": 1\n}',
        genSkeletonCalc: true,
        substituteCalc: false,
        genSkeletonNumC: '4',
      }),
    ).toEqual({
      smiles_list: ['CC', 'CCO'],
      gen_skeleton_calc: true,
      gen_skeleton_num_C: 4,
      gen_skeleton_chemical_types: ['Alkane', 'Ether'],
      substitute_calc: false,
      substitute_functional_groups: { Fluoro: 1 },
    })
  })

  it('builds the final molecular redox payload on the frontend', () => {
    expect(
      buildMolecularRedoxSubmission({
        moleculeTable: 'EC,C1COC(=O)O1,0,1\nEMC,CCOC(=O)OC,-1,2',
        qmlevel: 'b3lyp/6-311+g(d)',
        qmlevelOpt: 'b3lyp/6-31+g(d)',
        solvationModel: 'SCRF(SMD, solvent=acetone)',
        keywords: 'SCF(xqc) nosymm',
      }),
    ).toEqual({
      molecular_name: ['EC', 'EMC'],
      molecular_smiles: ['C1COC(=O)O1', 'CCOC(=O)OC'],
      charge: [0, -1],
      multiplicity: [1, 2],
      input_arg: '',
      qmlevel: 'b3lyp/6-311+g(d)',
      qmlevel_opt: 'b3lyp/6-31+g(d)',
      qm_solvation_model: 'SCRF(SMD, solvent=acetone)',
      qm_additional_keywords: 'SCF(xqc) nosymm',
    })
  })

  it('builds the final electrolyte simulation payload on the frontend', () => {
    expect(
      buildElectrolyteSimulationSubmission({
        temperature: '300',
        molecularTypeNumber: '[{"EC": 20}]',
        recipeList: '[{"solvents": {"EC": 1}}]',
        solventsDefault: '{"EC":"C1COC(=O)O1"}',
        solutesDefault: '{"LI":"[Li+]"}',
        diffusion: true,
        rdf: false,
        conductivityCalc: true,
      }),
    ).toEqual({
      force_field_type: 'gaff',
      preset_mdsteps_type: 'beginner',
      recipe_type: '分子数量',
      temperature: 300,
      molecular_type_number: [{ EC: 20 }],
      cmm_recipe_list: [{ solvents: { EC: 1 } }],
      cmm_solvents_default: { EC: 'C1COC(=O)O1' },
      cmm_solutes_default: { LI: '[Li+]' },
      diffusion: true,
      diffusion_sel: [],
      rdf: false,
      rdf_ref: '',
      rdf_sel: [],
      conductivity_calc: true,
      conductivity_nernst_einstein: true,
      conductivity_charge_diffusion: false,
      conductivity_cross_diffusion: false,
      binding_energy_calc: false,
      binding_energy_fragment_dict: {},
      binding_energy_fragment_cutoff: 0.28,
      desolvation_energy_calc: false,
      desolvation_energy_fragment_list: [],
      desolvation_energy_fragment_cutoff: 0.28,
      calc_structure_briefing: false,
    })
  })

  it('builds the final molecular property payload and generic file attachment on the frontend', () => {
    expect(
      buildMolecularPropertySubmission({
        moleculeTable: 'EC,C1COC(=O)O1\nEMC,CCOC(=O)OC',
        selectedProperties: ['density', 'viscosity'],
      }),
    ).toEqual({
      input: {
        display_example: false,
        boiling_point: false,
        density: true,
        dielectric_constant: false,
        melting_point: false,
        refractive_index: false,
        viscosity: true,
      },
      files: [
        {
          input_field: 'test_dataset',
          filename: 'test_dataset.csv',
          content_base64: 'bmFtZSxTTUlMRVMKRUMsQzFDT0MoPU8pTzEKRU1DLENDT0MoPU8pT0M=',
        },
      ],
    })
  })

  it('builds the final formulation property payload on the frontend', () => {
    expect(
      buildFormulationPropertySubmission({
        recipeType: 'mol_percent',
        temperature: '25',
        conductivity: true,
        coulombEfficiency: false,
        solutesTemplate: '{"LI":"[Li+]"}',
        solventsTemplate: '{"EC":"C1COC(=O)O1"}',
        recipeJson: '[{"solutes":{"LI":1},"solvents":{"EC":1}}]',
      }),
    ).toEqual({
      recipe_type: 'mol_percent',
      temperature: 25,
      conductivity: true,
      coulomb_efficiency: false,
      solutes_template: { LI: '[Li+]' },
      solvents_template: { EC: 'C1COC(=O)O1' },
      recipe_mol_percent: [{ solutes: { LI: 1 }, solvents: { EC: 1 } }],
    })
  })
})
