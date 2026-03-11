'use client'

import { useEffect } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { unstableSetRender } from '@dpt-design/dptd'

const reactRoots = new Map<Element | DocumentFragment, Root>()

export function DptdReact19Compat() {
  useEffect(() => {
    unstableSetRender((node, container) => {
      let root = reactRoots.get(container)

      if (!root) {
        root = createRoot(container)
        reactRoots.set(container, root)
      }

      root.render(node)

      return () => {
        return Promise.resolve().then(() => {
          const currentRoot = reactRoots.get(container)
          if (!currentRoot) return
          currentRoot.unmount()
          reactRoots.delete(container)
        })
      }
    })
  }, [])

  return null
}

