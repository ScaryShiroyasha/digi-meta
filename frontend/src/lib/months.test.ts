import { describe, expect, it } from 'vitest'
import type { Edition } from '@/api/types'
import { isMonth, monthDateRange, monthsOf, previousMonth } from './months'

describe('meses', () => {
  it('valida el formato AAAA-MM', () => {
    expect(isMonth('2026-11')).toBe(true)
    expect(isMonth('2026-13')).toBe(false)
    expect(isMonth('noviembre')).toBe(false)
  })

  it('convierte un mes en rango de fechas (incluye años bisiestos)', () => {
    expect(monthDateRange('2026-11')).toEqual({ from: '2026-11-01', to: '2026-11-30' })
    expect(monthDateRange('2028-02')).toEqual({ from: '2028-02-01', to: '2028-02-29' })
    expect(monthDateRange('2026-12')).toEqual({ from: '2026-12-01', to: '2026-12-31' })
  })

  it('calcula el mes anterior cruzando años', () => {
    expect(previousMonth('2027-01')).toBe('2026-12')
    expect(previousMonth('2026-11')).toBe('2026-10')
  })
})

describe('monthsOf', () => {
  const E = (id: number, release_date: string): Edition => ({
    id,
    code: `BT-${id}`,
    name: '',
    slug: `bt-${id}`,
    release_date,
  })
  const released = [E(25, '2026-05-22'), E(26, '2026-09-04')]

  it('una edición cerrada va de su lanzamiento al día antes de la siguiente', () => {
    expect(monthsOf(released[0], released, '2026-12-05')).toEqual([
      '2026-09',
      '2026-08',
      '2026-07',
      '2026-06',
      '2026-05',
    ])
  })

  it('la edición vigente llega hasta hoy', () => {
    expect(monthsOf(released[1], released, '2026-12-05')).toEqual([
      '2026-12',
      '2026-11',
      '2026-10',
      '2026-09',
    ])
  })
})
