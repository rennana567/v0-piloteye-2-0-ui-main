'use client'

/**
 * 2D Molecular Structure Editor Dialog
 *
 * Uses OpenChemLib's CanvasEditor (via `openchemlib` npm package).
 * The CanvasEditor renders a web component with Shadow DOM containing:
 *   - A built-in LEFT toolbar (atoms, bonds, rings, selection, etc.)
 *   - A main DRAWING canvas on the right
 *   - Built-in keyboard shortcuts (Ctrl+Z undo, Ctrl+Shift+Z redo, Delete, etc.)
 *
 * We only add a minimal action bar for actions that require direct API calls:
 *   - Import SMILES (set molecule from string)
 *   - Copy SMILES (get molecule as string → clipboard)
 *   - Paste SMILES (clipboard → set molecule)
 *   - Clear (reset to empty molecule)
 *
 * IMPORTANT implementation notes:
 *   1. Do NOT inject CSS into the Shadow DOM — it breaks canvas layout
 *   2. Do NOT dispatch keyboard events into the Shadow DOM — it causes
 *      Radix Dialog focus management to steal focus, hiding buttons
 *   3. Must override `sm:max-w-lg` from the base DialogContent class,
 *      otherwise the dialog is capped at 512px width
 *   4. Must give the dialog an explicit height so flex children get
 *      proper dimensions for the canvas ResizeObserver
 *   5. Must prevent Radix auto-focus and outside-interaction handling
 *      to avoid conflicts with canvas pointer/keyboard events
 */

import { useCallback, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

/* ------------------------------------------------------------------ */
/*  SVG Icon Components                                                */
/* ------------------------------------------------------------------ */

function ImportIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" fill="currentColor" viewBox="0 0 16 16">
      <path d="M3.334 14.667h9.333a.667.667 0 0 0 .667-.667V4.667H10V1.333H3.334A.667.667 0 0 0 2.667 2v12c0 .368.298.667.667.667Z" />
      <path d="M3.292 14c0 .028.014.042.042.042h9.333c.028 0 .042-.014.042-.042V4.667h.625v.625H10a.623.623 0 0 1-.625-.625V1.333H10v.625H3.334c-.028 0-.042.014-.042.042v12Zm-1.25 0V2c0-.357.126-.661.378-.913.253-.253.557-.379.914-.379H10a.624.624 0 0 1 .625.625v3.334H10v-.625h3.334a.624.624 0 0 1 .625.625V14c0 .357-.126.661-.379.913a1.245 1.245 0 0 1-.913.379H3.334c-.357 0-.661-.127-.914-.379A1.245 1.245 0 0 1 2.042 14Z" />
      <path d="M12.891 5.109 9.558 1.775a.623.623 0 0 1 .203-1.02.624.624 0 0 1 .68.136l3.334 3.334a.625.625 0 0 1-.884.884Zm1.067-.442a.624.624 0 1 1-1.248 0 .624.624 0 0 1 1.248 0Zm-3.333-3.334a.624.624 0 1 1-1.248 0 .624.624 0 0 1 1.248 0Z" />
      <path fill="#fff" d="M7.375 11.667V7a.623.623 0 0 1 .864-.577.624.624 0 0 1 .386.577v4.667a.624.624 0 0 1-1.067.442.624.624 0 0 1-.183-.442Zm1.25 0a.624.624 0 0 1-1.067.442A.624.624 0 0 1 8 11.042a.624.624 0 0 1 .625.625Zm0-4.667a.623.623 0 0 1-.864.577A.624.624 0 1 1 8.625 7Z" />
      <path fill="#fff" d="M10.334 9.958H5.667a.623.623 0 0 1-.577-.864.623.623 0 0 1 .577-.386h4.667a.624.624 0 0 1 .442 1.067.624.624 0 0 1-.442.183Zm.625-.625a.624.624 0 1 1-1.248 0 .624.624 0 0 1 1.248 0Zm-4.667 0a.623.623 0 0 1-.864.578.624.624 0 1 1 .864-.578Z" />
    </svg>
  )
}

function CopyIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16">
      <path fill="currentColor" d="M3.684 2.604c0-.438.155-.812.465-1.122a1.53 1.53 0 0 1 1.122-.465h8.125c.438 0 .813.155 1.123.465.31.31.465.684.465 1.122v8.125c0 .439-.155.813-.465 1.123a1.53 1.53 0 0 1-1.123.465.642.642 0 0 1-.46-.19.647.647 0 0 1 0-.92.647.647 0 0 1 .46-.19c.192 0 .288-.096.288-.288V2.604c0-.191-.096-.287-.288-.287H5.271c-.192 0-.287.096-.287.287a.648.648 0 0 1-.9.6.649.649 0 0 1-.4-.6Zm1.3 0a.648.648 0 0 1-.9.6.649.649 0 0 1 0-1.2.65.65 0 0 1 .9.6Zm9.062 9.063a.65.65 0 1 1-1.3 0 .65.65 0 0 1 1.3 0Z" />
      <path fill="currentColor" d="M10.73 4.333H2.604a.938.938 0 0 0-.937.938v8.125c0 .518.42.937.937.937h8.125c.518 0 .938-.42.938-.937V5.27a.937.937 0 0 0-.938-.938Z" />
    </svg>
  )
}

function PasteIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16">
      <path fill="currentColor" d="M11.133 1.883h2.333c.359 0 .666.123.922.369.263.253.395.56.395.921v10.56c0 .362-.132.669-.395.922a1.284 1.284 0 0 1-.922.368H13a.651.651 0 0 1-.25-1.25.64.64 0 0 1 .25-.05h.466l.017.01V3.173l-.017.01h-2.333a.647.647 0 0 1-.65-.65.643.643 0 0 1 .19-.46.649.649 0 0 1 .46-.19ZM2.816 4v-.827c0-.361.132-.668.396-.921a1.28 1.28 0 0 1 .921-.369h2.333a.648.648 0 0 1 .6.899.65.65 0 0 1-.6.401H4.133l-.017-.01V4a.649.649 0 1 1-1.3 0Zm8.967-1.467a.65.65 0 1 1-1.3 0 .65.65 0 0 1 1.3 0Zm1.867 11.84a.651.651 0 0 1-1.25.249.65.65 0 1 1 1.25-.249ZM4.116 4A.649.649 0 1 1 2.82 4a.649.649 0 0 1 1.297 0Zm3-1.467a.649.649 0 1 1-1.297 0 .649.649 0 0 1 1.297 0Z" />
      <path fill="currentColor" d="M5.816 3.533v-2a.648.648 0 0 1 .65-.65h4.667a.648.648 0 0 1 .65.65v2a.65.65 0 0 1-.65.65H6.466a.648.648 0 0 1-.65-.65Zm1.3-1.35v.7h3.367v-.7H7.116ZM10.156 6H2.844A.844.844 0 0 0 2 6.844v7.312c0 .466.378.844.844.844h7.312a.844.844 0 0 0 .844-.844V6.844A.844.844 0 0 0 10.156 6Z" />
    </svg>
  )
}

