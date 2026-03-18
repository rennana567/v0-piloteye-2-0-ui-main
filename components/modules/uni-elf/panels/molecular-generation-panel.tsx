'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { ChevronDown, Settings, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { InputMolecules, type BaseLigand } from '../components/mol-2d-editor'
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

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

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

  const t = useTranslations('panelMolGen')
  const ts = useTranslations('panelShared')

  const MolecularList = [
    { label: t('alkane'), value: 'Alkane' },
    { label: t('alkene'), value: 'Alkene' },
    { label: t('alkyne'), value: 'Alkyne' },
    { label: t('alcohol'), value: 'Alcohol' },
    { label: t('thiol'), value: 'Mercaptans' },
    { label: t('ether'), value: 'Ether' },
    { label: t('aldehyde'), value: 'Aldehyde' },
    { label: t('carboxylicAcid'), value: 'Carboxylic_acid' },
    { label: t('ketone'), value: 'Ketone' },
    { label: t('amine'), value: 'Amine' },
    { label: t('carboxylate'), value: 'Carboxylic_acid_ester' },
    { label: t('carbonate'), value: 'Carbonate_ester' },
  ]

  const GroupList = [
    { label: t('hydroxyl'), key: 'Hydroxyl' },
    { label: t('thiolGroup'), key: 'Sulfhydryl' },
    { label: t('carboxylicAcidGroup'), key: 'Carboxyl' },
    { label: t('fluorineBased'), key: 'Fluoro' },
    { label: t('chlorine'), key: 'Chloro' },
    { label: t('bromoGroup'), key: 'Bromo' },
    { label: t('iodineGroup'), key: 'Iodo' },
    { label: t('aldehydeGroup'), key: 'Aldehyde' },
  ]

  const GroupKeyToLabel = new Map(GroupList.map((item) => [item.key, item.label]))

  /* ---- molecule list state (输入分子) ---- */
  const [ligandList, setLigandList] = useState<BaseLigand[]>([])

  /* ---- task config state (任务配置) ---- */
  const [type, setType] = useState<GenMolTypeValue>(GenMolType.GenSkeletonCalc)
  const [genSkeletonNumC, setGenSkeletonNumC] = useState<number>(2)
  const [chemicalTypes, setChemicalTypes] = useState<string[]>([])
  const [functionalGroups, setFunctionalGroups] = useState<FunctionalGroup[]>([])

  /* ---- validation state ---- */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [fieldWarnings, setFieldWarnings] = useState<Record<string, string>>({})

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
  }

  /* ================================================================ */
  /*  Task config operations (任务配置)                               */
  /* ================================================================ */

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    const warns: Record<string, string> = {}

    if (type === GenMolType.GenSkeletonCalc) {
      if (genSkeletonNumC == null || isNaN(genSkeletonNumC)) {
        errs.carbonNum = t('errCarbonRequired')
      } else if (genSkeletonNumC < 1) {
        errs.carbonNum = t('errCarbonMin')
      } else if (!Number.isInteger(genSkeletonNumC)) {
        errs.carbonNum = t('errCarbonInteger')
      }
      if (genSkeletonNumC > 10) {
        warns.carbonNum = t('warnCarbonHigh')
      }
      if (chemicalTypes.length === 0) {
        errs.chemicalTypes = t('errMolTypeRequired')
      }
    }

    if (type === GenMolType.SubstituteCalc) {
      if (functionalGroups.length === 0) {
        errs.groups = t('errGroupRequired')
      }
      if (functionalGroups.some((g) => g.value <= 0 || !Number.isInteger(g.value))) {
        errs.groupValues = t('errGroupValuePositive')
      }
      if (functionalGroups.some((g) => Number.isInteger(g.value) && g.value > 10)) {
        warns.groupValues = t('warnGroupValueHigh')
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

    const taskId = await submit({ input })
    // Always show dialog, even if taskId is null (button will be disabled)
    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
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

  /* ---- submit disabled logic ---- */
  const submitDisabled =
    type === GenMolType.SubstituteCalc && ligandList.length === 0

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
        {/* Row 1 — Input Molecules */}
        <InputMolecules
          ligands={ligandList}
          onAddSmiles={addLigands}
          onDeleteLigands={deleteLigands}
        />

        {/* Row 2 — Task Configuration */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              {ts('taskConfig')}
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
                <span className="text-sm font-medium">{t('scaffoldGeneration')}</span>
              </label>

              {type === GenMolType.GenSkeletonCalc && (
                <div className="ml-7 space-y-4 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                  {/* 碳原子数量 (Carbon Number) */}
                  <div className="space-y-2">
                    <label className="text-sm text-slate-500">
                      {t('carbonNumber')} <span className="text-red-500">*</span>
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
                      {t('molecularType')} <span className="text-red-500">*</span>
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
                <span className="text-sm font-medium">{t('addSubstituents')}</span>
              </label>

              {type === GenMolType.SubstituteCalc && (
                <div className="ml-7 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                  {/* 添加取代基类型 dropdown */}
                  <div className="space-y-2">
                    <label className="text-sm text-slate-500">
                      {t('addSubstituentType')} <span className="text-red-500">*</span>
                    </label>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" className="w-full justify-between rounded-lg">
                          {t('addGroupType')}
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
                        <span className="flex-1">{t('groupName')}</span>
                        <span className="flex-1">{t('groupQuantity')}</span>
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

      <TaskSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        taskId={submittedTaskId}
        moduleId="uni-elf"
      />
    </UniElfPanelShell>
  )
}
