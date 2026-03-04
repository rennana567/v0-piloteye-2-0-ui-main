export function parseTaskDate(value: unknown): Date | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    const millis = value > 1e12 ? value : value * 1000
    const date = new Date(millis)
    return Number.isNaN(date.getTime()) ? null : date
  }

  if (typeof value === 'string' && value.trim()) {
    const date = new Date(value)
    if (!Number.isNaN(date.getTime())) return date

    if (/^\d+(\.\d+)?$/.test(value.trim())) {
      const numeric = Number(value.trim())
      if (Number.isFinite(numeric)) return parseTaskDate(numeric)
    }
  }

  return null
}

export function formatTaskDateTime(value: unknown): string {
  const date = parseTaskDate(value)
  if (!date) {
    return typeof value === 'string' && value.trim() ? value : '-'
  }

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)
}