function TrashIcon({ className }: { className?: string }) {
  return (
    <svg className={className} xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 16 16">
      <path fill="currentColor" d="M3.001 3.333v11.334h10V3.333h-10Z" />
      <path fill="currentColor" d="M2.35 3.333v11.333a.647.647 0 0 0 .524.638.643.643 0 0 0 .127.012h10a.643.643 0 0 0 .46-.19.647.647 0 0 0 .19-.46V3.333a.65.65 0 0 0-.65-.65H3a.648.648 0 0 0-.65.65Zm1.3.65h8.7v10.034h-8.7V3.982Z" />
      <path fill="#fff" d="M6.018 11V6.667a.648.648 0 0 1 .898-.6.65.65 0 0 1 .402.6V11a.65.65 0 1 1-1.3 0Zm1.3 0a.65.65 0 1 1-1.3 0 .65.65 0 0 1 1.3 0Zm0-4.333a.649.649 0 1 1-1.298 0 .649.649 0 0 1 1.298 0ZM8.684 11V6.667a.649.649 0 1 1 1.3 0V11a.649.649 0 1 1-1.3 0Zm1.3 0a.649.649 0 1 1-1.298 0 .649.649 0 0 1 1.298 0Zm0-4.333a.648.648 0 0 1-.9.6.65.65 0 1 1 .9-.6Z" />
      <path fill="currentColor" d="M14.667 3.983H1.334a.649.649 0 1 1 0-1.3h13.333a.647.647 0 0 1 .65.65.65.65 0 0 1-.65.65Zm.65-.65a.65.65 0 1 1-1.301 0 .65.65 0 0 1 1.3 0Zm-13.333 0a.648.648 0 0 1-.9.6.648.648 0 0 1-.112-1.14.648.648 0 0 1 1.012.54Z" />
      <path fill="currentColor" d="M10.667 3.983H5.334a.649.649 0 0 1-.57-.962l1.096-2a.647.647 0 0 1 .57-.338h3.163a.647.647 0 0 1 .572.343l1.075 2a.65.65 0 0 1-.573.957Zm0-1.3v.65l-.573.308-1.074-2 .573-.308v.65H6.43v-.65l.57.313-1.096 2-.57-.313v-.65h5.333Z" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Mol2DEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called when user confirms with a valid SMILES string */
  onConfirm: (smiles: string) => void
}

/* ------------------------------------------------------------------ */
/*  Action Bar Button                                                  */
/* ------------------------------------------------------------------ */

function ActionButton({
  children,
  onClick,
  danger = false,
  separated = false,
}: {
  children: React.ReactNode
  onClick: () => void
  danger?: boolean
  separated?: boolean
}) {
  return (
    <>
      {separated && <div className="mx-1.5 h-4 w-px shrink-0 bg-slate-200" />}
      <button
        type="button"
        onClick={onClick}
        className={`
          inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5
          text-sm font-normal transition-colors
          ${danger
            ? 'text-slate-400 hover:bg-red-50 hover:text-red-500'
            : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
          }
        `}
      >
        {children}
      </button>
    </>
  )
}

/* ------------------------------------------------------------------ */
/*  Inner Editor Component (mounted only when dialog is open)         */
/* ------------------------------------------------------------------ */

function InnerEditor({
  onSmilesChange,
}: {
  onSmilesChange: (smiles: string) => void
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<any>(null)
  const oclRef = useRef<any>(null)

  // Use a ref for the callback to avoid stale closures
  const onSmilesChangeRef = useRef(onSmilesChange)
  onSmilesChangeRef.current = onSmilesChange

  const [showImport, setShowImport] = useState(false)
  const [importSmiles, setImportSmiles] = useState('')

  // Create & destroy editor
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let destroyed = false

    // Dynamic import to avoid SSR issues
    import('openchemlib').then((OCL) => {
      if (destroyed || !container) return

      oclRef.current = OCL

      // Clear container before creating editor (react-ocl pattern)
      container.innerHTML = ''

      const editor = new OCL.CanvasEditor(container, {
        initialMode: 'molecule',
      })
      editorRef.current = editor

      // Listen for changes → extract SMILES
      // Only handle user events to avoid feedback loops (react-ocl pattern)
      editor.setOnChangeListener((event: any) => {
        if (event.isUserEvent && event.type === 'molecule') {
          try {
            const mol = editor.getMolecule()
            const smiles = mol.toSmiles()
            onSmilesChangeRef.current(smiles)
          } catch {
            onSmilesChangeRef.current('')
          }
        }
      })

      // DO NOT inject styles into Shadow DOM — it breaks canvas layout!
      // DO NOT cache shadow canvas refs for keyboard dispatch — it causes
      //   Radix Dialog focus management to steal focus, hiding buttons.
      // The CanvasEditor has built-in keyboard shortcuts (Ctrl+Z, etc.)
    })

    return () => {
      destroyed = true
      if (editorRef.current && !editorRef.current.isDestroyed) {
        editorRef.current.removeOnChangeListener()
        editorRef.current.destroy()
      }
      editorRef.current = null
      oclRef.current = null
    }
  }, [])

  /* ---- Action handlers (all use direct API, no keyboard dispatch) ---- */

  /** Import: parse SMILES string → set molecule on editor */
  const handleImportSmiles = useCallback(() => {
    const s = importSmiles?.trim()
    if (!s || !oclRef.current || !editorRef.current) return
    try {
      const mol = oclRef.current.Molecule.fromSmiles(s)
      if (mol && mol.getAllAtoms() > 0) {
        editorRef.current.setMolecule(mol)
        setShowImport(false)
        setImportSmiles('')
      }
    } catch {
      // invalid SMILES — ignore
    }
  }, [importSmiles])

  /** Copy: get current molecule SMILES → clipboard */
  const handleCopy = useCallback(() => {
    if (!editorRef.current) return
    try {
      const mol = editorRef.current.getMolecule()
      const smiles = mol?.toSmiles?.()
      if (smiles) {
        navigator.clipboard.writeText(smiles)
      }
    } catch {
      // no molecule
    }
  }, [])

  /** Paste: clipboard text → parse as SMILES → set molecule */
  const handlePaste = useCallback(() => {
    navigator.clipboard
      .readText()
      .then((text) => {
        const s = text?.trim()
        if (!s || !oclRef.current || !editorRef.current) return
        try {
          const mol = oclRef.current.Molecule.fromSmiles(s)
          if (mol && mol.getAllAtoms() > 0) {
            editorRef.current.setMolecule(mol)
          }
        } catch {
          // invalid SMILES
        }
      })
      .catch(() => {})
  }, [])

  /** Clear: reset editor to empty molecule */
  const handleClear = useCallback(() => {
    if (!editorRef.current) return
    editorRef.current.clearAll()
  }, [])

  return (
    <div className="flex h-full flex-col">
      {/* ── Top Action Bar ── */}
      <div className="relative flex shrink-0 items-center gap-0.5 border-b border-slate-200 bg-white px-3 py-2">
        <ActionButton onClick={() => setShowImport((v) => !v)}>
          <ImportIcon className="h-4 w-4" />
          <span>Import</span>
        </ActionButton>

        <ActionButton onClick={handleCopy} separated>
          <CopyIcon className="h-4 w-4" />
          <span>Copy</span>
        </ActionButton>
        <ActionButton onClick={handlePaste}>
          <PasteIcon className="h-4 w-4" />
          <span>Paste</span>
        </ActionButton>

        <ActionButton onClick={handleClear} danger separated>
          <TrashIcon className="h-4 w-4" />
          <span>Clear</span>
        </ActionButton>

        {/* Hint for built-in shortcuts */}
        <span className="ml-auto hidden text-xs text-slate-300 sm:inline">
          Ctrl+Z undo · Ctrl+Shift+Z redo
        </span>

        {/* Import SMILES inline dropdown */}
        {showImport && (
          <div className="absolute left-3 top-full z-20 mt-1 flex items-center gap-2 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
            <Input
              autoFocus
              placeholder="Enter SMILES string..."
              value={importSmiles}
              onChange={(e) => setImportSmiles(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleImportSmiles()
                if (e.key === 'Escape') {
                  setShowImport(false)
                  setImportSmiles('')
                }
              }}
              className="h-8 w-64 text-sm"
            />
            <Button
              size="sm"
              className="h-8 rounded-full px-4"
              disabled={!importSmiles?.trim()}
              onClick={handleImportSmiles}
            >
              Import
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-8 rounded-full px-3 text-slate-400"
              onClick={() => {
                setShowImport(false)
                setImportSmiles('')
              }}
            >
              Cancel
            </Button>
          </div>
        )}
      </div>

      {/* ── Canvas Editor Area ── */}
      {/*
        The CanvasEditor renders a Shadow DOM web component with:
        - A built-in LEFT toolbar (atoms, bonds, rings, selection, charge, etc.)
        - A main DRAWING canvas on the right
        - Built-in keyboard shortcuts (Ctrl+Z undo, Ctrl+Shift+Z redo, Delete, etc.)
        - Built-in ResizeObserver for responsive canvas sizing
        No custom toolbar or style injection needed.
      */}
      <div
        ref={containerRef}
        className="min-h-0 flex-1"
      />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/*  Mol2DEditorDialog  –  public component                           */
/* ------------------------------------------------------------------ */

export function Mol2DEditorDialog({
  open,
  onOpenChange,
  onConfirm,
}: Mol2DEditorDialogProps) {
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const latestSmiles = useRef('')

  const handleSmilesChange = useCallback((smiles: string) => {
    latestSmiles.current = smiles
    setErrorMsg(null)
  }, [])

  const handleConfirm = () => {
    const smiles = latestSmiles.current.trim()
    if (!smiles) {
      setErrorMsg('Please draw a molecular structure first.')
      return
    }
    onConfirm(smiles)
    latestSmiles.current = ''
    setErrorMsg(null)
    onOpenChange(false)
  }

  const handleCancel = () => {
    latestSmiles.current = ''
    setErrorMsg(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/*
        CRITICAL className notes:
        - `sm:max-w-[960px]` overrides base DialogContent's `sm:max-w-lg` (512px)
          Without this, the dialog is only 512px wide — way too narrow.
        - `h-[80vh]` gives an explicit height so flex children get proper dimensions
          for the CanvasEditor's ResizeObserver.
        - `gap-0 p-0` override base gap-4 p-6.

        CRITICAL prop notes:
        - `onOpenAutoFocus` prevention stops Radix from auto-focusing, which would
          fight with the CanvasEditor's canvas for focus.
        - `onInteractOutside` prevention stops Radix from closing the dialog when
          clicking inside the Shadow DOM canvas.
      */}
      <DialogContent
        className="flex h-[80vh] max-h-[720px] w-[95vw] max-w-[960px] flex-col gap-0 overflow-hidden rounded-2xl border-0 p-0 shadow-2xl sm:max-w-[960px]"
        showCloseButton={true}
        onOpenAutoFocus={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        {/* ── Header ── */}
        <DialogHeader className="shrink-0 border-b border-slate-200 bg-white px-6 py-4">
          <DialogTitle className="text-base font-semibold">
            Draw 2D Structure
          </DialogTitle>
        </DialogHeader>

        {/* ── Editor Area ── */}
        <div className="min-h-0 flex-1">
          {open && <InnerEditor onSmilesChange={handleSmilesChange} />}
        </div>

        {/* ── Footer ── */}
        <div className="shrink-0 border-t border-slate-200 bg-white px-6 py-4">
          {errorMsg && (
            <p className="mb-3 text-xs text-red-500">{errorMsg}</p>
          )}
          <DialogFooter className="gap-3 sm:gap-3">
            <Button
              variant="ghost"
              className="rounded-lg px-6 text-slate-400 hover:text-slate-600"
              onClick={handleCancel}
            >
              Cancel
            </Button>
            <Button
              className="rounded-lg px-6"
              onClick={handleConfirm}
            >
              Confirm
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  )
}
