'use client'

import { useEffect, useState } from 'react'
import { Button, ConfigProvider, Row, Tooltip } from '@dpt-design/dptd'

import styles from './mol-2d-editor.module.css'

interface Mol2DEditorHButtonProps {
  active?: boolean
  className?: string
  icon?: React.ReactNode
  onClick?: () => void
  size?: 'small' | 'middle' | 'large'
  title?: string
  tooltipTitle?: string
}

const BUTTON_SIZE = {
  small: 32,
  middle: 36,
  large: 36,
} as const

export function Mol2DEditorHButton({
  icon,
  title,
  active,
  tooltipTitle,
  className,
  size = 'middle',
  onClick,
}: Mol2DEditorHButtonProps) {
  const [activeState, setActiveState] = useState(Boolean(active))
  const [useInternalActiveState] = useState(active === undefined)

  useEffect(() => {
    if (active !== undefined) {
      setActiveState(active)
    }
  }, [active])

  const button = (
    <Button
      type="text"
      shape="circle"
      size={size}
      style={{ width: BUTTON_SIZE[size], height: BUTTON_SIZE[size] }}
      onClick={onClick}
      onMouseDown={() => {
        if (useInternalActiveState) setActiveState(true)
      }}
      onMouseUp={() => {
        if (useInternalActiveState) setActiveState(false)
      }}
      onMouseLeave={() => {
        if (useInternalActiveState) setActiveState(false)
      }}
      className={`${styles.hBtn} ${activeState ? styles.hBtnActive : ''} ${className ?? ''}`}
    >
      <Row align="middle" justify="center">
        {icon ? <span style={{ fontSize: size === 'small' ? 16 : 18 }}>{icon}</span> : null}
        {title ? (
          <span style={{ fontSize: 18, fontWeight: 'normal', paddingLeft: icon ? 4 : 0 }}>
            {title}
          </span>
        ) : null}
      </Row>
    </Button>
  )

  if (!tooltipTitle) return button

  return (
    <ConfigProvider
      theme={{
        components: {
          Button: {
            textHoverBg: '#F3F5FF',
          },
        },
      }}
    >
      <Tooltip mouseEnterDelay={0.2} trigger={['click', 'hover']} placement="bottom" title={tooltipTitle}>
        {button}
      </Tooltip>
    </ConfigProvider>
  )
}

