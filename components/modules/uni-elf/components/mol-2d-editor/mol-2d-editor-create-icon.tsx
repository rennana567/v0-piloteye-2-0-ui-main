'use client'

import Icon from '@ant-design/icons'

type SvgComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>

export function createEditorIcon(component: SvgComponent) {
  return function EditorIcon(props: React.SVGProps<SVGSVGElement>) {
    return <Icon component={component} {...(props as any)} />
  }
}

