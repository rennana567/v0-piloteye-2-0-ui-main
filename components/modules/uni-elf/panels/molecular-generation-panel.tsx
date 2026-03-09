'use client'

import { useRef, useState } from 'react'
import { ChevronDown, Edit3, Pencil, Search, Settings, Trash2, Upload, X } from 'lucide-react'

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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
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
/*  Constants (ported from dp-bohrium-web electrolyte-design)         */
/* ------------------------------------------------------------------ */

const GenMolType = {
  GenSkeletonCalc: 'gen_skeleton_calc',
  SubstituteCalc: 'substitute_calc',
} as const

type GenMolTypeValue = (typeof GenMolType)[keyof typeof GenMolType]

/** 分子类型列表 */
const MolecularList = [
  { label: 'Alkane', value: 'Alkane' },
  { label: 'Alkene', value: 'Alkene' },
  { label: 'Alkyne', value: 'Alkyne' },
  { label: 'Alcohol', value: 'Alcohol' },
  { label: 'Thiol', value: 'Mercaptans' },
  { label: 'Ether', value: 'Ether' },
  { label: 'Aldehyde', value: 'Aldehyde' },
  { label: 'Carboxylic Acid', value: 'Carboxylic_acid' },
  { label: 'Ketone', value: 'Ketone' },
  { label: 'Amine', value: 'Amine' },
  { label: 'Carboxylate', value: 'Carboxylic_acid_ester' },
  { label: 'Carbonate', value: 'Carbonate_ester' },
]

/** 取代基官能团列表 */
const GroupList = [
  { label: 'Hydroxyl', key: 'Hydroxyl' },
  { label: 'Thiol', key: 'Sulfhydryl' },
  { label: 'Carboxylic Acid Group', key: 'Carboxyl' },
  { label: 'Fluorine Based', key: 'Fluoro' },
  { label: 'Chlorine', key: 'Chloro' },
  { label: 'Bromo Group', key: 'Bromo' },
  { label: 'Iodine Group', key: 'Iodo' },
  { label: 'Aldehyde Group', key: 'Aldehyde' },
]

const GroupKeyToLabel = new Map(GroupList.map((item) => [item.key, item.label]))

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

interface Ligand {
  key: string
  name: string
  SMILES: string
}

interface FunctionalGroup {
  key: string
  value: number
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

export function MolecularGenerationPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '1.1',
    successTitle: 'Task submitted',
    successDescription: 'Molecular generation has been queued.',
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

  /* ---- task config state (任务配置) ---- */
  const [type, setType] = useState<GenMolTypeValue>(GenMolType.GenSkeletonCalc)
  const [genSkeletonNumC, setGenSkeletonNumC] = useState<number>(2)
  const [chemicalTypes, setChemicalTypes] = useState<string[]>([])
  const [functionalGroups, setFunctionalGroups] = useState<FunctionalGroup[]>([])

  /* ---- validation state ---- */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [fieldWarnings, setFieldWarnings] = useState<Record<string, string>>({})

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
    // 重置 input，以便同一文件可以再次上传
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
  /*  Task config operations (任务配置)                               */
  /* ================================================================ */

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    const warns: Record<string, string> = {}

    if (type === GenMolType.GenSkeletonCalc) {
      if (genSkeletonNumC == null || isNaN(genSkeletonNumC)) {
        errs.carbonNum = 'Please fill in the carbon number'
      } else if (genSkeletonNumC < 1) {
        errs.carbonNum = 'Carbon number must be at least 1'
      } else if (!Number.isInteger(genSkeletonNumC)) {
        errs.carbonNum = 'Carbon number must be a positive integer'
      }
      if (genSkeletonNumC > 10) {
        warns.carbonNum = 'More carbon atoms will result in longer computation time'
      }
      if (chemicalTypes.length === 0) {
        errs.chemicalTypes = 'Please select at least one molecular type'
      }
    }

    if (type === GenMolType.SubstituteCalc) {
      if (functionalGroups.length === 0) {
        errs.groups = 'Please add at least one substituent'
      }
      if (functionalGroups.some((g) => g.value <= 0 || !Number.isInteger(g.value))) {
        errs.groupValues = 'Substituent quantity must be a positive integer'
      }
      if (functionalGroups.some((g) => Number.isInteger(g.value) && g.value > 10)) {
        warns.groupValues = 'More substituents will result in longer computation time'
      }
    }

    setFieldErrors(errs)
    setFieldWarnings(warns)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const smilesList = ligandList.map((l) => l.SMILES)

    const input: Record<string, unknown> = {
      smiles_list: smilesList,
    }

    if (type === GenMolType.GenSkeletonCalc) {
      Object.assign(input, {
        gen_skeleton_calc: true,
        gen_skeleton_num_C: genSkeletonNumC,
        gen_skeleton_chemical_types: chemicalTypes,
      })
    }

    if (type === GenMolType.SubstituteCalc) {
      Object.assign(input, {
        substitute_calc: true,
        substitute_functional_groups: functionalGroups.reduce<Record<string, number>>(
          (acc, item) => ({ ...acc, [item.key]: item.value }),
          {},
        ),
      })
    }

