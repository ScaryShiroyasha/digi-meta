/**
 * Meses como filtro ("mes=2026-11" en la URL). Un mes se traduce a un
 * rango de fechas (date_from / date_to), que la API ya entiende.
 */
import type { Edition } from '@/api/types'
import { addDays, monthsBetween } from './dates'

const MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/

export function isMonth(value: string | null | undefined): value is string {
  return !!value && MONTH_RE.test(value)
}

/** "2026-11" → { from: "2026-11-01", to: "2026-11-30" } */
export function monthDateRange(month: string): { from: string; to: string } {
  const [y, m] = month.split('-').map(Number)
  const next = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`
  return { from: `${month}-01`, to: addDays(next, -1) }
}

/** "2026-01" → "2025-12" */
export function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
}

/**
 * Meses en que rigió una edición, del más reciente al más antiguo:
 * desde su lanzamiento hasta el día antes de la siguiente (o hasta hoy).
 * Con `edition = null` (todas), desde la primera edición hasta hoy.
 */
export function monthsOf(edition: Edition | null, released: Edition[], today: string): string[] {
  if (released.length === 0) return []
  const start = edition?.release_date ?? released[0].release_date
  const next = edition ? released.find((e) => e.release_date > edition.release_date) : undefined
  const end = next ? addDays(next.release_date, -1) : today
  return monthsBetween(start, end).reverse()
}
