'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'

import { JsonEditor, PanelField, PanelTextInput, UniElfPanelShell } from '../components/panel-shell'
import { WorkbenchOptionGroup } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import { buildElectrolyteSimulationSubmission } from '../payloads'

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
      input: buildElectrolyteSimulationSubmission({
        temperature,
        molecularTypeNumber,
        recipeList,
        solventsDefault,
        solutesDefault,
        diffusion,
        rdf,
        conductivityCalc,
      }),
    })
  }

  return (
    <UniElfPanelShell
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
        <WorkbenchOptionGroup>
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
        </WorkbenchOptionGroup>
        <JsonEditor label="Molecular Type Number" value={molecularTypeNumber} onChange={setMolecularTypeNumber} />
        <JsonEditor label="Recipe List" value={recipeList} onChange={setRecipeList} />
        <JsonEditor label="Solvent Templates" value={solventsDefault} onChange={setSolventsDefault} />
        <JsonEditor label="Solute Templates" value={solutesDefault} onChange={setSolutesDefault} />
      </div>
    </UniElfPanelShell>
  )
}
