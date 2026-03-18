'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { Settings } from 'lucide-react'

import { Checkbox } from '@/components/ui/checkbox'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { InputMolecules, type BaseLigand } from '../components/mol-2d-editor'
import { UniElfPanelShell } from '../components/panel-shell'
import { WorkbenchSection } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'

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

function encodeBase64Utf8(value: string): string {
  if (typeof globalThis.btoa === 'function') {
    const bytes = new TextEncoder().encode(value)
    let binary = ''
    for (const byte of bytes) binary += String.fromCharCode(byte)
    return globalThis.btoa(binary)
  }
  return Buffer.from(value, 'utf-8').toString('base64')
}

/* ------------------------------------------------------------------ */
/*  Panel                                                             */
/* ------------------------------------------------------------------ */

export function MolecularPropertyPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '2.1',
    successTitle: 'Task submitted',
    successDescription: 'Molecular property prediction is running.',
  })
  const t = useTranslations('panelMolProp')
  const ts = useTranslations('panelShared')

  const UNIMOL_PROPS_LIST = [
    { label: t('meltingPoint'), value: 'melting_point' },
    { label: t('boilingPoint'), value: 'boiling_point' },
    { label: t('dielectricConstant'), value: 'dielectric_constant' },
    { label: t('density'), value: 'density' },
    { label: t('refractiveIndex'), value: 'refractive_index' },
    { label: t('viscosity'), value: 'viscosity' },
  ]

  /* ---- molecule list state (输入分子) ---- */
  const [ligandList, setLigandList] = useState<BaseLigand[]>([])
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])

  /* ---- task config state (任务配置 — 预测性质) ---- */
  const [selectedProps, setSelectedProps] = useState<string[]>([])

  /* ---- validation state ---- */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  /* ---- success dialog state ---- */
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  /* ================================================================ */
  /*  Molecule operations                                             */
  /* ================================================================ */

  const addLigands = (smilesList: string[]) => {
    const newLigands: BaseLigand[] = smilesList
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

  /* ================================================================ */
  /*  Task config                                                     */
  /* ================================================================ */

  const handleToggleProp = (value: string) => {
    setSelectedProps((prev) =>
      prev.includes(value) ? prev.filter((v) => v !== value) : [...prev, value],
    )
  }

  const validate = (): boolean => {
    const errs: Record<string, string> = {}

    if (selectedKeys.length === 0) {
      errs.ligands = t('errSelectMolecule')
    }
    if (selectedKeys.length > 100) {
      errs.ligands = t('errMaxMolecules')
    }
    if (selectedProps.length === 0) {
      errs.props = t('errSelectProperty')
    }

    // 检查多分子 SMILES（包含 '.'）
    const multiSMILES: string[] = []
    for (const lig of ligandList) {
      if (selectedKeys.includes(lig.key) && lig.SMILES.includes('.')) {
        multiSMILES.push(lig.name)
      }
    }
    if (multiSMILES.length > 0) {
      errs.multiSmiles = t('errMultiSmiles', { names: multiSMILES.join(', ') })
    }

    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    // 从选中的分子构建 CSV
    const selectedLigands = ligandList.filter((l) => selectedKeys.includes(l.key))
    const csvRows = [
      'name,SMILES',
      ...selectedLigands.map((l) => `${l.name},${l.SMILES}`),
    ]
    const csvContent = csvRows.join('\n')

    // 构建预测性质布尔值（与 dp-bohrium-web 一致）
    const propsSet = new Set(selectedProps)
    const input: Record<string, unknown> = {
      test_dataset: 'inputs/test_dataset/test_dataset.csv',
    }
    for (const prop of UNIMOL_PROPS_LIST) {
      input[prop.value] = propsSet.has(prop.value)
    }

    // 构建 files（base64 编码 CSV），SDK upload_files 会用实际上传路径覆盖 input.test_dataset
    const files = selectedLigands.length > 0
      ? [
          {
            input_field: 'test_dataset',
            filename: 'test_dataset.csv',
            content_base64: encodeBase64Utf8(csvContent),
          },
        ]
      : []

    const taskId = await submit({ input, files })
    // Always show dialog, even if taskId is null (button will be disabled)
    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
  }

  /* ---- submit disabled logic ---- */
  const submitDisabled = selectedKeys.length === 0 || selectedKeys.length > 100 || selectedProps.length === 0

  /* ---- molecule error messages for <InputMolecules> ---- */
  const moleculeErrors: string[] = []
  if (fieldErrors.ligands) moleculeErrors.push(fieldErrors.ligands)
  if (fieldErrors.multiSmiles) moleculeErrors.push(fieldErrors.multiSmiles)

  /* ================================================================ */
  /*  Render                                                          */
  /* ================================================================ */

  return (
    <UniElfPanelShell
      title={t('title')}
      description={t('description')}
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLabel={ts('submitTask')}
      submitLoading={submitLoading}
      submitDisabled={submitDisabled}
      onSubmit={handleSubmit}
    >
      <div className="space-y-6">
        {/* Row 1 — Input Molecules (controlled selection) */}
        <InputMolecules
          ligands={ligandList}
          onAddSmiles={addLigands}
          onDeleteLigands={deleteLigands}
          selectedKeys={selectedKeys}
          onSelectedKeysChange={setSelectedKeys}
          errors={moleculeErrors}
        />

        {/* Row 2 — Task Configuration (选择预测性质) */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              {ts('taskConfig')}
            </span>
          }
        >
          <div className="space-y-3">
            <label className="text-sm font-medium text-slate-700">
              {t('predictionProperties')} <span className="text-red-500">*</span>
            </label>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {UNIMOL_PROPS_LIST.map((item) => (
                <label key={item.value} className="flex cursor-pointer items-center gap-3 text-sm">
                  <Checkbox
                    checked={selectedProps.includes(item.value)}
                    onCheckedChange={() => handleToggleProp(item.value)}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
            {fieldErrors.props && <p className="text-xs text-red-600">{fieldErrors.props}</p>}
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
