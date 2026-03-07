'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

import { JsonEditor, PanelField, PanelTextInput, UNI_ELF_INPUT_CLASS, UniElfPanelShell } from '../components/panel-shell'
import { WorkbenchOptionGroup } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import { parseJsonObject } from '../utils'

export function FormulationPropertyPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '2.2',
    successTitle: 'Task submitted',
    successDescription: 'Formulation property prediction is now queued.',
  })
  const [recipeType, setRecipeType] = useState('molality_mass_ratio')
  const [temperature, setTemperature] = useState('25')
  const [conductivity, setConductivity] = useState(true)
  const [coulombEfficiency, setCoulombEfficiency] = useState(false)
  const [solutesTemplate, setSolutesTemplate] = useState('{\n  "LI": "[Li+]",\n  "PF6": "F[P-](F)(F)(F)(F)F"\n}')
  const [solventsTemplate, setSolventsTemplate] = useState('{\n  "EC": "C1COC(=O)O1",\n  "EMC": "CCOC(=O)OC"\n}')
  const [recipeJson, setRecipeJson] = useState('[{"solutes": {"LI": 1, "PF6": 1}, "solvents": {"EC": 1, "EMC": 1}}]')

  const handleSubmit = async () => {
    await submit({
      recipe_type: recipeType,
      temperature: Number(temperature || 25),
      conductivity,
      coulomb_efficiency: coulombEfficiency,
      solutes_template: parseJsonObject(solutesTemplate, {}),
      solvents_template: parseJsonObject(solventsTemplate, {}),
      [recipeType === 'mol_ratio'
        ? 'recipe_mol_ratio'
        : recipeType === 'mol_percent'
          ? 'recipe_mol_percent'
          : 'recipe_molality_mass_ratio']: parseJsonObject(recipeJson, []),
    })
  }

  return (
    <UniElfPanelShell
      title="Formulation Property Prediction"
      description="Model conductivity or coulombic efficiency from formulation recipes. Switch between molar ratio, molar percent, and molality-mass ratio payloads without leaving the Piloteye workspace."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">The recipe JSON is routed to the matching Bohrium field automatically.</p>}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <PanelField label="Recipe Type">
          <Select value={recipeType} onValueChange={setRecipeType}>
            <SelectTrigger className={UNI_ELF_INPUT_CLASS}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="rounded-xl border-slate-200">
              <SelectItem value="molality_mass_ratio">Molality / Mass Ratio</SelectItem>
              <SelectItem value="mol_ratio">Molar Ratio</SelectItem>
              <SelectItem value="mol_percent">Molar Percent</SelectItem>
            </SelectContent>
          </Select>
        </PanelField>
        <PanelField label="Temperature (℃)">
          <PanelTextInput value={temperature} onChange={(event) => setTemperature(event.target.value)} />
        </PanelField>
        <WorkbenchOptionGroup>
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={conductivity} onCheckedChange={(checked) => setConductivity(Boolean(checked))} />
            <span>Predict conductivity</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={coulombEfficiency} onCheckedChange={(checked) => setCoulombEfficiency(Boolean(checked))} />
            <span>Predict coulomb efficiency</span>
          </label>
        </WorkbenchOptionGroup>
        <div />
        <JsonEditor label="Recipe Payload" value={recipeJson} onChange={setRecipeJson} />
        <JsonEditor label="Solute Templates" value={solutesTemplate} onChange={setSolutesTemplate} />
        <JsonEditor label="Solvent Templates" value={solventsTemplate} onChange={setSolventsTemplate} />
      </div>
    </UniElfPanelShell>
  )
}
