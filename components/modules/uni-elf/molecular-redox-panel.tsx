'use client'

import { useState } from 'react'

import { toast } from '@/hooks/use-toast'
import { submitUniElfTask } from '@/lib/uni-elf/api'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'

import { PanelField, PanelTextInput, TagTextarea, UniElfPanelShell } from './panel-shell'
import { useUniElfProjects } from './use-uni-elf-projects'
import { parseMoleculeTable } from './utils'

const DEFAULT_MOLECULES = 'EC,C1COC(=O)O1,0,1\nEMC,CCOC(=O)OC,0,1'

export function MolecularRedoxPanel() {
  const { projects, projectId, setProjectId, isLoading, error } = useUniElfProjects()
  const { refresh } = useUnifiedTasksCache('uni-elf')
  const [submitLoading, setSubmitLoading] = useState(false)
  const [moleculeTable, setMoleculeTable] = useState(DEFAULT_MOLECULES)
  const [qmlevel, setQmlevel] = useState('b3lyp/6-311+g(d)')
  const [qmlevelOpt, setQmlevelOpt] = useState('b3lyp/6-31+g(d)')
  const [solvationModel, setSolvationModel] = useState(' SCRF(SMD, solvent=acetone)')
  const [keywords, setKeywords] = useState(' SCF(xqc) nosymm ')

  const handleSubmit = async () => {
    if (!projectId) return
    setSubmitLoading(true)
    try {
      await submitUniElfTask({
        module_id: '1.3',
        project_id: projectId,
        input: {
          molecules: parseMoleculeTable(moleculeTable, true),
          qmlevel: qmlevel,
          qmlevel_opt: qmlevelOpt,
          qm_solvation_model: solvationModel,
          qm_additional_keywords: keywords,
        },
      })
      await refresh()
      toast({ title: 'Task submitted', description: 'Uni-ELF 1.3 redox calculation is now queued.' })
    } catch (err) {
      toast({ title: 'Submit failed', description: err instanceof Error ? err.message : 'Unknown error' })
    } finally {
      setSubmitLoading(false)
    }
  }

  return (
    <UniElfPanelShell
      moduleLabel="Group1.3 · 分子氧化还原性质计算"
      title="Molecular Redox Calculation"
      description="Provide named molecules with SMILES, charge, and multiplicity to launch the hidden Bohrium QM workflow without exposing executor routing details."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">Use CSV rows in the form `name,smiles,charge,multiplicity`.</p>}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="lg:col-span-2">
          <TagTextarea
            label="Molecule Table"
            value={moleculeTable}
            onChange={setMoleculeTable}
            description="One molecule per line: name,smiles,charge,multiplicity."
          />
        </div>
        <PanelField label="QM Level">
          <PanelTextInput value={qmlevel} onChange={(event) => setQmlevel(event.target.value)} />
        </PanelField>
        <PanelField label="Geometry Optimization Level">
          <PanelTextInput value={qmlevelOpt} onChange={(event) => setQmlevelOpt(event.target.value)} />
        </PanelField>
        <PanelField label="Solvation Model">
          <PanelTextInput value={solvationModel} onChange={(event) => setSolvationModel(event.target.value)} />
        </PanelField>
        <PanelField label="Additional Keywords">
          <PanelTextInput value={keywords} onChange={(event) => setKeywords(event.target.value)} />
        </PanelField>
      </div>
    </UniElfPanelShell>
  )
}
