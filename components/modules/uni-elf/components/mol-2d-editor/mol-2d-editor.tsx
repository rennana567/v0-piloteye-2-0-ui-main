'use client'

import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react'
import clsx from 'clsx'
import { Button, ConfigProvider, Input, Modal, Popconfirm, Row, Spin, message } from '@dpt-design/dptd'
import { toast } from 'sonner'
import { useTranslations } from 'next-intl'

import { Mol2DEditorHButton } from './mol-2d-editor-h-button'
import {
  CloseIcon,
  D2BondIcon,
  D2BondMultiIcon,
  D2BoxSelectionIcon,
  D2ChargeAddIcon,
  D2ChargeMinusIcon,
  D2ChiralityDownIcon,
  D2ChiralityUpIcon,
  D2CleanIcon,
  D2CopyIcon,
  D2EleChartIcon,
  D2ImportIcon,
  D2PasteIcon,
  D2RedoIcon,
  D2Ring3Icon,
  D2Ring5Icon,
  D2Ring6Icon,
  D2RingBenzeneIcon,
  D2RingNIcon,
  D2ToggleSelectionIcon,
  D2TrashIcon,
  D2UndoIcon,
  ZoomInIcon,
  ZoomOutIcon,
  ZoomResetIcon,
} from './mol-2d-editor-icons'
import { globalMol2dStore } from './mol-2d-editor-store'
import { PeriodicTableSelectable } from './mol-2d-periodic-table'
import { getBox } from './mol-2d-utils'
import styles from './mol-2d-editor.module.css'

type OCLModule = typeof import('openchemlib')
type EditorSize = 'small' | 'middle' | 'large'

interface Mol2DEditorDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (smiles: string) => void
}

interface Mol2DEditorRef {
  submit: () => string
  reset: () => void
}

interface Mol2DEditorProps {
  containerMinHeight?: number
  containerWidth?: number
  smiles?: string
  onChange?: (smiles: string | undefined) => void
  size?: EditorSize
  allowImport?: boolean
}

interface Mol2DEditorWrapperProps extends Omit<Mol2DEditorProps, 'smiles'> {
  value?: string
  style?: React.CSSProperties
}

const BUTTON_TYPE = {
  Bond: 'bond',
  BondMulti: 'bond-multi',
  ChiralityUp: 'chirality-up',
  ChiralityDown: 'chirality-down',
  ChargeAdd: 'charge-add',
  ChargeMinus: 'charge-minus',
  AtomH: 'atom-h',
  AtomC: 'atom-c',
  AtomO: 'atom-o',
  AtomN: 'atom-n',
  AtomF: 'atom-f',
  AtomSi: 'atom-si',
  AtomP: 'atom-p',
  AtomS: 'atom-s',
  AtomCl: 'atom-cl',
  Ring6: 'ring-6',
  Ring5: 'ring-5',
  RingBenzene: 'ring-benzene',
  Ring3: 'ring-3',
  RingN: 'ring-n',
  Clean: 'clean',
  BoxSelection: 'box-selection',
  ToggleSelection: 'toggle-selection',
  PeriodicTable: 'periodic-table',
} as const

type ButtonType = (typeof BUTTON_TYPE)[keyof typeof BUTTON_TYPE]

const SCALE_STEP = 0.05
const OCL_SCRIPT_URL =
  process.env.NEXT_PUBLIC_UNIELF_2D_SCRIPT ??
  'https://cdn1.deepmd.net/materials-db/web/static/js/a848adb.js'

let oclInstancePromise: Promise<OCLModule> | null = null
let structureEditorPromise: Promise<any> | null = null

declare global {
  interface Window {
    OCL?: any
  }
}

function getOpenChemLib() {
  if (!oclInstancePromise) {
    oclInstancePromise = import('openchemlib')
  }
  return oclInstancePromise
}

