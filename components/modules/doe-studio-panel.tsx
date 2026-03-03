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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import * as VisuallyHidden from '@radix-ui/react-visually-hidden'
import { Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { deleteDoeTask, getDoeTaskDetail, listDoeProjects, submitDoeJob } from '@/lib/doe/api'
import { useUnifiedTasksCache } from '@/lib/tasks/use-unified-tasks-cache'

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

const DOE_APP_KEY = 'unielf-doe'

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

function mapJobStatus(status: unknown): 'Running' | 'Completed' | 'Failed' | 'Waiting' {
  const statusCode =
    typeof status === 'number'
      ? status
      : (typeof status === 'string' && /^-?\d+$/.test(status.trim()) ? Number(status.trim()) : null)

  if (typeof statusCode === 'number' && Number.isFinite(statusCode)) {
    if (statusCode === 10) return 'Completed'
    if ([30, 31].includes(statusCode)) return 'Failed'
    if (statusCode === 0) return 'Waiting'

    if (statusCode === -1) return 'Failed'
    if (statusCode === 1) return 'Running'
    if (statusCode === 2) return 'Completed'
    if ([-11, -10, 0, 3, 4, 5, 6, 9, 20].includes(statusCode)) return 'Waiting'
    if (statusCode === 21) return 'Running'
    return 'Waiting'
  }

  const value = String(status ?? '').toLowerCase()
  if (value.includes('finish') || value.includes('success') || value.includes('complete')) return 'Completed'
  if (value.includes('fail') || value.includes('error') || value.includes('stop') || value.includes('terminate')) return 'Failed'
  if (value.includes('running') || value.includes('run') || value.includes('process') || value.includes('运行')) return 'Running'
  if (value.includes('queue') || value.includes('pending') || value.includes('wait') || value.includes('排队') || value.includes('提交')) return 'Waiting'
  return 'Waiting'
}

function StatusBadge({ status }: { status: 'Running' | 'Completed' | 'Failed' | 'Waiting' }) {
  if (status === 'Running') {
    return <Badge variant="secondary" className="bg-blue-500/10 text-blue-600 border-blue-200">Running</Badge>
  }
  if (status === 'Completed') {
    return <Badge variant="secondary" className="bg-green-500/10 text-green-600 border-green-200">Completed</Badge>
  }
  if (status === 'Failed') {
    return <Badge variant="secondary" className="bg-red-500/10 text-red-600 border-red-200">Failed</Badge>
  }
  return <Badge variant="secondary" className="bg-amber-500/10 text-amber-600 border-amber-200">Waiting</Badge>
}

function errorKey(...parts: string[]) {
  return parts.join('.')
}

export function DoeStudioPanel() {
  const [submitLoading, setSubmitLoading] = useState(false)
  const [viewLoadingJobId, setViewLoadingJobId] = useState<number | null>(null)
  const [deleteLoadingJobId, setDeleteLoadingJobId] = useState<number | null>(null)
  const [refreshLoading, setRefreshLoading] = useState(false)

  const [projectsLoading, setProjectsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null)
  const [projects, setProjects] = useState<Array<{ project_id: number; project_name: string }>>([])

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [validationDialogOpen, setValidationDialogOpen] = useState(false)
  const [validationDialogErrors, setValidationDialogErrors] = useState<string[]>([])

  const [warningDialogOpen, setWarningDialogOpen] = useState(false)
  const [warningTitle, setWarningTitle] = useState('Task Notice')
  const [warningDescription, setWarningDescription] = useState('')
  const [warningTriggerText, setWarningTriggerText] = useState('')
  const [pendingSubmitPayload, setPendingSubmitPayload] = useState<SubmitPayloadContext | null>(null)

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
  const { tasks: allTasks, refresh: refreshTasksCache } = useUnifiedTasksCache('all')
  const taskCategory = useMemo(() => DOE_APP_KEY.trim().toLowerCase(), [])
  const jobs = useMemo(
    () =>
      allTasks
        .filter((item) => item.source === 'doe' && item.taskCategory === taskCategory)
        .map((item): Record<string, unknown> => ({ ...(item.raw ?? {}), id: Number(item.id) })),
    [allTasks, taskCategory],
  )

  useEffect(() => {
    let active = true
    const loadProjects = async () => {
      setProjectsLoading(true)
      try {
        const items = await listDoeProjects(DOE_APP_KEY)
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

  const setComponentInputRef = (
    componentId: string,
    field: 'label' | 'value',
    node: HTMLInputElement | null,
  ) => {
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
      await submitDoeJob(DOE_APP_KEY, context.payload)
      await refreshTasksCache()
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

  const onView = async (jobId: number) => {
    setViewLoadingJobId(jobId)
    setError(null)
    try {
      const resp = await getDoeTaskDetail(DOE_APP_KEY, jobId)
      setDetail(resp)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Load detail failed')
    } finally {
      setViewLoadingJobId(null)
    }
  }

  const onDelete = async (jobId: number) => {
    setDeleteLoadingJobId(jobId)
    setError(null)
    try {
      await deleteDoeTask(DOE_APP_KEY, jobId)
      if (detail && (detail.data as { id?: number } | undefined)?.id === jobId) {
        setDetail(null)
      }
      await refreshTasksCache()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setDeleteLoadingJobId(null)
    }
  }

  const onRefreshJobs = async () => {
    setRefreshLoading(true)
    try {
      await refreshTasksCache()
    } finally {
      setRefreshLoading(false)
    }
  }

  return (
    <>
      <div className="space-y-6">
        {error ? <div className="rounded-md border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">{error}</div> : null}

        <section className="rounded-xl border p-4 space-y-5">
          <h2 className="font-semibold">Submit DoE Job</h2>

          <div className="space-y-4">
            <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
              <label className="space-y-1 text-sm block">
                <span className="text-muted-foreground">project_id</span>
                <Select
                  value={String(projectId)}
                  onValueChange={(value) => setProjectId(Number(value || '0'))}
                  disabled={projectsLoading || projects.length === 0}
                >
                  <SelectTrigger className="mt-2 h-12 w-full rounded-xl border-border/60 bg-background px-3 text-base shadow-sm">
                    <SelectValue placeholder={projectsLoading ? 'Loading projects...' : 'No projects'} />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border/60">
                    {projects.length === 0 ? (
                      <SelectItem value={String(projectId)} disabled>
                        {projectsLoading ? 'Loading projects...' : 'No projects'}
                      </SelectItem>
                    ) : null}
                    {projects.map((item) => (
                      <SelectItem key={item.project_id} value={String(item.project_id)}>
                        {item.project_name} ({item.project_id})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </label>
            </div>

            <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
              <label className="space-y-1 text-sm block">
                <span className="text-muted-foreground">design_method</span>
                <Select
                  value={designMethod}
                  onValueChange={(value) => setDesignMethod(value as DesignMethod)}
                >
                  <SelectTrigger className="mt-2 h-12 w-full rounded-xl border-border/60 bg-background px-3 text-base shadow-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-border/60">
                    <SelectItem value="extreme_vertices">Extreme Vertices</SelectItem>
                    <SelectItem value="simplex_centroid">Simplex Centroid</SelectItem>
                    <SelectItem value="simplex_lattice">Simplex Lattice</SelectItem>
                    <SelectItem value="sobol_maximin">Sobol Maximin</SelectItem>
                  </SelectContent>
                </Select>
              </label>
            </div>

            <div className="rounded-xl border border-blue-200/70 bg-blue-50/60 px-3 py-2 text-xs text-blue-900/80">
              <span className="font-medium">{METHOD_LABEL[designMethod]}</span>: {methodHint}
            </div>
          </div>

          <div className="rounded-xl border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Component Info</h3>
              <Button size="sm" variant="outline" onClick={addComponent} disabled={components.length >= 18}>Add Component</Button>
            </div>
            <div className="space-y-2.5">
              {components.map((component, index) => (
                <div key={component.id} className="grid grid-cols-1 md:grid-cols-[140px_1fr_auto] gap-2.5 items-start">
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
                      className={cn(getFieldError(errorKey('component', component.id, 'label')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                      placeholder="Label"
                    />
                    {getFieldError(errorKey('component', component.id, 'label')) ? (
                      <p className="text-[11px] text-red-600">{getFieldError(errorKey('component', component.id, 'label'))}</p>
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
                      className={cn(getFieldError(errorKey('component', component.id, 'value')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                      placeholder="Molecule value"
                    />
                    {getFieldError(errorKey('component', component.id, 'value')) ? (
                      <p className="text-[11px] text-red-600">{getFieldError(errorKey('component', component.id, 'value'))}</p>
                    ) : null}
                  </div>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => removeComponent(component.id)}
                    disabled={components.length <= 2}
                    className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    aria-label={`Remove component ${component.label || component.id}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Constraints</h3>
              <Button
                size="sm"
                variant="outline"
                onClick={addConstraint}
                disabled={designMethod === 'simplex_centroid'}
              >
                Add Constraint
              </Button>
            </div>
            {constraints.length === 0 ? (
              <p className="text-xs text-muted-foreground">No constraints configured.</p>
            ) : (
              <div className="overflow-auto rounded-lg border border-border/60">
                <table className="w-full min-w-[820px] text-sm bg-background">
                  <thead>
                    <tr className="border-b bg-muted/30">
                      <th className="text-left p-2.5">Type</th>
                      <th className="text-left p-2.5">Lower</th>
                      <th className="text-left p-2.5">Upper</th>
                      {components.map((component) => (
                        <th key={component.id} className="text-left p-2.5">{component.label || '-'}</th>
                      ))}
                      <th className="text-left p-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {constraints.map((constraint) => (
                      <tr key={constraint.id} className="border-b align-top">
                        <td className="p-2.5">
                          <select
                            className={cn(
                              'h-10 rounded-xl border bg-background px-2.5 text-sm',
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
                        <td className="p-2.5">
                          <Input
                            type="number"
                            value={constraint.lowerBound}
                            onChange={(e) => {
                              const v = Number(e.target.value)
                              setConstraints((prev) => prev.map((item) => item.id === constraint.id ? { ...item, lowerBound: Number.isFinite(v) ? v : 0 } : item))
                            }}
                            className={cn(getFieldError(errorKey('constraint', constraint.id, 'lower')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                            disabled={constraint.type === 'equality'}
                          />
                          {getFieldError(errorKey('constraint', constraint.id, 'lower')) ? (
                            <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'lower'))}</p>
                          ) : null}
                        </td>
                        <td className="p-2.5">
                          <Input
                            type="number"
                            value={constraint.upperBound}
                            onChange={(e) => {
                              const v = Number(e.target.value)
                              setConstraints((prev) => prev.map((item) => item.id === constraint.id ? { ...item, upperBound: Number.isFinite(v) ? v : 0 } : item))
                            }}
                            className={cn(getFieldError(errorKey('constraint', constraint.id, 'upper')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                            disabled={constraint.type === 'equality'}
                          />
                          {getFieldError(errorKey('constraint', constraint.id, 'upper')) ? (
                            <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'upper'))}</p>
                          ) : null}
                        </td>
                        {constraint.componentValues.map((value, index) => (
                          <td key={`${constraint.id}-${index}`} className="p-2.5">
                            <Input
                              type="number"
                              value={value}
                              onChange={(e) => updateConstraintValue(constraint.id, index, e.target.value)}
                            />
                            {index === 0 && getFieldError(errorKey('constraint', constraint.id, 'coeff')) ? (
                              <p className="mt-1 text-[11px] text-red-600">{getFieldError(errorKey('constraint', constraint.id, 'coeff'))}</p>
                            ) : null}
                          </td>
                        ))}
                        <td className="p-2.5">
                          <Button size="sm" variant="ghost" onClick={() => setConstraints((prev) => prev.filter((item) => item.id !== constraint.id))}>Delete</Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="rounded-xl border p-4 space-y-4">
            <h3 className="text-sm font-semibold">Algorithm Params</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(designMethod === 'extreme_vertices' || designMethod === 'simplex_lattice') ? (
                <label className="space-y-1.5 text-sm rounded-xl border border-border/60 bg-muted/20 p-3 block">
                  <span className="font-medium">degree</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={degreeInput}
                    onChange={(e) => setDegreeInput(e.target.value)}
                    placeholder="e.g. 1"
                    className={cn(getFieldError(errorKey('algo', 'degree')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                  />
                  {getFieldError(errorKey('algo', 'degree')) ? (
                    <p className="text-[11px] text-red-600">{getFieldError(errorKey('algo', 'degree'))}</p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Must be an integer between 1 and {components.length}.</p>
                  )}
                </label>
              ) : null}

              {designMethod === 'sobol_maximin' ? (
                <label className="space-y-1.5 text-sm rounded-xl border border-border/60 bg-muted/20 p-3 block">
                  <span className="font-medium">n_points</span>
                  <Input
                    type="text"
                    inputMode="numeric"
                    value={nPointsInput}
                    onChange={(e) => setNPointsInput(e.target.value)}
                    placeholder="e.g. 255"
                    className={cn(getFieldError(errorKey('algo', 'n_points')) ? 'border-red-300 focus-visible:ring-red-300' : '')}
                  />
                  {getFieldError(errorKey('algo', 'n_points')) ? (
                    <p className="text-[11px] text-red-600">{getFieldError(errorKey('algo', 'n_points'))}</p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">Must be a positive integer and not 0.</p>
                  )}
                </label>
              ) : null}
            </div>

            {designMethod === 'extreme_vertices' ? (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-3">
                <p className="text-sm font-medium mb-2">extra options</p>
                <div className="flex flex-wrap items-center gap-6 text-sm">
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={centerPoints} onChange={(e) => setCenterPoints(e.target.checked)} />
                    center_points
                  </label>
                  <label className="flex items-center gap-2">
                    <input type="checkbox" checked={axialPoints} onChange={(e) => setAxialPoints(e.target.checked)} />
                    axial_points
                  </label>
                </div>
              </div>
            ) : null}
          </div>

          <Button onClick={() => void onSubmit()} disabled={submitLoading}>
            {submitLoading ? 'Submitting...' : 'Submit Job'}
          </Button>
        </section>

        <section className="rounded-xl border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Jobs</h2>
            <Button variant="outline" onClick={() => void onRefreshJobs()} disabled={refreshLoading}>
              {refreshLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </div>
          <div className="space-y-2">
            {jobs.length === 0 ? (
              <p className="text-sm text-muted-foreground">No jobs.</p>
            ) : jobs.map((item) => {
              const id = Number(item.id)
              const status = mapJobStatus(item.webStatus ?? item.status ?? item.statusEn ?? item.stateEn)
              const title = String(item.jobName ?? item.appTitle ?? `job-${id}`)
              return (
                <div key={id} className="rounded-md border p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{title}</p>
                    <p className="text-xs text-muted-foreground">id={id}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={status} />
                    <Button variant="outline" onClick={() => void onView(id)} disabled={viewLoadingJobId === id}>
                      {viewLoadingJobId === id ? 'Loading...' : 'View'}
                    </Button>
                    <Button variant="destructive" onClick={() => void onDelete(id)} disabled={deleteLoadingJobId === id}>
                      {deleteLoadingJobId === id ? 'Deleting...' : 'Delete'}
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <section className="rounded-xl border p-4 space-y-2">
          <h2 className="font-semibold">Selected Job Detail</h2>
          {detail ? (
            <pre className="rounded-md bg-muted p-3 text-xs overflow-auto max-h-[420px]">
              {JSON.stringify(detail, null, 2)}
            </pre>
          ) : (
            <p className="text-sm text-muted-foreground">Click View on a job to load details.</p>
          )}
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
    </>
  )
}
