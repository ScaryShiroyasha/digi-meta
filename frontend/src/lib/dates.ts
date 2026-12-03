/**
 * Utilidades de fechas sobre strings "AAAA-MM-DD" (el formato de DateField
 * en Django). Trabajamos en UTC a propósito: así "2026-11-30" es siempre ese
 * día, sin importar la zona horaria del navegador.
 */

const DAY_MS = 24 * 60 * 60 * 1000

export function toISODate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d))
}

/** Hoy según el reloj local del usuario, como "AAAA-MM-DD". */
export function todayISO(): string {
  const now = new Date()
  return toISODate(new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())))
}

export function addDays(iso: string, days: number): string {
  return toISODate(new Date(parseISODate(iso).getTime() + days * DAY_MS))
}

/** "2026-11-30" → "2026-11" */
export function monthOf(iso: string): string {
  return iso.slice(0, 7)
}

/** Lista de meses "AAAA-MM" entre dos fechas, ambos inclusive. */
export function monthsBetween(fromISO: string, toISO: string): string[] {
  const months: string[] = []
  let [y, m] = fromISO.slice(0, 7).split('-').map(Number)
  const [endY, endM] = toISO.slice(0, 7).split('-').map(Number)
  while (y < endY || (y === endY && m <= endM)) {
    months.push(`${y}-${String(m).padStart(2, '0')}`)
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }
  return months
}

const dayFormatter = new Intl.DateTimeFormat('es-CL', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})
const longDayFormatter = new Intl.DateTimeFormat('es-CL', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthFormatter = new Intl.DateTimeFormat('es-CL', { month: 'short', timeZone: 'UTC' })
const monthYearFormatter = new Intl.DateTimeFormat('es-CL', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

/** "2026-11-30" → "30 nov 2026" */
export function formatDay(iso: string): string {
  return dayFormatter.format(parseISODate(iso)).replace('.', '')
}

/** "2026-11-30" → "domingo, 30 de noviembre de 2026" */
export function formatLongDay(iso: string): string {
  return longDayFormatter.format(parseISODate(iso))
}

/** "2026-11" → "nov" */
export function formatMonthShort(month: string): string {
  return monthFormatter.format(parseISODate(`${month}-01`)).replace('.', '')
}

/** "2026-11" → "noviembre de 2026" */
export function formatMonthYear(month: string): string {
  return monthYearFormatter.format(parseISODate(`${month}-01`))
}

/** Días entre dos fechas ISO (b - a). */
export function daysBetween(aISO: string, bISO: string): number {
  return Math.round((parseISODate(bISO).getTime() - parseISODate(aISO).getTime()) / DAY_MS)
}
