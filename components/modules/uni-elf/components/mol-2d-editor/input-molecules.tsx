'use client'

import { useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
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

  const t = useTranslations('panelShared')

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
        alert(t('csvSmilesColumn'))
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
      <WorkbenchSection title={t('inputMolecules')}>
        {ligands.length === 0 ? (
          /* ---------- Empty State ---------- */
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/60 py-12">
            <p className="mb-1.5 text-base font-medium text-slate-700">{t('addMoleculesFirst')}</p>
            <p className="mb-6 text-sm text-slate-500">
              {t('csvSmilesColumn')}
            </p>
            <div className="grid w-full max-w-xl grid-cols-2 gap-2.5 px-6 sm:grid-cols-4">
              {([
                { icon: Upload, label: t('uploadFile'), color: 'text-blue-600 bg-blue-50 group-hover:bg-blue-100', onClick: () => fileInputRef.current?.click() },
                { icon: Edit3, label: t('inputSmiles'), color: 'text-violet-600 bg-violet-50 group-hover:bg-violet-100', onClick: () => setSmilesDialogOpen(true) },
                { icon: Pencil, label: t('draw2dStructure'), color: 'text-emerald-600 bg-emerald-50 group-hover:bg-emerald-100', onClick: () => setMol2dDialogOpen(true) },
                { icon: Search, label: t('selectFromDatabase'), color: 'text-amber-600 bg-amber-50 group-hover:bg-amber-100', onClick: () => alert(t('dbNotAvailable')) },
              ] as const).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onClick}
                  className="group flex cursor-pointer flex-col items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-4 transition-all duration-200 hover:border-slate-300 hover:shadow-sm"
                >
                  <span className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-200 ${item.color}`}>
                    <item.icon className="h-4 w-4" />
                  </span>
                  <span className="text-xs font-medium text-slate-600 group-hover:text-slate-800">{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* ---------- Molecule List ---------- */
          <div className="space-y-3">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm text-slate-600">
                {t('moleculeList')}
                <span className="ml-2 text-slate-400">({selectedKeys.length} {t('selected')})</span>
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
                  {t('delete')}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="default" size="sm" className="rounded-full">
                      {t('addMolecule')}
                      <ChevronDown className="ml-1.5 h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent className="w-52">
                    <DropdownMenuItem onClick={() => fileInputRef.current?.click()}>
                      <Upload className="mr-2 h-4 w-4" />
                      {t('uploadFile')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setSmilesDialogOpen(true)}>
                      <Edit3 className="mr-2 h-4 w-4" />
                      {t('inputSmiles')}
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setMol2dDialogOpen(true)}>
                      <Pencil className="mr-2 h-4 w-4" />
                      {t('draw2dStructure')}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => alert(t('dbNotAvailable'))}
                    >
                      <Search className="mr-2 h-4 w-4" />
                      {t('selectFromDatabase')}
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
                    <TableHead className="w-24">{t('name')}</TableHead>
                    <TableHead className="w-20 text-center">{t('action')}</TableHead>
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
            <DialogTitle>{t('inputSmilesTitle')}</DialogTitle>
            <DialogDescription>
              {t('inputSmilesDesc')}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            className="min-h-[120px]"
            placeholder={t('smilesPlaceholder')}
            value={smilesInput}
            onChange={(e) => setSmilesInput(e.target.value)}
          />
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="ghost" className="rounded-full">
                {t('cancel')}
              </Button>
            </DialogClose>
            <Button className="rounded-full" onClick={handleConfirmSMILES}>
              {t('confirmImport')}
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

