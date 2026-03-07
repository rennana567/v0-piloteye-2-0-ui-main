'use client'

import { useState } from 'react'

import { PanelField, PanelTextInput, TagTextarea, UniElfPanelShell } from '../components/panel-shell'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'
import { parseMoleculeTable } from '../utils'

const DEFAULT_MOLECULES = 'EC,C1COC(=O)O1,0,1\nEMC,CCOC(=O)OC,0,1'

export function MolecularRedoxPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '1.3',
    successTitle: 'Task submitted',
    successDescription: 'Molecular redox calculation is now queued.',
  })
  const [moleculeTable, setMoleculeTable] = useState(DEFAULT_MOLECULES)
  const [qmlevel, setQmlevel] = useState('b3lyp/6-311+g(d)')
  const [qmlevelOpt, setQmlevelOpt] = useState('b3lyp/6-31+g(d)')
  const [solvationModel, setSolvationModel] = useState(' SCRF(SMD, solvent=acetone)')
  const [keywords, setKeywords] = useState(' SCF(xqc) nosymm ')

  const handleSubmit = async () => {
    await submit({
      molecules: parseMoleculeTable(moleculeTable, true),
      qmlevel,
      qmlevel_opt: qmlevelOpt,
      qm_solvation_model: solvationModel,
      qm_additional_keywords: keywords,
    })
  }

  return (
    <UniElfPanelShell
      moduleLabel="分子氧化还原性质计算"
      title="Molecular Redox Calculation"
      description="Provide named molecules with SMILES, charge, and multiplicity to launch the hidden Bohrium QM workflow without exposing executor routing details."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={<p className="text-xs leading-5 text-muted-foreground">Use `name,smiles,charge,multiplicity` rows.</p>}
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
