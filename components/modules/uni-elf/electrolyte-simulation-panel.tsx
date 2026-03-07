'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { toast } from '@/hooks/use-toast'
import { submitUniElfTask } from '@/lib/uni-elf/api'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'

import { JsonEditor, PanelField, PanelTextInput, UniElfPanelShell } from './panel-shell'
import { useUniElfProjects } from './use-uni-elf-projects'
import { parseJsonObject } from './utils'

export function ElectrolyteSimulationPanel() {
  const { projects, projectId, setProjectId, isLoading, error } = useUniElfProjects()
  const { refresh } = useUnifiedTasksCache('uni-elf')
  const [submitLoading, setSubmitLoading] = useState(false)
  const [temperature, setTemperature] = useState('300')
  const [molecularTypeNumber, setMolecularTypeNumber] = useState('[{\"EC\": 20, \"DME\": 20, \"LI\": 20}]')
  const [recipeList, setRecipeList] = useState('[{\"solutes\": {\"LI\": 10, \"PF6\": 10}, \"solvents\": {\"EC\": 50, \"DMC\": 50}}]')
  const [solventsDefault, setSolventsDefault] = useState('{\n  \"EC\": \"C1COC(=O)O1\",\n  \"DMC\": \"COC(=O)OC\"\n}')
  const [solutesDefault, setSolutesDefault] = useState('{\n  \"LI\": \"[Li+]\",\n  \"PF6\": \"F[P-](F)(F)(F)(F)F\"\n}')
  const [diffusion, setDiffusion] = useState(true)
  const [rdf, setRdf] = useState(false)
  const [conductivityCalc, setConductivityCalc] = useState(true)

  const handleSubmit = async () => {
    if (!projectId) return
    setSubmitLoading(true)
    try {
      await submitUniElfTask({
        module_id: '1.4',
        project_id: projectId,
        input: {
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
        },
      })
      await refresh()
      toast({ title: 'Task submitted', description: 'Uni-ELF 1.4 electrolyte simulation has been queued.' })
    } catch (err) {
      toast({ title: 'Submit failed', description: err instanceof Error ? err.message : 'Unknown error' })
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <UniElfPanelShell
      moduleLabel="Group1.4 · 电解液物性模拟"
      title="Electrolyte Property Simulation"
      description="Compose the molecular recipe, solvent/solute templates, and analysis toggles to launch the MD-based electrolyte simulation workflow."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">This compact panel targets the most common MD submission path: molecular-count recipe + conductivity/diffusion toggles.</p>}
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
