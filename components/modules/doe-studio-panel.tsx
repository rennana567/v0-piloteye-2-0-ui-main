'use client'

import { useEffect, useMemo, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { deleteDoeJob, getDoeJobDetail, listDoeProjects, submitDoeJob } from '@/lib/doe/api'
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

function parseCsv(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
}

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

export function DoeStudioPanel() {
  const [loading, setLoading] = useState(false)
  const [projectsLoading, setProjectsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [detail, setDetail] = useState<Record<string, unknown> | null>(null)
  const [projects, setProjects] = useState<Array<{ project_id: number; project_name: string }>>([])

  const [designMethod, setDesignMethod] = useState<DesignMethod>('extreme_vertices')
  const [appKey, setAppKey] = useState('unielf-doe')
  const [subModelName, setSubModelName] = useState('doe_backend')
  const [projectId, setProjectId] = useState<number>(30342)
  const [outputDir, setOutputDir] = useState('./outputs')
  const [extraFuncsText, setExtraFuncsText] = useState('')

  const [components, setComponents] = useState<ComponentItem[]>([
    { id: 'component-1', label: 'A', value: '' },
    { id: 'component-2', label: 'B', value: '' },
  ])
  const [constraints, setConstraints] = useState<ConstraintItem[]>([])

  const [degree, setDegree] = useState(1)
  const [centerPoints, setCenterPoints] = useState(true)
  const [axialPoints, setAxialPoints] = useState(false)
  const [nPoints, setNPoints] = useState(255)

  const methodHint = useMemo(() => METHOD_HINT[designMethod], [designMethod])
  const { tasks: allTasks, refresh: refreshTasksCache } = useUnifiedTasksCache('all')
  const taskCategory = useMemo(() => appKey.trim().toLowerCase(), [appKey])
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
      const key = appKey.trim()
      if (!key) {
        setProjects([])
        return
      }
      setProjectsLoading(true)
      try {
        const items = await listDoeProjects(key)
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
  }, [appKey])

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

  const validateBeforeSubmit = (): boolean => {
    if (!appKey.trim()) {
      setError('app_key is required')
      return false
    }
    if (!subModelName.trim()) {
      setError('sub_model_name is required')
      return false
    }
    if (components.length < 2) {
      setError('At least 2 components are required')
      return false
    }
    if (components.some((item) => !item.label.trim() || !item.value.trim())) {
      setError('Each component must have label and molecule value')
      return false
    }

    if (designMethod === 'simplex_centroid' && constraints.length > 0) {
      setError('simplex_centroid does not support constraints')
      return false
    }

    for (const constraint of constraints) {
      const nonZeroCount = constraint.componentValues.filter((item) => item !== 0).length
      if (constraint.type === 'bounds' && nonZeroCount !== 1) {
        setError('Bounds constraint must have exactly one non-zero component coefficient')
        return false
      }
      if ((constraint.type === 'equality' || constraint.type === 'inequality') && nonZeroCount < 2) {
        setError('Equality/Inequality constraint needs at least two non-zero coefficients')
        return false
      }
      if (constraint.type === 'inequality' && constraint.lowerBound === 0 && constraint.upperBound === 0) {
        setError('Inequality lower and upper bounds cannot both be zero')
        return false
      }
      if (designMethod === 'simplex_lattice' && constraint.type !== 'bounds') {
        setError('simplex_lattice only supports bounds constraints')
        return false
      }
    }

    if (designMethod === 'extreme_vertices' || designMethod === 'simplex_lattice') {
      if (!Number.isFinite(degree) || degree < 1) {
        setError('degree must be >= 1')
        return false
      }
    }
    if (designMethod === 'sobol_maximin') {
      if (!Number.isFinite(nPoints) || nPoints < 1) {
        setError('n_points must be >= 1')
        return false
      }
    }

    return true
  }

  const onSubmit = async () => {
    setLoading(true)
    setError(null)
    try {
      if (!validateBeforeSubmit()) return

      const nameList = components.map((item) => item.label.trim())
      const moleculeList = components.map((item) => item.value.trim())
      const extraConstraintFunctions = parseCsv(extraFuncsText)
      const constraintPayload = constraints.map((item) => [item.componentValues, item.lowerBound, item.upperBound])

      const designParams: Record<string, unknown> = {
        molecule_list: moleculeList,
        constraints: constraintPayload,
      }

      if (designMethod === 'extreme_vertices') {
        designParams.degree = degree
        designParams.center_points = centerPoints
        designParams.axial_points = axialPoints
      }
      if (designMethod === 'simplex_lattice') {
        designParams.degree = degree
      }
      if (designMethod === 'sobol_maximin') {
        designParams.n_points = nPoints
      }

      await submitDoeJob({
        app_key: appKey.trim(),
        sub_model_name: subModelName.trim(),
        project_id: projectId,
        input: {
          design_method: designMethod,
          design_params: designParams,
          extra_constraint_functions: extraConstraintFunctions,
          name_list: nameList,
        },
        output_dir: outputDir,
      })
      await refreshTasksCache()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submit failed')
    } finally {
      setLoading(false)
    }
  }

  const onView = async (jobId: number) => {
    setLoading(true)
    setError(null)
    try {
      const resp = await getDoeJobDetail(jobId)
      setDetail(resp)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Load detail failed')
    } finally {
      setLoading(false)
    }
  }

  const onDelete = async (jobId: number) => {
    setLoading(true)
    setError(null)
    try {
      await deleteDoeJob(jobId)
      if (detail && (detail.data as { id?: number } | undefined)?.id === jobId) {
        setDetail(null)
      }
      await refreshTasksCache()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {error ? <div className="rounded-md border border-red-200 bg-red-50 text-red-700 px-3 py-2 text-sm">{error}</div> : null}

      <section className="rounded-xl border p-4 space-y-4">
        <h2 className="font-semibold">Submit DoE Job</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <label className="space-y-1 text-sm">
            <span>app_key</span>
            <Input value={appKey} onChange={(e) => setAppKey(e.target.value)} />
          </label>
          <label className="space-y-1 text-sm">
            <span>sub_model_name</span>
            <Input value={subModelName} onChange={(e) => setSubModelName(e.target.value)} />
          </label>
          <label className="space-y-1 text-sm">
            <span>project_id</span>
            <select
              className="h-10 w-full rounded-md border bg-background px-3"
              value={projectId}
              onChange={(e) => setProjectId(Number(e.target.value || '0'))}
              disabled={projectsLoading || projects.length === 0}
            >
              {projects.length === 0 ? (
                <option value={projectId}>{projectsLoading ? 'loading...' : 'no projects'}</option>
              ) : null}
              {projects.map((item) => (
                <option key={item.project_id} value={item.project_id}>
                  {item.project_name} ({item.project_id})
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            <span>design_method</span>
            <select
              className="h-10 w-full rounded-md border bg-background px-3"
              value={designMethod}
              onChange={(e) => setDesignMethod(e.target.value as DesignMethod)}
            >
              <option value="extreme_vertices">Extreme Vertices</option>
              <option value="simplex_centroid">Simplex Centroid</option>
              <option value="simplex_lattice">Simplex Lattice</option>
              <option value="sobol_maximin">Sobol Maximin</option>
            </select>
          </label>
          <label className="space-y-1 text-sm md:col-span-2">
            <span>output_dir</span>
            <Input value={outputDir} onChange={(e) => setOutputDir(e.target.value)} />
          </label>
        </div>

        <p className="text-xs text-muted-foreground">{METHOD_LABEL[designMethod]}: {methodHint}</p>

        <div className="rounded-lg border p-3 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Component Info</h3>
            <Button size="sm" variant="outline" onClick={addComponent} disabled={components.length >= 18}>Add Component</Button>
          </div>
          <div className="space-y-2">
            {components.map((component) => (
              <div key={component.id} className="grid grid-cols-[140px_1fr_auto] gap-2 items-center">
                <Input
                  value={component.label}
                  onChange={(e) => setComponents((prev) => prev.map((item) => item.id === component.id ? { ...item, label: e.target.value } : item))}
                  placeholder="Label"
                />
                <Input
                  value={component.value}
                  onChange={(e) => setComponents((prev) => prev.map((item) => item.id === component.id ? { ...item, value: e.target.value } : item))}
                  placeholder="Molecule value"
                />
                <Button size="sm" variant="ghost" onClick={() => removeComponent(component.id)} disabled={components.length <= 2}>Remove</Button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border p-3 space-y-3">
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
            <div className="overflow-auto">
              <table className="w-full min-w-[800px] text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-2">Type</th>
                    <th className="text-left p-2">Lower</th>
                    <th className="text-left p-2">Upper</th>
                    {components.map((component) => (
                      <th key={component.id} className="text-left p-2">{component.label || '-'}</th>
                    ))}
                    <th className="text-left p-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {constraints.map((constraint) => (
                    <tr key={constraint.id} className="border-b align-top">
                      <td className="p-2">
                        <select
                          className="h-9 rounded-md border bg-background px-2"
                          value={constraint.type}
                          onChange={(e) => updateConstraintType(constraint.id, e.target.value as ConstraintType)}
                        >
                          <option value="bounds" disabled={!METHOD_SUPPORT[designMethod].bounds}>bounds</option>
                          <option value="equality" disabled={!METHOD_SUPPORT[designMethod].equality}>equality</option>
                          <option value="inequality" disabled={!METHOD_SUPPORT[designMethod].inequality}>inequality</option>
                        </select>
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={constraint.lowerBound}
                          onChange={(e) => {
                            const v = Number(e.target.value)
                            setConstraints((prev) => prev.map((item) => item.id === constraint.id ? { ...item, lowerBound: Number.isFinite(v) ? v : 0 } : item))
                          }}
                          disabled={constraint.type === 'equality'}
                        />
                      </td>
                      <td className="p-2">
                        <Input
                          type="number"
                          value={constraint.upperBound}
                          onChange={(e) => {
                            const v = Number(e.target.value)
                            setConstraints((prev) => prev.map((item) => item.id === constraint.id ? { ...item, upperBound: Number.isFinite(v) ? v : 0 } : item))
                          }}
                          disabled={constraint.type === 'equality'}
                        />
                      </td>
                      {constraint.componentValues.map((value, index) => (
                        <td key={`${constraint.id}-${index}`} className="p-2">
                          <Input
                            type="number"
                            value={value}
                            onChange={(e) => updateConstraintValue(constraint.id, index, e.target.value)}
                          />
                        </td>
                      ))}
                      <td className="p-2">
                        <Button size="sm" variant="ghost" onClick={() => setConstraints((prev) => prev.filter((item) => item.id !== constraint.id))}>Delete</Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="rounded-lg border p-3 space-y-3">
          <h3 className="text-sm font-semibold">Algorithm Params</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(designMethod === 'extreme_vertices' || designMethod === 'simplex_lattice') ? (
              <label className="space-y-1 text-sm">
                <span>degree</span>
                <Input type="number" min={1} max={components.length} value={degree} onChange={(e) => setDegree(Number(e.target.value || '1'))} />
              </label>
            ) : null}
            {designMethod === 'extreme_vertices' ? (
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
            ) : null}
            {designMethod === 'sobol_maximin' ? (
              <label className="space-y-1 text-sm">
                <span>n_points</span>
                <Input type="number" min={1} value={nPoints} onChange={(e) => setNPoints(Number(e.target.value || '255'))} />
              </label>
            ) : null}
            <label className="space-y-1 text-sm md:col-span-2">
              <span>extra_constraint_functions (comma-separated)</span>
              <Input value={extraFuncsText} onChange={(e) => setExtraFuncsText(e.target.value)} />
            </label>
          </div>
        </div>

        <Button onClick={() => void onSubmit()} disabled={loading}>
          {loading ? 'Submitting...' : 'Submit Job'}
        </Button>
      </section>

      <section className="rounded-xl border p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold">Jobs</h2>
          <Button variant="outline" onClick={() => void refreshTasksCache()} disabled={loading}>
            Refresh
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
                  <Button variant="outline" onClick={() => void onView(id)} disabled={loading}>View</Button>
                  <Button variant="destructive" onClick={() => void onDelete(id)} disabled={loading}>Delete</Button>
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
  )
}
