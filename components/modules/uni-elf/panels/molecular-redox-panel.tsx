'use client'

import { useRef, useState } from 'react'
import { ChevronDown, Edit3, Pencil, Search, Settings, Trash2, Upload } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

import { Mol2DEditorDialog } from '../components/mol-2d-editor'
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

interface Ligand {
  key: string
  name: string
  SMILES: string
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
  const [ligandList, setLigandList] = useState<Ligand[]>([])
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)

  /* ---- SMILES input dialog ---- */
  const [smilesDialogOpen, setSmilesDialogOpen] = useState(false)
  const [smilesInput, setSmilesInput] = useState('')

  /* ---- 2D editor dialog ---- */
  const [mol2dDialogOpen, setMol2dDialogOpen] = useState(false)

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

  /* ================================================================ */
  /*  Molecule operations (输入分子 operations)                       */
  /* ================================================================ */

  const addLigands = (smilesList: string[]) => {
    const newLigands: Ligand[] = smilesList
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
    setSelectedKeys((prev) => prev.filter((k) => !keySet.has(k)))
  }

  /** 上传文件 - parse CSV file */
  const handleUploadCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      if (!text) return
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean)
      if (lines.length === 0) return
      const header = lines[0].split(',').map((h) => h.trim())
      const smilesIdx = header.findIndex((h) => h.toUpperCase() === 'SMILES')
      if (smilesIdx === -1) {
        alert('The uploaded CSV file must contain a SMILES column.')
        return
      }
      const smilesList = lines.slice(1).map((line) => {
        const cols = line.split(',')
        return cols[smilesIdx]?.trim() ?? ''
      }).filter(Boolean)
      addLigands(smilesList)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  /** 输入SMILES - confirm from dialog */
  const handleConfirmSMILES = () => {
    const parts = smilesInput.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean)
    if (parts.length === 0) return
    addLigands(parts)
    setSmilesInput('')
    setSmilesDialogOpen(false)
  }

  /** Toggle row selection */
  const handleToggleSelect = (key: string, checked: boolean) => {
    setSelectedKeys((prev) => (checked ? [...prev, key] : prev.filter((k) => k !== key)))
  }

  const handleToggleSelectAll = (checked: boolean) => {
    setSelectedKeys(checked ? ligandList.map((l) => l.key) : [])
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

    await submit({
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
  }

  const isAllSelected = ligandList.length > 0 && selectedKeys.length === ligandList.length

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
        {/* ================================================================ */}
        {/*  Row 1 — 输入分子 (Input Molecules)                            */}
        {/* ================================================================ */}
        <WorkbenchSection title="Input Molecules">
          {ligandList.length === 0 ? (
            /* ---------- Empty State ---------- */
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-16">
              <p className="mb-2 text-base font-medium text-slate-700">Please add molecules first</p>
              <p className="mb-8 text-sm text-slate-500">
                The uploaded CSV file must contain a SMILES column.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <Button
                  variant="default"
                  className="rounded-full"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="mr-2 h-4 w-4" />
                  Upload File
                </Button>
                <Button
                  variant="default"
                  className="rounded-full"
                  onClick={() => setSmilesDialogOpen(true)}
                >
                  <Edit3 className="mr-2 h-4 w-4" />
                  Input SMILES
                </Button>
                <Button
                  variant="default"
                  className="rounded-full"
                  onClick={() => setMol2dDialogOpen(true)}
                >
                  <Pencil className="mr-2 h-4 w-4" />
                  Draw 2D Structure
                </Button>
                <Button
                  variant="default"
                  className="rounded-full"
                  onClick={() => alert('Database selector is not available in this preview.')}
                >
                  <Search className="mr-2 h-4 w-4" />
                  Select from Database
                </Button>
              </div>
            </div>
          ) : (
            /* ---------- Molecule List ---------- */
            <div className="space-y-3">
              {/* Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm text-slate-600">
                  Molecule List
                  <span className="ml-2 text-slate-400">
                    ({selectedKeys.length} selected)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="rounded-full"
                    disabled={selectedKeys.length === 0}
                    onClick={() => deleteLigands(selectedKeys)}
                  >
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                    Delete
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="default" size="sm" className="rounded-full">
                        Add Molecule
                        <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="w-52">
                      <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload File
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setSmilesDialogOpen(true)}>
                        <Edit3 className="mr-2 h-4 w-4" />
                        Input SMILES
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setMol2dDialogOpen(true)}>
                        <Pencil className="mr-2 h-4 w-4" />
                        Draw 2D Structure
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => alert('Database selector is not available in this preview.')}
                      >
                        <Search className="mr-2 h-4 w-4" />
                        Select from Database
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* Table */}
              <div className="max-h-[340px] overflow-auto rounded-lg border border-slate-200">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">
                        <Checkbox
                          checked={isAllSelected}
                          onCheckedChange={(checked) => handleToggleSelectAll(Boolean(checked))}
                        />
                      </TableHead>
                      <TableHead>SMILES</TableHead>
                      <TableHead className="w-24">Name</TableHead>
                      <TableHead className="w-20 text-center">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {ligandList.map((ligand) => (
                      <TableRow key={ligand.key}>
                        <TableCell>
                          <Checkbox
                            checked={selectedKeys.includes(ligand.key)}
                            onCheckedChange={(checked) => handleToggleSelect(ligand.key, Boolean(checked))}
                          />
                        </TableCell>
                        <TableCell className="max-w-[300px] truncate font-mono text-xs">
                          {ligand.SMILES}
                        </TableCell>
                        <TableCell className="text-sm">{ligand.name}</TableCell>
                        <TableCell className="text-center">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => deleteLigands([ligand.key])}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-slate-400" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </div>
          )}
        </WorkbenchSection>

        {/* ================================================================ */}
        {/*  Row 2 — 任务配置 (Task Configuration — QM Properties)          */}
        {/* ================================================================ */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Task Configuration
            </span>
          }
        >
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

            {/* Checkboxes (properties to calculate) */}
            <div className="space-y-3 pt-2">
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
        </WorkbenchSection>
      </div>

      {/* Hidden file input for CSV upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        className="hidden"
        onChange={handleUploadCSV}
      />

      {/* Input SMILES Dialog */}
      <Dialog open={smilesDialogOpen} onOpenChange={setSmilesDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Input SMILES</DialogTitle>
            <DialogDescription>
              Enter SMILES strings separated by commas or newlines.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            className="min-h-[120px]"
            placeholder="e.g. CC,CCO,C1CCCCC1"
            value={smilesInput}
            onChange={(e) => setSmilesInput(e.target.value)}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" className="rounded-full">
                Cancel
              </Button>
            </DialogClose>
            <Button className="rounded-full" onClick={handleConfirmSMILES}>
              Confirm Import
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Draw 2D Structure Dialog */}
      <Mol2DEditorDialog
        open={mol2dDialogOpen}
        onOpenChange={setMol2dDialogOpen}
        onConfirm={(smiles) => addLigands([smiles])}
      />
    </UniElfPanelShell>
  )
}
