'use client'

import { useEffect, useMemo, useRef, useState } from 'react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import * as VisuallyHidden from '@radix-ui/react-visually-hidden'
import { Trash2 } from 'lucide-react'

import { submitUniElfTask, type UniElfProjectItem, listUniElfProjects } from '@/lib/uni-elf'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'
import { cn } from '@/lib/utils'
import { TaskSuccessDialog } from '../components/task-success-dialog'
import {
  UNI_ELF_INPUT_CLASS,
  WorkbenchNotice,
  WorkbenchOptionGroup,
  WorkbenchSection,
  WorkbenchTableFrame,
} from '../components/workbench'

type DesignMethod = 'extreme_vertices' | 'simplex_centroid' | 'simplex_lattice' | 'sobol_maximin'
type ConstraintType = 'bounds' | 'equality' | 'inequality'

interface ComponentItem {
  id: string
  label: string
  value: string
}

interface ConstraintItem {
  id: string
  type: ConstraintType
  lowerBound: number
  upperBound: number
  componentValues: number[]
}

interface SubmitPayloadContext {
  payload: {
    project_id: number
    input: {
      design_method: DesignMethod
      design_params: Record<string, unknown>
      extra_constraint_functions: string[]
      name_list: string[]
    }
  }
}

interface ValidationResult {
  ok: boolean
  fieldErrors: Record<string, string>
  summaryErrors: string[]
  degreeValue: number | null
  nPointsValue: number | null
}

const METHOD_LABEL: Record<DesignMethod, string> = {
  extreme_vertices: 'Extreme Vertices',
  simplex_centroid: 'Simplex Centroid',
  simplex_lattice: 'Simplex Lattice',
  sobol_maximin: 'Sobol Maximin',
}

const METHOD_SUPPORT: Record<DesignMethod, { bounds: boolean; equality: boolean; inequality: boolean }> = {
  extreme_vertices: { bounds: true, equality: true, inequality: true },
  simplex_centroid: { bounds: false, equality: false, inequality: false },
  simplex_lattice: { bounds: true, equality: false, inequality: false },
  sobol_maximin: { bounds: true, equality: true, inequality: true },
}

const METHOD_HINT: Record<DesignMethod, string> = {
  extreme_vertices: 'Supports bounds/equality/inequality constraints. Optional: degree, center_points, axial_points.',
  simplex_centroid: 'Does not support constraints. Component ratios only.',
  simplex_lattice: 'Only supports bounds constraints. Optional: degree.',
  sobol_maximin: 'Supports all constraints. Optional: n_points.',
}

const DOE_MODULE_ID = '1.2'

function createComponentLabel(index: number): string {
  return String.fromCharCode(65 + index)
}

function defaultConstraintValues(type: ConstraintType): { lowerBound: number; upperBound: number } {
  if (type === 'equality') return { lowerBound: 0, upperBound: 0 }
  if (type === 'inequality') return { lowerBound: 0, upperBound: 1 }
  return { lowerBound: 0, upperBound: 1 }
}

function initConstraintValues(type: ConstraintType, count: number): number[] {
  const values = new Array(count).fill(0)
  if (type === 'bounds') {
    if (values.length > 0) values[0] = 1
    return values
  }
  if (values.length > 0) values[0] = 1
  if (values.length > 1) values[1] = -1
  return values
}

function errorKey(...parts: string[]) {
  return parts.join('.')
}

function extractSubmittedTaskId(result: Record<string, unknown>): number | null {
  const directTaskId =
    (typeof result.task_id === 'number' ? result.task_id : null) ??
    (typeof result.id === 'number' ? result.id : null) ??
    (typeof result.taskId === 'number' ? result.taskId : null) ??
    (typeof result.jobId === 'number' ? result.jobId : null)

  if (directTaskId) return directTaskId

  const data = typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : null

  if (!data) return null

  return (
    (typeof data.task_id === 'number' ? data.task_id : null) ??
    (typeof data.id === 'number' ? data.id : null) ??
    (typeof data.taskId === 'number' ? data.taskId : null) ??
    (typeof data.jobId === 'number' ? data.jobId : null) ??
    (typeof data.launchingId === 'number' ? data.launchingId : null)
  )
}

