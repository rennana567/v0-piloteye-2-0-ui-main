'use client'

import { useState } from 'react'
import { Settings } from 'lucide-react'

import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { InputMolecules, type BaseLigand } from '../components/input-molecules'
import { UniElfPanelShell } from '../components/panel-shell'
import { WorkbenchSection } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'

/* ------------------------------------------------------------------ */
/*  Constants (ported from dp-bohrium-web QMInitialValues)             */
/* ------------------------------------------------------------------ */

const QM_DEFAULTS: {
  qmlevel: string
  qmlevel_opt: string
  qm_solvation_model: string
  qm_additional_keywords: string
  calc_redox: boolean
  calc_thermochem: boolean
  calc_esp: boolean
  calc_homolumo: boolean
  calc_fukui: boolean
} = {
  qmlevel: 'b3lyp/6-311+g(d)',
  qmlevel_opt: 'b3lyp/6-311+g(d)',
  qm_solvation_model: ' SCRF(SMD, solvent=acetone)',
  qm_additional_keywords: ' SCF(xqc) nosymm ',
  calc_redox: false,
  calc_thermochem: false,
  calc_esp: false,
  calc_homolumo: false,
  calc_fukui: false,
}

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

interface QmLigand extends BaseLigand {
  charge: number
  multiplicity: number
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

let _ligandIdx = 1
function nextLigandName(): string {
  if (_ligandIdx > 999) _ligandIdx = 1
  return `DP${String(_ligandIdx++).padStart(3, '0')}`
}

function guid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/* ------------------------------------------------------------------ */
/*  Panel                                                             */
/* ------------------------------------------------------------------ */

export function MolecularRedoxPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '1.3',
    successTitle: 'Task submitted',
    successDescription: 'Quantum chemistry property calculation is now queued.',
  })

  /* ---- molecule list state (输入分子) ---- */
  const [ligandList, setLigandList] = useState<QmLigand[]>([])

  /* ---- task config state (任务配置 — 量子化学性质计算) ---- */
  const [qmlevel, setQmlevel] = useState(QM_DEFAULTS.qmlevel)
  const [qmlevelOpt, setQmlevelOpt] = useState(QM_DEFAULTS.qmlevel_opt)
  const [solvationModel, setSolvationModel] = useState(QM_DEFAULTS.qm_solvation_model)
  const [additionalKeywords, setAdditionalKeywords] = useState(QM_DEFAULTS.qm_additional_keywords)
  const [calcRedox, setCalcRedox] = useState(QM_DEFAULTS.calc_redox)
  const [calcThermochem, setCalcThermochem] = useState(QM_DEFAULTS.calc_thermochem)
  const [calcEsp, setCalcEsp] = useState(QM_DEFAULTS.calc_esp)
  const [calcHomolumo, setCalcHomolumo] = useState(QM_DEFAULTS.calc_homolumo)
  const [calcFukui, setCalcFukui] = useState(QM_DEFAULTS.calc_fukui)

  /* ---- validation state ---- */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  /* ---- success dialog state ---- */
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  /* ================================================================ */
  /*  Molecule operations                                             */
  /* ================================================================ */

  const addLigands = (smilesList: string[]) => {
    const newLigands: QmLigand[] = smilesList
      .map((s) => s.trim())
      .filter(Boolean)
      .map((smiles) => ({
        key: guid(),
        name: nextLigandName(),
        SMILES: smiles,
        charge: 0,
        multiplicity: 1,
      }))
    setLigandList((prev) => [...prev, ...newLigands])
  }

  const deleteLigands = (keys: string[]) => {
    const keySet = new Set(keys)
    setLigandList((prev) => prev.filter((l) => !keySet.has(l.key)))
  }

  /* ================================================================ */
  /*  Validation & Submit                                             */
  /* ================================================================ */

  const validate = (): boolean => {
    const errs: Record<string, string> = {}

    if (!qmlevel.trim()) {
      errs.qmlevel = 'Please fill in the single point calculation level'
    }
    if (!qmlevelOpt.trim()) {
      errs.qmlevelOpt = 'Please fill in the structural optimization calculation level'
    }
    if (!solvationModel.trim()) {
      errs.solvationModel = 'Please fill in the solvent model'
    }
    if (!additionalKeywords.trim()) {
      errs.additionalKeywords = 'Please fill in additional keywords'
    }

    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const charge = ligandList.map((l) => l.charge)
    const multiplicity = ligandList.map((l) => l.multiplicity)
    const molecular_name = ligandList.map((l) => l.name)
    const molecular_smiles = ligandList.map((l) => l.SMILES)

    const taskId = await submit({
      input: {
        charge,
        multiplicity,
        molecular_name,
        molecular_smiles,
        input_arg: '',
        qmlevel,
        qmlevel_opt: qmlevelOpt,
        qm_solvation_model: solvationModel,
        qm_additional_keywords: additionalKeywords,
        calc_redox: calcRedox,
        calc_thermochem: calcThermochem,
        calc_esp: calcEsp,
        calc_homolumo: calcHomolumo,
        calc_fukui: calcFukui,
      },
    })

    // Always show dialog, even if taskId is null (button will be disabled)
    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
  }

  /* ================================================================ */
  /*  Render                                                          */
  /* ================================================================ */

  return (
    <UniElfPanelShell
      title="Quantum Chemistry Property Calculation"
      description="Compute redox potentials, thermochemistry, electrostatic potential surfaces, HOMO/LUMO orbitals, and Fukui functions via the Uni-ELF gateway."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLabel="Submit Task"
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
    >
      <div className="space-y-6">
        {/* Row 1 — Input Molecules */}
        <InputMolecules
          ligands={ligandList}
          onAddSmiles={addLigands}
          onDeleteLigands={deleteLigands}
        />

        {/* Row 2 — Task Configuration (QM Properties) */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Task Configuration
            </span>
          }
        >
          <div className="grid gap-5 md:h-[332px] md:grid-cols-[minmax(0,1fr)_280px]">
            <div className="space-y-4">
              {/* 单点计算级别 (Single Point Calculation Level) */}
              <div className="space-y-2">
                <label className="text-sm text-slate-500">
                  Single Point Calculation Level <span className="text-red-500">*</span>
                </label>
                <Input
                  value={qmlevel}
                  onChange={(e) => setQmlevel(e.target.value)}
                  className="h-10 rounded-lg border-slate-300/90 bg-white"
                />
                {fieldErrors.qmlevel && <p className="text-xs text-red-600">{fieldErrors.qmlevel}</p>}
              </div>

              {/* 结构优化计算级别 (Structural Optimization Calculation Level) */}
              <div className="space-y-2">
                <label className="text-sm text-slate-500">
                  Structural Optimization Calculation Level <span className="text-red-500">*</span>
                </label>
                <Input
                  value={qmlevelOpt}
                  onChange={(e) => setQmlevelOpt(e.target.value)}
                  className="h-10 rounded-lg border-slate-300/90 bg-white"
                />
                {fieldErrors.qmlevelOpt && <p className="text-xs text-red-600">{fieldErrors.qmlevelOpt}</p>}
              </div>

              {/* 溶剂模型 (Solvent Model) */}
              <div className="space-y-2">
                <label className="text-sm text-slate-500">
                  Solvent Model <span className="text-red-500">*</span>
                </label>
                <Input
                  value={solvationModel}
                  onChange={(e) => setSolvationModel(e.target.value)}
                  className="h-10 rounded-lg border-slate-300/90 bg-white"
                />
                {fieldErrors.solvationModel && <p className="text-xs text-red-600">{fieldErrors.solvationModel}</p>}
              </div>

              {/* 额外关键词 (Additional Keywords) */}
              <div className="space-y-2">
                <label className="text-sm text-slate-500">
                  Additional Keywords <span className="text-red-500">*</span>
                </label>
                <Input
                  value={additionalKeywords}
                  onChange={(e) => setAdditionalKeywords(e.target.value)}
                  className="h-10 rounded-lg border-slate-300/90 bg-white"
                />
                {fieldErrors.additionalKeywords && <p className="text-xs text-red-600">{fieldErrors.additionalKeywords}</p>}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 md:h-full md:overflow-y-auto">
              <div className="space-y-3">
                <p className="text-sm font-medium text-slate-700">Calculated Properties</p>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcRedox}
                    onCheckedChange={(checked) => setCalcRedox(Boolean(checked))}
                  />
                  <span>Molecular Redox Properties</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcThermochem}
                    onCheckedChange={(checked) => setCalcThermochem(Boolean(checked))}
                  />
                  <span>Thermochemistry</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcEsp}
                    onCheckedChange={(checked) => setCalcEsp(Boolean(checked))}
                  />
                  <span>Electrostatic Potential Surface</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcHomolumo}
                    onCheckedChange={(checked) => setCalcHomolumo(Boolean(checked))}
                  />
                  <span>HOMO/LUMO Orbitals</span>
                </label>

                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcFukui}
                    onCheckedChange={(checked) => setCalcFukui(Boolean(checked))}
                  />
                  <span>Fukui Functions</span>
                </label>
              </div>
            </div>
          </div>
        </WorkbenchSection>
      </div>

      <TaskSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        taskId={submittedTaskId}
        moduleId="uni-elf"
      />
    </UniElfPanelShell>
  )
}
