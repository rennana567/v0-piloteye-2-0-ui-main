'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { toast } from '@/hooks/use-toast'
import { submitUniElfTask } from '@/lib/uni-elf/api'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'

import { JsonEditor, PanelField, PanelTextInput, UniElfPanelShell } from './panel-shell'
import { useUniElfProjects } from './use-uni-elf-projects'
import { parseJsonObject } from './utils'

export function FormulationPropertyPanel() {
  const { projects, projectId, setProjectId, isLoading, error } = useUniElfProjects()
  const { refresh } = useUnifiedTasksCache('uni-elf')
  const [submitLoading, setSubmitLoading] = useState(false)
  const [recipeType, setRecipeType] = useState('molality_mass_ratio')
  const [temperature, setTemperature] = useState('25')
  const [conductivity, setConductivity] = useState(true)
  const [coulombEfficiency, setCoulombEfficiency] = useState(false)
  const [solutesTemplate, setSolutesTemplate] = useState('{\n  \"LI\": \"[Li+]\",\n  \"PF6\": \"F[P-](F)(F)(F)(F)F\"\n}')
  const [solventsTemplate, setSolventsTemplate] = useState('{\n  \"EC\": \"C1COC(=O)O1\",\n  \"EMC\": \"CCOC(=O)OC\"\n}')
  const [recipeJson, setRecipeJson] = useState('[{\"solutes\": {\"LI\": 1, \"PF6\": 1}, \"solvents\": {\"EC\": 1, \"EMC\": 1}}]')

  const handleSubmit = async () => {
    if (!projectId) return
    setSubmitLoading(true)
    try {
      await submitUniElfTask({
        module_id: '2.2',
        project_id: projectId,
        input: {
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
        },
      })
      await refresh()
      toast({ title: 'Task submitted', description: 'Uni-ELF 2.2 formulation prediction is now queued.' })
    } catch (err) {
      toast({ title: 'Submit failed', description: err instanceof Error ? err.message : 'Unknown error' })
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <UniElfPanelShell
      moduleLabel="Group2.2 · 配方性质预测"
      title="Formulation Property Prediction"
      description="Model conductivity or coulombic efficiency from formulation recipes. Switch between molar ratio, molar percent, and molality-mass ratio payloads without leaving the Piloteye workspace."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">Choose the recipe type first; the JSON editor below will be submitted to the matching Bohrium field automatically.</p>}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <PanelField label="Recipe Type">
          <Select value={recipeType} onValueChange={setRecipeType}>
            <SelectTrigger className="h-11 rounded-xl border-white/10 bg-background/60">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="molality_mass_ratio">Molality / Mass Ratio</SelectItem>
              <SelectItem value="mol_ratio">Molar Ratio</SelectItem>
              <SelectItem value="mol_percent">Molar Percent</SelectItem>
            </SelectContent>
          </Select>
        </PanelField>
        <PanelField label="Temperature (℃)">
          <PanelTextInput value={temperature} onChange={(event) => setTemperature(event.target.value)} />
        </PanelField>
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-background/40 p-4">
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={conductivity} onCheckedChange={(checked) => setConductivity(Boolean(checked))} />
            <span>Predict conductivity</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={coulombEfficiency} onCheckedChange={(checked) => setCoulombEfficiency(Boolean(checked))} />
            <span>Predict coulomb efficiency</span>
          </label>
        </div>
        <div />
        <JsonEditor label="Recipe Payload" value={recipeJson} onChange={setRecipeJson} />
        <JsonEditor label="Solute Templates" value={solutesTemplate} onChange={setSolutesTemplate} />
        <JsonEditor label="Solvent Templates" value={solventsTemplate} onChange={setSolventsTemplate} />
      </div>
    </UniElfPanelShell>
  )
}