export function DoePanel() {
  const [submitLoading, setSubmitLoading] = useState(false)

  const [projectsLoading, setProjectsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [projects, setProjects] = useState<UniElfProjectItem[]>([])

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [validationDialogOpen, setValidationDialogOpen] = useState(false)
  const [validationDialogErrors, setValidationDialogErrors] = useState<string[]>([])

  const [warningDialogOpen, setWarningDialogOpen] = useState(false)
  const [warningTitle, setWarningTitle] = useState('Task Notice')
  const [warningDescription, setWarningDescription] = useState('')
  const [warningTriggerText, setWarningTriggerText] = useState('')
  const [pendingSubmitPayload, setPendingSubmitPayload] = useState<SubmitPayloadContext | null>(null)
  const [successDialogOpen, setSuccessDialogOpen] = useState(false)
  const [submittedTaskId, setSubmittedTaskId] = useState<number | null>(null)

  const [designMethod, setDesignMethod] = useState<DesignMethod>('extreme_vertices')
  const [projectId, setProjectId] = useState<number>(30342)

  const [components, setComponents] = useState<ComponentItem[]>([
    { id: 'component-1', label: 'A', value: '' },
    { id: 'component-2', label: 'B', value: '' },
  ])
  const [constraints, setConstraints] = useState<ConstraintItem[]>([])

  const [degreeInput, setDegreeInput] = useState('1')
  const [centerPoints, setCenterPoints] = useState(true)
  const [axialPoints, setAxialPoints] = useState(false)
  const [nPointsInput, setNPointsInput] = useState('255')

  const componentValueRefs = useRef<Record<string, HTMLInputElement | null>>({})
  const componentInputRefs = useRef<Record<string, HTMLInputElement | null>>({})

  const methodHint = useMemo(() => METHOD_HINT[designMethod], [designMethod])
  const { refresh: refreshTasksCache } = useUnifiedTasksCache('all')
  const constraintTableMinWidth = 144 + 96 + 96 + (components.length * 96) + 88

  useEffect(() => {
    let active = true
    const loadProjects = async () => {
      setProjectsLoading(true)
      try {
        const items = await listUniElfProjects()
        if (!active) return
        setProjects(items)
        setProjectId((prev) => (items.some((item) => item.project_id === prev) ? prev : (items[0]?.project_id ?? prev)))
      } catch (err) {
        if (!active) return
        setProjects([])
        setError(err instanceof Error ? err.message : 'Load projects failed')
      } finally {
        if (active) setProjectsLoading(false)
      }
    }
    void loadProjects()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    setConstraints((prev) => prev.map((item) => {
      if (item.componentValues.length === components.length) return item
      const next = [...item.componentValues]
      if (next.length < components.length) {
        next.push(...new Array(components.length - next.length).fill(0))
      } else {
        next.splice(components.length)
      }
      return { ...item, componentValues: next }
    }))
  }, [components.length])

  useEffect(() => {
    const support = METHOD_SUPPORT[designMethod]
    const hasUnsupported = constraints.some((item) => !support[item.type])
    if (hasUnsupported) {
      setConstraints((prev) => prev.filter((item) => support[item.type]))
    }
  }, [constraints, designMethod])

  const addComponent = () => {
    if (components.length >= 18) return
    setComponents((prev) => [...prev, { id: `component-${Date.now()}`, label: createComponentLabel(prev.length), value: '' }])
  }

  const removeComponent = (id: string) => {
    if (components.length <= 2) return
    setComponents((prev) => prev.filter((item) => item.id !== id))
  }

  const addConstraint = () => {
    const type: ConstraintType = 'bounds'
    const bounds = defaultConstraintValues(type)
    setConstraints((prev) => [...prev, {
      id: `constraint-${Date.now()}`,
      type,
      lowerBound: bounds.lowerBound,
      upperBound: bounds.upperBound,
      componentValues: initConstraintValues(type, components.length),
    }])
  }

  const updateConstraintType = (constraintId: string, type: ConstraintType) => {
    const bounds = defaultConstraintValues(type)
    setConstraints((prev) => prev.map((item) => {
      if (item.id !== constraintId) return item
      return {
        ...item,
        type,
        lowerBound: bounds.lowerBound,
        upperBound: bounds.upperBound,
        componentValues: initConstraintValues(type, components.length),
      }
    }))
  }

  const updateConstraintValue = (constraintId: string, index: number, rawValue: string) => {
    const value = Number(rawValue)
    setConstraints((prev) => prev.map((item) => {
      if (item.id !== constraintId) return item
      const next = [...item.componentValues]
      if (!Number.isFinite(value)) {
        next[index] = 0
      } else if (item.type === 'bounds') {
        if (value === 0) {
          next[index] = 0
        } else {
          next.fill(0)
          next[index] = 1
        }
      } else {
        next[index] = value
      }
      return { ...item, componentValues: next }
    }))
  }

  const getFieldError = (key: string) => fieldErrors[key]

  const setComponentInputRef = (componentId: string, field: 'label' | 'value', node: HTMLInputElement | null) => {
    componentInputRefs.current[`${componentId}:${field}`] = node
    if (field === 'value') {
      componentValueRefs.current[componentId] = node
    }
  }

  const focusComponentInput = (row: number, field: 'label' | 'value') => {
    const target = components[row]
    if (!target) return
    componentInputRefs.current[`${target.id}:${field}`]?.focus()
  }

  const handleComponentArrowNav = (
    e: React.KeyboardEvent<HTMLInputElement>,
    row: number,
    field: 'label' | 'value',
  ) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      focusComponentInput(row - 1, field)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      focusComponentInput(row + 1, field)
      return
    }
    if (e.key === 'ArrowLeft' && field === 'value') {
      e.preventDefault()
      focusComponentInput(row, 'label')
      return
    }
    if (e.key === 'ArrowRight' && field === 'label') {
      e.preventDefault()
      focusComponentInput(row, 'value')
    }
  }

  const buildValidationResult = (): ValidationResult => {
    const nextErrors: Record<string, string> = {}
    const summary: string[] = []
    const pushSummary = (msg: string) => {
      if (!summary.includes(msg)) summary.push(msg)
    }

    if (components.length < 2) {
      nextErrors[errorKey('components')] = 'At least 2 components are required'
      pushSummary('At least 2 components are required')
    }

    components.forEach((item) => {
      if (!item.label.trim()) {
        nextErrors[errorKey('component', item.id, 'label')] = 'Label is required'
        pushSummary('Component label is required')
      }
      if (!item.value.trim()) {
        nextErrors[errorKey('component', item.id, 'value')] = 'Molecule value is required'
        pushSummary('Component molecule value is required')
      }
    })

    if (designMethod === 'simplex_centroid' && constraints.length > 0) {
      nextErrors[errorKey('constraints')] = 'simplex_centroid does not support constraints'
      pushSummary('simplex_centroid does not support constraints')
    }

    for (const constraint of constraints) {
      const nonZeroCount = constraint.componentValues.filter((item) => item !== 0).length
      if (constraint.type === 'bounds' && nonZeroCount !== 1) {
        nextErrors[errorKey('constraint', constraint.id, 'coeff')] = 'Bounds constraint must have exactly one non-zero coefficient'
        pushSummary('Bounds constraint must have exactly one non-zero coefficient')
      }
      if ((constraint.type === 'equality' || constraint.type === 'inequality') && nonZeroCount < 2) {
        nextErrors[errorKey('constraint', constraint.id, 'coeff')] = 'Equality/Inequality requires at least two non-zero coefficients'
        pushSummary('Equality/Inequality requires at least two non-zero coefficients')
      }
      if (constraint.lowerBound > constraint.upperBound) {
        nextErrors[errorKey('constraint', constraint.id, 'lower')] = 'Lower bound cannot be greater than upper bound'
        nextErrors[errorKey('constraint', constraint.id, 'upper')] = 'Upper bound must be >= lower bound'
        pushSummary('Constraint lower bound cannot be greater than upper bound')
      }
      if (constraint.type === 'inequality' && constraint.lowerBound === 0 && constraint.upperBound === 0) {
        nextErrors[errorKey('constraint', constraint.id, 'lower')] = 'Inequality lower and upper bounds cannot both be 0'
        nextErrors[errorKey('constraint', constraint.id, 'upper')] = 'Inequality lower and upper bounds cannot both be 0'
        pushSummary('Inequality lower and upper bounds cannot both be 0')
      }
      if (designMethod === 'simplex_lattice' && constraint.type !== 'bounds') {
        nextErrors[errorKey('constraint', constraint.id, 'type')] = 'simplex_lattice only supports bounds constraints'
        pushSummary('simplex_lattice only supports bounds constraints')
      }
    }

    const parsedDegree = Number(degreeInput)
    const parsedNPoints = Number(nPointsInput)

    if (designMethod === 'extreme_vertices' || designMethod === 'simplex_lattice') {
      if (!degreeInput.trim() || !Number.isFinite(parsedDegree)) {
        nextErrors[errorKey('algo', 'degree')] = 'degree is required'
        pushSummary('degree is required')
      } else if (!Number.isInteger(parsedDegree) || parsedDegree <= 0) {
        nextErrors[errorKey('algo', 'degree')] = 'degree must be a positive integer and not 0'
        pushSummary('degree must be a positive integer and not 0')
      } else if (parsedDegree > components.length) {
        nextErrors[errorKey('algo', 'degree')] = `degree must be <= component count (${components.length})`
        pushSummary(`degree must be <= component count (${components.length})`)
      }
    }

    if (designMethod === 'sobol_maximin') {
      if (!nPointsInput.trim() || !Number.isFinite(parsedNPoints)) {
        nextErrors[errorKey('algo', 'n_points')] = 'n_points is required'
        pushSummary('n_points is required')
      } else if (!Number.isInteger(parsedNPoints) || parsedNPoints <= 0) {
        nextErrors[errorKey('algo', 'n_points')] = 'n_points must be a positive integer and not 0'
        pushSummary('n_points must be a positive integer and not 0')
      }
    }

    return {
      ok: Object.keys(nextErrors).length === 0,
      fieldErrors: nextErrors,
      summaryErrors: summary,
      degreeValue: Number.isFinite(parsedDegree) ? parsedDegree : null,
      nPointsValue: Number.isFinite(parsedNPoints) ? parsedNPoints : null,
    }
  }

  const buildSubmitPayload = (degreeValue: number | null, nPointsValue: number | null): SubmitPayloadContext => {
    const nameList = components.map((item) => item.label.trim())
    const moleculeList = components.map((item) => item.value.trim())
    const constraintPayload = constraints.map((item) => [item.componentValues, item.lowerBound, item.upperBound])

    const designParams: Record<string, unknown> = {
      molecule_list: moleculeList,
      constraints: constraintPayload,
    }

    if (designMethod === 'extreme_vertices' && degreeValue !== null) {
      designParams.degree = degreeValue
      designParams.center_points = centerPoints
      designParams.axial_points = axialPoints
    }
    if (designMethod === 'simplex_lattice' && degreeValue !== null) {
      designParams.degree = degreeValue
    }
    if (designMethod === 'sobol_maximin' && nPointsValue !== null) {
      designParams.n_points = nPointsValue
    }

    return {
      payload: {
        project_id: projectId,
        input: {
          design_method: designMethod,
          design_params: designParams,
          extra_constraint_functions: [],
          name_list: nameList,
        },
      },
    }
  }

  const executeSubmit = async (context: SubmitPayloadContext) => {
    setSubmitLoading(true)
    setError(null)
    try {
      const result = await submitUniElfTask({
        module_id: DOE_MODULE_ID,
        ...context.payload,
      })
      await refreshTasksCache()
      setSubmittedTaskId(extractSubmittedTaskId(result))
      setSuccessDialogOpen(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed')
    } finally {
      setSubmitLoading(false)
    }
  }

  const onSubmit = async () => {
    setError(null)
    const validation = buildValidationResult()
    setFieldErrors(validation.fieldErrors)

    if (!validation.ok) {
      setValidationDialogErrors(validation.summaryErrors.length > 0 ? validation.summaryErrors : ['Invalid form input'])
      setValidationDialogOpen(true)
      return
    }

    const payloadContext = buildSubmitPayload(validation.degreeValue, validation.nPointsValue)

    const shouldWarnExtremeVertices =
      designMethod === 'extreme_vertices' && components.length >= 10 && (validation.degreeValue ?? 0) >= 6
    const shouldWarnSobolMaximin =
      designMethod === 'sobol_maximin' && (validation.nPointsValue ?? 0) >= 10000

    if (shouldWarnExtremeVertices || shouldWarnSobolMaximin) {
      setPendingSubmitPayload(payloadContext)
      if (shouldWarnExtremeVertices) {
        setWarningTitle('Task Runtime Notice')
        setWarningDescription('Current component count and degree are high. Estimated runtime is 10-30 minutes. Continue submitting?')
        setWarningTriggerText(`components=${components.length}, degree=${validation.degreeValue ?? '-'}`)
      } else {
        setWarningTitle('Task Runtime Notice')
        setWarningDescription('Current n_points is high. Estimated runtime is 10-30 minutes. Continue submitting?')
        setWarningTriggerText(`n_points=${validation.nPointsValue ?? '-'}`)
      }
      setWarningDialogOpen(true)
      return
    }

    await executeSubmit(payloadContext)
  }

  const inputBaseClass = UNI_ELF_INPUT_CLASS

  return (
    <>
      <div className="space-y-6">
        <div className="space-y-1 pt-2 px-1">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">DoE Module</h1>
          <p className="text-lg leading-relaxed text-slate-600">Design experiments quickly.</p>
        </div>

        {error ? <WorkbenchNotice tone="danger" className="px-3.5 py-2.5 text-sm">{error}</WorkbenchNotice> : null}

        <section className="space-y-5 rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/40 p-5 shadow-sm">
          <div className="space-y-4">
            <WorkbenchSection className="p-3">
              <label className="space-y-1 text-sm block">
                <span className="font-medium text-slate-600">design_method</span>
                <Select
                  value={designMethod}
                  onValueChange={(value) => setDesignMethod(value as DesignMethod)}
                >
                  <SelectTrigger className="mt-2 h-11 w-full rounded-lg border-slate-300/90 bg-white px-3 text-sm shadow-none">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200">
                    <SelectItem value="extreme_vertices">Extreme Vertices</SelectItem>
                    <SelectItem value="simplex_centroid">Simplex Centroid</SelectItem>
                    <SelectItem value="simplex_lattice">Simplex Lattice</SelectItem>
                    <SelectItem value="sobol_maximin">Sobol Maximin</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </WorkbenchSection>

            <WorkbenchNotice>
              <span className="font-medium">{METHOD_LABEL[designMethod]}</span>: {methodHint}
            </WorkbenchNotice>
          </div>

          <WorkbenchSection
            title="Component Info"
            actions={(
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-lg border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                onClick={addComponent}
                disabled={components.length >= 18}
              >
                Add Component
              </Button>
            )}
            bodyClassName="space-y-2.5"
          >
              {components.map((component, index) => (
                <div key={component.id} className="grid grid-cols-1 md:grid-cols-[140px_1fr_40px] gap-2.5 items-center">
                  <div className="space-y-1">
                    <Input
                      ref={(node) => setComponentInputRef(component.id, 'label', node)}
                      value={component.label}
                      onChange={(e) => setComponents((prev) => prev.map((item) => item.id === component.id ? { ...item, label: e.target.value } : item))}
                      onKeyDown={(e) => {
                        handleComponentArrowNav(e, index, 'label')
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        componentValueRefs.current[component.id]?.focus()
                      }}
                      className={cn(inputBaseClass, getFieldError(errorKey('component', component.id, 'label')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                      placeholder="Label"
                    />
                    {getFieldError(errorKey('component', component.id, 'label')) ? (
                      <p className="text-[11px] font-medium text-red-600">{getFieldError(errorKey('component', component.id, 'label'))}</p>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    <Input
                      ref={(node) => setComponentInputRef(component.id, 'value', node)}
                      value={component.value}
                      onChange={(e) => setComponents((prev) => prev.map((item) => item.id === component.id ? { ...item, value: e.target.value } : item))}
                      onKeyDown={(e) => {
                        handleComponentArrowNav(e, index, 'value')
                        if (e.key !== 'Enter') return
                        e.preventDefault()
                        const nextComponent = components[index + 1]
                        if (nextComponent) componentValueRefs.current[nextComponent.id]?.focus()
                      }}
                      className={cn(inputBaseClass, getFieldError(errorKey('component', component.id, 'value')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                      placeholder="Molecule value"
                    />
                    {getFieldError(errorKey('component', component.id, 'value')) ? (
                      <p className="text-[11px] font-medium text-red-600">{getFieldError(errorKey('component', component.id, 'value'))}</p>
                    ) : null}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeComponent(component.id)}
                    disabled={components.length <= 2}
                    className="h-9 w-9 self-center rounded-lg text-red-500 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Remove component ${component.label || component.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
          </WorkbenchSection>

          <WorkbenchSection
            title="Constraints"
            actions={(
              <Button
                size="sm"
                variant="outline"
                className="h-8 rounded-lg border-slate-300 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50"
                onClick={addConstraint}
                disabled={designMethod === 'simplex_centroid'}
              >
                Add Constraint
              </Button>
            )}
          >
            {constraints.length === 0 ? (
              <p className="text-xs text-muted-foreground">No constraints configured.</p>
            ) : (
              <WorkbenchTableFrame>
                <table
                  className="w-full min-w-full border-collapse bg-background text-sm"
                  style={{ minWidth: `${constraintTableMinWidth}px` }}
                >
                  <colgroup>
                    <col className="w-[144px] min-w-[144px]" />
                    <col className="w-[96px] min-w-[96px]" />
                    <col className="w-[96px] min-w-[96px]" />
                    {components.map((component) => (
                      <col key={`col-${component.id}`} className="w-[96px] min-w-[96px]" />
                    ))}
                    <col className="w-[88px] min-w-[88px]" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-slate-200/80 bg-slate-50/90 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                      <th className="w-[144px] min-w-[144px] bg-slate-50/90 p-2.5 text-center">Type</th>
                      <th className="w-[96px] min-w-[96px] bg-slate-50/90 p-2.5 text-center">Lower</th>
                      <th className="w-[96px] min-w-[96px] bg-slate-50/90 p-2.5 text-center">Upper</th>
                      {components.map((component) => (
                        <th key={component.id} className="w-[96px] min-w-[96px] p-2.5 text-center">{component.label || '-'}</th>
                      ))}
                      <th className="w-[88px] min-w-[88px] bg-slate-50/90 p-2.5 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {constraints.map((constraint) => (
                      <tr key={constraint.id} className="border-b border-slate-200/70 align-middle transition-colors hover:bg-slate-50/55">
                        <td className="w-[144px] min-w-[144px] bg-background p-2 align-middle">
                          <select
                            className={cn(
                              'h-9 w-full rounded-lg border bg-white px-2 pr-7 text-xs',
                              getFieldError(errorKey('constraint', constraint.id, 'type')) ? 'border-red-300' : 'border-border/70',
                            )}
                            value={constraint.type}
                            onChange={(e) => updateConstraintType(constraint.id, e.target.value as ConstraintType)}
                          >
                            <option value="bounds" disabled={!METHOD_SUPPORT[designMethod].bounds}>bounds</option>
                            <option value="equality" disabled={!METHOD_SUPPORT[designMethod].equality}>equality</option>
                            <option value="inequality" disabled={!METHOD_SUPPORT[designMethod].inequality}>inequality</option>
                          </select>
                          {getFieldError(errorKey('constraint', constraint.id, 'type')) ? (
                            <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'type'))}</p>
                          ) : null}
                        </td>
                        <td className="w-[96px] min-w-[96px] bg-background p-2 text-center align-middle">
                          <Input
                            type="number"
                            step={0.01}
                            value={constraint.lowerBound}
                            onChange={(e) => {
                              const v = Number(e.target.value)
                              setConstraints((prev) => prev.map((item) => item.id === constraint.id ? { ...item, lowerBound: Number.isFinite(v) ? v : 0 } : item))
                            }}
                            className={cn(
                              'mx-auto h-9 w-[72px] rounded-lg border-slate-300/90 bg-white px-2 text-center text-xs',
                              getFieldError(errorKey('constraint', constraint.id, 'lower')) ? 'border-red-300 focus-visible:ring-red-300' : '',
                            )}
                            disabled={constraint.type === 'equality'}
                          />
                          {getFieldError(errorKey('constraint', constraint.id, 'lower')) ? (
                            <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'lower'))}</p>
                          ) : null}
                        </td>
                        <td className="w-[96px] min-w-[96px] bg-background p-2 text-center align-middle">
                          <Input
                            type="number"
                            step={0.01}
                            value={constraint.upperBound}
                            onChange={(e) => {
                              const v = Number(e.target.value)
                              setConstraints((prev) => prev.map((item) => item.id === constraint.id ? { ...item, upperBound: Number.isFinite(v) ? v : 0 } : item))
                            }}
                            className={cn(
                              'mx-auto h-9 w-[72px] rounded-lg border-slate-300/90 bg-white px-2 text-center text-xs',
                              getFieldError(errorKey('constraint', constraint.id, 'upper')) ? 'border-red-300 focus-visible:ring-red-300' : '',
                            )}
                            disabled={constraint.type === 'equality'}
                          />
                          {getFieldError(errorKey('constraint', constraint.id, 'upper')) ? (
                            <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'upper'))}</p>
                          ) : null}
                        </td>
                        {components.map((component, visibleIndex) => {
                          const index = components.findIndex((item) => item.id === component.id)
                          const value = constraint.componentValues[index] ?? 0
                          return (
                            <td key={`${constraint.id}-${component.id}-${visibleIndex}`} className="w-[96px] min-w-[96px] bg-background p-2 text-center align-middle">
                            <Input
                              type="number"
                              step={constraint.type === 'bounds' ? 1 : 0.1}
                              value={value}
                              onChange={(e) => updateConstraintValue(constraint.id, index, e.target.value)}
                              className="mx-auto h-9 w-[72px] rounded-lg border-slate-300/90 bg-white px-2 text-center text-xs"
                            />
                            {index === 0 && getFieldError(errorKey('constraint', constraint.id, 'coeff')) ? (
                              <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'coeff'))}</p>
                            ) : null}
                          </td>
                          )
                        })}
                        <td className="w-[88px] min-w-[88px] bg-background p-2 text-center align-middle">
                          <div className="flex h-9 items-center justify-center">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8 rounded-lg text-red-500 hover:bg-red-50 hover:text-red-600"
                              onClick={() => setConstraints((prev) => prev.filter((item) => item.id !== constraint.id))}
                              aria-label="Delete constraint"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </WorkbenchTableFrame>
            )}
          </WorkbenchSection>

          <WorkbenchSection title="Algorithm Params">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(designMethod === 'extreme_vertices' || designMethod === 'simplex_lattice') ? (
                <label className="block space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 text-sm">
                  <span className="font-medium text-slate-700">degree</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={degreeInput}
                    onChange={(e) => setDegreeInput(e.target.value)}
                    placeholder="e.g. 1"
                    className={cn(inputBaseClass, getFieldError(errorKey('algo', 'degree')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                  />
                  {getFieldError(errorKey('algo', 'degree')) ? (
                    <p className="text-[11px] font-medium text-red-600">{getFieldError(errorKey('algo', 'degree'))}</p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Must be an integer between 1 and {components.length}.</p>
                  )}
                </label>
              ) : null}

              {designMethod === 'sobol_maximin' ? (
                <label className="block space-y-1.5 rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 text-sm">
                  <span className="font-medium text-slate-700">n_points</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={nPointsInput}
                    onChange={(e) => setNPointsInput(e.target.value)}
                    placeholder="e.g. 255"
                    className={cn(inputBaseClass, getFieldError(errorKey('algo', 'n_points')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                  />
                  {getFieldError(errorKey('algo', 'n_points')) ? (
                    <p className="text-[11px] font-medium text-red-600">{getFieldError(errorKey('algo', 'n_points'))}</p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Must be a positive integer and not 0.</p>
                  )}
                </label>
              ) : null}
            </div>

            {designMethod === 'extreme_vertices' ? (
              <WorkbenchOptionGroup title="extra options" className="mt-4">
                <div className="flex flex-wrap items-center gap-6 text-sm">
                  <label className="flex items-center gap-2 text-slate-700">
                    <input className="h-4 w-4 rounded border-slate-300" type="checkbox" checked={centerPoints} onChange={(e) => setCenterPoints(e.target.checked)} />
                    center_points
                  </label>
                  <label className="flex items-center gap-2 text-slate-700">
                    <input className="h-4 w-4 rounded border-slate-300" type="checkbox" checked={axialPoints} onChange={(e) => setAxialPoints(e.target.checked)} />
                    axial_points
                  </label>
                </div>
              </WorkbenchOptionGroup>
            ) : null}
          </WorkbenchSection>

          <WorkbenchSection className="p-3">
            <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
              <label className="space-y-1 text-sm block md:min-w-[380px]">
                <span className="font-medium text-slate-600">project_id</span>
                <Select
                  value={String(projectId)}
                  onValueChange={(value) => setProjectId(Number(value || '0'))}
                  disabled={projectsLoading || projects.length === 0}
                >
                  <SelectTrigger className="mt-2 h-11 w-full rounded-lg border-slate-300/90 bg-white px-3 text-sm shadow-none">
                    <SelectValue placeholder={projectsLoading ? 'Loading projects...' : 'No projects'} />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-slate-200">
                    {projects.length === 0 ? (
                      <SelectItem value={String(projectId)} disabled>
                        {projectsLoading ? 'Loading projects...' : 'No projects'}
                      </SelectItem>
                    ) : (
                      projects.map((item) => (
                        <SelectItem key={item.project_id} value={String(item.project_id)}>
                          {item.project_id} · {item.project_name}
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </label>
              <Button
                onClick={() => void onSubmit()}
                disabled={submitLoading}
                className="h-10 rounded-lg bg-blue-600 px-5 text-white hover:bg-blue-700 md:self-end"
              >
                {submitLoading ? 'Submitting...' : 'Submit Task'}
              </Button>
            </div>
          </WorkbenchSection>
        </section>

      </div>

      <AlertDialog open={warningDialogOpen} onOpenChange={setWarningDialogOpen}>
        <AlertDialogContent className="max-w-[640px] rounded-xl border border-slate-300 bg-background p-0 shadow-xl">
          <VisuallyHidden.Root>
            <AlertDialogTitle>{warningTitle}</AlertDialogTitle>
          </VisuallyHidden.Root>

          <div className="px-6 pt-6 pb-5">
            <h3 className="text-4xl font-semibold text-foreground">{warningTitle}</h3>
            <p className="mt-4 text-lg leading-8 text-muted-foreground">{warningDescription}</p>

            <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 px-3 py-2.5">
              {warningTriggerText ? (
                <p className="mt-1 font-mono text-xs text-blue-700">Trigger: {warningTriggerText}</p>
              ) : null}
            </div>
          </div>

          <AlertDialogFooter className="border-t border-slate-300 bg-muted/35 px-6 py-4 sm:justify-end">
            <AlertDialogCancel className="h-11 rounded-lg border-border bg-background px-5 text-foreground hover:bg-muted">
              Back to edit
            </AlertDialogCancel>
            <AlertDialogAction
              className="h-11 rounded-lg bg-blue-600 px-5 text-white hover:bg-blue-700"
              onClick={() => {
                if (!pendingSubmitPayload) return
                void executeSubmit(pendingSubmitPayload)
                setPendingSubmitPayload(null)
                setWarningTriggerText('')
              }}
            >
              Continue submit
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={validationDialogOpen} onOpenChange={setValidationDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Invalid input</AlertDialogTitle>
            <AlertDialogDescription>
              Please fix the following errors before submitting:
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="max-h-60 overflow-auto rounded-md border bg-muted/30 p-3">
            <ul className="space-y-1.5 text-sm text-foreground/90 list-disc pl-5">
              {validationDialogErrors.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
          <AlertDialogFooter>
            <AlertDialogAction>OK</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <TaskSuccessDialog
        open={successDialogOpen}
        onOpenChange={setSuccessDialogOpen}
        taskId={submittedTaskId}
        moduleId="uni-elf"
      />
    </>
  )
}
