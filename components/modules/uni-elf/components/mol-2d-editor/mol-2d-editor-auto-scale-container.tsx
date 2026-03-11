'use client'

import { useEffect, useRef, useState } from 'react'

interface AutoScaleContainerProps {
  children: React.ReactNode
  containerStyle?: React.CSSProperties
  maxScale?: number
  containerMaxHeight?: number
}

export function AutoScaleContainer({
  children,
  containerStyle,
  maxScale = 1,
  containerMaxHeight,
}: AutoScaleContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)

  const [originalWidth, setOriginalWidth] = useState(0)
  const [originalHeight, setOriginalHeight] = useState(0)
  const [containerHeight, setContainerHeight] = useState(0)
  const [loading, setLoading] = useState(true)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    window.setTimeout(() => {
      const width = contentRef.current?.getBoundingClientRect().width ?? 0
      const height = contentRef.current?.getBoundingClientRect().height ?? 0
      setOriginalWidth(width)
      setOriginalHeight(height)
      setContainerHeight(height)
    }, 0)
  }, [])

  useEffect(() => {
    setContainerHeight(originalHeight * scale)
  }, [originalHeight, scale])

  useEffect(() => {
    if (!originalWidth || !containerRef.current) return

    const updateScale = () => {
      const parentWidth = containerRef.current?.offsetWidth ?? 0
      if (!parentWidth) return
      const nextScale = Math.min(parentWidth / originalWidth, maxScale)
      setScale(nextScale)
      setLoading(false)
    }

    updateScale()
    const observer = new ResizeObserver(() => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
      timerRef.current = window.setTimeout(updateScale, 100)
    })
    observer.observe(containerRef.current)

    return () => {
      observer.disconnect()
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [maxScale, originalWidth])

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height: containerHeight > 0 ? containerHeight : '100%',
        maxHeight: containerMaxHeight ?? 'unset',
        display: 'flex',
        justifyContent: 'center',
        ...containerStyle,
      }}
    >
      <div
        ref={contentRef}
        style={{
          display: 'flex',
          alignItems: 'center',
          opacity: loading ? 0 : 1,
          width: 'fit-content',
          transform: `scale(${scale})`,
          transformOrigin: 'top center',
        }}
      >
        {children}
      </div>
    </div>
  )
}

