'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'
import { toast } from '@/hooks/use-toast'
import { submitUniElfTask } from '@/lib/uni-elf/api'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'

import { TagTextarea, UniElfPanelShell } from './panel-shell'
import { useUniElfProjects } from './use-uni-elf-projects'
import { parseMoleculeTable } from './utils'

const PROPERTY_OPTIONS = [
  { key: 'density', label: 'Density' },
  { key: 'viscosity', label: 'Viscosity' },
  { key: 'dielectric_constant', label: 'Dielectric Constant' },
  { key: 'boiling_point', label: 'Boiling Point' },
  { key: 'melting_point', label: 'Melting Point' },
  { key: 'refractive_index', label: 'Refractive Index' },
]

export function MolecularPropertyPanel() {
  const { projects, projectId, setProjectId, isLoading, error } = useUniElfProjects()
  const { refresh } = useUnifiedTasksCache('uni-elf')
  const [submitLoading, setSubmitLoading] = useState(false)
  const [moleculeTable, setMoleculeTable] = useState('EC,C1COC(=O)O1\nEMC,CCOC(=O)OC')
  const [selected, setSelected] = useState<string[]>(['density', 'viscosity'])

  const toggleProperty = (key: string) => {
    setSelected((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]))
  }

  const handleSubmit = async () => {
    if (!projectId) return
    setSubmitLoading(true)
    try {
      await submitUniElfTask({
        module_id: '2.1',
        project_id: projectId,
        input: {
          molecules: parseMoleculeTable(moleculeTable),
          properties: selected,
        },
      })
      await refresh()
      toast({ title: 'Task submitted', description: 'Uni-ELF 2.1 molecular property prediction is running.' })
    } catch (err) {
      toast({ title: 'Submit failed', description: err instanceof Error ? err.message : 'Unknown error' })
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <UniElfPanelShell
      moduleLabel="Group2.1 · 分子物性预测"
      title="Molecular Property Prediction"
      description="Paste a simple molecule table and select the property heads you want Uni-Mol to evaluate. The backend will generate and upload the temporary dataset automatically."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      submitDisabled={selected.length === 0}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">Use rows in the form `name,smiles`. At least one property head must be selected.</p>}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.8fr)]">
        <TagTextarea
          label="Molecule Table"
          value={moleculeTable}
          onChange={setMoleculeTable}
          description="One molecule per line: name,smiles."
        />
        <div className="rounded-2xl border border-white/10 bg-background/40 p-4">
          <div className="mb-3 text-sm font-medium text-foreground">Property Heads</div>
          <div className="grid gap-3">
            {PROPERTY_OPTIONS.map((item) => (
              <label key={item.key} className="flex items-center gap-3 text-sm">
                <Checkbox checked={selected.includes(item.key)} onCheckedChange={() => toggleProperty(item.key)} />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </UniElfPanelShell>
  )
}