function getWindowOCLInstance() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('2D editor runtime is only available in the browser'))
  }

  if (window.OCL?.StructureEditor) {
    return Promise.resolve(window.OCL)
  }

  if (!structureEditorPromise) {
    structureEditorPromise = new Promise((resolve, reject) => {
      const existedScript = document.querySelector(
        `script[data-ocl-runtime="${OCL_SCRIPT_URL}"]`,
      ) as HTMLScriptElement | null

      if (existedScript) {
        existedScript.addEventListener('load', () => resolve(window.OCL), { once: true })
        existedScript.addEventListener('error', () => reject(new Error('2D editor runtime load failed')), { once: true })
        return
      }

      const script = document.createElement('script')
      script.src = OCL_SCRIPT_URL
      script.async = true
      script.dataset.oclRuntime = OCL_SCRIPT_URL
      script.onload = () => resolve(window.OCL)
      script.onerror = () => reject(new Error('2D editor runtime load failed'))
      document.head.appendChild(script)
    })
  }

  return structureEditorPromise
}

function getImportedMol(rawMol: any) {
  return rawMol?.oclMolecule ?? rawMol
}

const Mol2DEditorCanvas = forwardRef<Mol2DEditorRef, Mol2DEditorProps>(function Mol2DEditorCanvas(
  {
    smiles,
    onChange,
    containerWidth = 686,
    containerMinHeight = 460,
    size = 'small',
    allowImport = false,
  },
  ref,
) {
  const domRef = useRef<HTMLDivElement>(null)
  const editorRef = useRef<any>(null)
  const scaleRef = useRef(1)
  const oldMolFileRef = useRef('')
  const currentSmilesRef = useRef('')
  const onChangeRef = useRef(onChange)

  const [hasSelection, setHasSelection] = useState(false)
  const [activeButton, setActiveButton] = useState<ButtonType | undefined>(undefined)
  const [smilesModalVisible, setSmilesModalVisible] = useState(false)
  const [newSmiles, setNewSmiles] = useState<string>('')
  const [eleChartVisible, setEleChartVisible] = useState(false)

  const t = useTranslations('mol2dEditor')

  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  const handleChange = useCallback((value?: string) => {
    const nextValue = value ?? editorRef.current?.model?.getSmiles_0?.() ?? ''
    currentSmilesRef.current = nextValue
    onChangeRef.current?.(nextValue || undefined)
  }, [])

  const getSelection = useCallback(() => {
    if (!editorRef.current?.model?.mMol) {
      return {
        includeAtom: [] as boolean[],
        hasSelection: false,
      }
    }

    const includeAtom: boolean[] = []
    const molecule = editorRef.current.model.mMol
    for (let atom = 0; atom < molecule.getAllAtoms_0(); atom += 1) {
      includeAtom[atom] = molecule.isSelectedAtom_0(atom)
    }

    return {
      includeAtom,
      hasSelection: includeAtom.some(Boolean),
    }
  }, [])

  const addMol = useCallback((mol: any) => {
    if (!editorRef.current?.model) return

    globalMol2dStore.clearRedo()
    editorRef.current.model.pushUndo()
    const newMol = editorRef.current.model.cleanupAfterPaste(mol)
    if (editorRef.current.model.mMol.mAllAtoms === 0) {
      editorRef.current.model.setValue(newMol, false)
      editorRef.current.drawPane.draw()
      handleChange()
      return
    }

    const rect = getBox(editorRef.current.model.mMol.mCoordinates)
    const newMolRect = getBox(newMol.mCoordinates)
    const moveX = rect.x2 - newMolRect.x1
    newMol.mCoordinates = newMol.mCoordinates.map((coordinate: { x_0: number; y_0: number }) => {
      if (!coordinate.x_0 || !coordinate.y_0) return coordinate
      return {
        ...coordinate,
        x_0: coordinate.x_0 + moveX,
        y_0: coordinate.y_0 - 20,
      }
    })

    editorRef.current.model.mMol.addMolecule_0(newMol)
    editorRef.current.drawPane.draw()
    handleChange()
  }, [handleChange])

  const clear = useCallback(() => {
    if (!editorRef.current?.model || hasSelection) return
    globalMol2dStore.clearRedo()
    editorRef.current.model.pushUndo()
    editorRef.current.model.setNewMolecule()
    editorRef.current.drawPane.draw()
    setHasSelection(false)
    handleChange('')
  }, [handleChange, hasSelection])

  const submit = useCallback(() => {
    const nextSmiles = editorRef.current?.model?.getSmiles_0?.() ?? ''
    currentSmilesRef.current = nextSmiles
    return nextSmiles
  }, [])

  const syncInputSmiles = useCallback((nextSmiles?: string) => {
    if (!editorRef.current || !window.OCL) return

    if (!nextSmiles) {
      if (currentSmilesRef.current) {
        editorRef.current.model.setNewMolecule()
        editorRef.current.drawPane.draw()
        currentSmilesRef.current = ''
      }
      return
    }

    if (nextSmiles === currentSmilesRef.current) return

    try {
      const mol = window.OCL.Molecule.fromSmiles(nextSmiles)
      const newMol = editorRef.current.model.cleanupAfterPaste(getImportedMol(mol))
      editorRef.current.model.setValue(newMol, false)
      editorRef.current.drawPane.draw()
      currentSmilesRef.current = nextSmiles
    } catch {
      message.error(t('smilesParseFailed'))
    }
  }, [])

  const onScale = useCallback((scaleStep: number) => {
    if (!editorRef.current?.model?.mMol) return
    const nextScale = scaleRef.current + scaleStep
    if (nextScale <= 0.25 || nextScale >= 3) return

    const center = { x: containerWidth / 2, y: containerMinHeight / 2 }
    const rate = nextScale / scaleRef.current
    editorRef.current.model.mMol.mCoordinates.forEach((atom: { x_0: number; y_0: number }, index: number) => {
      editorRef.current.model.mMol.mCoordinates[index].x_0 = atom.x_0 + (atom.x_0 - center.x) * (rate - 1)
      editorRef.current.model.mMol.mCoordinates[index].y_0 = atom.y_0 + (atom.y_0 - center.y) * (rate - 1)
    })

    scaleRef.current = nextScale
    editorRef.current.drawPane.draw()
  }, [containerMinHeight, containerWidth])

  const resetScale = useCallback(() => {
    if (!editorRef.current?.model?.mMol) return
    const center = { x: containerWidth / 2, y: containerMinHeight / 2 }
    const rate = 1 / scaleRef.current

    editorRef.current.model.mMol.mCoordinates.forEach((atom: { x_0: number; y_0: number }, index: number) => {
      editorRef.current.model.mMol.mCoordinates[index].x_0 = atom.x_0 + (atom.x_0 - center.x) * (rate - 1)
      editorRef.current.model.mMol.mCoordinates[index].y_0 = atom.y_0 + (atom.y_0 - center.y) * (rate - 1)
    })

    scaleRef.current = 1
    editorRef.current.drawPane.draw()
  }, [containerMinHeight, containerWidth])

  const onMolButtonClick = useCallback((type: ButtonType, onActive: () => void) => {
    if (activeButton === type) return
    setActiveButton(type)
    onActive()
  }, [activeButton])

  const importSmiles = useCallback((value?: string) => {
    if (!window.OCL) return
    const nextSmiles = (value ?? newSmiles).trim()
    if (!nextSmiles) return

    try {
      const mol = window.OCL.Molecule.fromSmiles(nextSmiles)
      const rawMol = getImportedMol(mol)
      if ((rawMol?.mAllAtoms ?? 0) > 0) {
        addMol(rawMol)
        setSmilesModalVisible(false)
        setNewSmiles('')
        message.success(t('importSuccess'))
      } else {
        message.error(t('smilesParseFailed'))
      }
    } catch {
      message.error(t('smilesParseFailed'))
    }
  }, [addMol, newSmiles])

  const paste = useCallback(() => {
    navigator.clipboard
      .readText()
      .then((data) => {
        if (!window.OCL || !data.trim()) return
        const mol = window.OCL.Molecule.fromSmiles(data)
        addMol(getImportedMol(mol))
      })
      .catch((error) => {
        message.error(error instanceof Error ? error.message : t('pasteFailed'))
      })
  }, [addMol])

  const handleDeleteSelection = useCallback(() => {
    if (!editorRef.current?.model || !hasSelection) return

    const { includeAtom } = getSelection()
    globalMol2dStore.clearRedo()
    editorRef.current.model.pushUndo()
    const molecule = editorRef.current.model.getMolecule_0()
    molecule.deleteAtoms_0(
      includeAtom.map((selected, index) => (selected ? index : -1)).filter((value) => value > -1),
    )
    editorRef.current.drawPane.draw()
    setHasSelection(getSelection().hasSelection)
    handleChange()
  }, [getSelection, handleChange, hasSelection])

  useImperativeHandle(
    ref,
    () => ({
      submit,
      reset: clear,
    }),
    [clear, submit],
  )

  useEffect(() => {
    if (!(domRef.current && containerWidth > 0 && containerMinHeight > 0 && window.OCL?.StructureEditor)) return
    if (editorRef.current) return

    editorRef.current = new window.OCL.StructureEditor(domRef.current, true, 1)
    editorRef.current.model.setMolFile_0(oldMolFileRef.current)
    editorRef.current.setChangeListenerCallback(() => {
      const nextMolFile = editorRef.current.model.getMolFile_0()
      if (oldMolFileRef.current !== nextMolFile) {
        oldMolFileRef.current = nextMolFile
        handleChange()
      }

      if (editorRef.current.toolBar.currentAction.rectangular) {
        setHasSelection(getSelection().hasSelection)
      }
    })

    const previousOcl = globalMol2dStore.getOcl() as any
    if (previousOcl?.model?._undoList?.array?.length) {
      editorRef.current.model._undoList.array = previousOcl.model._undoList.array
    }

    globalMol2dStore.setOcl(editorRef.current)
    editorRef.current.toolBar.setAction(2, 0)
    setActiveButton(BUTTON_TYPE.ToggleSelection)

    return () => {
      if (editorRef.current?.destroy) {
        editorRef.current.destroy()
      }
      editorRef.current = null
      oldMolFileRef.current = ''
      scaleRef.current = 1
    }
  }, [containerMinHeight, containerWidth, getSelection])

  useEffect(() => {
    syncInputSmiles(smiles)
  }, [smiles, syncInputSmiles])

  return (
    <div className={styles.container} style={{ width: containerWidth, height: containerMinHeight }}>
      <ConfigProvider
        theme={{
          components: {
            Button: {
              textHoverBg: 'transparent',
              borderRadius: 20,
              colorText: '#A2A5C4',
            },
          },
        }}
      >
        <Row justify="space-between" align="middle" className={styles.topToolbar}>
          <Row align="middle">
            {allowImport ? (
              <Button
                className={styles.toolbarBtn}
                type="text"
                shape="round"
                style={{ borderRight: 'solid 1px #E9EBF7', borderRadius: 0 }}
                onClick={() => setSmilesModalVisible(true)}
              >
                <D2ImportIcon className="dp-icon" /> {t('import')}
              </Button>
            ) : null}

            <Button
              className={styles.toolbarBtn}
              type="text"
              shape="round"
              onClick={() => {
                if (editorRef.current?.model?._undoList?.array?.length) {
                  globalMol2dStore.pushRedo(editorRef.current.model.mMol)
                  editorRef.current.model.popUndo()
                  editorRef.current.drawPane.draw()
                  handleChange()
                }
              }}
            >
              <D2UndoIcon className="dp-icon" /> {t('undo')}
            </Button>

            <Button
              className={styles.toolbarBtn}
              type="text"
              shape="round"
              onClick={() => {
                const value = globalMol2dStore.popRedo()
                if (!value || !editorRef.current?.model) return
                editorRef.current.model.setValue(value, false)
                editorRef.current.model.pushUndo()
                editorRef.current.drawPane.draw()
                handleChange()
              }}
            >
              <D2RedoIcon className="dp-icon" /> {t('redo')}
            </Button>

            <Button
              className={styles.toolbarBtn}
              type="text"
              shape="round"
              onClick={() => {
                try {
                  void window.navigator.clipboard.writeText(submit())
                } catch (error) {
                  message.error(error instanceof Error ? error.message : t('copyFailed'))
                }
              }}
            >
              <D2CopyIcon className="dp-icon" /> {t('copy')}
            </Button>

            <Button className={styles.toolbarBtn} type="text" shape="round" onClick={paste}>
              <D2PasteIcon className="dp-icon" /> {t('paste')}
            </Button>

            <Popconfirm
              title={t('confirmClear')}
              disabled={hasSelection}
              okButtonProps={{ shape: 'round' }}
              cancelButtonProps={{ type: 'text' }}
              onConfirm={clear}
            >
              <Button className={styles.toolbarBtn} type="text" shape="round" onClick={handleDeleteSelection}>
                <D2TrashIcon className="dp-icon" /> {t('delete')}
              </Button>
            </Popconfirm>
          </Row>
        </Row>
      </ConfigProvider>

      <div ref={domRef} className={styles.canvasHost} />

      <div className={clsx(styles.viewToolbar, 'flex', 'align-center')}>
        <Button
          type="text"
          shape="circle"
          className={styles.vBtn}
          size="small"
          icon={<ZoomInIcon className={styles[size]} />}
          onClick={() => onScale(SCALE_STEP)}
        />
        <Button
          type="text"
          shape="circle"
          className={styles.vBtn}
          size="small"
          icon={<ZoomOutIcon className={styles[size]} />}
          onClick={() => onScale(-1 * SCALE_STEP)}
        />
        <Button
          type="text"
          shape="circle"
          className={styles.vBtn}
          size="small"
          icon={<ZoomResetIcon className={styles[size]} />}
          onClick={resetScale}
        />
      </div>

      <div className={clsx(styles.toolbar, styles[size])}>
        <Row justify="center" align="middle" className={styles.rowMb}>
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.BoxSelection}
            tooltipTitle={t('boxSelection')}
            className={styles.btn}
            icon={<D2BoxSelectionIcon className="dp-icon" />}
            onClick={() => {
              onMolButtonClick(BUTTON_TYPE.BoxSelection, () => {
                editorRef.current.toolBar.setAction(2, 0)
                editorRef.current.toolBar.currentAction.rectangular = true
              })
            }}
          />
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.ToggleSelection}
            tooltipTitle={t('toggleSelection')}
            className={styles.btn}
            icon={<D2ToggleSelectionIcon className="dp-icon" />}
            onClick={() => {
              onMolButtonClick(BUTTON_TYPE.ToggleSelection, () => {
                editorRef.current.toolBar.setAction(2, 0)
                editorRef.current.toolBar.currentAction.rectangular = false
              })
            }}
          />
        </Row>

        <Row justify="center" align="middle" className={styles.rowMb}>
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.Bond}
            tooltipTitle={t('single')}
            className={styles.btn}
            icon={<D2BondIcon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.Bond, () => editorRef.current.toolBar.setAction(5, 0))}
          />
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.BondMulti}
            tooltipTitle={t('chain')}
            className={styles.btn}
            icon={<D2BondMultiIcon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.BondMulti, () => editorRef.current.toolBar.setAction(5, 1))}
          />
        </Row>

        <Row justify="center" align="middle">
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.ChiralityUp}
            tooltipTitle={t('singleUp')}
            className={styles.btn}
            icon={<D2ChiralityUpIcon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.ChiralityUp, () => editorRef.current.toolBar.setAction(6, 0))}
          />
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.ChiralityDown}
            tooltipTitle={t('singleDown')}
            className={styles.btn}
            icon={<D2ChiralityDownIcon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.ChiralityDown, () => editorRef.current.toolBar.setAction(6, 1))}
          />
        </Row>

        <div className={styles.hSplit} />

        <Row justify="center" align="middle">
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.ChargeAdd}
            tooltipTitle={t('increaseCharge')}
            className={styles.btn}
            icon={<D2ChargeAddIcon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.ChargeAdd, () => editorRef.current.toolBar.setAction(10, 0))}
          />
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.ChargeMinus}
            tooltipTitle={t('decreaseCharge')}
            className={styles.btn}
            icon={<D2ChargeMinusIcon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.ChargeMinus, () => editorRef.current.toolBar.setAction(10, 1))}
          />
        </Row>

        <div className={styles.hSplit} />

        {[
          [
            [BUTTON_TYPE.AtomH, [16, 0], 'H', t('hydrogen')],
            [BUTTON_TYPE.AtomC, [11, 0], 'C', t('carbon')],
          ],
          [
            [BUTTON_TYPE.AtomO, [13, 0], 'O', t('oxygen')],
            [BUTTON_TYPE.AtomN, [12, 0], 'N', t('nitrogen')],
          ],
          [
            [BUTTON_TYPE.AtomF, [14, 0], 'F', t('fluorine')],
            [BUTTON_TYPE.AtomSi, [11, 1], 'Si', t('silicon')],
          ],
          [
            [BUTTON_TYPE.AtomP, [12, 1], 'P', t('phosphorus')],
            [BUTTON_TYPE.AtomS, [13, 1], 'S', t('sulfur')],
          ],
        ].map((row) => (
          <Row key={String(row[0][0])} justify="center" align="middle" className={styles.rowMb}>
            {row.map((button) => (
              <Mol2DEditorHButton
                key={String(button[0])}
                size={size}
                active={activeButton === button[0]}
                tooltipTitle={String(button[3])}
                className={clsx(styles.btn, 'dp-icon')}
                title={String(button[2])}
                onClick={() => {
                  const action = button[1] as number[]
                  onMolButtonClick(button[0] as ButtonType, () => editorRef.current.toolBar.setAction(action[0], action[1]))
                }}
              />
            ))}
          </Row>
        ))}

        <Row justify="center" align="middle">
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.AtomCl}
            tooltipTitle={t('chlorine')}
            className={clsx(styles.btn, 'dp-icon')}
            title="Cl"
            onClick={() => onMolButtonClick(BUTTON_TYPE.AtomCl, () => editorRef.current.toolBar.setAction(14, 1))}
          />
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.PeriodicTable}
            tooltipTitle={t('periodicTable')}
            className={clsx(styles.btn, 'dp-icon')}
            icon={<D2EleChartIcon className="dp-icon" />}
            onClick={() => {
              setEleChartVisible(true)
              setActiveButton(undefined)
              editorRef.current.toolBar.setAction(2, 0)
            }}
          />
        </Row>

        {[
          [
            [BUTTON_TYPE.Ring6, [8, 1], <D2Ring6Icon key="ring-6" className="dp-icon" />, t('cyclohexane')],
            [BUTTON_TYPE.Ring5, [8, 0], <D2Ring5Icon key="ring-5" className="dp-icon" />, t('cyclopentane')],
          ],
          [
            [BUTTON_TYPE.RingBenzene, [9, 1], <D2RingBenzeneIcon key="ring-benzene" className="dp-icon" />, t('benzene')],
            [BUTTON_TYPE.RingN, [7, 1], <D2RingNIcon key="ring-n" className="dp-icon" />, t('pyrrole')],
          ],
        ].map((row) => (
          <Row key={String(row[0][0])} justify="center" align="middle" className={styles.rowMb}>
            {row.map((button) => (
              <Mol2DEditorHButton
                key={String(button[0])}
                size={size}
                active={activeButton === button[0]}
                tooltipTitle={String(button[3])}
                className={styles.btn}
                icon={button[2]}
                onClick={() => {
                  const action = button[1] as number[]
                  onMolButtonClick(button[0] as ButtonType, () => editorRef.current.toolBar.setAction(action[0], action[1]))
                }}
              />
            ))}
          </Row>
        ))}

        <Row justify="start" align="middle" style={{ margin: 0 }}>
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.Ring3}
            tooltipTitle={t('cyclopropane')}
            className={styles.btn}
            icon={<D2Ring3Icon className="dp-icon" />}
            onClick={() => onMolButtonClick(BUTTON_TYPE.Ring3, () => editorRef.current.toolBar.setAction(7, 0))}
          />
          <Mol2DEditorHButton
            size={size}
            active={activeButton === BUTTON_TYPE.Clean}
            tooltipTitle={t('clean')}
            className={styles.btn}
            icon={<D2CleanIcon className="dp-icon" />}
            onClick={() => {
              onMolButtonClick(BUTTON_TYPE.Clean, () => {
                globalMol2dStore.clearRedo()
                editorRef.current.toolBar.setAction(2, 0)
                editorRef.current.model.pushUndo()
                editorRef.current.model.cleanMolecule(true, true)
                editorRef.current.model.needsLayout(true)
                editorRef.current.drawPane.draw()
                handleChange()
              })
            }}
          />
        </Row>
      </div>

      {eleChartVisible ? (
        <div className={styles.eleChart}>
          <Row justify="space-between" style={{ marginBottom: 24 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: '#555878', lineHeight: '16px' }}>
              {t('periodicTable')}
            </span>
            <CloseIcon
              className="dp-icon"
              style={{ color: '#A2A5C4' }}
              onClick={() => setEleChartVisible(false)}
            />
          </Row>
          <PeriodicTableSelectable
            onChange={(_selected, atomNumber) => {
              editorRef.current.toolBar.ACTIONS[16][0].theAtomNo = atomNumber
              editorRef.current.toolBar.setAction(16, 0)
              setEleChartVisible(false)
            }}
          />
        </div>
      ) : null}

      <Modal
        centered
        title={<span style={{ color: 'var(--color-text-secondary)' }}>{t('importSmiles')}</span>}
        open={smilesModalVisible}
        okText={t('importBtn')}
        okButtonProps={{ disabled: !newSmiles, shape: 'round' }}
        cancelButtonProps={{ type: 'text' }}
        onOk={() => importSmiles()}
        onCancel={() => {
          setNewSmiles('')
          setSmilesModalVisible(false)
        }}
        width={320}
      >
        <ConfigProvider
          theme={{
            components: {
              Input: {
                colorBgContainer: '#F2F5FA',
              },
            },
          }}
        >
          <Input
            autoFocus
            placeholder={t('pleaseEnterSmiles')}
            value={newSmiles}
            onChange={(event) => setNewSmiles(event.target.value)}
          />
        </ConfigProvider>
      </Modal>
    </div>
  )
})

