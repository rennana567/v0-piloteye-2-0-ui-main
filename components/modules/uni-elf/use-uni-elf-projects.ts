'use client'

import { useEffect, useState } from 'react'

import { listUniElfProjects, type UniElfProjectItem } from '@/lib/uni-elf/api'

export function useUniElfProjects() {
  const [projects, setProjects] = useState<UniElfProjectItem[]>([])
  const [projectId, setProjectId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    const loadProjects = async () => {
      setIsLoading(true)
      try {
        const items = await listUniElfProjects()
        if (!active) return
        setProjects(items)
        setProjectId((prev) => (prev && items.some((item) => item.project_id === prev) ? prev : (items[0]?.project_id ?? null)))
        setError(null)
      } catch (err) {
        if (!active) return
        setProjects([])
        setError(err instanceof Error ? err.message : 'Load projects failed')
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void loadProjects()
    return () => {
      active = false
    }
  }, [])

  return {
    projects,
    projectId,
    setProjectId,
    isLoading,
    error,
  }
}
