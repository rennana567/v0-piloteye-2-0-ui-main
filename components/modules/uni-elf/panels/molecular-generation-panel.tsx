'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'

import { JsonEditor, PanelField, PanelTextInput, TagTextarea, UniElfPanelShell } from '../components/panel-shell'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import { parseJsonObject, parseLineList } from '../utils'

export function MolecularGenerationPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '1.1',
    successTitle: 'Task submitted',
    successDescription: 'Molecular generation has been queued.',
  })
  const [smilesText, setSmilesText] = useState('CC\nCCO')
  const [chemicalTypesText, setChemicalTypesText] = useState('Alkane\nEther')
  const [functionalGroupsText, setFunctionalGroupsText] = useState('{\n  "Fluoro": 1,\n  "Cyano": 1\n}')
  const [genSkeletonCalc, setGenSkeletonCalc] = useState(true)
  const [substituteCalc, setSubstituteCalc] = useState(true)
  const [genSkeletonNumC, setGenSkeletonNumC] = useState('3')

  const handleSubmit = async () => {
    await submit({
      smiles_list: parseLineList(smilesText),
      gen_skeleton_calc: genSkeletonCalc,
      gen_skeleton_num_c: Number(genSkeletonNumC || 2),
      gen_skeleton_chemical_types: parseLineList(chemicalTypesText),
      substitute_calc: substituteCalc,
      substitute_functional_groups: parseJsonObject(functionalGroupsText, { Fluoro: 1 }),
    })
  }

  return (
    <UniElfPanelShell
      moduleLabel="分子生成"
      title="Molecular Generation"
      description="Seed Uni-ELF with a base SMILES pool, then control skeleton expansion and functional group substitution through a compact design workspace."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">Use one SMILES per line.</p>}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <TagTextarea
          label="Seed SMILES"
          value={smilesText}
          onChange={setSmilesText}
          description="One candidate molecule per line."
          placeholder="CC\nCCO"
        />
        <TagTextarea
          label="Skeleton Bond Types"
          value={chemicalTypesText}
          onChange={setChemicalTypesText}
          description="One bond family per line."
          placeholder="Alkane\nEther"
        />
        <PanelField label="Skeleton Carbon Count" description="Controls the size of the generated carbon skeleton.">
          <PanelTextInput value={genSkeletonNumC} onChange={(event) => setGenSkeletonNumC(event.target.value)} />
        </PanelField>
        <div className="grid gap-4 rounded-2xl border border-white/10 bg-background/40 p-4">
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={genSkeletonCalc} onCheckedChange={(checked) => setGenSkeletonCalc(Boolean(checked))} />
            <span>Enable skeleton generation</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={substituteCalc} onCheckedChange={(checked) => setSubstituteCalc(Boolean(checked))} />
            <span>Enable functional-group substitution</span>
          </label>
        </div>
        <div className="lg:col-span-2">
          <JsonEditor
            label="Functional Group Weights"
            value={functionalGroupsText}
            onChange={setFunctionalGroupsText}
            description="JSON object mapping group names to multiplicities."
          />
        </div>
      </div>
    </UniElfPanelShell>
  )
}
