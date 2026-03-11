'use client'

import { useCallback, useMemo, useState } from 'react'
import { ChevronDown, Info, Plus, Settings, Trash2, X } from 'lucide-react'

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

import { TaskSuccessDialog } from '../components/task-success-dialog'
import { UniElfPanelShell } from '../components/panel-shell'
import { WorkbenchSection } from '../components/workbench'
import { useUniElfSubmission } from '../hooks/use-uni-elf-submission'

/* ------------------------------------------------------------------ */
/*  Constants (ported from dp-bohrium-web MDInitialValues/MDPage)      */
/* ------------------------------------------------------------------ */

const RecipeType = {
  SolventStrength: 'solvent_strength',
  MolecularNum: 'molecular_num',
} as const
type RecipeTypeValue = (typeof RecipeType)[keyof typeof RecipeType]

const PresetStepsType = {
  Product: 'product',
  Custom: 'custom',
} as const
type PresetStepsTypeValue = (typeof PresetStepsType)[keyof typeof PresetStepsType]

const RedoxType = {
  MdAssist: 'mdAssistRedox',
  Cluster: 'clusterRedox',
  Fragments: 'fragmentRedox',
} as const
type RedoxTypeValue = (typeof RedoxType)[keyof typeof RedoxType]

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

/** SolventStrength recipe: { solutes: [{name, SMILES, value}], solvents: [{name, SMILES, value}] } */
interface SolventRecipe {
  key: string
  solutes: Array<{ name: string; SMILES: string; value: number }>
  solvents: Array<{ name: string; SMILES: string; value: number }>
}

/** MolecularNum recipe: array of [{name, SMILES, value}] */
interface MolecularRecipe {
  key: string
  items: Array<{ name: string; SMILES: string; value: number }>
}