    await submit({ input })
  }

  /* ---- helpers ---- */
  const handleToggleChemicalType = (value: string, checked: boolean) => {
    setChemicalTypes((prev) => (checked ? [...prev, value] : prev.filter((v) => v !== value)))
  }

  const handleAddGroup = (key: string) => {
    if (!functionalGroups.some((g) => g.key === key)) {
      setFunctionalGroups((prev) => [...prev, { key, value: 1 }])
    }
  }

  const handleRemoveGroup = (key: string) => {
    setFunctionalGroups((prev) => prev.filter((g) => g.key !== key))
  }

  const handleGroupValueChange = (key: string, val: number) => {
    setFunctionalGroups((prev) => prev.map((g) => (g.key === key ? { ...g, value: val } : g)))
  }

  const isAllSelected = ligandList.length > 0 && selectedKeys.length === ligandList.length

  /* ---- submit disabled logic ---- */
  const submitDisabled =
    type === GenMolType.SubstituteCalc && ligandList.length === 0

  /* ================================================================ */
  /*  Render                                                          */
  /* ================================================================ */

  return (
    <UniElfPanelShell
      title="Molecular Generation"
      description="Seed Uni-ELF with a base SMILES pool, then control skeleton expansion and functional group substitution through a compact design workspace."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLabel="Submit Task"
      submitLoading={submitLoading}
      submitDisabled={submitDisabled}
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
                      <DropdownMenuItem
                        onClick={() => setMol2dDialogOpen(true)}
                      >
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
        {/*  Row 2 — 任务配置 (Task Configuration)                          */}
        {/* ================================================================ */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Task Configuration
            </span>
          }
        >
          <RadioGroup
            value={type}
            onValueChange={(val) => setType(val as GenMolTypeValue)}
            className="space-y-4"
          >
            {/* ---------- 分子骨架生成 (Molecular Scaffold Generation) ---------- */}
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3">
                <RadioGroupItem value={GenMolType.GenSkeletonCalc} />
                <span className="text-sm font-medium">Molecular Scaffold Generation</span>
              </label>

              {type === GenMolType.GenSkeletonCalc && (
                <div className="ml-7 space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                  {/* 碳原子数量 (Carbon Number) */}
                  <div className="space-y-2">
                    <label className="text-sm text-slate-500">
                      Carbon Number <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="number"
                      value={genSkeletonNumC}
                      onChange={(e) => setGenSkeletonNumC(Number(e.target.value))}
                      min={1}
                      className="h-10 rounded-lg border-slate-300/90 bg-white"
                    />
                    {fieldErrors.carbonNum && <p className="text-xs text-red-600">{fieldErrors.carbonNum}</p>}
                    {fieldWarnings.carbonNum && <p className="text-xs text-amber-600">{fieldWarnings.carbonNum}</p>}
                  </div>

                  {/* 分子类型 (Molecular Type) */}
                  <div className="space-y-2">
                    <label className="text-sm text-slate-500">
                      Molecular Type <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 lg:grid-cols-4">
                      {MolecularList.map((item) => (
                        <label key={item.value} className="flex cursor-pointer items-center gap-2 text-sm">
                          <Checkbox
                            checked={chemicalTypes.includes(item.value)}
                            onCheckedChange={(checked) => handleToggleChemicalType(item.value, Boolean(checked))}
                          />
                          <span>{item.label}</span>
                        </label>
                      ))}
                    </div>
                    {fieldErrors.chemicalTypes && (
                      <p className="text-xs text-red-600">{fieldErrors.chemicalTypes}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* ---------- 添加取代基 (Add Substituents) ---------- */}
            <div className="space-y-3">
              <label className="flex cursor-pointer items-center gap-3">
                <RadioGroupItem value={GenMolType.SubstituteCalc} />
                <span className="text-sm font-medium">Add Substituents</span>
              </label>

              {type === GenMolType.SubstituteCalc && (
                <div className="ml-7 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                  {/* 添加取代基类型 dropdown */}
                  <div className="space-y-2">
                    <label className="text-sm text-slate-500">
                      Add Substituent Type <span className="text-red-500">*</span>
                    </label>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-between rounded-lg">
                          Add Group Type
                          <ChevronDown className="h-4 w-4 opacity-50" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="w-56">
                        {GroupList.map((item) => (
                          <DropdownMenuItem
                            key={item.key}
                            disabled={functionalGroups.some((g) => g.key === item.key)}
                            onClick={() => handleAddGroup(item.key)}
                          >
                            {item.label}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* 已选官能团列表 */}
                  {functionalGroups.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-3 px-1 text-xs text-slate-500">
                        <span className="flex-1">Name</span>
                        <span className="flex-1">Quantity</span>
                        <span className="w-8 shrink-0" />
                      </div>
                      {functionalGroups.map((group) => (
                        <div key={group.key} className="flex items-center gap-3">
                          <span className="flex-1 text-sm text-slate-900">
                            {GroupKeyToLabel.get(group.key) ?? group.key}
                          </span>
                          <div className="flex-1">
                            <Input
                              type="number"
                              value={group.value}
                              onChange={(e) => handleGroupValueChange(group.key, Number(e.target.value))}
                              min={1}
                              className="h-9 rounded-lg border-slate-300/90 bg-white"
                            />
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveGroup(group.key)}
                            className="h-8 w-8 shrink-0"
                          >
                            <X className="h-4 w-4 text-slate-400" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}

                  {fieldErrors.groups && <p className="text-xs text-red-600">{fieldErrors.groups}</p>}
                  {fieldErrors.groupValues && <p className="text-xs text-red-600">{fieldErrors.groupValues}</p>}
                  {fieldWarnings.groupValues && (
                    <p className="text-xs text-amber-600">{fieldWarnings.groupValues}</p>
                  )}
                </div>
              )}
            </div>
          </RadioGroup>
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
