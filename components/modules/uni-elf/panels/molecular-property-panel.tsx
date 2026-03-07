'use client'

import { useState } from 'react'

import { Checkbox } from '@/components/ui/checkbox'

import { TagTextarea, UniElfPanelShell } from '../components/panel-shell'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import { parseMoleculeTable } from '../utils'

const PROPERTY_OPTIONS = [
  { key: 'density', label: 'Density' },
  { key: 'viscosity', label: 'Viscosity' },
  { key: 'dielectric_constant', label: 'Dielectric Constant' },
  { key: 'boiling_point', label: 'Boiling Point' },
  { key: 'melting_point', label: 'Melting Point' },
  { key: 'refractive_index', label: 'Refractive Index' },
]

export function MolecularPropertyPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '2.1',
    successTitle: 'Task submitted',
    successDescription: 'Molecular property prediction is running.',
  })
  const [moleculeTable, setMoleculeTable] = useState('EC,C1COC(=O)O1\nEMC,CCOC(=O)OC')
  const [selected, setSelected] = useState<string[]>(['density', 'viscosity'])

  const toggleProperty = (key: string) => {
    setSelected((prev) => (prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]))
  }

  const handleSubmit = async () => {
    await submit({
      molecules: parseMoleculeTable(moleculeTable),
      properties: selected,
    })
  }

  return (
    <UniElfPanelShell
      moduleLabel="分子物性预测"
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
      summary={<p className="text-xs leading-5 text-muted-foreground">Use `name,smiles` rows and select at least one property.</p>}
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