interface BindingEnergyFragment {
  name: string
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

export function ElectrolyteSimulationPanel() {
  const { projects, projectId, setProjectId, isLoading, error, submitLoading, submit } = useUniElfSubmission({
    moduleId: '1.4',
    successTitle: 'Task submitted',
    successDescription: 'Electrolyte simulation has been queued.',
  })

  /* ================================================================ */
  /*  Recipe state (Row 1 — 配方输入)                                 */
  /* ================================================================ */

  const [recipeType, setRecipeType] = useState<RecipeTypeValue>(RecipeType.SolventStrength)

  // SolventStrength mode: separate ions & molecules
  const [ions, setIons] = useState<RecipeComponent[]>([
    { key: guid(), name: 'Li', SMILES: '[Li+]' },
    { key: guid(), name: 'PF6', SMILES: 'F[P-](F)(F)(F)(F)F' },
  ])
  const [molecules, setMolecules] = useState<RecipeComponent[]>([
    { key: guid(), name: 'EC', SMILES: 'C1COC(=O)O1' },
    { key: guid(), name: 'EMC', SMILES: 'CCOC(=O)OC' },
  ])

  // MolecularNum mode: single hetatm list
  const [hetatms, setHetatms] = useState<RecipeComponent[]>([
    { key: guid(), name: 'Li', SMILES: '[Li+]' },
    { key: guid(), name: 'PF6', SMILES: 'F[P-](F)(F)(F)(F)F' },
    { key: guid(), name: 'EC', SMILES: 'C1COC(=O)O1' },
    { key: guid(), name: 'EMC', SMILES: 'CCOC(=O)OC' },
  ])

  // Recipes
  const [solventRecipes, setSolventRecipes] = useState<SolventRecipe[]>([])
  const [molecularRecipes, setMolecularRecipes] = useState<MolecularRecipe[]>([])

  /** The matter list for property selections */
  const matterList = useMemo(() => {
    if (recipeType === RecipeType.MolecularNum) return hetatms
    return [...ions, ...molecules]
  }, [recipeType, ions, molecules, hetatms])

  /* ================================================================ */
  /*  Task config state (Row 2 — 任务配置)                            */
  /* ================================================================ */

  // Parameter settings
  const [temperature, setTemperature] = useState<number>(300)
  const [presetStepsType, setPresetStepsType] = useState<PresetStepsTypeValue>(PresetStepsType.Product)

  // Properties
  const [conductivityCalc, setConductivityCalc] = useState(true)
  const [conductivityMethods, setConductivityMethods] = useState<string[]>(['conductivity_nernst_einstein'])
  const [calcStructureBriefing, setCalcStructureBriefing] = useState(false)
  const [diffusion, setDiffusion] = useState(false)
  const [diffusionSel, setDiffusionSel] = useState<string[]>([])
  const [rdf, setRdf] = useState(false)
  const [rdfRef, setRdfRef] = useState<string>('')
  const [rdfSel, setRdfSel] = useState<string[]>([])
  const [redox, setRedox] = useState(false)
  const [redoxType, setRedoxType] = useState<RedoxTypeValue>(RedoxType.MdAssist)
  // mdAssistRedox sub-fields
  const [mdAssistRedoxSel, setMdAssistRedoxSel] = useState<string>('')
  const [mdAssistScreenNum, setMdAssistScreenNum] = useState<number>(3)
  // clusterRedox sub-fields
  const [clusterRedoxSel, setClusterRedoxSel] = useState<string[]>([])
  const [clusterCutoff, setClusterCutoff] = useState<number>(0.26)
  // fragmentRedox sub-fields
  const [fragmentRedoxSel, setFragmentRedoxSel] = useState<string>('')
  const [fragmentSurroundingList, setFragmentSurroundingList] = useState<string[]>([])
  const [fragmentCutoff, setFragmentCutoff] = useState<number>(0.26)
  // binding energy
  const [bindingEnergyCalc, setBindingEnergyCalc] = useState(false)
  const [bindingEnergyFragmentDict, setBindingEnergyFragmentDict] = useState<BindingEnergyFragment[]>([])
  const [bindingEnergyFragmentCutoff, setBindingEnergyFragmentCutoff] = useState<number>(0.28)
  // desolvation energy
  const [desolvationEnergyCalc, setDesolvationEnergyCalc] = useState(false)
  const [desolvationEnergyFragmentList, setDesolvationEnergyFragmentList] = useState<string[]>([])
  const [desolvationEnergyFragmentCutoff, setDesolvationEnergyFragmentCutoff] = useState<number>(0.26)
  // simple checkboxes
  const [calcViscosity, setCalcViscosity] = useState(false)
  const [calcDensity, setCalcDensity] = useState(false)
  const [calcSolvation, setCalcSolvation] = useState(false)
  // solvation sub-fields
  const [solvationCenterCation, setSolvationCenterCation] = useState<string[]>([])
  const [solvationAnion, setSolvationAnion] = useState<string[]>([])
  const [solvationSolvent, setSolvationSolvent] = useState<string[]>([])
  const [calcIr, setCalcIr] = useState(false)
  const [calcDielectric, setCalcDielectric] = useState(false)
  // dielectric sub-fields
  const [dielectricCalcFDC, setDielectricCalcFDC] = useState(false)
  const [dielectricCalcEH, setDielectricCalcEH] = useState(false)
  const [calcResidenceTime, setCalcResidenceTime] = useState(false)
  // residence time sub-fields
  const [residenceTimeRefResnames, setResidenceTimeRefResnames] = useState<string[]>([])
  const [residenceTimeSelResnames, setResidenceTimeSelResnames] = useState<string[]>([])
  const [residenceTimeMinA, setResidenceTimeMinA] = useState<number>(0)
  const [residenceTimeCutoffA, setResidenceTimeCutoffA] = useState<number>(0)
  const [residenceTimeMode, setResidenceTimeMode] = useState<string>('')
  const [residenceTimeGapThreshold, setResidenceTimeGapThreshold] = useState<number>(0)
  const [residenceTimeCorrelationDepth, setResidenceTimeCorrelationDepth] = useState<number>(1)

  /* ---- validation state ---- */
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [fieldWarnings, setFieldWarnings] = useState<Record<string, string>>({})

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

  const addHetatm = (preset?: { name: string; SMILES: string }) => {
    const item = preset ?? { name: nextCustomName(), SMILES: '' }
    setHetatms((prev) => [...prev, { key: guid(), ...item }])
  }

  const removeHetatm = (key: string) => {
    setHetatms((prev) => prev.filter((i) => i.key !== key))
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

  const addMolecularRecipe = () => {
    setMolecularRecipes((prev) => [
      ...prev,
      {
        key: guid(),
        items: hetatms.map((h) => ({ name: h.name, SMILES: h.SMILES, value: 40 })),
      },
    ])
  }

  /* ================================================================ */
  /*  Validation & Submit                                             */
  /* ================================================================ */

  const validate = (): boolean => {
    const errs: Record<string, string> = {}
    const warns: Record<string, string> = {}

    if (temperature <= 0) {
      errs.temperature = 'The simulated temperature must be greater than 0'
    }
    if (temperature > 350) {
      warns.temperature = 'Temperature is too high.'
    }

    // At least one property must be selected
    const anyProperty = [
      conductivityCalc,
      calcStructureBriefing,
      diffusion,
      rdf,
      redox,
      bindingEnergyCalc,
      desolvationEnergyCalc,
      calcDensity,
      calcViscosity,
      calcSolvation,
      calcIr,
      calcDielectric,
      calcResidenceTime,
    ].some(Boolean)

    if (!anyProperty) {
      errs.properties = 'Please select at least one property'
    }

    // Recipe validation
    if (recipeType === RecipeType.SolventStrength) {
      if (ions.length === 0) errs.ions = 'Solute cannot be empty'
      if (molecules.length === 0) errs.molecules = 'Solvent cannot be empty'
    } else {
      if (hetatms.length === 0) errs.hetatms = 'Components cannot be empty'
    }

    // AGG-SSIP-CIP overlap validation
    if (calcSolvation) {
      if (solvationCationError) errs.solvationCation = solvationCationError
      if (solvationAnionError) errs.solvationAnion = solvationAnionError
      if (solvationSolventError) errs.solvationSolvent = solvationSolventError
    }

    setFieldErrors(errs)
    setFieldWarnings(warns)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    // Build SMILES dictionary
    const cmmSolventsDefault = matterList.reduce<Record<string, string>>(
      (acc, item) => ({ ...acc, [item.name]: item.SMILES }),
      {},
    )

    // Build recipe list
    let cmmRecipeList: unknown[]
    let molecularTypeNumber: unknown[]
    if (recipeType === RecipeType.SolventStrength) {
      cmmRecipeList = solventRecipes.map((r) => ({
        solutes: r.solutes.reduce<Record<string, number>>((acc, s) => ({ ...acc, [s.name]: s.value }), {}),
        solvents: r.solvents.reduce<Record<string, number>>((acc, s) => ({ ...acc, [s.name]: s.value }), {}),
      }))
      molecularTypeNumber = [{ FSI: 20, EC: 20, DME: 20 }]
    } else {
      cmmRecipeList = [{ solutes: { LI: 10, PF6: 10 }, solvents: { EC: 50, DMC: 50 } }]
      molecularTypeNumber = molecularRecipes.map((r) =>
        r.items.reduce<Record<string, number>>((acc, item) => ({ ...acc, [item.name]: item.value }), {}),
      )
    }

    // Build redox payload
    let redoxPayload: Record<string, unknown> = {}
    if (redox) {
      if (redoxType === RedoxType.MdAssist) {
        redoxPayload = {
          redox_sel: mdAssistRedoxSel,
          screen_num: mdAssistScreenNum,
        }
      } else if (redoxType === RedoxType.Cluster) {
        redoxPayload = {
          redox_sel_cluster: clusterRedoxSel.map((name) => ({ name })),
          cutoff_cluster: clusterCutoff,
        }
      } else if (redoxType === RedoxType.Fragments) {
        redoxPayload = {
          redox_sel_fragment: fragmentRedoxSel ? [fragmentRedoxSel] : undefined,
          filter_resname_list: fragmentSurroundingList.map((name) => ({ name })),
          cutoff_fragment: fragmentCutoff,
        }
      }
    }

    // Build binding energy fragment dict
    const beFragmentDict = bindingEnergyFragmentDict.reduce<Record<string, number>>(
      (acc, item) => ({
        ...acc,
        [item.name]:
          bindingEnergyFragmentDict.length < 2
            ? 1
            : bindingEnergyFragmentDict[0].name === bindingEnergyFragmentDict[1].name
              ? 2
              : 1,
      }),
      {},
    )

    const input: Record<string, unknown> = {
      force_field_type: 'gaff',
      preset_mdsteps_type: presetStepsType,
      recipe_type: recipeType,
      molecular_type_number: molecularTypeNumber,
      cmm_solvents_default: cmmSolventsDefault,
      cmm_solutes_default: {},
      cmm_recipe_list: cmmRecipeList,
      temperature,
      rdf,
      rdf_sel: rdfSel,
      rdf_ref: rdfRef,
      conductivity_calc: conductivityCalc,
      conductivity_nernst_einstein: conductivityMethods.includes('conductivity_nernst_einstein'),
      conductivity_charge_diffusion: conductivityMethods.includes('conductivity_charge_diffusion'),
      conductivity_cross_diffusion: conductivityMethods.includes('conductivity_cross_diffusion'),
      calc_structure_briefing: calcStructureBriefing,
      diffusion,
      diffusion_sel: diffusionSel,
      binding_energy_calc: bindingEnergyCalc,
      binding_energy_fragment_dict: beFragmentDict,
      binding_energy_fragment_cutoff: bindingEnergyFragmentCutoff,
      md_assist_molredox: redox && redoxType === RedoxType.MdAssist,
      cluster_redox: redox && redoxType === RedoxType.Cluster,
      fragment_redox: redox && redoxType === RedoxType.Fragments,
      ...(redox ? redoxPayload : {}),
      desolvation_energy_calc: desolvationEnergyCalc,
      desolvation_energy_fragment_list: desolvationEnergyFragmentList,
      desolvation_energy_fragment_cutoff: desolvationEnergyFragmentCutoff,
      properties: {
        viscosity: {
          calc: calcViscosity,
        },
        density: {
          calc: calcDensity,
          gen_data_for_pretrain: true,
        },
        ir: {
          calc: calcIr,
          md_step: 'ir',
          gen_data_for_pretrain: true,
        },
        solvation: {
          calc: calcSolvation,
          center_cation_resnames: solvationCenterCation,
          anion_resnames: solvationAnion,
          solvent_resnames: solvationSolvent,
          gen_data_for_pretrain: true,
        },
        kappa: {
          calc: calcDielectric,
          calc_FDC: dielectricCalcFDC,
          calc_EH: dielectricCalcEH,
          calc_enhanced: false,
          convergence_analysis: false,
          convergence_threshold: 0.01,
          window_size: 100,
          gen_data_for_pretrain: true,
        },
        residence_time: {
          calc: calcResidenceTime,
          ref_resnames: residenceTimeRefResnames,
          sel_resnames: residenceTimeSelResnames,
          pairs: [],
          min_A: residenceTimeMinA,
          cutoff_A: residenceTimeCutoffA,
          mode: residenceTimeMode || 'continuous',
          gap_threshold_ps: residenceTimeGapThreshold,
          correlation_depth: residenceTimeCorrelationDepth,
          gen_data_for_pretrain: true,
          formulation_id: 0,
        },
      },
    }

    const taskId = await submit({ input })
    // Always show dialog, even if taskId is null (button will be disabled)
    setSubmittedTaskId(taskId)
    setSuccessDialogOpen(true)
  }

  /* ================================================================ */
  /*  Helpers: checkbox list toggles                                  */
  /* ================================================================ */

  const toggleConductivityMethod = (method: string, checked: boolean) => {
    setConductivityMethods((prev) => (checked ? [...prev, method] : prev.filter((m) => m !== method)))
  }

  const toggleDiffusionSel = (name: string, checked: boolean) => {
    setDiffusionSel((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleRdfSel = (name: string, checked: boolean) => {
    setRdfSel((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleClusterRedoxSel = (name: string, checked: boolean) => {
    setClusterRedoxSel((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleFragmentSurrounding = (name: string, checked: boolean) => {
    setFragmentSurroundingList((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleDesolvationFragment = (name: string, checked: boolean) => {
    setDesolvationEnergyFragmentList((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleSolvationCenterCation = (name: string, checked: boolean) => {
    setSolvationCenterCation((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleSolvationAnion = (name: string, checked: boolean) => {
    setSolvationAnion((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  const toggleSolvationSolvent = (name: string, checked: boolean) => {
    setSolvationSolvent((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  /** 检查 AGG-SSIP-CIP 三组选择是否有重叠 */
  const checkSolvationOverlap = useCallback(
    (group: 'cation' | 'anion' | 'solvent', current: string[]): string | null => {
      if (current.length === 0) return null
      const others: string[][] = []
      if (group !== 'cation') others.push(solvationCenterCation)
      if (group !== 'anion') others.push(solvationAnion)
      if (group !== 'solvent') others.push(solvationSolvent)
      const otherSet = new Set(others.flat())
      const hasOverlap = current.some((v) => otherSet.has(v))
      return hasOverlap ? 'Selections cannot overlap — each component can only appear in one of Center Cation, Anion, or Solvent Molecule.' : null
    },
    [solvationCenterCation, solvationAnion, solvationSolvent],
  )

  const solvationCationError = checkSolvationOverlap('cation', solvationCenterCation)
  const solvationAnionError = checkSolvationOverlap('anion', solvationAnion)
  const solvationSolventError = checkSolvationOverlap('solvent', solvationSolvent)

  const toggleResidenceTimeSelResnames = (name: string, checked: boolean) => {
    setResidenceTimeSelResnames((prev) => (checked ? [...prev, name] : prev.filter((n) => n !== name)))
  }

  /* ================================================================ */
  /*  Render                                                          */
  /* ================================================================ */

  return (
    <UniElfPanelShell
      title="Electrolyte Property Simulation"
      description="Configure electrolyte recipes, simulation parameters, and analysis options to launch the MD-based electrolyte property simulation workflow."
      projectId={projectId}
      projects={projects}
      projectLoading={isLoading}
      projectError={error}
      onProjectChange={setProjectId}
      submitLabel="Submit Task"
      submitLoading={submitLoading}
      onSubmit={handleSubmit}
      summary={
        fieldWarnings.temperature ? (
          <p className="text-xs leading-5 text-amber-600">{fieldWarnings.temperature}</p>
        ) : (
          <p className="text-xs leading-5 text-muted-foreground">Optimized for the common MD submission path.</p>
        )
      }
    >
      <div className="space-y-6">
        {/* ================================================================ */}
        {/*  Row 1 — Recipe Configuration (配方输入)                        */}
        {/* ================================================================ */}
        <WorkbenchSection title="Recipe Configuration">
          <div className="space-y-5">
            {/* Recipe Type */}
            <div className="space-y-2">
              <Label className="text-sm text-slate-500">Recipe Representation Type</Label>
              <RadioGroup
                value={recipeType}
                onValueChange={(val) => setRecipeType(val as RecipeTypeValue)}
                className="flex flex-wrap gap-4"
              >
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={RecipeType.SolventStrength} />
                  <span>Solute/Solvent Mass Ratio</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <RadioGroupItem value={RecipeType.MolecularNum} />
                  <span>Molecular Number</span>
                </label>
              </RadioGroup>
            </div>

            {/* Default Recipe Components */}
            <div className="space-y-3">
              <Label className="text-sm text-slate-500">
                Default Recipe <span className="text-red-500">*</span>
              </Label>

              {recipeType === RecipeType.SolventStrength ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {/* Ions (Solute) */}
                  <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">Solute (Ions)</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="h-7 rounded-md text-xs">
                            <Plus className="mr-1 h-3 w-3" />
                            Add
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="max-h-60 overflow-auto">
                          {PreparedIonList.filter((p) => !ions.some((i) => i.name === p.name)).map((p) => (
                            <DropdownMenuItem key={p.name} onClick={() => addIon(p)}>
                              {p.name}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuItem onClick={() => addIon()}>Custom...</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    {ions.map((ion) => (
                      <div key={ion.key} className="flex items-center gap-2">
                        <Input
                          value={ion.name}
                          onChange={(e) =>
                            setIons((prev) =>
                              prev.map((i) => (i.key === ion.key ? { ...i, name: e.target.value } : i)),
                            )
                          }
                          className="h-8 w-20 rounded-md text-xs"
                          placeholder="Name"
                        />
                        <Input
                          value={ion.SMILES}
                          onChange={(e) =>
                            setIons((prev) =>
                              prev.map((i) => (i.key === ion.key ? { ...i, SMILES: e.target.value } : i)),
                            )
                          }
                          className="h-8 flex-1 rounded-md font-mono text-xs"
                          placeholder="SMILES"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => removeIon(ion.key)}
                        >
                          <X className="h-3.5 w-3.5 text-slate-400" />
                        </Button>
                      </div>
                    ))}
                    {fieldErrors.ions && <p className="text-xs text-red-600">{fieldErrors.ions}</p>}
                  </div>

                  {/* Molecules (Solvent) */}
                  <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-slate-700">Solvent (Molecules)</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="outline" size="sm" className="h-7 rounded-md text-xs">
                            <Plus className="mr-1 h-3 w-3" />
                            Add
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="max-h-60 overflow-auto">
                          {PreparedMoleculeList.filter((p) => !molecules.some((m) => m.name === p.name)).map((p) => (
                            <DropdownMenuItem key={p.name} onClick={() => addMolecule(p)}>
                              {p.name}
                            </DropdownMenuItem>
                          ))}
                          <DropdownMenuItem onClick={() => addMolecule()}>Custom...</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                    {molecules.map((mol) => (
                      <div key={mol.key} className="flex items-center gap-2">
                        <Input
                          value={mol.name}
                          onChange={(e) =>
                            setMolecules((prev) =>
                              prev.map((m) => (m.key === mol.key ? { ...m, name: e.target.value } : m)),
                            )
                          }
                          className="h-8 w-20 rounded-md text-xs"
                          placeholder="Name"
                        />
                        <Input
                          value={mol.SMILES}
                          onChange={(e) =>
                            setMolecules((prev) =>
                              prev.map((m) => (m.key === mol.key ? { ...m, SMILES: e.target.value } : m)),
                            )
                          }
                          className="h-8 flex-1 rounded-md font-mono text-xs"
                          placeholder="SMILES"
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => removeMolecule(mol.key)}
                        >
                          <X className="h-3.5 w-3.5 text-slate-400" />
                        </Button>
                      </div>
                    ))}
                    {fieldErrors.molecules && <p className="text-xs text-red-600">{fieldErrors.molecules}</p>}
                  </div>
                </div>
              ) : (
                /* MolecularNum — single hetatms list */
                <div className="space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-700">Components</span>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-7 rounded-md text-xs">
                          <Plus className="mr-1 h-3 w-3" />
                          Add
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="max-h-60 overflow-auto">
                        {[...PreparedIonList, ...PreparedMoleculeList]
                          .filter((p) => !hetatms.some((h) => h.name === p.name))
                          .map((p) => (
                            <DropdownMenuItem key={p.name} onClick={() => addHetatm(p)}>
                              {p.name}
                            </DropdownMenuItem>
                          ))}
                        <DropdownMenuItem onClick={() => addHetatm()}>Custom...</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                  {hetatms.map((h) => (
                    <div key={h.key} className="flex items-center gap-2">
                      <Input
                        value={h.name}
                        onChange={(e) =>
                          setHetatms((prev) =>
                            prev.map((item) => (item.key === h.key ? { ...item, name: e.target.value } : item)),
                          )
                        }
                        className="h-8 w-20 rounded-md text-xs"
                        placeholder="Name"
                      />
                      <Input
                        value={h.SMILES}
                        onChange={(e) =>
                          setHetatms((prev) =>
                            prev.map((item) => (item.key === h.key ? { ...item, SMILES: e.target.value } : item)),
                          )
                        }
                        className="h-8 flex-1 rounded-md font-mono text-xs"
                        placeholder="SMILES"
                      />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 shrink-0"
                        onClick={() => removeHetatm(h.key)}
                      >
                        <X className="h-3.5 w-3.5 text-slate-400" />
                      </Button>
                    </div>
                  ))}
                  {fieldErrors.hetatms && <p className="text-xs text-red-600">{fieldErrors.hetatms}</p>}
                </div>
              )}
            </div>

            {/* Recipe List */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm text-slate-500">Recipe List</Label>
                <div className="flex items-center gap-2">
                  {((recipeType === RecipeType.SolventStrength && solventRecipes.length > 0) ||
                    (recipeType === RecipeType.MolecularNum && molecularRecipes.length > 0)) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-red-500 hover:text-red-600"
                      onClick={() => {
                        if (recipeType === RecipeType.SolventStrength) setSolventRecipes([])
                        else setMolecularRecipes([])
                      }}
                    >
                      Delete All
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      if (recipeType === RecipeType.SolventStrength) addSolventRecipe()
                      else addMolecularRecipe()
                    }}
                  >
                    <Plus className="mr-1 h-3 w-3" />
                    Add Recipe
                  </Button>
                </div>
              </div>

              {/* Solvent recipes */}
              {recipeType === RecipeType.SolventStrength && solventRecipes.length > 0 && (
                <div className="grid gap-3 xl:grid-cols-2">
                  {solventRecipes.map((recipe, rIdx) => (
                    <div key={recipe.key} className="space-y-2 rounded-lg border border-slate-200/80 bg-white p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500">Recipe {rIdx + 1}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs text-red-500"
                          onClick={() => setSolventRecipes((prev) => prev.filter((_, i) => i !== rIdx))}
                        >
                          Delete
                        </Button>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {/* Solutes */}
                        <div className="space-y-1.5">
                          <span className="text-xs font-medium text-slate-600">Concentration</span>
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
                        {/* Solvents */}
                        <div className="space-y-1.5">
                          <span className="text-xs font-medium text-slate-600">Solvent Mass Ratio</span>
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

              {/* Molecular recipes */}
              {recipeType === RecipeType.MolecularNum && molecularRecipes.length > 0 && (
                <div className="grid gap-3 xl:grid-cols-2">
                  {molecularRecipes.map((recipe, rIdx) => (
                    <div key={recipe.key} className="space-y-2 rounded-lg border border-slate-200/80 bg-white p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-500">Recipe {rIdx + 1}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 text-xs text-red-500"
                          onClick={() => setMolecularRecipes((prev) => prev.filter((_, i) => i !== rIdx))}
                        >
                          Delete
                        </Button>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="w-12">Name</span>
                          <span className="flex-1">SMILES</span>
                          <span className="w-20">Value</span>
                        </div>
                        {recipe.items.map((item, iIdx) => (
                          <div key={item.name} className="flex items-center gap-2">
                            <span className="w-12 text-xs text-slate-700">{item.name}</span>
                            <span className="flex-1 truncate font-mono text-xs text-slate-500">{item.SMILES}</span>
                            <Input
                              type="number"
                              step={1}
                              value={item.value}
                              onChange={(e) => {
                                const val = Number(e.target.value)
                                setMolecularRecipes((prev) =>
                                  prev.map((r, ri) =>
                                    ri !== rIdx
                                      ? r
                                      : {
                                          ...r,
                                          items: r.items.map((it, ii) =>
                                            ii !== iIdx ? it : { ...it, value: val },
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
                  ))}
                </div>
              )}

              {((recipeType === RecipeType.SolventStrength && solventRecipes.length === 0) ||
                (recipeType === RecipeType.MolecularNum && molecularRecipes.length === 0)) && (
                <p className="text-xs text-slate-400">No recipes configured. Click &quot;Add Recipe&quot; to add one.</p>
              )}
            </div>
          </div>
        </WorkbenchSection>

        {/* ================================================================ */}
        {/*  Row 2 — Task Configuration (任务配置)                          */}
        {/* ================================================================ */}
        <WorkbenchSection
          title={
            <span className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Task Configuration
            </span>
          }
        >
          <div className="grid gap-5 md:items-start md:grid-cols-[minmax(0,1fr)_360px]">
            <div className="space-y-4">
              <h4 className="text-sm font-semibold text-slate-800">Parameter Settings</h4>

              {/* Temperature */}
              <div className="space-y-2">
                <Label className="text-sm text-slate-500">
                  Simulate Temperature <span className="text-red-500">*</span>
                </Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    step={0.01}
                    value={temperature}
                    onChange={(e) => setTemperature(Number(e.target.value))}
                    className="h-10 w-48 rounded-lg border-slate-300/90 bg-white"
                  />
                  <span className="text-sm text-slate-500">K</span>
                </div>
                {fieldErrors.temperature && <p className="text-xs text-red-600">{fieldErrors.temperature}</p>}
                {fieldWarnings.temperature && <p className="text-xs text-amber-600">{fieldWarnings.temperature}</p>}
              </div>

              {/* Simulation Parameter Selection */}
              <div className="space-y-2">
                <Label className="text-sm text-slate-500">
                  Simulation Parameter Selection <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={presetStepsType}
                  onValueChange={(val) => setPresetStepsType(val as PresetStepsTypeValue)}
                >
                  <SelectTrigger className="h-10 w-60 rounded-lg border-slate-300/90 bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={PresetStepsType.Product}>Advanced</SelectItem>
                    <SelectItem value={PresetStepsType.Custom}>Custom</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Custom parameters (simplified as text inputs) */}
              {presetStepsType === PresetStepsType.Custom && (
                <div className="ml-4 space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4">
                  <p className="text-xs text-slate-500">
                    Custom simulation parameter upload is not available in this preview. Please use &quot;Advanced&quot; mode.
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 md:h-[220px] md:overflow-y-auto">
              <div className="space-y-4">
                <h4 className="text-sm font-semibold text-slate-800">Properties</h4>
                {fieldErrors.properties && <p className="text-xs text-red-600">{fieldErrors.properties}</p>}

                {/* Conductivity */}
                <div className="space-y-2">
                  <label className="flex cursor-pointer items-center gap-2 text-sm">
                    <Checkbox
                      checked={conductivityCalc}
                      onCheckedChange={(checked) => setConductivityCalc(Boolean(checked))}
                    />
                    <span>Conductivity</span>
                  </label>
                  {conductivityCalc && (
                    <div className="ml-6 space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                      <span className="text-xs text-slate-500">Calculation method:</span>
                      <div className="space-y-1.5">
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <Checkbox
                            checked={conductivityMethods.includes('conductivity_nernst_einstein')}
                            onCheckedChange={(checked) =>
                              toggleConductivityMethod('conductivity_nernst_einstein', Boolean(checked))
                            }
                          />
                          <span>Nernst Einstein</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <Checkbox
                            checked={conductivityMethods.includes('conductivity_charge_diffusion')}
                            onCheckedChange={(checked) =>
                              toggleConductivityMethod('conductivity_charge_diffusion', Boolean(checked))
                            }
                          />
                          <span>Charge Diffusion</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <Checkbox
                            checked={conductivityMethods.includes('conductivity_cross_diffusion')}
                            onCheckedChange={(checked) =>
                              toggleConductivityMethod('conductivity_cross_diffusion', Boolean(checked))
                            }
                          />
                          <span>Cross Diffusion</span>
                        </label>
                      </div>
                    </div>
                  )}
                </div>

              {/* Trajectory Display */}
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox
                  checked={calcStructureBriefing}
                  onCheckedChange={(checked) => setCalcStructureBriefing(Boolean(checked))}
                />
                <span>System Trajectory Evolution and Solvation Structure Display</span>
              </label>

              {/* Diffusion */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={diffusion}
                    onCheckedChange={(checked) => setDiffusion(Boolean(checked))}
                  />
                  <span>Diffusion Coefficient Calculation Selection</span>
                </label>
                {diffusion && (
                  <div className="ml-6 space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <MatterTooltipLabel
                      label="Select the molecule/ion type"
                      tooltip="Please select the type of molecule/ion for which you want to complete the Diffusion Coefficient calculation"
                    />
                    <div className="flex flex-wrap gap-3">
                      {matterList.map((m) => (
                        <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                          <Checkbox
                            checked={diffusionSel.includes(m.name)}
                            onCheckedChange={(checked) => toggleDiffusionSel(m.name, Boolean(checked))}
                          />
                          <span>{m.name}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* RDF */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={rdf} onCheckedChange={(checked) => setRdf(Boolean(checked))} />
                  <span>Radial Distribution Function (RDF) and Coordination Number Calculation</span>
                </label>
                {rdf && (
                  <div className="ml-6 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    {/* RDF reference center */}
                    <div className="space-y-1.5">
                      <MatterTooltipLabel
                        label="Radial distribution function reference center selection"
                        tooltip="Please select the molecule/ion type of the Radial Distribution Function reference center"
                      />
                      <Select value={rdfRef} onValueChange={setRdfRef}>
                        <SelectTrigger className="h-9 w-60 rounded-lg border-slate-300/90 bg-white text-xs">
                          <SelectValue placeholder="Please select" />
                        </SelectTrigger>
                        <SelectContent>
                          {matterList.map((m) => (
                            <SelectItem key={m.name} value={m.name}>
                              {m.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {/* RDF surrounding selection */}
                    <div className="space-y-1.5">
                      <MatterTooltipLabel
                        label="Particle selection around the radial distribution function"
                        tooltip="Please select the type of molecule/ion for which you want to count the radial distribution"
                      />
                      <div className="flex flex-wrap gap-3">
                        {matterList.map((m) => (
                          <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox
                              checked={rdfSel.includes(m.name)}
                              onCheckedChange={(checked) => toggleRdfSel(m.name, Boolean(checked))}
                            />
                            <span>{m.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Redox Properties */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox checked={redox} onCheckedChange={(checked) => setRedox(Boolean(checked))} />
                  <span>Redox Properties Calculations</span>
                </label>
                {redox && (
                  <div className="ml-6 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <RadioGroup
                      value={redoxType}
                      onValueChange={(val) => setRedoxType(val as RedoxTypeValue)}
                      className="space-y-3"
                    >
                      {/* MdAssist */}
                      <div className="space-y-2">
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <RadioGroupItem value={RedoxType.MdAssist} />
                          <span>Calculation of molecular/ion redox properties</span>
                          <InfoTooltip text="Through molecular dynamics sampling and quantitative calculations, the most stable geometric configurations are screened out to realize the calculation of the redox properties of multi-configuration molecules." />
                        </label>
                        {redoxType === RedoxType.MdAssist && (
                          <div className="ml-6 space-y-2 rounded-lg border border-slate-200/60 bg-white p-3">
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">Select the molecule/ion type</span>
                              <Select value={mdAssistRedoxSel} onValueChange={setMdAssistRedoxSel}>
                                <SelectTrigger className="h-9 w-60 rounded-lg border-slate-300/90 bg-white text-xs">
                                  <SelectValue placeholder="Please select" />
                                </SelectTrigger>
                                <SelectContent>
                                  {matterList.map((m) => (
                                    <SelectItem key={m.name} value={m.name}>
                                      {m.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">Number of molecules/ions</span>
                              <Input
                                type="number"
                                step={1}
                                min={1}
                                value={mdAssistScreenNum}
                                onChange={(e) => setMdAssistScreenNum(Number(e.target.value))}
                                className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Cluster */}
                      <div className="space-y-2">
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <RadioGroupItem value={RedoxType.Cluster} />
                          <span>Calculation of redox properties of solvated clusters</span>
                          <InfoTooltip text="Through molecular dynamics sampling, the electrolyte solvates the cluster structure and calculates the redox property distribution of the solvated cluster." />
                        </label>
                        {redoxType === RedoxType.Cluster && (
                          <div className="ml-6 space-y-2 rounded-lg border border-slate-200/60 bg-white p-3">
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">Cluster center molecule/ion type</span>
                              <div className="flex flex-wrap gap-3">
                                {matterList.map((m) => (
                                  <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                                    <Checkbox
                                      checked={clusterRedoxSel.includes(m.name)}
                                      onCheckedChange={(checked) =>
                                        toggleClusterRedoxSel(m.name, Boolean(checked))
                                      }
                                    />
                                    <span>{m.name}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">
                                Central atom — maximum distance between surrounding atoms
                              </span>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  step={0.01}
                                  min={0.01}
                                  value={clusterCutoff}
                                  onChange={(e) => setClusterCutoff(Number(e.target.value))}
                                  className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                                />
                                <span className="text-xs text-slate-500">nm</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Fragments */}
                      <div className="space-y-2">
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <RadioGroupItem value={RedoxType.Fragments} />
                          <span>Calculation of redox properties of electrolyte reaction fragments</span>
                          <InfoTooltip text="Sampling the electrolyte reaction fragments through molecular dynamics and calculating the redox property distribution of the reaction fragments" />
                        </label>
                        {redoxType === RedoxType.Fragments && (
                          <div className="ml-6 space-y-2 rounded-lg border border-slate-200/60 bg-white p-3">
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">
                                Reaction fragment center molecule/species type
                              </span>
                              <Select value={fragmentRedoxSel} onValueChange={setFragmentRedoxSel}>
                                <SelectTrigger className="h-9 w-60 rounded-lg border-slate-300/90 bg-white text-xs">
                                  <SelectValue placeholder="Please select" />
                                </SelectTrigger>
                                <SelectContent>
                                  {matterList.map((m) => (
                                    <SelectItem key={m.name} value={m.name}>
                                      {m.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">
                                Types of molecules/species surrounding the reaction fragment
                              </span>
                              <div className="flex flex-wrap gap-3">
                                {matterList.map((m) => (
                                  <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                                    <Checkbox
                                      checked={fragmentSurroundingList.includes(m.name)}
                                      onCheckedChange={(checked) =>
                                        toggleFragmentSurrounding(m.name, Boolean(checked))
                                      }
                                    />
                                    <span>{m.name}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <span className="text-xs text-slate-500">
                                Central atom — maximum distance between surrounding atoms
                              </span>
                              <div className="flex items-center gap-2">
                                <Input
                                  type="number"
                                  step={0.01}
                                  min={0.01}
                                  value={fragmentCutoff}
                                  onChange={(e) => setFragmentCutoff(Number(e.target.value))}
                                  className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                                />
                                <span className="text-xs text-slate-500">nm</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </RadioGroup>
                  </div>
                )}
              </div>

              {/* Binding Energy */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={bindingEnergyCalc}
                    onCheckedChange={(checked) => setBindingEnergyCalc(Boolean(checked))}
                  />
                  <span>Component Binding Energy Calculation</span>
                </label>
                {bindingEnergyCalc && (
                  <div className="ml-6 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="space-y-2">
                      <span className="text-xs text-slate-500">
                        Add components <span className="text-red-500">*</span>
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-between rounded-lg"
                            size="sm"
                            disabled={
                              matterList.length === 0 || bindingEnergyFragmentDict.length >= 2
                            }
                          >
                            Add Components
                            <ChevronDown className="h-4 w-4 opacity-50" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent className="max-h-60 overflow-auto">
                          {matterList.map((m) => (
                            <DropdownMenuItem
                              key={m.name}
                              onClick={() =>
                                setBindingEnergyFragmentDict((prev) => [...prev, { name: m.name }])
                              }
                            >
                              {m.name}
                            </DropdownMenuItem>
                          ))}
                        </DropdownMenuContent>
                      </DropdownMenu>
                      {bindingEnergyFragmentDict.length > 0 && (
                        <div className="space-y-1">
                          <span className="text-xs text-slate-500">Component name</span>
                          {bindingEnergyFragmentDict.map((item, idx) => (
                            <div key={`${item.name}-${idx}`} className="flex items-center gap-2">
                              <span className="flex-1 text-sm text-slate-700">{item.name}</span>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={() =>
                                  setBindingEnergyFragmentDict((prev) =>
                                    prev.filter((_, i) => i !== idx),
                                  )
                                }
                              >
                                <X className="h-3.5 w-3.5 text-slate-400" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Maximum spacing between components <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step={0.01}
                          min={0.01}
                          value={bindingEnergyFragmentCutoff}
                          onChange={(e) => setBindingEnergyFragmentCutoff(Number(e.target.value))}
                          className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                        />
                        <span className="text-xs text-slate-500">nm</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Desolvation Energy */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={desolvationEnergyCalc}
                    onCheckedChange={(checked) => setDesolvationEnergyCalc(Boolean(checked))}
                  />
                  <span>Desolvation Energy Calculation</span>
                </label>
                {desolvationEnergyCalc && (
                  <div className="ml-6 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="space-y-1.5">
                      <MatterTooltipLabel
                        label="Cluster center molecule/ion type"
                        tooltip="Sampling electrolyte solvation cluster structures through molecular dynamics to calculate desolvation energy."
                      />
                      <div className="flex flex-wrap gap-3">
                        {matterList.map((m) => (
                          <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox
                              checked={desolvationEnergyFragmentList.includes(m.name)}
                              onCheckedChange={(checked) =>
                                toggleDesolvationFragment(m.name, Boolean(checked))
                              }
                            />
                            <span>{m.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Central atom — maximum distance between surrounding atoms <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step={0.01}
                          min={0.01}
                          value={desolvationEnergyFragmentCutoff}
                          onChange={(e) => setDesolvationEnergyFragmentCutoff(Number(e.target.value))}
                          className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                        />
                        <span className="text-xs text-slate-500">nm</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Viscosity */}
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox
                  checked={calcViscosity}
                  onCheckedChange={(checked) => setCalcViscosity(Boolean(checked))}
                />
                <span>Viscosity Calculation</span>
              </label>

              {/* Density */}
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={calcDensity} onCheckedChange={(checked) => setCalcDensity(Boolean(checked))} />
                <span>Density Calculation</span>
              </label>

              {/* AGG-SSIP-CIP (Solvation) */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcSolvation}
                    onCheckedChange={(checked) => setCalcSolvation(Boolean(checked))}
                  />
                  <span>AGG-SSIP-CIP</span>
                </label>
                {calcSolvation && (
                  <div className="ml-6 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    {/* Center Cation */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Center Cation <span className="text-red-500">*</span>
                      </span>
                      <div className="flex flex-wrap gap-3">
                        {matterList.map((m) => (
                          <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox
                              checked={solvationCenterCation.includes(m.name)}
                              onCheckedChange={(checked) => toggleSolvationCenterCation(m.name, Boolean(checked))}
                            />
                            <span>{m.name}</span>
                          </label>
                        ))}
                      </div>
                      {solvationCationError && (
                        <p className="text-xs text-red-600">{solvationCationError}</p>
                      )}
                    </div>
                    {/* Anion */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Anion <span className="text-red-500">*</span>
                      </span>
                      <div className="flex flex-wrap gap-3">
                        {matterList.map((m) => (
                          <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox
                              checked={solvationAnion.includes(m.name)}
                              onCheckedChange={(checked) => toggleSolvationAnion(m.name, Boolean(checked))}
                            />
                            <span>{m.name}</span>
                          </label>
                        ))}
                      </div>
                      {solvationAnionError && (
                        <p className="text-xs text-red-600">{solvationAnionError}</p>
                      )}
                    </div>
                    {/* Solvent Molecule */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Solvent Molecule <span className="text-red-500">*</span>
                      </span>
                      <div className="flex flex-wrap gap-3">
                        {matterList.map((m) => (
                          <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox
                              checked={solvationSolvent.includes(m.name)}
                              onCheckedChange={(checked) => toggleSolvationSolvent(m.name, Boolean(checked))}
                            />
                            <span>{m.name}</span>
                          </label>
                        ))}
                      </div>
                      {solvationSolventError && (
                        <p className="text-xs text-red-600">{solvationSolventError}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* IR Spectroscopy */}
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                <Checkbox checked={calcIr} onCheckedChange={(checked) => setCalcIr(Boolean(checked))} />
                <span>Infrared Spectroscopy</span>
              </label>

              {/* Dielectric Constant */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcDielectric}
                    onCheckedChange={(checked) => setCalcDielectric(Boolean(checked))}
                  />
                  <span>Dielectric Constant</span>
                </label>
                {calcDielectric && (
                  <div className="ml-6 space-y-2 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs text-slate-500">
                        Dielectric Calculation Method <span className="text-red-500">*</span>
                      </span>
                      <InfoTooltip text="Choose the method for computing the dielectric constant." />
                    </div>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={dielectricCalcFDC}
                        onCheckedChange={(checked) => setDielectricCalcFDC(Boolean(checked))}
                      />
                      <span>Fluctuation-Dissipation (FDC)</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <Checkbox
                        checked={dielectricCalcEH}
                        onCheckedChange={(checked) => setDielectricCalcEH(Boolean(checked))}
                      />
                      <span>External-Hamiltonian (EH)</span>
                    </label>
                  </div>
                )}
              </div>

              {/* Residence Time */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={calcResidenceTime}
                    onCheckedChange={(checked) => setCalcResidenceTime(Boolean(checked))}
                  />
                  <span>Residence Time</span>
                </label>
                {calcResidenceTime && (
                  <div className="ml-6 space-y-3 rounded-lg border border-slate-200/80 bg-slate-50/60 p-3">
                    {/* Reference Center */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Reference Center <span className="text-red-500">*</span>
                      </span>
                      <Select
                        value={residenceTimeRefResnames.length > 0 ? residenceTimeRefResnames.join(',') : ''}
                        onValueChange={(val) => {
                          const current = new Set(residenceTimeRefResnames)
                          if (current.has(val)) {
                            current.delete(val)
                          } else {
                            current.add(val)
                          }
                          setResidenceTimeRefResnames(Array.from(current))
                        }}
                      >
                        <SelectTrigger className="h-9 w-60 rounded-lg border-slate-300/90 bg-white text-xs">
                          <SelectValue placeholder="Please select">
                            {residenceTimeRefResnames.length > 0 ? residenceTimeRefResnames.join(', ') : 'Please select'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {matterList.map((m) => (
                            <SelectItem key={m.name} value={m.name}>
                              {m.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Surrounding Particle */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Surrounding Particle <span className="text-red-500">*</span>
                      </span>
                      <div className="flex flex-wrap gap-3">
                        {matterList.map((m) => (
                          <label key={m.name} className="flex cursor-pointer items-center gap-2 text-sm">
                            <Checkbox
                              checked={residenceTimeSelResnames.includes(m.name)}
                              onCheckedChange={(checked) => toggleResidenceTimeSelResnames(m.name, Boolean(checked))}
                            />
                            <span>{m.name}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Minimum Distance */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Minimum Distance <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step={0.01}
                          min={0}
                          value={residenceTimeMinA}
                          onChange={(e) => setResidenceTimeMinA(Number(e.target.value))}
                          className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                        />
                        <span className="text-xs text-slate-500">Å</span>
                      </div>
                    </div>

                    {/* Maximum Distance */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Maximum Distance <span className="text-red-500">*</span>
                      </span>
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step={0.01}
                          min={0}
                          value={residenceTimeCutoffA}
                          onChange={(e) => setResidenceTimeCutoffA(Number(e.target.value))}
                          className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                        />
                        <span className="text-xs text-slate-500">Å</span>
                      </div>
                    </div>

                    {/* Calculation Mode */}
                    <div className="space-y-1.5">
                      <span className="text-xs text-slate-500">
                        Calculation Mode <span className="text-red-500">*</span>
                      </span>
                      <RadioGroup
                        value={residenceTimeMode}
                        onValueChange={setResidenceTimeMode}
                        className="space-y-2"
                      >
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <RadioGroupItem value="continuous" />
                          <span>Continuous</span>
                        </label>
                        <label className="flex cursor-pointer items-center gap-2 text-sm">
                          <RadioGroupItem value="intermittent" />
                          <span>Intermittent</span>
                        </label>
                      </RadioGroup>
                    </div>

                    {/* Intermittent sub-fields */}
                    {residenceTimeMode === 'intermittent' && (
                      <>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-500">
                              Gap Threshold <span className="text-red-500">*</span>
                            </span>
                            <InfoTooltip text="The maximum allowed gap duration (in ps) between consecutive residence events for them to be treated as a single event." />
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step={0.01}
                              min={0}
                              value={residenceTimeGapThreshold}
                              onChange={(e) => setResidenceTimeGapThreshold(Number(e.target.value))}
                              className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                            />
                            <span className="text-xs text-slate-500">ps</span>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-500">
                              Correlation Depth <span className="text-red-500">*</span>
                            </span>
                            <InfoTooltip text="Number of frames used to compute the correlation function for residence time." />
                          </div>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              step={1}
                              min={1}
                              value={residenceTimeCorrelationDepth}
                              onChange={(e) => setResidenceTimeCorrelationDepth(Number(e.target.value))}
                              className="h-9 w-40 rounded-lg border-slate-300/90 bg-white text-xs"
                            />
                            <span className="text-xs text-slate-500">frames</span>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>

                {/* Expensive warning */}
                {(desolvationEnergyCalc || bindingEnergyCalc || redox) && (
                  <p className="text-xs text-amber-600">
                    The selected properties require more computational resources.
                  </p>
                )}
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

function InfoTooltip({ text }: { text: string }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Info className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        </TooltipTrigger>
        <TooltipContent side="top" className="max-w-xs text-xs">
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function MatterTooltipLabel({ label, tooltip }: { label: string; tooltip: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="text-xs text-slate-500">{label}</span>
      <InfoTooltip text={tooltip} />
    </div>
  )
}