function Mol2DEditorWrapperComponent(
  { style, value, containerMinHeight = 460, ...rest }: Mol2DEditorWrapperProps,
  ref: React.ForwardedRef<Mol2DEditorRef>,
) {
  const [isRuntimeReady, setIsRuntimeReady] = useState(false)
  const [loading, setLoading] = useState(false)

  const t = useTranslations('mol2dEditor')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    getWindowOCLInstance()
      .then(() => {
        if (!cancelled) setIsRuntimeReady(true)
      })
      .catch(() => {
        message.error(t('runtimeLoadFailed'))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div style={style} className={styles.editorRoot}>
      <Spin spinning={loading}>
        {isRuntimeReady ? (
          <div style={{ minHeight: containerMinHeight }}>
            <Mol2DEditorCanvas
              ref={ref}
              smiles={value}
              containerMinHeight={containerMinHeight}
              {...rest}
            />
          </div>
        ) : (
          <div style={{ minHeight: containerMinHeight }} className={styles.loadingShell} />
        )}
      </Spin>
    </div>
  )
}

export const Mol2DEditorWrapper = forwardRef<Mol2DEditorRef, Mol2DEditorWrapperProps>(Mol2DEditorWrapperComponent)

async function validateSmiles(smiles: string) {
  if (!smiles.trim()) return false

  try {
    const runtime = await getWindowOCLInstance()
    const mol = runtime.Molecule.fromSmiles(smiles)
    const rawMol = getImportedMol(mol)
    return (rawMol?.mAllAtoms ?? rawMol?.getAllAtoms?.() ?? 0) > 0
  } catch {
    try {
      const OCL = await getOpenChemLib()
      return OCL.Molecule.fromSmiles(smiles).getAllAtoms() > 0
    } catch {
      return false
    }
  }
}

export function Mol2DEditorDialog({ open, onOpenChange, onConfirm }: Mol2DEditorDialogProps) {
  const [editorSmiles, setEditorSmiles] = useState('')
  const [confirming, setConfirming] = useState(false)

  const t = useTranslations('mol2dEditor')

  const handleCancel = useCallback(() => {
    setEditorSmiles('')
    onOpenChange(false)
  }, [onOpenChange])

  const handleConfirm = useCallback(async () => {
    const smiles = editorSmiles.trim()
    if (!smiles) {
      toast.error(t('drawMolFirst'))
      return
    }

    setConfirming(true)
    const valid = await validateSmiles(smiles)
    setConfirming(false)

    if (!valid) {
      toast.error(t('invalidSmiles'))
      return
    }

    onConfirm(smiles)
    setEditorSmiles('')
    onOpenChange(false)
  }, [editorSmiles, onConfirm, onOpenChange])

  return (
    <Modal
      title={t('draw2dStructure')}
      open={open}
      onCancel={handleCancel}
      onOk={() => {
        void handleConfirm()
      }}
      okText={t('confirm')}
      cancelText={t('cancel')}
      confirmLoading={confirming}
      width={750}
      centered
      destroyOnClose
      styles={{
        body: {
          height: '484px',
          overflow: 'hidden',
        },
      }}
    >
      <div className={styles.mol2dWrapper}>
        {open ? (
          <Mol2DEditorWrapper
            containerWidth={686}
            containerMinHeight={460}
            value={editorSmiles}
            onChange={(nextSmiles) => setEditorSmiles(nextSmiles ?? '')}
            size="small"
            allowImport={false}
          />
        ) : null}
      </div>
    </Modal>
  )
}

