'use client'

import { useRef, useState } from 'react'
import { ChevronDown, Edit3, Pencil, Search, Trash2, Upload } from 'lucide-react'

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'

import { Mol2DEditorDialog } from './mol-2d-editor'
import { WorkbenchSection } from '../workbench'

/* ------------------------------------------------------------------ */
/*  Public types                                                      */
/* ------------------------------------------------------------------ */

export interface BaseLigand {
  key: string
  name: string
  SMILES: string
}

export interface InputMoleculesProps {
  /** Current molecule list (owned by the parent). */
  ligands: BaseLigand[]
  /** Called when new SMILES strings are imported (CSV, dialog, 2D editor). */
  onAddSmiles: (smilesList: string[]) => void
  /** Called when molecules should be deleted by key. */
  onDeleteLigands: (keys: string[]) => void
  /**
   * Controlled selection (optional).
   * If not provided, selection state is managed internally and is only
   * used for the bulk-delete button.
   */
  selectedKeys?: string[]
  onSelectedKeysChange?: (keys: string[]) => void
  /** Extra error / warning messages rendered below the molecule table. */
  errors?: string[]
}

/* ------------------------------------------------------------------ */
/*  Component                                                         */
/* ------------------------------------------------------------------ */

export function InputMolecules({
  ligands,
  onAddSmiles,
  onDeleteLigands,
  selectedKeys: controlledSelectedKeys,
  onSelectedKeysChange,
  errors,
}: InputMoleculesProps) {
  /* ---- internal (uncontrolled) selection ---- */
  const [internalSelectedKeys, setInternalSelectedKeys] = useState<string[]>([])

  const isControlled = controlledSelectedKeys !== undefined
  const selectedKeys = isControlled ? controlledSelectedKeys : internalSelectedKeys
  const setSelectedKeys = isControlled
    ? (onSelectedKeysChange ?? (() => {}))
    : setInternalSelectedKeys

  /* ---- CSV file input ---- */
  const fileInputRef = useRef<HTMLInputElement>(null)

  /* ---- SMILES input dialog ---- */
  const [smilesDialogOpen, setSmilesDialogOpen] = useState(false)
  const [smilesInput, setSmilesInput] = useState('')

  /* ---- 2D editor dialog ---- */
  const [mol2dDialogOpen, setMol2dDialogOpen] = useState(false)

  /* ================================================================ */
  /*  Handlers                                                        */
  /* ================================================================ */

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
      const smilesList = lines
        .slice(1)
        .map((line) => {
          const cols = line.split(',')
          return cols[smilesIdx]?.trim() ?? ''
        })
        .filter(Boolean)
      onAddSmiles(smilesList)
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  const handleConfirmSMILES = () => {
    const parts = smilesInput
      .split(/[,，\n]/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (parts.length === 0) return
    onAddSmiles(parts)
    setSmilesInput('')
    setSmilesDialogOpen(false)
  }

  const handleDeleteSelected = () => {
    onDeleteLigands(selectedKeys)
    // Clean up selection for keys that were deleted
    if (!isControlled) {
      setInternalSelectedKeys([])
    }
  }

  const handleToggleSelect = (key: string, checked: boolean) => {
    setSelectedKeys(checked ? [...selectedKeys, key] : selectedKeys.filter((k) => k !== key))
  }

  const handleToggleSelectAll = (checked: boolean) => {
    setSelectedKeys(checked ? ligands.map((l) => l.key) : [])
  }

  const isAllSelected = ligands.length > 0 && selectedKeys.length === ligands.length

  /* ================================================================ */
  /*  Render                                                          */
  /* ================================================================ */

  return (
    <>
      <WorkbenchSection title="Input Molecules">
        {ligands.length === 0 ? (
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
                <span className="ml-2 text-slate-400">({selectedKeys.length} selected)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  disabled={selectedKeys.length === 0}
                  onClick={handleDeleteSelected}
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
                  {ligands.map((ligand) => (
                    <TableRow key={ligand.key}>
                      <TableCell>
                        <Checkbox
                          checked={selectedKeys.includes(ligand.key)}
                          onCheckedChange={(checked) =>
                            handleToggleSelect(ligand.key, Boolean(checked))
                          }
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
                          onClick={() => onDeleteLigands([ligand.key])}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-slate-400" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Error messages */}
            {errors?.map((msg, i) => (
              <p key={i} className="text-xs text-red-600">
                {msg}
              </p>
            ))}
          </div>
        )}
      </WorkbenchSection>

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
        onConfirm={(smiles) => onAddSmiles([smiles])}
      />
    </>
  )
}

