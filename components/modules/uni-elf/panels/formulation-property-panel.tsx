'use client'

import { useMemo, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Plus, Settings, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { UniElfPanelShell } from '../components/panel-shell'
import { WorkbenchSection } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'

/* ------------------------------------------------------------------ */
/*  Constants (ported from dp-bohrium-web ConductivityPage)            */
/* ------------------------------------------------------------------ */

const RecipeType = {
  SolventStrengthKg: 'molality_mass_ratio',
  MolarRatio: 'mol_ratio',
  MolarFraction: 'mol_percent',
  UploadFile: 'csv',
} as const
type RecipeTypeValue = (typeof RecipeType)[keyof typeof RecipeType]

/** Preset ions for the recipe */
const PreparedIonList = [
  { name: 'Li', SMILES: '[Li+]' },
  { name: 'PF6', SMILES: 'F[P-](F)(F)(F)(F)F' },
  { name: 'BF4', SMILES: 'F[B-](F)(F)F' },
  { name: 'FSI', SMILES: 'O=S(=O)([N-]S(=O)(=O)F)F' },
  { name: 'TFSI', SMILES: 'O=S(=O)([N-]S(=O)(=O)C(F)(F)F)C(F)(F)F' },
  { name: 'ClO4', SMILES: '[O-]Cl(=O)(=O)=O' },
  { name: 'BOB', SMILES: 'O=C1O[B-]2(OC(=O)C(=O)O2)OC1=O' },
  { name: 'Na', SMILES: '[Na+]' },
]

/** Preset molecules for the recipe */
const PreparedMoleculeList = [
  { name: 'EC', SMILES: 'C1COC(=O)O1' },
  { name: 'EMC', SMILES: 'CCOC(=O)OC' },
  { name: 'DMC', SMILES: 'COC(=O)OC' },
  { name: 'DEC', SMILES: 'CCOC(=O)OCC' },
  { name: 'PC', SMILES: 'CC1COC(=O)O1' },
  { name: 'FEC', SMILES: 'O=C1OC(F)CO1' },
  { name: 'DME', SMILES: 'COCCOC' },
  { name: 'DOL', SMILES: 'C1COCO1' },
  { name: 'DIGLYME', SMILES: 'COCCOCCOC' },
]

/* ------------------------------------------------------------------ */
/*  Types                                                             */
/* ------------------------------------------------------------------ */

interface RecipeComponent {
  key: string
  name: string
  SMILES: string
}

/** SolventStrengthKg recipe */
interface SolventRecipe {
  key: string
  solutes: Array<{ name: string; SMILES: string; value: number }>
  solvents: Array<{ name: string; SMILES: string; value: number }>
}

/** MolarRatio / MolarFraction recipe — flat component list */
interface FlatRecipe {
  key: string
  items: Array<{ name: string; SMILES: string; value: number }>
}

/* ------------------------------------------------------------------ */
/*  Helpers                                                           */
/* ------------------------------------------------------------------ */

function guid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

let _customIdx = 1
function nextCustomName(prefix: string = 'DP'): string {
  if (_customIdx > 999) _customIdx = 1
  return `${prefix}${String(_customIdx++).padStart(3, '0')}`
}

/* ------------------------------------------------------------------ */
/*  Panel                                                             */
/* ------------------------------------------------------------------ */

export function FormulationPropertyPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '2.2',
    successTitle: 'Task submitted',
    successDescription: 'Formulation property prediction is now queued.',
  })

  const t = useTranslations('panelFormProp')
  const ts = useTranslations('panelShared')

  /* ================================================================ */
  /*  Recipe state (Row 1 — 配方输入)                                 */
  /* ================================================================ */

  const [recipeType, setRecipeType] = useState<RecipeTypeValue>(RecipeType.SolventStrengthKg)

  // SolventStrengthKg mode: separate ions & molecules
  const [ions, setIons] = useState<RecipeComponent[]>([
    { key: guid(), name: 'Li', SMILES: '[Li+]' },
    { key: guid(), name: 'PF6', SMILES: 'F[P-](F)(F)(F)(F)F' },
  ])
  const [molecules, setMolecules] = useState<RecipeComponent[]>([
    { key: guid(), name: 'EC', SMILES: 'C1COC(=O)O1' },
    { key: guid(), name: 'EMC', SMILES: 'CCOC(=O)OC' },
  ])

  // MolarRatio mode: single hetatm list
  const [molarRatioHetatms, setMolarRatioHetatms] = useState<RecipeComponent[]>([
    { key: guid(), name: 'Li', SMILES: '[Li+]' },
    { key: guid(), name: 'PF6', SMILES: 'F[P-](F)(F)(F)(F)F' },
    { key: guid(), name: 'EC', SMILES: 'C1COC(=O)O1' },
    { key: guid(), name: 'EMC', SMILES: 'CCOC(=O)OC' },
  ])

  // MolarFraction mode: single hetatm list
  const [molarFractionHetatms, setMolarFractionHetatms] = useState<RecipeComponent[]>([
    { key: guid(), name: 'Li', SMILES: '[Li+]' },
    { key: guid(), name: 'PF6', SMILES: 'F[P-](F)(F)(F)(F)F' },
    { key: guid(), name: 'EC', SMILES: 'C1COC(=O)O1' },
    { key: guid(), name: 'EMC', SMILES: 'CCOC(=O)OC' },
  ])

  // Recipes
  const [solventRecipes, setSolventRecipes] = useState<SolventRecipe[]>([])
  const [molarRatioRecipes, setMolarRatioRecipes] = useState<FlatRecipe[]>([])
  const [molarFractionRecipes, setMolarFractionRecipes] = useState<FlatRecipe[]>([])

  // CSV upload (for UploadFile mode)
  const [recipeCsvFile, setRecipeCsvFile] = useState<{ name: string; content: string } | null>(null)

  /** Current recipe list based on recipeType */
  const currentRecipeCount = useMemo(() => {
    switch (recipeType) {
      case RecipeType.SolventStrengthKg:
        return solventRecipes.length
      case RecipeType.MolarRatio:
        return molarRatioRecipes.length
      case RecipeType.MolarFraction:
        return molarFractionRecipes.length
      default:
        return 0
    }
  }, [recipeType, solventRecipes.length, molarRatioRecipes.length, molarFractionRecipes.length])

  /* ================================================================ */
  /*  Task config state (Row 2 — 任务配置)                            */
  /* ================================================================ */

  const [temperature, setTemperature] = useState<number>(25)
  const [conductivity] = useState(true) // always true, disabled
  const [coulombEfficiency, setCoulombEfficiency] = useState(false)

  /* ---- validation state ---- */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  /* ---- success dialog state ---- */
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  /* ================================================================ */
  /*  Recipe operations                                               */
  /* ================================================================ */

  const addIon = (preset?: { name: string; SMILES: string }) => {
    const item = preset ?? { name: nextCustomName('DPS'), SMILES: '' }
    setIons((prev) => [...prev, { key: guid(), ...item }])
  }

  const removeIon = (key: string) => {
    setIons((prev) => prev.filter((i) => i.key !== key))
  }

  const addMolecule = (preset?: { name: string; SMILES: string }) => {
    const item = preset ?? { name: nextCustomName('DPM'), SMILES: '' }
    setMolecules((prev) => [...prev, { key: guid(), ...item }])
  }

  const removeMolecule = (key: string) => {
    setMolecules((prev) => prev.filter((i) => i.key !== key))
  }

  const addMolarRatioHetatm = (preset?: { name: string; SMILES: string }) => {
    const item = preset ?? { name: nextCustomName(), SMILES: '' }
    setMolarRatioHetatms((prev) => [...prev, { key: guid(), ...item }])
  }

  const removeMolarRatioHetatm = (key: string) => {
    setMolarRatioHetatms((prev) => prev.filter((i) => i.key !== key))
  }

  const addMolarFractionHetatm = (preset?: { name: string; SMILES: string }) => {
    const item = preset ?? { name: nextCustomName(), SMILES: '' }
    setMolarFractionHetatms((prev) => [...prev, { key: guid(), ...item }])
  }

  const removeMolarFractionHetatm = (key: string) => {
    setMolarFractionHetatms((prev) => prev.filter((i) => i.key !== key))
  }

  const addSolventRecipe = () => {
    setSolventRecipes((prev) => [
      ...prev,
      {
        key: guid(),
        solutes: ions.map((i) => ({ name: i.name, SMILES: i.SMILES, value: 1 })),
        solvents: molecules.map((m) => ({ name: m.name, SMILES: m.SMILES, value: 3 })),
      },
    ])
  }

  const addMolarRatioRecipe = () => {
    setMolarRatioRecipes((prev) => [
      ...prev,
      {
        key: guid(),
        items: molarRatioHetatms.map((h) => ({ name: h.name, SMILES: h.SMILES, value: 1 })),
      },
    ])
  }

  const addMolarFractionRecipe = () => {
    setMolarFractionRecipes((prev) => [
      ...prev,
      {
        key: guid(),
        items: molarFractionHetatms.map((h) => ({ name: h.name, SMILES: h.SMILES, value: 0 })),
      },
    ])
  }

  const addRecipe = () => {
    switch (recipeType) {
      case RecipeType.SolventStrengthKg:
        addSolventRecipe()
        break
      case RecipeType.MolarRatio:
        addMolarRatioRecipe()
        break
      case RecipeType.MolarFraction:
        addMolarFractionRecipe()
        break
    }
  }

  const deleteAllRecipes = () => {
    switch (recipeType) {
      case RecipeType.SolventStrengthKg:
        setSolventRecipes([])
        break
      case RecipeType.MolarRatio:
        setMolarRatioRecipes([])
        break
      case RecipeType.MolarFraction:
        setMolarFractionRecipes([])
        break
    }
  }

  /** Handle CSV upload for UploadFile mode */
  const handleUploadRecipeCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      if (!text) return
      // base64 encode
      const bytes = new TextEncoder().encode(text)
      let binary = ''
      for (const byte of bytes) binary += String.fromCharCode(byte)
      const base64 = globalThis.btoa(binary)
      setRecipeCsvFile({ name: file.name, content: base64 })
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  /* ================================================================ */
  /*  Validation & Submit                                             */
  /* ================================================================ */

  const validate = (): boolean => {
    const errs: Record<string, string> = {}

    // Temperature validation
    if (isNaN(temperature)) {
      errs.temperature = t('errTempInvalid')
    } else if (temperature < -70) {
      errs.temperature = t('errTempLow')
    } else if (temperature > 150) {
      errs.temperature = t('errTempHigh')
    }

    // Recipe validation
    if (recipeType === RecipeType.SolventStrengthKg) {
      if (ions.length === 0) errs.ions = t('errSoluteEmpty')
      if (molecules.length === 0) errs.molecules = t('errSolventEmpty')
      if (solventRecipes.length === 0) errs.recipes = t('errRecipeRequired')
      // Value validation
      if (
        solventRecipes.some(
          (r) =>
            r.solutes.some((s) => s.value === null || s.value < 0) ||
            r.solvents.some((s) => s.value === null || s.value < 0),
        )
      ) {
        errs.recipeValues = t('errRecipeValuesNeg')
      }
    } else if (recipeType === RecipeType.MolarRatio) {
      if (molarRatioHetatms.length === 0) errs.hetatms = t('errComponentsEmpty')
      if (molarRatioRecipes.length === 0) errs.recipes = t('errRecipeRequired')
      if (molarRatioRecipes.some((r) => r.items.some((i) => i.value === null || i.value < 0))) {
        errs.recipeValues = t('errRecipeValuesNeg')
      }
    } else if (recipeType === RecipeType.MolarFraction) {
      if (molarFractionHetatms.length === 0) errs.hetatms = t('errComponentsEmpty')
      if (molarFractionRecipes.length === 0) errs.recipes = t('errRecipeRequired')
      if (
        molarFractionRecipes.some(
          (r) => r.items.some((i) => i.value === null || i.value < 0 || i.value > 1),
        )
      ) {
        errs.recipeValues = t('errRecipeValuesFraction')
      }
    } else if (recipeType === RecipeType.UploadFile) {
      if (!recipeCsvFile) errs.recipeCsv = t('errRecipeCsvRequired')
    }

    setFieldErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    let solutesTemplate: Record<string, string> = {}
    let solventsTemplate: Record<string, string> = {}
    const files: Array<{ input_field: string; filename: string; content_base64: string }> = []
    let recipeCsv = ''

    switch (recipeType) {
      case RecipeType.SolventStrengthKg:
        solutesTemplate = ions.reduce<Record<string, string>>(
          (acc, item) => ({ ...acc, [item.name]: item.SMILES }),
          {},
        )
        solventsTemplate = molecules.reduce<Record<string, string>>(
          (acc, item) => ({ ...acc, [item.name]: item.SMILES }),
          {},
        )
        break
      case RecipeType.MolarRatio:
        solutesTemplate = molarRatioHetatms.reduce<Record<string, string>>(
          (acc, item) => ({ ...acc, [item.name]: item.SMILES }),
          {},
        )
        break
      case RecipeType.MolarFraction:
        solutesTemplate = molarFractionHetatms.reduce<Record<string, string>>(
          (acc, item) => ({ ...acc, [item.name]: item.SMILES }),
          {},
        )
        break
      case RecipeType.UploadFile:
        if (recipeCsvFile) {
          recipeCsv = recipeCsvFile.name
          files.push({
            input_field: 'inputs',
            filename: recipeCsvFile.name,
            content_base64: recipeCsvFile.content,
          })
        }
        break
    }

    const input: Record<string, unknown> = {
      recipe_type: recipeType,
      solutes_template: solutesTemplate,
      solvents_template: solventsTemplate,
      recipe_molality_mass_ratio:
        recipeType === RecipeType.SolventStrengthKg
          ? solventRecipes.map((r) => ({
              solutes: r.solutes.reduce<Record<string, number>>(
                (acc, s) => ({ ...acc, [s.name]: s.value }),
                {},
              ),
              solvents: r.solvents.reduce<Record<string, number>>(
                (acc, s) => ({ ...acc, [s.name]: s.value }),
                {},
              ),
            }))
          : undefined,
      recipe_mol_ratio:
        recipeType === RecipeType.MolarRatio
          ? molarRatioRecipes.map((r) =>
              r.items.reduce<Record<string, number>>(
                (acc, item) => ({ ...acc, [item.name]: item.value }),
                {},
              ),
            )
          : undefined,
      recipe_mol_percent:
        recipeType === RecipeType.MolarFraction
          ? molarFractionRecipes.map((r) =>
              r.items.reduce<Record<string, number>>(
                (acc, item) => ({ ...acc, [item.name]: item.value }),
                {},
              ),
            )
          : undefined,
      recipe_csv: recipeCsv,
      temperature,
      conductivity,
      coulomb_efficiency: coulombEfficiency,
    }

    const taskId = await submit({ input, files: files.length > 0 ? files : undefined })
    // Always show dialog, even if taskId is null (button will be disabled)
    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
  }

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
      onSubmit={handleSubmit}
    >
      <div className="space-y-6">
        {/* ================================================================ */}
        {/*  Row 1 — Recipe Configuration (配方输入)                        */}
        {/* ================================================================ */}
        <WorkbenchSection title={t('recipeConfig')}>
          <div className="space-y-5">
            {/* Recipe Type */}
            <div className="space-y-2">
              <Label className="text-sm text-slate-500">{t('recipeRepType')}</Label>
              <RadioGroup
                value={recipeType}
                onValueChange={(val) => setRecipeType(val as RecipeTypeValue)}
                className="flex flex-wrap gap-4"
              >
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={RecipeType.SolventStrengthKg} />
                  <span>{t('solventStrength')}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={RecipeType.MolarRatio} />
                  <span>{t('molarRatio')}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={RecipeType.MolarFraction} />
                  <span>{t('molarFraction')}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={RecipeType.UploadFile} />
                  <span>{t('customUpload')}</span>
                </label>
              </RadioGroup>
            </div>

            {/* ---- Non-Upload Recipe Configuration ---- */}
            {recipeType !== RecipeType.UploadFile ? (
              <>
                {/* Default Recipe Components */}
                <div className="space-y-3">
                  <Label className="text-sm text-slate-500">
                    {t('defaultRecipe')} <span className="text-red-500">*</span>
                  </Label>

                  {recipeType === RecipeType.SolventStrengthKg && (
                    <div className="grid gap-4 lg:grid-cols-2">
                      {/* Ions (Solute) */}
                      <ComponentEditor
                        title={t('soluteIons')}
                        items={ions}
                        presetList={PreparedIonList}
                        disabled={solventRecipes.length > 0}
                        onAdd={addIon}
                        onRemove={removeIon}
                        onChange={(key, field, value) =>
                          setIons((prev) =>
                            prev.map((i) => (i.key === key ? { ...i, [field]: value } : i)),
                          )
                        }
                        error={fieldErrors.ions}
                      />

                      {/* Molecules (Solvent) */}
                      <ComponentEditor
                        title={t('solventMolecules')}
                        items={molecules}
                        presetList={PreparedMoleculeList}
                        disabled={solventRecipes.length > 0}
                        onAdd={addMolecule}
                        onRemove={removeMolecule}
                        onChange={(key, field, value) =>
                          setMolecules((prev) =>
                            prev.map((m) => (m.key === key ? { ...m, [field]: value } : m)),
                          )
                        }
                        error={fieldErrors.molecules}
                      />
                    </div>
                  )}

                  {recipeType === RecipeType.MolarRatio && (
                    <ComponentEditor
                      title={t('components')}
                      items={molarRatioHetatms}
                      presetList={[...PreparedIonList, ...PreparedMoleculeList]}
                      disabled={molarRatioRecipes.length > 0}
                      onAdd={addMolarRatioHetatm}
                      onRemove={removeMolarRatioHetatm}
                      onChange={(key, field, value) =>
                        setMolarRatioHetatms((prev) =>
                          prev.map((h) => (h.key === key ? { ...h, [field]: value } : h)),
                        )
                      }
                      error={fieldErrors.hetatms}
                    />
                  )}

                  {recipeType === RecipeType.MolarFraction && (
                    <ComponentEditor
                      title={t('components')}
                      items={molarFractionHetatms}
                      presetList={[...PreparedIonList, ...PreparedMoleculeList]}
                      disabled={molarFractionRecipes.length > 0}
                      onAdd={addMolarFractionHetatm}
                      onRemove={removeMolarFractionHetatm}
                      onChange={(key, field, value) =>
                        setMolarFractionHetatms((prev) =>
                          prev.map((h) => (h.key === key ? { ...h, [field]: value } : h)),
                        )
                      }
                      error={fieldErrors.hetatms}
                    />
                  )}
                </div>

                {/* Recipe List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm text-slate-500">{t('recipeList')}</Label>
                    <div className="flex items-center gap-2">
                      {currentRecipeCount > 0 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-red-500 hover:text-red-600"
                          onClick={deleteAllRecipes}
                        >
                          {t('deleteAll')}
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={addRecipe}
                      >
                        <Plus className="mr-1 h-3 w-3" />
                        {t('addRecipe')}
                      </Button>
                    </div>
                  </div>

                  {fieldErrors.recipes && <p className="text-xs text-red-600">{fieldErrors.recipes}</p>}
                  {fieldErrors.recipeValues && <p className="text-xs text-red-600">{fieldErrors.recipeValues}</p>}

                  {/* SolventStrengthKg recipes */}
                  {recipeType === RecipeType.SolventStrengthKg && solventRecipes.length > 0 && (
                    <div className="grid gap-3 xl:grid-cols-2">
                      {solventRecipes.map((recipe, rIdx) => (
                        <div key={recipe.key} className="space-y-2 rounded-lg border border-slate-200/80 bg-white p-3">
                          <div className="flex items-center justify-between">
                            <span className="text-sm text-slate-500">{t('recipe', { index: rIdx + 1 })}</span>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-6 text-xs text-red-500"
                              onClick={() => setSolventRecipes((prev) => prev.filter((_, i) => i !== rIdx))}
                            >
                              {t('delete')}
                            </Button>
                          </div>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {/* Solute (mol/kg) */}
                            <div className="space-y-1.5">
                              <span className="text-xs font-medium text-slate-600">{t('soluteMolKg')}</span>
                              {recipe.solutes.map((s, sIdx) => (
                                <div key={s.name} className="flex items-center gap-2">
                                  <span className="w-12 text-xs text-slate-700">{s.name}</span>
                                  <Input
                                    type="number"
                                    step={0.01}
                                    value={s.value}
                                    onChange={(e) => {
                                      const val = Number(e.target.value)
                                      setSolventRecipes((prev) =>
                                        prev.map((r, ri) =>
                                          ri !== rIdx
                                            ? r
                                            : {
                                                ...r,
                                                solutes: r.solutes.map((item, si) =>
                                                  si !== sIdx ? item : { ...item, value: val },
                                                ),
                                              },
                                        ),
                                      )
                                    }}
                                    className="h-7 w-20 rounded-md text-xs"
                                  />
                                </div>
                              ))}
                            </div>
                            {/* Solvent Mass Ratio */}
                            <div className="space-y-1.5">
                              <span className="text-xs font-medium text-slate-600">{t('solventMassRatio')}</span>
                              {recipe.solvents.map((s, sIdx) => (
                                <div key={s.name} className="flex items-center gap-2">
                                  <span className="w-12 text-xs text-slate-700">{s.name}</span>
                                  <Input
                                    type="number"
                                    step={0.01}
                                    value={s.value}
                                    onChange={(e) => {
                                      const val = Number(e.target.value)
                                      setSolventRecipes((prev) =>
                                        prev.map((r, ri) =>
                                          ri !== rIdx
                                            ? r
                                            : {
                                                ...r,
                                                solvents: r.solvents.map((item, si) =>
                                                  si !== sIdx ? item : { ...item, value: val },
                                                ),
                                              },
                                        ),
                                      )
                                    }}
                                    className="h-7 w-20 rounded-md text-xs"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* MolarRatio recipes */}
                  {recipeType === RecipeType.MolarRatio && molarRatioRecipes.length > 0 && (
                    <div className="grid gap-3 xl:grid-cols-2">
                      {molarRatioRecipes.map((recipe, rIdx) => (
                        <FlatRecipeCard
                          key={recipe.key}
                          index={rIdx}
                          recipe={recipe}
                          onDelete={() => setMolarRatioRecipes((prev) => prev.filter((_, i) => i !== rIdx))}
                          onValueChange={(iIdx, val) => {
                            setMolarRatioRecipes((prev) =>
                              prev.map((r, ri) =>
                                ri !== rIdx
                                  ? r
                                  : {
                                      ...r,
                                      items: r.items.map((it, ii) => (ii !== iIdx ? it : { ...it, value: val })),
                                    },
                              ),
                            )
                          }}
                        />
                      ))}
                    </div>
                  )}

                  {/* MolarFraction recipes */}
                  {recipeType === RecipeType.MolarFraction && molarFractionRecipes.length > 0 && (
                    <div className="grid gap-3 xl:grid-cols-2">
                      {molarFractionRecipes.map((recipe, rIdx) => (
                        <FlatRecipeCard
                          key={recipe.key}
                          index={rIdx}
                          recipe={recipe}
                          onDelete={() =>
                            setMolarFractionRecipes((prev) => prev.filter((_, i) => i !== rIdx))
                          }
                          onValueChange={(iIdx, val) => {
                            setMolarFractionRecipes((prev) =>
                              prev.map((r, ri) =>
                                ri !== rIdx
                                  ? r
                                  : {
                                      ...r,
                                      items: r.items.map((it, ii) => (ii !== iIdx ? it : { ...it, value: val })),
                                    },
                              ),
                            )
                          }}
                          step={recipeType === RecipeType.MolarFraction ? 0.01 : 1}
                        />
                      ))}
                    </div>
                  )}

                  {currentRecipeCount === 0 && (
                    <p className="text-xs text-slate-400">
                      {t('noRecipes')}
                    </p>
                  )}
                </div>
              </>
            ) : (
              /* ---- Upload Recipe CSV ---- */
              <div className="space-y-3">
                <Label className="text-sm text-slate-500">
                  {t('uploadFormFile')} <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center gap-3">
                  <label className="cursor-pointer">
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-md"
                      onClick={() => {
                        const el = document.getElementById('recipe-csv-upload') as HTMLInputElement | null
                        el?.click()
                      }}
                    >
                      {t('chooseCsvFile')}
                    </Button>
                    <input
                      id="recipe-csv-upload"
                      type="file"
                      accept=".csv"
                      className="hidden"
                      onChange={handleUploadRecipeCsv}
                    />
                  </label>
                  {recipeCsvFile ? (
                    <div className="flex items-center gap-2 text-sm text-slate-700">
                      <span>{recipeCsvFile.name}</span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => setRecipeCsvFile(null)}
                      >
                        <X className="h-3.5 w-3.5 text-slate-400" />
                      </Button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">{t('noFileSelected')}</span>
                  )}
                </div>
                {fieldErrors.recipeCsv && <p className="text-xs text-red-600">{fieldErrors.recipeCsv}</p>}
              </div>
            )}
          </div>
        </WorkbenchSection>

        {/* ================================================================ */}
        {/*  Row 2 — Task Configuration (任务配置)                          */}
        {/* ================================================================ */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              {ts('taskConfig')}
            </span>
          }
        >
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-800">{t('paramSettings')}</h4>
              <Label className="text-sm text-slate-500">
                {t('temperature')} <span className="text-red-500">*</span>
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  step={0.01}
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="h-10 w-48 rounded-lg border-slate-300/90 bg-white"
                />
                <span className="text-sm text-slate-500">℃</span>
              </div>
              {fieldErrors.temperature && <p className="text-xs text-red-600">{fieldErrors.temperature}</p>}
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-slate-800">{t('properties')}</h4>
              <div className="space-y-3 pt-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={conductivity} disabled />
                  <span className="text-slate-500">{t('conductivity')}</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={coulombEfficiency}
                    onCheckedChange={(checked) => setCoulombEfficiency(Boolean(checked))}
                  />
                  <span>{t('coulombicEfficiency')}</span>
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

/* ------------------------------------------------------------------ */
/*  Small helper components                                           */
/* ------------------------------------------------------------------ */

/** Reusable component editor for ions/molecules/hetatms */
function ComponentEditor({
  title,
  items,
  presetList,
  disabled,
  onAdd,
  onRemove,
  onChange,
  error,
}: {
  title: string
  items: RecipeComponent[]
  presetList: Array<{ name: string; SMILES: string }>
  disabled: boolean
  onAdd: (preset?: { name: string; SMILES: string }) => void
  onRemove: (key: string) => void
  onChange: (key: string, field: 'name' | 'SMILES', value: string) => void
  error?: string
}) {
  const t = useTranslations('panelFormProp')
  return (
    <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-700">{title}</span>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="h-7 rounded-md text-xs" disabled={disabled}>
              <Plus className="mr-1 h-3 w-3" />
              {t('add')}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-60 overflow-auto">
            {presetList
              .filter((p) => !items.some((i) => i.name === p.name))
              .map((p) => (
                <DropdownMenuItem key={p.name} onClick={() => onAdd(p)}>
                  {p.name}
                </DropdownMenuItem>
              ))}
            <DropdownMenuItem onClick={() => onAdd()}>{t('custom')}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {items.map((item) => (
        <div key={item.key} className="flex items-center gap-2">
          <Input
            value={item.name}
            onChange={(e) => onChange(item.key, 'name', e.target.value)}
            className="h-8 w-20 rounded-md text-xs"
            placeholder={t('namePlaceholder')}
            disabled={disabled}
          />
          <Input
            value={item.SMILES}
            onChange={(e) => onChange(item.key, 'SMILES', e.target.value)}
            className="h-8 flex-1 rounded-md font-mono text-xs"
            placeholder={t('smilesPlaceholder')}
            disabled={disabled}
          />
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 shrink-0"
            onClick={() => onRemove(item.key)}
            disabled={disabled}
          >
            <X className="h-3.5 w-3.5 text-slate-400" />
          </Button>
        </div>
      ))}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  )
}

/** Reusable flat recipe card (MolarRatio / MolarFraction) */
function FlatRecipeCard({
  index,
  recipe,
  onDelete,
  onValueChange,
  step = 1,
}: {
  index: number
  recipe: FlatRecipe
  onDelete: () => void
  onValueChange: (itemIndex: number, value: number) => void
  step?: number
}) {
  const t = useTranslations('panelFormProp')
  return (
    <div className="space-y-2 rounded-lg border border-slate-200/80 bg-white p-3">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{t('recipe', { index: index + 1 })}</span>
        <Button variant="ghost" size="sm" className="h-6 text-xs text-red-500" onClick={onDelete}>
          {t('delete')}
        </Button>
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <span className="w-12">{t('colName')}</span>
          <span className="flex-1">{t('colSmiles')}</span>
          <span className="w-20">{t('colValue')}</span>
        </div>
        {recipe.items.map((item, iIdx) => (
          <div key={item.name} className="flex items-center gap-2">
            <span className="w-12 text-xs text-slate-700">{item.name}</span>
            <span className="flex-1 truncate font-mono text-xs text-slate-500">{item.SMILES}</span>
            <Input
              type="number"
              step={step}
              value={item.value}
              onChange={(e) => onValueChange(iIdx, Number(e.target.value))}
              className="h-7 w-20 rounded-md text-xs"
            />
          </div>
        ))}
      </div>
    </div>
  )
}
