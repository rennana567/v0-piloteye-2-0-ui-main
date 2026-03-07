'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'

import { JsonEditor, PanelField, PanelTextInput, UniElfPanelShell } from '../components/panel-shell'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import { parseJsonObject } from '../utils'

export function ElectrolyteSimulationPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '1.4',
    successTitle: 'Task submitted',
    successDescription: 'Electrolyte simulation has been queued.',
  })
  const [temperature, setTemperature] = useState('300')
  const [molecularTypeNumber, setMolecularTypeNumber] = useState('[{"EC": 20, "DME": 20, "LI": 20}]')
  const [recipeList, setRecipeList] = useState('[{"solutes": {"LI": 10, "PF6": 10}, "solvents": {"EC": 50, "DMC": 50}}]')
  const [solventsDefault, setSolventsDefault] = useState('{\n  "EC": "C1COC(=O)O1",\n  "DMC": "COC(=O)OC"\n}')
  const [solutesDefault, setSolutesDefault] = useState('{\n  "LI": "[Li+]",\n  "PF6": "F[P-](F)(F)(F)(F)F"\n}')
  const [diffusion, setDiffusion] = useState(true)
  const [rdf, setRdf] = useState(false)
  const [conductivityCalc, setConductivityCalc] = useState(true)

  const handleSubmit = async () => {
    await submit({
      force_field_type: 'gaff',
      recipe_type: '分子数量',
      temperature: Number(temperature || 300),
      molecular_type_number: parseJsonObject(molecularTypeNumber, []),
      cmm_recipe_list: parseJsonObject(recipeList, []),
      cmm_solvents_default: parseJsonObject(solventsDefault, {}),
      cmm_solutes_default: parseJsonObject(solutesDefault, {}),
      diffusion,
      rdf,
      conductivity_calc: conductivityCalc,
      conductivity_nernst_einstein: conductivityCalc,
      conductivity_charge_diffusion: false,
      conductivity_cross_diffusion: false,
    })
  }

  return (
    <UniElfPanelShell
      moduleLabel="电解液物性模拟"
      title="Electrolyte Property Simulation"
      description="Compose the molecular recipe, solvent/solute templates, and analysis toggles to launch the MD-based electrolyte simulation workflow."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">Optimized for the common MD submission path.</p>}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <PanelField label="Temperature (K)">
          <PanelTextInput value={temperature} onChange={(event) => setTemperature(event.target.value)} />
        </PanelField>
        <div className="grid gap-3 rounded-2xl border border-white/10 bg-background/40 p-4">
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={diffusion} onCheckedChange={(checked) => setDiffusion(Boolean(checked))} />
            <span>Enable diffusion analysis</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={rdf} onCheckedChange={(checked) => setRdf(Boolean(checked))} />
            <span>Enable RDF analysis</span>
          </label>
          <label className="flex items-center gap-3 text-sm">
            <Checkbox checked={conductivityCalc} onCheckedChange={(checked) => setConductivityCalc(Boolean(checked))} />
            <span>Enable conductivity analysis</span>
          </label>
        </div>
        <JsonEditor label="Molecular Type Number" value={molecularTypeNumber} onChange={setMolecularTypeNumber} />
        <JsonEditor label="Recipe List" value={recipeList} onChange={setRecipeList} />
        <JsonEditor label="Solvent Templates" value={solventsDefault} onChange={setSolventsDefault} />
        <JsonEditor label="Solute Templates" value={solutesDefault} onChange={setSolutesDefault} />
      </div>
    </UniElfPanelShell>
  )
}
