'use client'

import { useCallback, useMemo, useState } from 'react'
import clsx from 'clsx'

import { AutoScaleContainer } from './mol-2d-editor-auto-scale-container'
import { elementsData } from './mol-2d-periodic-table-data'
import styles from './mol-2d-periodic-table.module.css'

interface PeriodicTableProps {
  selected?: string[]
  maxCount?: number
  onChange?: (selected: string, atomicNumber: number) => void
  className?: string
}

interface PeriodicTableSelectableProps extends Omit<PeriodicTableProps, 'onChange'> {
  value?: string[]
  onChange?: (selected: string[], atomicNumber: number) => void
  containerMaxHeight?: number
  maxScale?: number
}

interface Mol2DPeriodicTableProps {
  onClose: () => void
  onSelect: (atomicNumber: number) => void
  selectedAtomicNumber?: number
}

function PeriodicTable({ selected = [], onChange, className, maxCount }: PeriodicTableProps) {
  const selectedMap = useMemo(
    () =>
      selected.reduce<Record<string, boolean>>((accumulator, current) => {
        accumulator[current] = true
        return accumulator
      }, {}),
    [selected],
  )

  return (
    <div className={className}>
      <div className={styles.periodicTable}>
        {elementsData.map((element) => (
          <button
            key={element.atomicNumber}
            type="button"
            onClick={() => {
              if (
                maxCount !== undefined &&
                selected.length >= maxCount &&
                !selected.includes(element.symbol)
              ) {
                return
              }
              onChange?.(element.symbol, element.atomicNumber)
            }}
            className={clsx(styles.element, styles[element.blockName], selectedMap[element.symbol] && styles.selected)}
            style={{
              gridRow: element.row,
              gridColumn: element.column,
            }}
          >
            <div className={styles.elementAtomicNumber}>{element.atomicNumber}</div>
            <div className={styles.symbol}>{element.symbol}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

export function PeriodicTableSelectable({
  onChange,
  value,
  className,
  containerMaxHeight = 616,
  maxScale = 1,
  ...rest
}: PeriodicTableSelectableProps) {
  const [selected, setSelected] = useState<string[]>(value ?? [])

  const getNextValue = useCallback((current: string[], valueToToggle: string) => {
    if (current.includes(valueToToggle)) {
      return current.filter((item) => item !== valueToToggle)
    }
    return [...current, valueToToggle]
  }, [])

  if (value) {
    return (
      <AutoScaleContainer containerMaxHeight={containerMaxHeight} maxScale={maxScale}>
        <PeriodicTable
          {...rest}
          className={className}
          selected={value}
          onChange={(nextValue, atomicNumber) => {
            onChange?.(getNextValue(value, nextValue), atomicNumber)
          }}
        />
      </AutoScaleContainer>
    )
  }

  return (
    <AutoScaleContainer containerMaxHeight={containerMaxHeight} maxScale={maxScale}>
      <PeriodicTable
        {...rest}
        className={className}
        selected={selected}
        onChange={(nextValue, atomicNumber) => {
          setSelected((previous) => {
            const next = getNextValue(previous, nextValue)
            onChange?.(next, atomicNumber)
            return next
          })
        }}
      />
    </AutoScaleContainer>
  )
}

export function Mol2DPeriodicTable({
  onClose,
  onSelect,
  selectedAtomicNumber,
}: Mol2DPeriodicTableProps) {
  const selectedSymbol = useMemo(
    () => elementsData.find((item) => item.atomicNumber === selectedAtomicNumber)?.symbol,
    [selectedAtomicNumber],
  )

  return (
    <div className={styles.panelRoot}>
      <div className={styles.panelHeader}>
        <span className={styles.panelTitle}>Periodic Table</span>
        <button type="button" className={styles.closeButton} onClick={onClose}>
          ×
        </button>
      </div>

      <PeriodicTableSelectable
        value={selectedSymbol ? [selectedSymbol] : []}
        onChange={(_selected, atomicNumber) => {
          onSelect(atomicNumber)
        }}
      />
    </div>
  )
}

